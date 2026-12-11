import json
import math
import os
import shutil
import subprocess
import sys
import cv2
import numpy as np
import imageio_ffmpeg

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(OUT_DIR)
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
OVERLAYS_DIR = os.path.join(ASSETS_DIR, "overlays")
PREVIEW_DIR = os.path.join(ASSETS_DIR, "preview_frames")
AUDIO_PATH = os.path.join(OUT_DIR, "audio", "master_audio.m4a")

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

WIDTH = 1080
HEIGHT = 1920
FPS = 30
DURATION = 31.0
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
    """Stores non-zero alpha bounding chunks of a 1080x1920 overlay for 15x faster blending."""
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
        # Split into contiguous vertical bands (e.g., top headline block + bottom pill)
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
    with open(os.path.join(ASSETS_DIR, "layout_boxes.json"), "r", encoding="utf-8") as f:
        boxes = json.load(f)

    dpr = float(boxes["dpr"])
    dash_full = cv2.imread(os.path.join(ASSETS_DIR, "dash_full.png"))
    dash_bar = cv2.imread(os.path.join(ASSETS_DIR, "dash_bar_hover.png"))
    if dash_full is None or dash_bar is None:
        raise FileNotFoundError("Missing captured dashboard PNGs")

    PAD = 180
    src_h, src_w = dash_full.shape[:2]
    dash_full_padded = cv2.copyMakeBorder(dash_full, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(250, 248, 247))
    dash_bar_padded = cv2.copyMakeBorder(dash_bar, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(250, 248, 247))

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
    rect_kpis_left = combine_boxes(boxes["todayCard"], boxes["monthCard"], 8.0)
    rect_kpis_right = combine_boxes(boxes["dueCard"], boxes["vaultCard"], 8.0)
    rect_metal = to_px_box(boxes["metalStrip"], 8.0)
    rect_daily = to_px_box(boxes["dailyChart"], 8.0)
    rect_pie = to_px_box(boxes["pieChart"], 8.0)
    rect_fast = to_px_box(boxes["fastMoving"], 8.0)
    rect_leaders = to_px_box(boxes["salesLeaders"], 8.0)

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

    keyframes = [
        # Scene 1: Opening wide command center reveal (0.0 -> 3.0s)
        (0.00, 720.0, 515.0, 1480.0, rect_full, 0.00, 0.0),
        (2.85, 720.0, 495.0, 1390.0, rect_full, 0.00, 0.0),
        # Scene 2: KPIs & Bullion Vault (3.0 -> 10.4s)
        (3.85, 560.0, 215.0, 660.0, rect_kpis_left, 0.44, 0.0),
        (5.40, 565.0, 215.0, 645.0, rect_kpis_left, 0.44, 0.0),
        (6.45, 1135.0, 215.0, 650.0, rect_kpis_right, 0.44, 0.0),
        (7.70, 1135.0, 215.0, 640.0, rect_kpis_right, 0.44, 0.0),
        (8.60, 580.0, 322.0, 740.0, rect_metal, 0.42, 0.0),
        (10.25, 1100.0, 322.0, 740.0, rect_metal, 0.42, 0.0),
        # Scene 3: Daily Revenue Trend & Sales by Metal (10.4 -> 18.0s)
        (11.35, 655.0, 526.0, 810.0, rect_daily, 0.44, 0.0),
        (12.20, 655.0, 526.0, 785.0, rect_daily, 0.44, 1.0),
        (14.00, 665.0, 526.0, 785.0, rect_daily, 0.44, 1.0),
        (15.05, 1232.0, 528.0, 455.0, rect_pie, 0.45, 0.0),
        (17.75, 1232.0, 528.0, 440.0, rect_pie, 0.45, 0.0),
        # Scene 4: Fast Moving Jewellery & Sales Leaders + Atelier (18.0 -> 25.0s)
        (18.85, 560.0, 775.0, 635.0, rect_fast, 0.44, 0.0),
        (21.10, 560.0, 795.0, 620.0, rect_fast, 0.44, 0.0),
        (22.10, 1136.0, 775.0, 635.0, rect_leaders, 0.44, 0.0),
        (24.75, 1136.0, 800.0, 620.0, rect_leaders, 0.44, 0.0),
        # Scene 5: Smooth Zoom Out & Luxury Brand Closing (25.0 -> 31.0s)
        (26.40, 720.0, 515.0, 1460.0, rect_full, 0.00, 0.0),
        (31.00, 720.0, 515.0, 1500.0, rect_full, 0.00, 0.0),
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
        cx_css, cy_css, vw_css, spot_rect, spot_alpha, hmix = sample_camera(t)
        scale_factor = STAGE_W / (vw_css * dpr)
        cx_px = cx_css * dpr + PAD
        cy_px = cy_css * dpr + PAD
        tx = (STAGE_W * 0.5) - cx_px * scale_factor
        ty = (STAGE_H * 0.5) - cy_px * scale_factor
        M = np.float32([[scale_factor, 0.0, tx], [0.0, scale_factor, ty]])

        warped = cv2.warpAffine(dash_full_padded, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
        if hmix > 0.01:
            warped_bar = cv2.warpAffine(dash_bar_padded, M, (STAGE_W, STAGE_H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(250, 248, 247))
            warped = cv2.addWeighted(warped, 1.0 - hmix, warped_bar, hmix, 0.0)

        if spot_alpha > 0.01:
            sx = spot_rect[0] * scale_factor + tx
            sy = spot_rect[1] * scale_factor + ty
            sw = spot_rect[2] * scale_factor
            sh = spot_rect[3] * scale_factor

            focus_mask = draw_rounded_rect_mask((STAGE_H, STAGE_W), (sx, sy, sw, sh), 18)
            # Fast downsampled Gaussian blur (16x faster, identical smooth glow)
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

        if t >= 26.2:
            close_u = ease_in_out_cubic(min(1.0, (t - 26.2) / 1.1))
            small_w = cv2.resize(warped, (STAGE_W // 4, STAGE_H // 4), interpolation=cv2.INTER_AREA)
            small_w = cv2.GaussianBlur(small_w, (11, 11), 4.0)
            blurred = cv2.resize(small_w, (STAGE_W, STAGE_H), interpolation=cv2.INTER_LINEAR)
            warped = cv2.addWeighted(warped, 1.0 - close_u, blurred, close_u, 0.0)
            warped = np.clip(warped.astype(np.float32) * (1.0 - 0.55 * close_u), 0, 255).astype(np.uint8)

        frame = bg_base.copy()
        stage_alpha = ease_out_cubic(min(1.0, t / 0.55))
        if t >= 26.4:
            stage_alpha *= (1.0 - 0.65 * ease_out_cubic(min(1.0, (t - 26.4) / 0.9)))
        roi = frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W].astype(np.float32)
        m3 = stage_mask * stage_alpha
        frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W] = np.clip(roi * (1.0 - m3) + warped.astype(np.float32) * m3, 0, 255).astype(np.uint8)

        if t < 26.8:
            bezel_alpha = 0.65 * (1.0 - max(0.0, (t - 26.0) / 0.8)) * stage_alpha
            roi_b = frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W].astype(np.float32)
            bm = stage_border_mask * bezel_alpha
            frame[STAGE_Y:STAGE_Y + STAGE_H, STAGE_X:STAGE_X + STAGE_W] = np.clip(roi_b * (1.0 - bm) + bezel_col * bm, 0, 255).astype(np.uint8)

        a1, y1 = overlay_envelope(t, 0.0, 3.0)
        ov_s1.blend_onto(frame, a1, y1)
        a2, y2 = overlay_envelope(t, 3.05, 10.35)
        ov_s2.blend_onto(frame, a2, y2)
        a3, y3 = overlay_envelope(t, 10.40, 17.95)
        ov_s3.blend_onto(frame, a3, y3)
        a4, y4 = overlay_envelope(t, 18.00, 25.00)
        ov_s4.blend_onto(frame, a4, y4)

        if t >= 26.4:
            cu = ease_out_cubic(min(1.0, (t - 26.4) / 0.75))
            frame = np.clip(frame.astype(np.float32) * (1.0 - 0.35 * cu), 0, 255).astype(np.uint8)
            ov_s5.blend_onto(frame, cu, int(round((1.0 - cu) * 32)))

        if t < 26.5:
            prog_w = int(round((t / 26.5) * WIDTH))
            cv2.rectangle(frame, (0, 0), (prog_w, 5), (55, 175, 212), -1)

        return frame

    if preview_mode:
        os.makedirs(PREVIEW_DIR, exist_ok=True)
        for sec in [1.5, 4.5, 9.2, 13.0, 16.5, 23.2, 29.0]:
            fr = render_frame(sec)
            p = os.path.join(PREVIEW_DIR, f"frame_{sec:.1f}s.png")
            cv2.imwrite(p, fr)
            print("Saved preview:", p)
        return

    out_video_project = os.path.join(OUT_DIR, "IntellieX_Jewellery_CRM_Dashboard_Reel.mp4")
    out_video_root = os.path.join(ROOT_DIR, "IntellieX_Jewellery_CRM_Dashboard_Reel.mp4")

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
        if frame_idx % 150 == 0:
            print(f"Progress: {frame_idx}/{TOTAL_FRAMES} frames ({int(100 * frame_idx / TOTAL_FRAMES)}%)")
    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg exited with code {ret}")
    shutil.copy2(out_video_project, out_video_root)
    print("SUCCESS! Rendered final reel ->", out_video_root)

if __name__ == "__main__":
    main()
