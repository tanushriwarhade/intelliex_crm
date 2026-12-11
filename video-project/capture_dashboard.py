import json
import os
from playwright.sync_api import sync_playwright

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)

SCALE = 3.0
VIEWPORT = {"width": 1440, "height": 1030}

def run():
    with sync_playwright() as p:
        # Use local installed Chrome so no extra browser binary is required
        browser = p.chromium.launch(
            channel="chrome",
            headless=True,
            args=["--disable-gpu-sandbox", "--no-sandbox"],
        )
        context = browser.new_context(
            viewport=VIEWPORT,
            device_scale_factor=SCALE,
        )
        page = context.new_page()

        print("Opening http://localhost:3005 ...")
        page.goto("http://localhost:3005", wait_until="networkidle", timeout=60000)

        # Wait until dashboard data & Recharts SVGs are rendered
        page.wait_for_selector("text=Executive Overview", timeout=30000)
        page.wait_for_selector("text=Daily Revenue Trend", timeout=30000)
        page.wait_for_timeout(2400)  # Let Recharts bar/pie entrance animations finish

        # Hide Next.js floating dev indicator badge in capture session only (Requirement 6: no devtools)
        page.add_style_tag(content="nextjs-portal, #__next-build-watcher, [data-nextjs-toast] { display: none !important; opacity: 0 !important; }")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(300)

        # Collect exact bounding boxes in page coordinates
        boxes = page.evaluate("""() => {
            const getBox = (el) => {
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return {
                    x: r.left + window.scrollX,
                    y: r.top + window.scrollY,
                    width: r.width,
                    height: r.height
                };
            };

            const byText = (txt) => {
                const els = Array.from(document.querySelectorAll('*'));
                return els.find(el => el.childNodes.length === 1 && el.textContent.trim() === txt);
            };

            const findCard = (txt) => {
                let el = byText(txt);
                while (el && !el.className.toString().includes('rounded-xl')) {
                    el = el.parentElement;
                }
                return getBox(el);
            };

            const mainEl = document.querySelector('main');
            const topHeader = document.querySelector('header');
            const sidebar = document.querySelector('aside');

            // Locate the 4 KPI cards inside the 4-col grid
            const todayCard = findCard('Today Sales');
            const monthCard = findCard('Month Revenue');
            const dueCard = findCard('Customer Due');
            const vaultCard = findCard('Vault Valuation');
            const metalStrip = findCard('Gold In Stock');
            const dailyChart = findCard('Daily Revenue Trend');
            const pieChart = findCard('Sales by Metal');
            const fastMoving = findCard('Fast Moving Jewellery');
            const salesLeaders = findCard('Showroom Sales Leaders');
            const execHeader = findCard('Executive Overview');

            return {
                scrollWidth: document.documentElement.scrollWidth,
                scrollHeight: document.documentElement.scrollHeight,
                viewport: { width: window.innerWidth, height: window.innerHeight },
                dpr: window.devicePixelRatio,
                sidebar: getBox(sidebar),
                topHeader: getBox(topHeader),
                main: getBox(mainEl),
                execHeader,
                todayCard,
                monthCard,
                dueCard,
                vaultCard,
                metalStrip,
                dailyChart,
                pieChart,
                fastMoving,
                salesLeaders,
                visibleText: mainEl ? mainEl.innerText : ''
            };
        }""")

        with open(os.path.join(ASSETS_DIR, "layout_boxes.json"), "w", encoding="utf-8") as f:
            json.dump(boxes, f, indent=2)

        # Capture full crisp dashboard
        full_path = os.path.join(ASSETS_DIR, "dash_full.png")
        page.screenshot(path=full_path, full_page=True)
        print("Saved:", full_path)

        # Hover over rightmost bar in Daily Revenue Trend to capture real tooltip
        try:
            bars = page.locator(".recharts-bar-rectangle path")
            count = bars.count()
            if count > 0:
                last_bar = bars.nth(count - 1)
                box = last_bar.bounding_box()
                if box:
                    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                    page.wait_for_timeout(500)
                    bar_hover_path = os.path.join(ASSETS_DIR, "dash_bar_hover.png")
                    page.screenshot(path=bar_hover_path, full_page=True)
                    print("Saved bar hover:", bar_hover_path)
        except Exception as e:
            print("Bar hover skipped:", e)

        # Hover over primary slice in Sales by Metal pie chart
        try:
            slices = page.locator(".recharts-pie-sector path")
            scount = slices.count()
            if scount > 0:
                first_slice = slices.nth(0)
                box = first_slice.bounding_box()
                if box:
                    page.mouse.move(box["x"] + box["width"] * 0.65, box["y"] + box["height"] * 0.35)
                    page.wait_for_timeout(500)
                    pie_hover_path = os.path.join(ASSETS_DIR, "dash_pie_hover.png")
                    page.screenshot(path=pie_hover_path, full_page=True)
                    print("Saved pie hover:", pie_hover_path)
        except Exception as e:
            print("Pie hover skipped:", e)

        browser.close()
        print("Done! Page size:", boxes["scrollWidth"], "x", boxes["scrollHeight"])

if __name__ == "__main__":
    run()
