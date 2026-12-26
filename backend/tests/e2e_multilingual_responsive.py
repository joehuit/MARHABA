"""MARHABA PLATFORM — Multilingual (DE/EN/FR/AR + RTL) & 7-Viewport Responsive E2E Test.

Verifies:
1. Language switching across de, en, fr, ar via the language selector.
2. Locale persistence after browser refresh and across route navigation.
3. Direct localized URL access (?lang=fr, ?lang=ar).
4. Arabic RTL document direction (dir="rtl", lang="ar").
5. Zero horizontal overflow across all 7 required viewports:
   360x800, 390x844, 430x932, 768x1024, 1024x768, 1366x768, 1920x1080
   on Homepage, Storefront, Merchant Dashboard, and MARHABA ADMIN.
6. Mobile navigation menus, mobile storefront checkout (390x844), mobile dashboard, and mobile admin.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from playwright.sync_api import Page, sync_playwright

FRONTEND_URL = os.environ.get("MARHABA_FRONTEND_URL", "http://localhost:3000")
SHOT_DIR = Path(__file__).resolve().parents[2] / "reports" / "verification" / "screenshots"
SHOT_DIR.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    (360, 800),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1366, 768),
    (1920, 1080),
]

EXPECTED_HOME_HERO = {
    "de": "Ihr Kassensystem im Laden.",
    "en": "Run Your Physical Store",
    "fr": "Pilotez votre magasin physique",
    "ar": "أدِر متجرك على أرض الواقع",
}


def assert_no_horizontal_overflow(page: Page, label: str) -> dict:
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, dir: document.documentElement.dir, lang: document.documentElement.lang })"
    )
    if metrics["scrollWidth"] > metrics["clientWidth"] + 1:
        raise AssertionError(
            f"Horizontal overflow on {label}: scrollWidth={metrics['scrollWidth']} > clientWidth={metrics['clientWidth']}"
        )
    return metrics


def select_language(page: Page, code: str) -> None:
    sel = page.locator('[data-testid="language-selector"]:visible').first
    sel.select_option(code)
    page.wait_for_timeout(150)


def main() -> None:
    report: dict = {"languages": {}, "viewports": [], "mobile_flows": {}}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        # ------------------------------------------------------------------
        # 1. Language switching across DE, EN, FR, AR + RTL + persistence
        # ------------------------------------------------------------------
        page.goto(FRONTEND_URL, wait_until="networkidle")
        assert page.evaluate("() => document.documentElement.lang") == "de"
        assert page.evaluate("() => document.documentElement.dir") == "ltr"

        # Verify all images on the commercial homepage load cleanly (no broken images)
        img_check = page.evaluate(
            "() => Array.from(document.querySelectorAll('img')).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}))"
        )
        broken_imgs = [x for x in img_check if not x["ok"]]
        assert not broken_imgs, f"Broken images on homepage: {broken_imgs}"
        report["homepage_images_verified"] = len(img_check)

        for code, expected_text in EXPECTED_HOME_HERO.items():
            select_language(page, code)
            body = page.inner_text("body")
            assert expected_text in body, f"Expected '{expected_text}' for locale '{code}'"
            doc_dir = page.evaluate("() => document.documentElement.dir")
            doc_lang = page.evaluate("() => document.documentElement.lang")
            assert doc_lang == code, f"Expected lang={code}, got {doc_lang}"
            assert doc_dir == ("rtl" if code == "ar" else "ltr"), f"Wrong dir '{doc_dir}' for '{code}'"
            report["languages"][code] = {"lang": doc_lang, "dir": doc_dir, "hero_verified": True}

        # Capture Arabic RTL desktop screenshot
        page.wait_for_timeout(300)
        page.screenshot(path=str(SHOT_DIR / "09_homepage_ar_rtl_desktop.png"), full_page=False)

        # 2. Persistence after refresh (currently 'ar')
        page.reload(wait_until="networkidle")
        assert page.evaluate("() => document.documentElement.lang") == "ar"
        assert page.evaluate("() => document.documentElement.dir") == "rtl"
        assert EXPECTED_HOME_HERO["ar"] in page.inner_text("body")

        # 3. Navigation while retaining selected language ('ar')
        page.goto(f"{FRONTEND_URL}/platform", wait_until="networkidle")
        assert page.evaluate("() => document.documentElement.lang") == "ar"
        assert page.evaluate("() => document.documentElement.dir") == "rtl"
        assert "منظومة تجارية معيارية" in page.inner_text("body")

        # 4. Direct localized URL access (?lang=fr)
        page.goto(f"{FRONTEND_URL}/?lang=fr", wait_until="networkidle")
        assert page.evaluate("() => document.documentElement.lang") == "fr"
        assert page.evaluate("() => document.documentElement.dir") == "ltr"
        assert EXPECTED_HOME_HERO["fr"] in page.inner_text("body")

        # Reset back to German for standard viewport checks, plus Arabic RTL checks
        select_language(page, "de")

        # ------------------------------------------------------------------
        # 5. 7-Viewport overflow audit on Homepage (DE + AR RTL) & Storefront
        # ------------------------------------------------------------------
        for w, h in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": h})

            # Homepage DE
            page.goto(f"{FRONTEND_URL}/?lang=de", wait_until="networkidle")
            m_de = assert_no_horizontal_overflow(page, f"Homepage DE {w}x{h}")

            # Homepage AR RTL
            page.goto(f"{FRONTEND_URL}/?lang=ar", wait_until="networkidle")
            m_ar = assert_no_horizontal_overflow(page, f"Homepage AR RTL {w}x{h}")
            assert m_ar["dir"] == "rtl"

            if w == 390:
                page.wait_for_timeout(200)
                page.screenshot(path=str(SHOT_DIR / "10_homepage_ar_rtl_mobile.png"), full_page=False)

            # Storefront (EN)
            page.goto(f"{FRONTEND_URL}/s/berliner-kaffee?lang=en", wait_until="networkidle")
            assert "Add to cart" in page.inner_text("body")
            m_store = assert_no_horizontal_overflow(page, f"Storefront EN {w}x{h}")

            if w == 390:
                page.wait_for_timeout(200)
                page.screenshot(path=str(SHOT_DIR / "11_storefront_mobile_390.png"), full_page=False)

            report["viewports"].append(
                {
                    "viewport": f"{w}x{h}",
                    "home_de_ok": m_de["scrollWidth"] <= m_de["clientWidth"] + 1,
                    "home_ar_rtl_ok": m_ar["scrollWidth"] <= m_ar["clientWidth"] + 1,
                    "storefront_en_ok": m_store["scrollWidth"] <= m_store["clientWidth"] + 1,
                }
            )

        # ------------------------------------------------------------------
        # 6. Mobile Website Menu + Mobile Storefront Checkout (390x844)
        # ------------------------------------------------------------------
        page.set_viewport_size({"width": 390, "height": 844})
        page.goto(f"{FRONTEND_URL}/?lang=en", wait_until="networkidle")
        page.get_by_test_id("mobile-menu-toggle").click()
        page.wait_for_timeout(150)
        assert "Merchant Login" in page.inner_text("body")
        report["mobile_flows"]["public_mobile_menu"] = True

        # Storefront mobile checkout in French
        page.goto(f"{FRONTEND_URL}/s/berliner-kaffee?lang=fr", wait_until="networkidle")
        assert "Ajouter au panier" in page.inner_text("body")
        page.get_by_role("button", name="Ajouter au panier").first.click()
        page.wait_for_timeout(200)
        assert_no_horizontal_overflow(page, "Storefront Cart Drawer FR 390x844")
        page.get_by_placeholder("Nom et prénom").fill("Marie Mobile")
        page.get_by_placeholder("E-mail (facultatif)").fill("marie.mobile@example.de")
        page.get_by_placeholder("Téléphone").fill("+49 30 777777")
        page.get_by_placeholder("Rue et numéro").fill("Torstr. 55")
        page.get_by_placeholder("Code postal").fill("10119")
        page.get_by_placeholder("Ville").fill("Berlin")
        page.get_by_role("button", name="Valider la commande (Démo)").click()
        page.wait_for_selector("text=Commande enregistrée avec succès", timeout=10000)
        report["mobile_flows"]["storefront_mobile_checkout_fr"] = True

        # ------------------------------------------------------------------
        # 7. Merchant Dashboard Multilingual + Mobile Drawer + 7-Viewport Check
        # ------------------------------------------------------------------
        page.goto(f"{FRONTEND_URL}/login?lang=en", wait_until="networkidle")
        page.locator('input[type="email"]').fill("merchant@marhaba-demo.de")
        page.locator('input[type="password"]').fill("MerchantMarhaba2026!")
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_url("**/app", timeout=10000)
        page.wait_for_selector("text=Merchant Dashboard", timeout=10000)

        # Mobile dashboard drawer & tabs at 390x844
        page.set_viewport_size({"width": 390, "height": 844})
        assert_no_horizontal_overflow(page, "Dashboard EN 390x844")
        page.screenshot(path=str(SHOT_DIR / "12_dashboard_mobile_390.png"), full_page=False)

        page.get_by_test_id("dashboard-mobile-menu").click()
        page.wait_for_timeout(150)
        page.get_by_role("button", name="Products & Categories").click()
        page.wait_for_timeout(200)
        assert_no_horizontal_overflow(page, "Dashboard Products Mobile 390x844")

        # Switch Dashboard to Arabic RTL on mobile & verify zero overflow
        select_language(page, "ar")
        assert page.evaluate("() => document.documentElement.dir") == "rtl"
        page.wait_for_selector("text=لوحة تحكم التاجر", timeout=15000)
        assert_no_horizontal_overflow(page, "Dashboard AR RTL 390x844")
        report["mobile_flows"]["dashboard_mobile_drawer_and_ar_rtl"] = True

        # Check all 7 viewports on Dashboard
        for w, h in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": h})
            assert_no_horizontal_overflow(page, f"Dashboard {w}x{h}")

        # ------------------------------------------------------------------
        # 8. MARHABA ADMIN Multilingual + 7-Viewport Check
        # ------------------------------------------------------------------
        page.set_viewport_size({"width": 390, "height": 844})
        page.goto(f"{FRONTEND_URL}/login?lang=en", wait_until="networkidle")
        page.locator('input[type="email"]').fill("admin@marhaba-demo.de")
        page.locator('input[type="password"]').fill("AdminMarhaba2026!")
        page.get_by_role("button", name="Sign in").click()
        page.wait_for_url("**/admin", timeout=10000)
        page.wait_for_selector("text=Platform Audit Log", timeout=10000)
        assert_no_horizontal_overflow(page, "Admin EN 390x844")
        page.screenshot(path=str(SHOT_DIR / "13_admin_mobile_390.png"), full_page=False)

        select_language(page, "ar")
        assert page.evaluate("() => document.documentElement.dir") == "rtl"
        page.wait_for_selector("text=سجل تدقيق المنصة", timeout=15000)
        assert_no_horizontal_overflow(page, "Admin AR RTL 390x844")
        report["mobile_flows"]["admin_mobile_and_ar_rtl"] = True

        for w, h in VIEWPORTS:
            page.set_viewport_size({"width": w, "height": h})
            assert_no_horizontal_overflow(page, f"Admin {w}x{h}")

        browser.close()

    print(json.dumps(report, indent=2, ensure_ascii=False))
    print("\nALL MULTILINGUAL & 7-VIEWPORT RESPONSIVE E2E CHECKS PASSED!")


if __name__ == "__main__":
    main()
