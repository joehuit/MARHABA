"""
Deterministic Local Demo Seed Script for MARHABA PLATFORM (Germany Wave 1 — EUR).
Clearly separated from production data. Safe to re-run (idempotent).
"""
from decimal import Decimal
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import SessionLocal, apply_rls_context
from app.core.security import hash_password
from app.models import (
    InventorySnapshot,
    Merchant,
    MerchantMember,
    Product,
    ProductCategory,
    ShippingZone,
    Store,
    SubscriptionPlan,
    User,
)


def seed_demo_data() -> None:
    db = SessionLocal()
    try:
        apply_rls_context(db, is_platform_admin=True)

        # 1. Platform Owner Admin (Local Dev Demo Only)
        admin = db.query(User).filter(User.email == "admin@marhaba-demo.de").first()
        if not admin:
            admin = User(
                email="admin@marhaba-demo.de",
                password_hash=hash_password("AdminMarhaba2026!"),
                full_name="MARHABA Plattform-Admin",
                preferred_language="de",
                is_active=True,
                is_email_verified=True,
                is_platform_admin=True,
            )
            db.add(admin)

        # 2. Subscription Plans Foundation (EUR)
        plans = [
            ("POS_LICENSE", "MARHABA POS Lizenz", "Lokales Windows-Kassensystem (Offline Ed25519)", Decimal("0.00"), 1000, 0, 1, 512),
            ("STORE_STARTER", "MARHABA Store Starter", "Eigener Online-Shop unter *.marhaba.com", Decimal("29.00"), 500, 500, 1, 1024),
            ("STORE_BUSINESS", "MARHABA Store Business", "Erweiterter Online-Shop & Inventar-Schutz", Decimal("69.00"), 5000, 5000, 1, 5120),
            ("POS_STORE_BUNDLE", "MARHABA POS + Store Bundle", "Integriertes Kassensystem & Online-Shop", Decimal("79.00"), 5000, 5000, 1, 5120),
        ]
        for code, name, desc, price, mp, mo, md, ms in plans:
            if not db.query(SubscriptionPlan).filter(SubscriptionPlan.code == code).first():
                db.add(
                    SubscriptionPlan(
                        code=code,
                        name=name,
                        description=desc,
                        monthly_price_eur=price,
                        max_products=mp,
                        max_monthly_orders=mo,
                        max_pos_devices=md,
                        max_storage_mb=ms,
                    )
                )

        # 3. Demo Merchant 1: Berliner Kaffeerösterei (berliner-kaffee.localhost:3000)
        demo_merchants = [
            {
                "email": "merchant@marhaba-demo.de",
                "password": "MerchantMarhaba2026!",
                "full_name": "Stefan Richter",
                "legal_name": "Berliner Kaffeerösterei GmbH",
                "display_name": "Berliner Kaffeerösterei",
                "slug": "berliner-kaffee",
                "tagline": "Spezialitätenkaffee & Zubehör — Direkt aus Berlin-Mitte",
                "primary_color": "#1E3A5F",
                "accent_color": "#0EA5E9",
                "categories": [
                    ("Spezialitätenkaffee", "spezialitaetenkaffee"),
                    ("Espresso-Zubehör", "espresso-zubehoer"),
                ],
                "products": [
                    ("BK-ESP-01", "Berlin Espresso Roast 1kg", "Aromatische dunkle Röstung aus 100% Arabica-Bohnen.", "24.90", "7.00", "REDUCED", "spezialitaetenkaffee", "35.000"),
                    ("BK-FIL-02", "Äthiopien Yirgacheffe Filter 500g", "Florale Noten von Jasmin und Bergamotte, schonend geröstet.", "16.50", "7.00", "REDUCED", "spezialitaetenkaffee", "22.000"),
                    ("BK-TMP-03", "Präzisions-Tamper Edelstahl 58mm", "Massiver Edelstahl-Tamper mit ergonomischem Walnussholzgriff.", "49.90", "19.00", "STANDARD", "espresso-zubehoer", "14.000"),
                    ("BK-KTL-04", "Pour-Over Schwanenhalskessel 1L", "Mattschwarzer Edelstahlkessel für präzises Aufgießen.", "64.00", "19.00", "STANDARD", "espresso-zubehoer", "9.000"),
                ],
            },
            {
                "email": "nordic@marhaba-demo.de",
                "password": "MerchantMarhaba2026!",
                "full_name": "Klara Lindner",
                "legal_name": "Nordlicht Wohnkultur GmbH",
                "display_name": "Nordlicht Wohnkultur",
                "slug": "nordlicht-home",
                "tagline": "Zeitloses Design für Wohn- und Arbeitsräume",
                "primary_color": "#0F172A",
                "accent_color": "#14B8A6",
                "categories": [("Tischleuchten", "tischleuchten"), ("Keramik", "keramik")],
                "products": [
                    ("NL-LMP-01", "Minimalistische LED-Tischleuchte", "Warmweißes dimmbares Licht in gebürstetem Aluminium.", "129.00", "19.00", "STANDARD", "tischleuchten", "12.000"),
                    ("NL-KER-02", "Handgefertigte Steinzeug-Vase", "Matte Glasur in Sandweiß, Kleinserie.", "38.50", "19.00", "STANDARD", "keramik", "18.000"),
                ],
            },
        ]

        for dm in demo_merchants:
            user = db.query(User).filter(User.email == dm["email"]).first()
            if user:
                continue
            user = User(
                email=dm["email"],
                password_hash=hash_password(dm["password"]),
                full_name=dm["full_name"],
                preferred_language="de",
                is_active=True,
                is_email_verified=True,
            )
            db.add(user)
            db.flush()

            merchant = Merchant(
                legal_name=dm["legal_name"],
                display_name=dm["display_name"],
                country_code="DE",
                currency_code="EUR",
                default_locale="de-DE",
                timezone="Europe/Berlin",
                tax_mode="STANDARD",
                status="ACTIVE",
            )
            db.add(merchant)
            db.flush()

            db.add(MerchantMember(merchant_id=merchant.id, user_id=user.id, role="owner", is_active=True))

            store = Store(
                merchant_id=merchant.id,
                slug=dm["slug"],
                subdomain=f"{dm['slug']}.marhaba.com",
                display_name=dm["display_name"],
                tagline=dm["tagline"],
                country_code="DE",
                currency_code="EUR",
                default_language="de",
                default_locale="de-DE",
                timezone="Europe/Berlin",
                pricing_mode="BRUTTO",
                tax_mode="STANDARD",
                primary_color=dm["primary_color"],
                accent_color=dm["accent_color"],
                contact_email=dm["email"],
                contact_phone="+49 30 5550199",
                contact_address="Musterstraße 12, 10115 Berlin, Deutschland",
                policies_json={
                    "impressum": "Demo-Platzhalter — Rechtliche Prüfung vor kommerzieller Nutzung erforderlich.",
                    "datenschutz": "Demo-Platzhalter — DSGVO-Prüfung vor kommerzieller Nutzung erforderlich.",
                    "widerruf": "Demo-Platzhalter — Widerrufsbelehrung vor kommerzieller Nutzung erforderlich.",
                },
                status="ACTIVE",
                is_public=True,
            )
            db.add(store)
            db.flush()

            # Default German manual shipping zones
            db.add(
                ShippingZone(
                    merchant_id=merchant.id,
                    store_id=store.id,
                    name="Deutschland Standardversand",
                    country_code="DE",
                    price_amount=Decimal("4.90"),
                    free_over_amount=Decimal("60.00"),
                    estimated_days="2-3 Werktage",
                    is_pickup=False,
                )
            )
            db.add(
                ShippingZone(
                    merchant_id=merchant.id,
                    store_id=store.id,
                    name="Abholung im Geschäft",
                    country_code="DE",
                    price_amount=Decimal("0.00"),
                    estimated_days="Bereit in 2 Stunden",
                    is_pickup=True,
                )
            )

            cat_map = {}
            for idx, (cname, cslug) in enumerate(dm["categories"]):
                cat = ProductCategory(
                    merchant_id=merchant.id,
                    store_id=store.id,
                    name=cname,
                    slug=cslug,
                    sort_order=idx + 1,
                )
                db.add(cat)
                db.flush()
                cat_map[cslug] = cat.id

            for sku, title, desc, price, vat, tclass, cslug, stock in dm["products"]:
                prod = Product(
                    merchant_id=merchant.id,
                    store_id=store.id,
                    category_id=cat_map.get(cslug),
                    sku=sku,
                    pos_name=title,
                    online_title=title,
                    slug=sku.lower(),
                    online_description=desc,
                    price_amount=Decimal(price),
                    currency_code="EUR",
                    tax_rate=Decimal(vat),
                    tax_class=tclass,
                    is_active_pos=True,
                    is_published_online=True,
                )
                db.add(prod)
                db.flush()
                db.add(
                    InventorySnapshot(
                        merchant_id=merchant.id,
                        store_id=store.id,
                        product_id=prod.id,
                        physical_stock=Decimal(stock),
                        reserved_online_stock=Decimal("0.000"),
                        safety_stock=Decimal("2.000"),
                    )
                )

        db.commit()
        print("MARHABA local demo seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
