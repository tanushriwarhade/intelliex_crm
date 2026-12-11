import json
import os
from playwright.sync_api import sync_playwright

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(OUT_DIR, "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)

SCALE = 3.0
VIEWPORT = {"width": 1440, "height": 980}

def run():
    with sync_playwright() as p:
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

        print("Opening http://localhost:3005/pos ...")
        page.goto("http://localhost:3005/pos", wait_until="networkidle", timeout=60000)

        # Wait until products and rates load
        page.wait_for_selector("text=Scanner Ready", timeout=30000)
        page.wait_for_selector("text=Customer Information", timeout=30000)
        page.wait_for_selector("text=Est. Price", timeout=30000)
        page.wait_for_timeout(1200)

        # Hide Next.js floating dev indicator badge in capture session only (no app edits)
        page.add_style_tag(content="nextjs-portal, #__next-build-watcher, [data-nextjs-toast] { display: none !important; opacity: 0 !important; }")
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(200)

        # State 0: Clean initial POS page
        page.screenshot(path=os.path.join(ASSETS_DIR, "pos_state0.png"), full_page=False)
        print("Saved pos_state0.png")

        # Switch to Registered CRM Client & select first customer (strictly client-side React state)
        page.get_by_role("button", name="Walk-in Customer").click()
        page.wait_for_timeout(300)
        select_el = page.locator("select").last
        options = select_el.locator("option").all()
        if len(options) > 1:
            first_val = options[1].get_attribute("value")
            if first_val:
                select_el.select_option(first_val)
                page.wait_for_timeout(300)

        # Click first product card into cart (client-side React state only)
        product_cards = page.locator("div.grid.grid-cols-1.sm\\:grid-cols-2 > div")
        prod_count = product_cards.count()
        print("Found product cards:", prod_count)
        if prod_count >= 1:
            product_cards.nth(0).click()
            page.wait_for_timeout(350)

        page.screenshot(path=os.path.join(ASSETS_DIR, "pos_state1.png"), full_page=False)
        print("Saved pos_state1.png")

        # Add second and third products + Old Gold Exchange value (in-memory UI state only, NO checkout)
        if prod_count >= 2:
            product_cards.nth(1).click()
            page.wait_for_timeout(300)
        if prod_count >= 3:
            product_cards.nth(2).click()
            page.wait_for_timeout(300)

        old_gold_input = page.locator("input[placeholder='₹ 0']")
        if old_gold_input.count() > 0:
            old_gold_input.fill("45000")
            page.wait_for_timeout(200)

        # Click UPI / QR button so input loses focus outline cleanly
        upi_btn = page.get_by_role("button", name="UPI / QR")
        if upi_btn.count() > 0:
            upi_btn.click()
            page.wait_for_timeout(200)
        page.mouse.move(10, 10)
        page.wait_for_timeout(200)

        # Scroll cart list to top so first two detailed item cards are crisp and visible
        page.evaluate("""() => {
            const cartArea = document.querySelectorAll('.overflow-y-auto');
            if (cartArea.length > 1) cartArea[1].scrollTop = 0;
        }""")
        page.wait_for_timeout(300)

        page.screenshot(path=os.path.join(ASSETS_DIR, "pos_state2.png"), full_page=False)
        print("Saved pos_state2.png")

        # Also capture Card POS selected state for payment transition
        card_btn = page.get_by_role("button", name="Card POS")
        if card_btn.count() > 0:
            card_btn.click()
            page.wait_for_timeout(250)
        page.screenshot(path=os.path.join(ASSETS_DIR, "pos_state3_card.png"), full_page=False)
        print("Saved pos_state3_card.png")

        # Collect exact bounding boxes of POS components
        boxes = page.evaluate("""() => {
            const getBox = (el) => {
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return { x: r.left, y: r.top, width: r.width, height: r.height };
            };

            const mainGrid = document.querySelector('main > div.grid');
            const leftCol = mainGrid ? mainGrid.children[0] : null;
            const rightCol = mainGrid ? mainGrid.children[1] : null;

            const searchBar = leftCol ? leftCol.children[0] : null;
            const prodGrid = leftCol ? leftCol.children[1] : null;

            const customerBox = rightCol ? rightCol.children[0] : null;
            const cartBox = rightCol ? rightCol.children[1] : null;
            const summaryBox = rightCol ? rightCol.children[2] : null;

            const firstCartCard = cartBox && cartBox.children[0] ? cartBox.children[0] : null;
            const firstProdCard = prodGrid && prodGrid.children[0] ? prodGrid.children[0] : null;

            return {
                viewport: { width: window.innerWidth, height: window.innerHeight },
                dpr: window.devicePixelRatio,
                mainGrid: getBox(mainGrid),
                leftCol: getBox(leftCol),
                rightCol: getBox(rightCol),
                searchBar: getBox(searchBar),
                prodGrid: getBox(prodGrid),
                firstProdCard: getBox(firstProdCard),
                customerBox: getBox(customerBox),
                cartBox: getBox(cartBox),
                firstCartCard: getBox(firstCartCard),
                summaryBox: getBox(summaryBox),
                visibleText: mainGrid ? mainGrid.innerText : ''
            };
        }""")

        with open(os.path.join(ASSETS_DIR, "pos_boxes.json"), "w", encoding="utf-8") as f:
            json.dump(boxes, f, indent=2)

        browser.close()
        print("POS capture complete!")

if __name__ == "__main__":
    run()
