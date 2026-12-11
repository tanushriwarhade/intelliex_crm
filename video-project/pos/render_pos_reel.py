import json
import os
import shutil
import subprocess
import sys
import cv2
import numpy as np
import imageio_ffmpeg

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(os.path.dirname(OUT_DIR))
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
OVERLAYS_DIR = os.path.join(ASSETS_DIR, "overlays")
PREVIEW_DIR = os.path.join(ASSETS_DIR, "preview_frames")
AUDIO_PATH = os.path.join(OUT_DIR, "audio", "master_audio.m4a")

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

WIDTH = 1080
HEIGHT = 1920
FPS = 30
DURATION = 32.0
TOTAL_FRAMES = int(FPS * DURATION)

STAGE_X = 28
STAGE_Y = 530
STAGE_W = 1024
STAGE_H = 860
STAGE_RADIUS = 28

def ease_in_out_cubic(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 4 * x * x * x if x < 0.5 else 1 - pow(-2 * x + 2, 3) / 2

def ease_out_cubic(x: float) -> float:
    x = max(0.0, min(1.0, x))
    return 1 - pow(1 - x, 3)

def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t

class FastOverlay:
    """Stores non-zero alpha bounding chunks of a 1080x1920 overlay for fast blending."""
    def __init__(self, path: str):
        img = cv2.imread(path, cv2.IMREAD_UNCHANGED)
        if img is None:
            raise FileNotFoundError(path)
        if img.shape[2] == 3:
            alpha = np.full((img.shape[0], img.shape[1], 1), 255, dtype=np.uint8)
            img = np.concatenate([img, alpha], axis=2)

        self.chunks = []
        alpha_mask = img[:, :, 3] > 0
        row_has = np.any(alpha_mask, axis=1)
        in_band = False
        y0 = 0
        for y in range(img.shape[0]):
            if row_has[y] and not in_band:
                in_band = True
                y0 = max(0, y - 4)
            elif not row_has[y] and in_band:
                in_band = False
                y1 = min(img.shape[0], y + 4)
                col_has = np.any(alpha_mask[y0:y1, :], axis=0)
                xs = np.where(col_has)[0]
                x0 = max(0, int(xs[0]) - 4)
                x1 = min(img.shape[1], int(xs[-1]) + 5)
                crop = img[y0:y1, x0:x1]
                self.chunks.append((
                    x0, y0, x1 - x0, y1 - y0,
                    crop[:, :, :3].astype(np.float32),
                    (crop[:, :, 3].astype(np.float32) / 255.0)[:, :, None],
                ))
        if in_band:
            y1 = img.shape[0]
            col_has = np.any(alpha_mask[y0:y1, :], axis=0)
            xs = np.where(col_has)[0]
            x0 = max(0, int(xs[0]) - 4)
            x1 = min(img.shape[1], int(xs[-1]) + 5)
            crop = img[y0:y1, x0:x1]
            self.chunks.append((
                x0, y0, x1 - x0, y1 - y0,
                crop[:, :, :3].astype(np.float32),
                (crop[:, :, 3].astype(np.float32) / 255.0)[:, :, None],
            ))

    def blend_onto(self, frame: np.ndarray, alpha_mul: float = 1.0, y_offset: int = 0):
        if alpha_mul <= 0.002:
            return
        for x0, y0, cw, ch, bgr_f, a_f in self.chunks:
            dy0 = y0 + y_offset
            dy1 = dy0 + ch
            sy0 = 0
            sy1 = ch
            if dy0 < 0:
                sy0 = -dy0
                dy0 = 0
            if dy1 > HEIGHT:
                sy1 -= (dy1 - HEIGHT)
                dy1 = HEIGHT
            if dy1 <= dy0:
                continue
            a = a_f[sy0:sy1] * alpha_mul
            roi = frame[dy0:dy1, x0:x0 + cw].astype(np.float32)
            out = roi * (1.0 - a) + bgr_f[sy0:sy1] * a
            frame[dy0:dy1, x0:x0 + cw] = np.clip(out, 0, 255).astype(np.uint8)

def build_background() -> np.ndarray:
    bg = np.zeros((HEIGHT, WIDTH, 3), dtype=np.float32)
    bg[:, :, 0] = 18.0
    bg[:, :, 1] = 13.0
    bg[:, :, 2] = 11.0
    yy, xx = np.mgrid[0:HEIGHT, 0:WIDTH].astype(np.float32)
    dist1 = np.sqrt(((xx - WIDTH * 0.5) / 560.0) ** 2 + ((yy - HEIGHT * 0.52) / 620.0) ** 2)
    glow1 = np.exp(-dist1 ** 2 * 1.35)
    bg[:, :, 0] += glow1 * 14.0
    bg[:, :, 1] += glow1 * 34.0
    bg[:, :, 2] += glow1 * 48.0
    dist2 = np.sqrt(((xx - WIDTH * 0.5) / 620.0) ** 2 + ((yy - 160.0) / 340.0) ** 2)
    glow2 = np.exp(-dist2 ** 2 * 1.4)
    bg[:, :, 0] += glow2 * 22.0
    bg[:, :, 1] += glow2 * 16.0
    bg[:, :, 2] += glow2 * 12.0
    return np.clip(bg, 0, 255).astype(np.uint8)

def make_rounded_mask(w: int, h: int, r: int) -> np.ndarray:
    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(mask, (r, 0), (w - r, h), 255, -1)
    cv2.rectangle(mask, (0, r), (w, h - r), 255, -1)
    cv2.circle(mask, (r, r), r, 255, -1)
    cv2.circle(mask, (w - r, r), r, 255, -1)
    cv2.circle(mask, (r, h - r), r, 255, -1)
    cv2.circle(mask, (w - r, h - r), r, 255, -1)
    return (cv2.GaussianBlur(mask.astype(np.float32), (3, 3), 0.6) / 255.0)

def draw_rounded_rect_mask(shape_hw, rect_xywh, radius: int):
    h, w = shape_hw
    x, y, rw, rh = [int(round(v)) for v in rect_xywh]
    x1, y1 = max(0, x), max(0, y)
    x2, y2 = min(w, x + rw), min(h, y + rh)
    m = np.zeros((h, w), dtype=np.uint8)
    if x2 <= x1 or y2 <= y1:
        return m
    r = min(radius, (x2 - x1) // 2, (y2 - y1) // 2)
    cv2.rectangle(m, (x1 + r, y1), (x2 - r, y2), 255, -1)
    cv2.rectangle(m, (x1, y1 + r), (x2, y2 - r), 255, -1)
    cv2.circle(m, (x1 + r, y1 + r), r, 255, -1)
    cv2.circle(m, (x2 - r, y1 + r), r, 255, -1)
    cv2.circle(m, (x1 + r, y2 - r), r, 255, -1)
    cv2.circle(m, (x2 - r, y2 - r), r, 255, -1)
    return m

def main():
    preview_mode = "--preview" in sys.argv
    with open(os.path.join(ASSETS_DIR, "pos_boxes.json"), "r", encoding="utf-8") as f:
        boxes = json.load(f)

    dpr = float(boxes["dpr"])
    pos_upi = cv2.imread(os.path.join(ASSETS_DIR, "pos_state2.png"))
    pos_card = cv2.imread(os.path.join(ASSETS_DIR, "pos_state3_card.png"))
    if pos_upi is None or pos_card is None:
        raise FileNotFoundError("Missing captured POS Billing PNGs")

    PAD = 180
    src_h, src_w = pos_card.shape[:2]
    pos_upi_pad = cv2.copyMakeBorder(pos_upi, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(250, 248, 247))
    pos_card_pad = cv2.copyMakeBorder(pos_card, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(250, 248, 247))

    def to_px_box(box, pad_css=6.0):
        return (
            (box["x"] - pad_css) * dpr + PAD,
            (box["y"] - pad_css) * dpr + PAD,
            (box["width"] + pad_css * 2) * dpr,
            (box["height"] + pad_css * 2) * dpr,
        )

    def combine_boxes(b1, b2, pad_css=6.0):
        x1 = min(b1["x"], b2["x"]) - pad_css
        y1 = min(b1["y"], b2["y"]) - pad_css
        x2 = max(b1["x"] + b1["width"], b2["x"] + b2["width"]) + pad_css
        y2 = max(b1["y"] + b1["height"], b2["y"] + b2["height"]) + pad_css
        return (x1 * dpr + PAD, y1 * dpr + PAD, (x2 - x1) * dpr, (y2 - y1) * dpr)

    rect_full = (PAD, PAD, src_w, src_h)
    # Search + top 4 product cards on left column
    top_catalog_box = {
        "x": boxes["searchBar"]["x"],
        "y": boxes["searchBar"]["y"],
        "width": boxes["searchBar"]["width"],
        "height": 585.0,
    }
    rect_catalog = to_px_box(top_catalog_box, 6.0)
    rect_customer = to_px_box(boxes["customerBox"], 6.0)
    # Two populated cart item rows showing weights, HUID, rate/g, making/g, total
    cart_items_box = {
        "x": boxes["cartBox"]["x"] + 8.0,
        "y": boxes["cartBox"]["y"] + 8.0,
        "width": boxes["cartBox"]["width"] - 16.0,
        "height": 318.0,
    }
    rect_cart_items = to_px_box(cart_items_box, 6.0)
    rect_summary = to_px_box(boxes["summaryBox"], 6.0)

    ov_s1 = FastOverlay(os.path.join(OVERLAYS_DIR, "overlay_s1.png"))
    ov_s2 = FastOverlay(os.path.join(OVERLAYS_DIR, "overlay_s2.png"))
    ov_s3 = FastOverlay(os.path.join(OVERLAYS_DIR, "overlay_s3.png"))
    ov_s4 = FastOverlay(os.path.join(OVERLAYS_DIR, "overlay_s4.png"))
    ov_s5 = FastOverlay(os.path.join(OVERLAYS_DIR, "overlay_s5_closing.png"))

    bg_base = build_background()
    stage_mask = make_rounded_mask(STAGE_W, STAGE_H, STAGE_RADIUS)[:, :, None]
    stage_mask_u8 = (stage_mask[:, :, 0] * 255).astype(np.uint8)
    k3 = np.ones((3, 3), np.uint8)
    stage_border_mask = (cv2.dilate(stage_mask_u8, k3, iterations=1).astype(np.float32) - cv2.erode(stage_mask_u8, k3, iterations=1).astype(np.float32)) / 255.0
    stage_border_mask = np.clip(stage_border_mask, 0.0, 1.0)[:, :, None]

    # Keyframes: (time, cx_css, cy_css, vw_css, spotlight_rect, spot_alpha, card_mix)
    # card_mix: 0.0 -> pos_upi_pad (UPI/QR active), 1.0 -> pos_card_pad (Card POS active)
    keyframes = [
        # Scene 1: Opening full POS Billing interface (0.0 -> 4.5s)
        (0.00, 720.0, 490.0, 1480.0, rect_full, 0.00, 1.0),
        (4.30, 720.0, 480.0, 1390.0, rect_full, 0.00, 1.0),
        # Scene 2: Catalog Search, Product Selection & CRM Customer (4.5 -> 11.15s)
        (5.40, 606.0, 382.0, 725.0, rect_catalog, 0.44, 1.0),
        (7.90, 606.0, 398.0, 710.0, rect_catalog, 0.44, 1.0),
        (8.90, 1186.0, 260.0, 520.0, rect_customer, 0.44, 1.0),
        (10.95, 1186.0, 265.0, 505.0, rect_customer, 0.44, 1.0),
        # Scene 3: Jewellery Details — Weights, HUID, Rate/g & Making/g (11.15 -> 18.65s)
        (12.10, 1186.0, 340.0, 500.0, rect_cart_items, 0.45, 0.0),
        (15.20, 1186.0, 355.0, 485.0, rect_cart_items, 0.45, 0.0),
        (18.45, 1186.0, 370.0, 490.0, rect_cart_items, 0.45, 0.0),
        # Scene 4: Payment & Billing Summary — Taxable, 3% GST, Old Gold, Net Payable & Payments (18.65 -> 27.15s)
        (19.65, 1186.0, 770.0, 515.0, rect_summary, 0.46, 0.0),
        (22.20, 1186.0, 780.0, 505.0, rect_summary, 0.46, 0.0),
        (23.10, 1186.0, 790.0, 500.0, rect_summary, 0.46, 1.0),
        (26.95, 1186.0, 795.0, 500.0, rect_summary, 0.46, 1.0),
        # Scene 5: Smooth Zoom Out & Brand Closing (27.15 -> 32.0s)
        (28.35, 720.0, 490.0, 1460.0, rect_full, 0.00, 1.0),
        (32.00, 720.0, 490.0, 1500.0, rect_full, 0.00, 1.0),
    ]

    def sample_camera(t: float):
        if t <= keyframes[0][0]:
            k = keyframes[0]
            return k[1], k[2], k[3], k[4], k[5], k[6]
        if t >= keyframes[-1][0]:
            k = keyframes[-1]
            return k[1], k[2], k[3], k[4], k[5], k[6]
        for i in range(len(keyframes) - 1):
            k0, k1 = keyframes[i], keyframes[i + 1]
            if k0[0] <= t <= k1[0]:
                u = (t - k0[0]) / max(1e-6, (k1[0] - k0[0]))
                e = ease_in_out_cubic(u)
                r0, r1 = k0[4], k1[4]
                rect = (lerp(r0[0], r1[0], e), lerp(r0[1], r1[1], e), lerp(r0[2], r1[2], e), lerp(r0[3], r1[3], e))
                return lerp(k0[1], k1[1], e), lerp(k0[2], k1[2], e), lerp(k0[3], k1[3], e), rect, lerp(k0[5], k1[5], e), lerp(k0[6], k1[6], e)
        k = keyframes[-1]
        return k[1], k[2], k[3], k[4], k[5], k[6]

    def overlay_envelope(t: float, start: float, end: float, fade=0.40):
        if t < start or t > end:
            return 0.0, 0
        if t < start + fade:
            u = ease_out_cubic((t - start) / fade)
            return u, int(round((1.0 - u) * 24))
        if t > end - fade:
            u = ease_out_cubic((end - t) / fade)
            return u, int(round((1.0 - u) * -14))
        return 1.0, 0

    k_ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    k_erode = np.ones((3, 3), np.uint8)
    gold_glow_col = np.array([[[55.0, 175.0, 212.0]]], dtype=np.float32)
    gold_bright_col = np.array([[[138.0, 217.0, 242.0]]], dtype=np.float32)
    bezel_col = np.array([[[68.0, 148.0, 185.0]]], dtype=np.float32)

    def render_frame(t: float) -> np.ndarray:
        cx_css, cy_css, vw_css, spot_rect, spot_alpha, cmix = sample_camera(t)
        scale_factor = STAGE_W / (vw_css * dpr)
        cx_px = cx_css * dpr + PAD
        cy_px = cy_css * dpr + PAD
        tx = (STAGE_W * 0.5) - cx_px * scale_factor
        ty = (STAGE_H * 0.5) - cy_px * scale_factor
        M = np.float32([[scale_factor, 0.0, tx], [0.0, scale_factor, ty]])

        if cmix >= 0.99:
            warped = cv2.warpAffine(pos_card_pad, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
        elif cmix <= 0.01:
            warped = cv2.warpAffine(pos_upi_pad, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
        else:
            w_u = cv2.warpAffine(pos_upi_pad, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
            w_c = cv2.warpAffine(pos_card_pad, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
            warped = cv2.addWeighted(w_u, 1.0 - cmix, w_c, cmix, 0.0)

        if spot_alpha > 0.01:
            sx = spot_rect[0] * scale_factor + tx
            sy = spot_rect[1] * scale_factor + ty
            sw = spot_rect[2] * scale_factor
            sh = spot_rect[3] * scale_factor

            focus_mask = draw_rounded_rect_mask((STAGE_H, STAGE_W), (sx, sy, sw, sh), 18)
            small_f = cv2.resize(focus_mask, (STAGE_W // 4, STAGE_H // 4), interpolation=cv2.INTER_AREA)
            small_f = cv2.GaussianBlur(small_f.astype(np.float32), (5, 5), 1.5)
            focus_soft = cv2.resize(small_f, (STAGE_W, STAGE_H), interpolation=cv2.INTER_LINEAR) / 255.0

            ring_u8 = cv2.dilate(focus_mask, k_ring, iterations=1) - cv2.erode(focus_mask, k_erode, iterations=1)
            small_r = cv2.resize(ring_u8, (STAGE_W // 4, STAGE_H // 4), interpolation=cv2.INTER_AREA)
            small_r = cv2.GaussianBlur(small_r.astype(np.float32), (7, 7), 2.2)
            ring_soft = cv2.resize(small_r, (STAGE_W, STAGE_H), interpolation=cv2.INTER_LINEAR) / 255.0
            ring_crisp = (cv2.GaussianBlur(ring_u8.astype(np.float32), (3, 3), 0.7) / 255.0)[:, :, None]

            dim_factor = (1.0 - spot_alpha * (1.0 - focus_soft))[:, :, None]
            stroke_strength = min(1.0, spot_alpha / 0.38)
            w_f = warped.astype(np.float32) * dim_factor
            w_f = w_f + gold_glow_col * (ring_soft[:, :, None] * 0.70 * stroke_strength)
            w_f = w_f * (1.0 - ring_crisp * 0.75 * stroke_strength) + gold_bright_col * (ring_crisp * 0.75 * stroke_strength)
            warped = np.clip(w_f, 0, 255).astype(np.uint8)

        # Scene 5 closing blur & fade
        if t >= 28.0:
            close_u = ease_in_out_cubic(min(1.0, (t - 28.0) / 1.0))
            small_w = cv2.resize(warped, (STAGE_W // 4, STAGE_H // 4), interpolation=cv2.INTER_AREA)
            small_w = cv2.GaussianBlur(small_w, (11, 11), 4.0)
            blurred = cv2.resize(small_w, (STAGE_W, STAGE_H), interpolation=cv2.INTER_LINEAR)
            warped = cv2.addWeighted(warped, 1.0 - close_u, blurred, close_u, 0.0)
            warped = np.clip(warped.astype(np.float32) * (1.0 - 0.55 * close_u), 0, 255).astype(np.uint8)

        frame = bg_base.copy()
        stage_alpha = ease_out_cubic(min(1.0, t / 0.55))
        if t >= 28.2:
            stage_alpha *= (1.0 - 0.65 * ease_out_cubic(min(1.0, (t - 28.2) / 0.9)))
        roi = frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W].astype(np.float32)
        m3 = stage_mask * stage_alpha
        frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W] = np.clip(roi * (1.0 - m3) + warped.astype(np.float32) * m3, 0, 255).astype(np.uint8)

        if t < 28.6:
            bezel_alpha = 0.65 * (1.0 - max(0.0, (t - 27.8) / 0.8)) * stage_alpha
            roi_b = frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W].astype(np.float32)
            bm = stage_border_mask * bezel_alpha
            frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W] = np.clip(roi_b * (1.0 - bm) + bezel_col * bm, 0, 255).astype(np.uint8)

        a1, y1 = overlay_envelope(t, 0.0, 4.45)
        ov_s1.blend_onto(frame, a1, y1)
        a2, y2 = overlay_envelope(t, 4.50, 11.10)
        ov_s2.blend_onto(frame, a2, y2)
        a3, y3 = overlay_envelope(t, 11.15, 18.60)
        ov_s3.blend_onto(frame, a3, y3)
        a4, y4 = overlay_envelope(t, 18.65, 27.10)
        ov_s4.blend_onto(frame, a4, y4)

        if t >= 28.2:
            cu = ease_out_cubic(min(1.0, (t - 28.2) / 0.75))
            frame = np.clip(frame.astype(np.float32) * (1.0 - 0.35 * cu), 0, 255).astype(np.uint8)
            ov_s5.blend_onto(frame, cu, int(round((1.0 - cu) * 32)))

        if t < 28.3:
            prog_w = int(round((t / 28.3) * WIDTH))
            cv2.rectangle(frame, (0, 0), (prog_w, 5), (55, 175, 212), -1)

        return frame

    if preview_mode:
        os.makedirs(PREVIEW_DIR, exist_ok=True)
        for sec in [1.8, 6.2, 10.0, 14.2, 20.5, 25.0, 30.2]:
            fr = render_frame(sec)
            p = os.path.join(PREVIEW_DIR, f"pos_frame_{sec:.1f}s.png")
            cv2.imwrite(p, fr)
            print("Saved POS preview:", p)
        return

    out_video_project = os.path.join(OUT_DIR, "IntellieX_Jewellery_CRM_POS_Billing_Reel.mp4")
    out_video_root = os.path.join(ROOT_DIR, "IntellieX_Jewellery_CRM_POS_Billing_Reel.mp4")

    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}", "-pix_fmt", "bgr24", "-r", str(FPS),
        "-i", "-", "-i", AUDIO_PATH,
        "-c:v", "libx264", "-preset", "medium", "-crf", "16",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
        "-shortest", "-movflags", "+faststart",
        out_video_project,
    ]

    print(f"Rendering {TOTAL_FRAMES} frames ({DURATION}s @ {FPS} FPS) -> {out_video_project}")
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for frame_idx in range(TOTAL_FRAMES):
        frame = render_frame(frame_idx / FPS)
        proc.stdin.write(frame.tobytes())
        if frame_idx % 160 == 0:
            print(f"Progress: {frame_idx}/{TOTAL_FRAMES} frames ({int(100 * frame_idx / TOTAL_FRAMES)}%)")
    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg exited with code {ret}")
    shutil.copy2(out_video_project, out_video_root)
    print("SUCCESS! Rendered final POS reel ->", out_video_root)

if __name__ == "__main__":
    main()
