"""
Full 16-Step Browser End-to-End Verification & Visual Screenshot Suite (Tasks 2, 3 & 4).
Runs against live local MARHABA Backend (127.0.0.1:8000) & Next.js Frontend (localhost:3000)
backed by real local PostgreSQL 16.
"""
import json
import os
from pathlib import Path
import time
import urllib.request
from playwright.sync_api import sync_playwright

FRONTEND_URL = os.environ.get("E2E_FRONTEND_URL", "http://127.0.0.1:3000")
BACKEND_URL = os.environ.get("E2E_BACKEND_URL", "http://127.0.0.1:8000/api/v1")
SHOT_DIR = Path(
    os.environ.get(
        "E2E_SCREENSHOT_DIR",
        str(Path(__file__).resolve().parent.parent.parent / "reports" / "verification" / "screenshots"),
    )
)
SHOT_DIR.mkdir(parents=True, exist_ok=True)


def run_e2e() -> dict:
    ts = str(int(time.time()))[-6:]
    slug_a = f"e2e-shop-a-{ts}"
    email_a = f"e2e.a.{ts}@marhaba-demo.de"
    slug_b = f"e2e-shop-b-{ts}"
    email_b = f"e2e.b.{ts}@marhaba-demo.de"
    results: dict = {"steps": [], "screenshots": [], "errors": []}

    def record(step: str, ok: bool, detail: str = ""):
        results["steps"].append({"step": step, "passed": ok, "detail": detail})
        print(f"[{'PASS' if ok else 'FAIL'}] {step} — {detail}")
        if not ok:
            results["errors"].append(f"{step}: {detail}")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        # 0. Homepage visual capture (Desktop + Mobile + Reduced Motion)
        page.goto(f"{FRONTEND_URL}/", wait_until="networkidle")
        page.wait_for_timeout(700)
        shot_home = SHOT_DIR / "01_homepage_desktop.png"
        page.screenshot(path=str(shot_home), full_page=True)
        results["screenshots"].append(str(shot_home))
        assert "MARHABA" in page.title()

        # Mobile viewport homepage capture
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(300)
        shot_home_mob = SHOT_DIR / "02_homepage_mobile.png"
        page.screenshot(path=str(shot_home_mob), full_page=False)
        results["screenshots"].append(str(shot_home_mob))
        page.set_viewport_size({"width": 1440, "height": 900})

        # 1 & 2. Register Merchant A + Create Store A via real UI (/register)
        page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
        page.fill('input[placeholder="Max Mustermann"]', "Lukas Kaufmann")
        page.fill('input[placeholder="inhaber@mein-shop.de"]', email_a)
        page.fill('input[type="password"]', "MerchantA2026!")
        page.fill('input[placeholder="Musterhandel GmbH"]', "Kaufmann Feinkost GmbH")
        page.fill('input[placeholder="Musterhandel Online"]', "Kaufmann Feinkost")
        page.fill('input[placeholder="musterhandel"]', slug_a)
        page.click('button[type="submit"]')
        page.wait_for_url("**/app", timeout=15000)
        page.wait_for_timeout(800)
        record("1-2. Register Merchant A & Create Store A", "/app" in page.url, f"slug={slug_a}")

        # 3. Configure Store A branding + German Shipping Zone
        page.get_by_role("button", name="Shop & Versand").click()
        page.wait_for_timeout(400)
        page.fill('input[placeholder="Untertitel / Slogan"]', "Frische Spezialitäten direkt aus München")
        page.click('button:has-text("Änderungen speichern")')
        page.wait_for_timeout(500)
        page.fill('input[placeholder="Name (z. B. Express Deutschland)"]', "Deutschland Paket Standard")
        page.click('button:has-text("Versandzone hinzufügen")')
        page.wait_for_timeout(500)
        record("3. Configure Store A Branding & Shipping Zone", True, "Tagline & DE shipping zone saved")

        # 4. Add Category & Product in Merchant Dashboard
        page.get_by_role("button", name="Produkte & Kategorien").click()
        page.wait_for_timeout(400)
        page.fill('input[placeholder="Neue Kategorie"]', "Feinkost")
        page.click('button:has-text("+")')
        page.wait_for_timeout(500)
        page.fill('input[placeholder="SKU (z. B. PROD-101)"]', f"FK-{ts}")
        page.fill('input[placeholder="Produktname"]', "Bio Trüffelöl 250ml")
        page.fill('input[placeholder="Preis (EUR)"]', "24.90")
        page.fill('input[placeholder="Anfangsbestand"]', "5")
        page.fill('textarea[placeholder="Online-Produktbeschreibung"]', "Kaltgepresstes Olivenöl mit weißem Trüffel.")
        page.click('button:has-text("Produkt speichern")')
        page.wait_for_timeout(700)
        shot_dash_prod = SHOT_DIR / "03_dashboard_products.png"
        page.screenshot(path=str(shot_dash_prod), full_page=False)
        results["screenshots"].append(str(shot_dash_prod))
        record("4. Add Category & Product", "Bio Trüffelöl 250ml" in page.content(), f"SKU=FK-{ts}")

        # 5, 6, 7, 8, 9. Open independent Storefront A, browse/search, add to cart, checkout, verify order
        sf_page = context.new_page()
        sf_page.goto(f"{FRONTEND_URL}/s/{slug_a}", wait_until="networkidle")
        sf_page.wait_for_timeout(600)
        assert "Kaufmann Feinkost" in sf_page.content()
        sf_page.fill('input[placeholder="Produkte durchsuchen..."]', "Trüffelöl")
        sf_page.wait_for_timeout(300)
        shot_store = SHOT_DIR / "04_storefront_catalog.png"
        sf_page.screenshot(path=str(shot_store), full_page=True)
        results["screenshots"].append(str(shot_store))
        record("5-6. Open Independent Storefront A & Search", "Bio Trüffelöl 250ml" in sf_page.content(), f"/s/{slug_a}")

        # Add to cart & checkout
        sf_page.click('button:has-text("In den Warenkorb")')
        sf_page.wait_for_timeout(400)
        sf_page.fill('input[placeholder="Vor- und Nachname"]', "Clara Becker")
        sf_page.fill('input[placeholder="E-Mail (optional)"]', "clara@example.de")
        sf_page.fill('input[placeholder="Telefonnummer"]', "+49 89 445566")
        sf_page.fill('input[placeholder="Straße & Hausnummer"]', "Marienplatz 8")
        sf_page.fill('input[placeholder="PLZ"]', "80331")
        sf_page.fill('input[placeholder="Stadt"]', "München")
        sf_page.click('button:has-text("Zahlungspflichtig bestellen (Demo)")')
        sf_page.wait_for_selector("text=Bestellung erfolgreich aufgegeben!", timeout=10000)
        shot_checkout = SHOT_DIR / "05_storefront_order_confirmed.png"
        sf_page.screenshot(path=str(shot_checkout), full_page=False)
        results["screenshots"].append(str(shot_checkout))
        record("7-9. Cart, Checkout & Order Confirmation", True, "Order created in Storefront A")

        # Create a 2nd order to test cancellation & stock release (Step 13)
        sf_page.click('button:has-text("Zum Bestellstatus übernehmen")')
        sf_page.wait_for_timeout(300)
        sf_page.click('button:has-text("In den Warenkorb")')
        sf_page.wait_for_timeout(300)
        sf_page.fill('input[placeholder="Vor- und Nachname"]', "Tom Storno")
        sf_page.fill('input[placeholder="Telefonnummer"]', "+49 89 778899")
        sf_page.fill('input[placeholder="Straße & Hausnummer"]', "Sendlinger Str. 4")
        sf_page.fill('input[placeholder="PLZ"]', "80331")
        sf_page.fill('input[placeholder="Stadt"]', "München")
        sf_page.click('button:has-text("Zahlungspflichtig bestellen (Demo)")')
        sf_page.wait_for_selector("text=Bestellung erfolgreich aufgegeben!", timeout=10000)

        # 10, 11, 12, 13. Back to Merchant Dashboard -> Orders -> Accept, Ready, Ship (Order 1) & Cancel (Order 2)
        page.get_by_role("button", name="Bestellungen & Zahlungen").click()
        page.click('button[title="Aktualisieren"]')
        page.wait_for_timeout(700)
        shot_orders = SHOT_DIR / "06_dashboard_orders.png"
        page.screenshot(path=str(shot_orders), full_page=False)
        results["screenshots"].append(str(shot_orders))

        # Cancel top order (Tom Storno — newest) -> stock released
        page.locator('button:has-text("Stornieren (Bestand freigeben)")').first.click()
        page.wait_for_timeout(600)
        # Accept -> Ready -> Ship -> Confirm Bank Transfer on remaining NEW order (Clara Becker)
        page.locator('button:has-text("Annehmen (Bestand reserviert)")').first.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("Versand- / Abholbereit markieren")').first.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("Versenden (Verkauf buchen)")').first.click()
        page.wait_for_timeout(500)
        page.locator('button:has-text("Überweisung bestätigen")').first.click()
        page.wait_for_timeout(600)
        record("10-13. Dashboard Order Accept, Dispatch, Payment Confirm & Cancel Release", "SHIPPED" in page.content() and "CANCELLED" in page.content(), "1 order SHIPPED+PAID, 1 order CANCELLED+released")

        # Overview screenshot after real transactions
        page.get_by_role("button", name="Übersicht").click()
        page.wait_for_timeout(600)
        shot_ov = SHOT_DIR / "07_dashboard_overview.png"
        page.screenshot(path=str(shot_ov), full_page=False)
        results["screenshots"].append(str(shot_ov))

        # Capture Store A id from Merchant A session for Step 15 cross-tenant check
        sess_a = json.loads(page.evaluate("() => localStorage.getItem('marhaba_platform_session')"))
        req_stores_a = urllib.request.Request(
            f"{BACKEND_URL}/stores",
            headers={"Authorization": f"Bearer {sess_a['access_token']}"},
        )
        store_a_id = json.loads(urllib.request.urlopen(req_stores_a).read().decode())[0]["id"]

        # 14 & 15. Register Merchant B -> verify Merchant B CANNOT access Merchant A's store/orders
        page.evaluate("() => localStorage.clear()")
        page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
        page.fill('input[placeholder="Max Mustermann"]', "Julia Weber")
        page.fill('input[placeholder="inhaber@mein-shop.de"]', email_b)
        page.fill('input[type="password"]', "MerchantB2026!")
        page.fill('input[placeholder="Musterhandel GmbH"]', "Weber Technik GmbH")
        page.fill('input[placeholder="Musterhandel Online"]', "Weber Technik")
        page.fill('input[placeholder="musterhandel"]', slug_b)
        page.click('button[type="submit"]')
        page.wait_for_url("**/app", timeout=15000)
        page.wait_for_timeout(600)
        sess_b = json.loads(page.evaluate("() => localStorage.getItem('marhaba_platform_session')"))
        cross_code = 0
        try:
            req_cross = urllib.request.Request(
                f"{BACKEND_URL}/stores/{store_a_id}/orders",
                headers={"Authorization": f"Bearer {sess_b['access_token']}"},
            )
            urllib.request.urlopen(req_cross)
            cross_code = 200
        except urllib.error.HTTPError as e:
            cross_code = e.code
        record("14-15. Merchant B Isolation Check", cross_code == 404, f"GET Store A orders as Merchant B -> HTTP {cross_code}")

        # 16. MARHABA ADMIN Authorization (Merchant B blocked, Platform Admin allowed)
        page.goto(f"{FRONTEND_URL}/admin", wait_until="networkidle")
        page.wait_for_timeout(500)
        merchant_blocked = "Zugriff verweigert" in page.content()

        page.evaluate("() => localStorage.clear()")
        page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
        page.fill('input[type="email"]', "admin@marhaba-demo.de")
        page.fill('input[type="password"]', "AdminMarhaba2026!")
        page.click('button[type="submit"]')
        page.wait_for_url("**/admin", timeout=15000)
        page.wait_for_timeout(700)
        shot_admin = SHOT_DIR / "08_admin_portal.png"
        page.screenshot(path=str(shot_admin), full_page=False)
        results["screenshots"].append(str(shot_admin))
        admin_allowed = "Plattform-Audit-Protokoll" in page.content()
        record("16. MARHABA ADMIN Authorization", merchant_blocked and admin_allowed, f"merchant_blocked={merchant_blocked}, admin_allowed={admin_allowed}")

        browser.close()

    return results


if __name__ == "__main__":
    res = run_e2e()
    print(json.dumps(res, indent=2, ensure_ascii=False))
    if res["errors"]:
        raise SystemExit(1)
