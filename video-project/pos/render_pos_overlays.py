import base64
import os
import shutil
from playwright.sync_api import sync_playwright

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
OVERLAYS_DIR = os.path.join(ASSETS_DIR, "overlays")
os.makedirs(OVERLAYS_DIR, exist_ok=True)

# Copy the transparent RGBA PNG logo into POS assets for standalone project completeness
SRC_LOGO_PNG = os.path.join(os.path.dirname(OUT_DIR), "assets", "intelliex-logo-white-transparent.png")
POS_LOGO_PNG = os.path.join(ASSETS_DIR, "intelliex-logo-transparent.png")
shutil.copy2(SRC_LOGO_PNG, POS_LOGO_PNG)

with open(POS_LOGO_PNG, "rb") as f:
    LOGO_B64 = base64.b64encode(f.read()).decode("ascii")

BASE_CSS = """
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 1080px;
  height: 1920px;
  background: transparent !important;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
"""

def scene_html(eyebrow, title, subtitle, pill_footer):
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>{BASE_CSS}
.stage {{
  width: 1080px;
  height: 1920px;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 132px 68px 150px 68px;
}}
.top-block {{
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}}
.eyebrow {{
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 22px;
  border-radius: 999px;
  background: rgba(212, 175, 55, 0.14);
  border: 1px solid rgba(242, 217, 138, 0.38);
  color: #F2D98A;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin-bottom: 24px;
  backdrop-filter: blur(12px);
}}
.dot {{
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #F2D98A;
  box-shadow: 0 0 12px #D4AF37;
}}
.headline {{
  color: #FFFFFF;
  font-size: 56px;
  font-weight: 800;
  line-height: 1.14;
  letter-spacing: -0.025em;
  max-width: 940px;
  text-shadow: 0 8px 32px rgba(0, 0, 0, 0.55);
  margin-bottom: 18px;
}}
.subtitle {{
  color: #B4BAC6;
  font-size: 27px;
  font-weight: 500;
  line-height: 1.38;
  max-width: 840px;
}}
.bottom-block {{
  display: flex;
  justify-content: center;
}}
.footer-pill {{
  display: inline-flex;
  align-items: center;
  gap: 14px;
  padding: 14px 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #D4D8E0;
  font-size: 21px;
  font-weight: 600;
  letter-spacing: 0.04em;
}}
.accent-bar {{
  width: 28px;
  height: 3px;
  border-radius: 2px;
  background: linear-gradient(90deg, #D4AF37, #F2D98A);
}}
</style></head>
<body>
  <div class="stage">
    <div class="top-block">
      <div class="eyebrow"><span class="dot"></span>{eyebrow}</div>
      <div class="headline">{title}</div>
      <div class="subtitle">{subtitle}</div>
    </div>
    <div class="bottom-block">
      <div class="footer-pill">
        <span class="accent-bar"></span>
        <span>{pill_footer}</span>
      </div>
    </div>
  </div>
</body>
</html>"""

def closing_html():
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>{BASE_CSS}
.wrap {{
  width: 1080px;
  height: 1920px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 80px;
}}
.card {{
  width: 860px;
  padding: 76px 64px;
  border-radius: 40px;
  background: rgba(15, 18, 25, 0.90);
  border: 1.5px solid rgba(212, 175, 55, 0.45);
  box-shadow: 0 40px 100px rgba(0, 0, 0, 0.72), 0 0 80px rgba(212, 175, 55, 0.14);
  display: flex;
  flex-direction: column;
  align-items: center;
}}
.logo-box {{
  background: transparent;
  padding: 6px 12px;
  margin-bottom: 42px;
}}
.logo-box img {{
  height: 108px;
  width: auto;
  display: block;
}}
.product-badge {{
  font-size: 28px;
  font-weight: 800;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  background: linear-gradient(135deg, #D4AF37 0%, #F2D98A 55%, #D4AF37 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 22px;
}}
.tagline {{
  font-size: 56px;
  font-weight: 800;
  color: #FFFFFF;
  letter-spacing: -0.025em;
  line-height: 1.15;
  margin-bottom: 20px;
}}
.sub {{
  font-size: 25px;
  font-weight: 500;
  color: #A1A9B8;
  margin-bottom: 44px;
}}
.divider {{
  width: 120px;
  height: 3px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, #D4AF37, #F2D98A, #D4AF37, transparent);
  margin-bottom: 36px;
}}
.url-pill {{
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 18px 40px;
  border-radius: 999px;
  background: linear-gradient(135deg, #B8860B 0%, #D4AF37 100%);
  color: #FFFFFF;
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 12px 30px rgba(184, 134, 11, 0.38);
}}
.company {{
  margin-top: 28px;
  font-size: 20px;
  font-weight: 600;
  color: #7D8596;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}}
</style></head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="logo-box">
        <img src="data:image/png;base64,{LOGO_B64}" alt="IntellieX Software" />
      </div>
      <div class="product-badge">Jewellery CRM | POS Billing</div>
      <div class="tagline">Billing Made Smarter.</div>
      <div class="sub">Built for Modern Jewellery Businesses.</div>
      <div class="divider"></div>
      <div class="url-pill">www.intelliexsoftware.com</div>
      <div class="company">IntellieX Softwares</div>
    </div>
  </div>
</body>
</html>"""

def run():
    scenes = [
        (
            "overlay_s1.png",
            scene_html(
                "IntellieX Jewellery CRM • POS",
                "Introducing Smart<br/>Jewellery Billing",
                "Faster billing. Smarter business operations.",
                "Live Bullion Sync • High-Speed POS Counter",
            ),
        ),
        (
            "overlay_s2.png",
            scene_html(
                "01 • Catalog &amp; CRM Client",
                "Your Entire Billing<br/>Process. Simplified.",
                "Scan barcodes, select jewellery, and attach registered CRM clients.",
                "SKU &amp; Barcode Search • Loyalty Points",
            ),
        ),
        (
            "overlay_s3.png",
            scene_html(
                "02 • Weights, HUID &amp; Rates",
                "Precision in<br/>Every Calculation",
                "Manage jewellery pricing and billing details with clarity.",
                "Gross &amp; Net Weight • Live Rate/g • Making/g",
            ),
        ),
        (
            "overlay_s4.png",
            scene_html(
                "03 • Tax, Exchange &amp; Payment",
                "From Billing to<br/>Payment. Seamlessly.",
                "3% GST, old gold exchange, multi-mode payments &amp; invoicing.",
                "UPI / QR • Card POS • Cash • NEFT/RTGS",
            ),
        ),
        ("overlay_s5_closing.png", closing_html()),
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome",
            headless=True,
            args=["--disable-gpu-sandbox", "--no-sandbox"],
        )
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        for fname, html in scenes:
            page.set_content(html, wait_until="networkidle")
            page.wait_for_timeout(400)
            out_path = os.path.join(OVERLAYS_DIR, fname)
            page.screenshot(path=out_path, omit_background=True)
            print("Rendered POS overlay:", out_path)
        browser.close()

if __name__ == "__main__":
    run()
