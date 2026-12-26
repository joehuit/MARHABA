import type { Locale } from "./types";

export interface HardwarePackage {
  id: string;
  badge: string;
  name: string;
  tagline: string;
  image: string;
  featured?: boolean;
  components: string[];
  idealFor: string;
  ctaLabel: string;
  quoteParam: string;
}

export interface SectorItem {
  id: string;
  title: string;
  desc: string;
  image: string;
}

export interface MarketingCopy {
  hero: {
    eyebrow: string;
    slogan: string;
    title: string;
    subtitle: string;
    ctaPos: string;
    ctaHardware: string;
    ctaStore: string;
    ctaDemo: string;
    heroImageAlt: string;
    floatingBadgeTop: string;
    floatingBadgeMain: string;
    floatingBadgeSub: string;
    pillars: { title: string; sub: string }[];
  };
  posSection: {
    badge: string;
    title: string;
    subtitle: string;
    tabOverview: string;
    tabQuickPos: string;
    captionOverview: string;
    captionQuickPos: string;
    zoomHint: string;
    verifiedLabel: string;
    workflowTitle: string;
    workflowSteps: { step: string; title: string; desc: string }[];
    featuresTitle: string;
    features: { title: string; desc: string }[];
    ctaDemo: string;
    ctaDetails: string;
  };
  hardwareSection: {
    badge: string;
    title: string;
    subtitle: string;
    plugPlayTitle: string;
    plugPlayDesc: string;
    disclaimer: string;
    includedLabel: string;
    idealForLabel: string;
    packages: HardwarePackage[];
  };
  storeSection: {
    badge: string;
    slogan: string;
    title: string;
    subtitle: string;
    imageAlt: string;
    highlights: { title: string; desc: string }[];
    statusLiveTitle: string;
    statusLiveItems: string[];
    statusRoadmapTitle: string;
    statusRoadmapItems: string[];
    ctaDemoStore: string;
    ctaStartStore: string;
    ctaSales: string;
  };
  sectorsSection: {
    badge: string;
    title: string;
    subtitle: string;
    note: string;
    items: SectorItem[];
  };
  howItWorks: {
    badge: string;
    title: string;
    subtitle: string;
    steps: { num: string; title: string; desc: string }[];
  };
  finalCta: {
    badge: string;
    title: string;
    subtitle: string;
    btnDemo: string;
    btnPosSetup: string;
    btnOnlineStore: string;
    btnSales: string;
  };
  inquiryForm: {
    topicLabel: string;
    topics: { value: string; label: string }[];
    packageLabel: string;
    packagePlaceholder: string;
    businessLabel: string;
    businessPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    refPrefix: string;
    submitting: string;
    errorFallback: string;
    liveSavedNote: string;
  };
}

export const MARKETING_COPY: Record<Locale, MarketingCopy> = {
  de: {
    hero: {
      eyebrow: "MARHABA Handelsökosystem · Software · POS-Hardware · Online-Shop · Cloud",
      slogan: "Everything Your Business Needs. One Complete System.",
      title: "Ihr Kassensystem im Laden. Ihr kompletter Online-Shop im Web.",
      subtitle:
        "MARHABA vereint das offline-stabile Windows-Kassensystem MARHABA POS, schlüsselfertige POS-Hardware-Pakete, Ihren eigenen Marken-Online-Shop und die sichere MARHABA Cloud in einer durchgängigen Handelslösung.",
      ctaPos: "MARHABA POS entdecken",
      ctaHardware: "Komplette POS-Systeme",
      ctaStore: "Eigenen Online-Shop starten",
      ctaDemo: "Demo anfragen",
      heroImageAlt: "Komplette MARHABA POS Kassenstation mit Touchscreen, Barcodescanner, Bondrucker und Kassenschublade im modernen Supermarkt",
      floatingBadgeTop: "MARHABA POS v2.0.0",
      floatingBadgeMain: "100% Offline-fähig · Windows",
      floatingBadgeSub: "SQLite WAL · 80mm/58mm/A4 · 4 Sprachen",
      pillars: [
        { title: "MARHABA POS", sub: "Windows-Kasse & Warenwirtschaft" },
        { title: "POS-Hardware", sub: "Vorkonfigurierte Komplettsets" },
        { title: "MARHABA STORE", sub: "Eigener Online-Shop pro Händler" },
        { title: "MARHABA CLOUD", sub: "Dashboard, Aufträge & RLS-Sicherheit" },
      ],
    },
    posSection: {
      badge: "MARHABA POS v2.0.0 — Das Herzstück im Laden",
      title: "Professionelle Kasse & Warenwirtschaft für den täglichen Betrieb",
      subtitle:
        "Entwickelt für Geschwindigkeit an der Kasse und absolute Ausfallsicherheit: MARHABA POS läuft lokal unter Windows, speichert jede Transaktion in einer geschützten SQLite-Datenbank (WAL) und arbeitet auch ohne Internetverbindung uneingeschränkt weiter.",
      tabOverview: "Tagesübersicht (Echte Ansicht)",
      tabQuickPos: "Schnellkasse F1 (Echte Ansicht)",
      captionOverview: "Echter Screenshot aus MARHABA POS v2.0.0 — Tagesübersicht mit Umsatz, Lagerwarnungen, Kassenbuch, Kunden & Gewinn-Privatsphäre-Schutz.",
      captionQuickPos: "Echter Screenshot aus MARHABA POS v2.0.0 — Schnellkasse (F1) mit Barcodescan, geparkten Belegen (F6), Rabatt (F8) und flexiblen Zahlungsarten.",
      zoomHint: "Vollbild-Ansicht öffnen",
      verifiedLabel: "Original-Oberfläche · MARHABA POS v2.0.0",
      workflowTitle: "So läuft der tägliche Verkauf mit MARHABA POS",
      workflowSteps: [
        { step: "01", title: "Barcode scannen oder suchen", desc: "Artikel per Handscanner oder F2-Schnellsuche in Millisekunden erfassen." },
        { step: "02", title: "Warenkorb & Rabatte", desc: "Mengen anpassen, Rabatt (F8) gewähren oder Beleg bei Bedarf parken (F6)." },
        { step: "03", title: "Bezahlung abschließen", desc: "Bar, Karte, Offener Posten oder Teilzahlung mit direkter Rückgeldberechnung (F4)." },
        { step: "04", title: "Rechnung drucken", desc: "Sauberer Belegdruck auf 80mm / 58mm Thermodrucker oder A4 mit MwSt-Ausweis." },
        { step: "05", title: "Bestand & Kassenbuch", desc: "Automatische Bestandsbuchung, Mindestbestands-Warnungen und Tagesauswertung." },
      ],
      featuresTitle: "Verifizierte Funktionen in MARHABA POS v2.0.0",
      features: [
        { title: "100% Offline-Betrieb", desc: "Lokale SQLite-Datenbank (WAL-Modus) mit verschlüsselter Ed25519-Offline-Lizenzierung — kein Verkaufsstopp bei Internetausfall." },
        { title: "Schnellkasse (F1) & Kasse (POS)", desc: "Touchscreen- und Tastaturoptimiert (F1/F2/F4/F6/F8), geparkte Belege, Laufkunden und Kundenkonto-Verkäufe." },
        { title: "Artikel, Lager & Einkauf", desc: "Artikelkatalog mit Barcodes, Einkaufspreisen, Lieferantenrechnungen, Bestandsbewegungen und Engpass-Warnungen." },
        { title: "Kunden, Lieferanten & Offene Posten", desc: "Forderungen, Verbindlichkeiten, Teilzahlungen und vollständige Zahlungshistorie pro Geschäftspartner." },
        { title: "Kassenbuch, Berichte & Gewinn-Schutz", desc: "Tagesübersicht, Umsatz- & Liquiditätsberichte sowie diskretes Ausblenden der Gewinnmargen an der Kasse." },
        { title: "4 Sprachen, Backups & LAN-Mobilansicht", desc: "Deutsch, Englisch, Französisch & Arabisch (RTL), Ein-Klick-Backups (.mpbak) sowie lokaler LAN-Zugriff (/mobile)." },
      ],
      ctaDemo: "POS-Demo anfragen",
      ctaDetails: "Technische POS-Details",
    },
    hardwareSection: {
      badge: "Komplette POS-Hardware-Lösungen · Plug & Play",
      title: "Fertig zusammengestellte Kassenstationen — auspacken, anschließen, loslegen",
      subtitle:
        "Sparen Sie sich die mühsame Suche nach kompatiblen Druckern, Scannern und Kassenschubladen. Wir bieten aufeinander abgestimmte Hardware-Konfigurationen, auf denen MARHABA POS bereits vorinstalliert und vorkonfiguriert ist.",
      plugPlayTitle: "Das Plug-&-Play-Prinzip — transparent erklärt",
      plugPlayDesc:
        "Sie erhalten Ihre Kassenstation mit vorinstalliertem MARHABA POS und abgestimmten Peripheriegeräten. Nach dem Anschließen von Strom, Peripherie und Netzwerk führen Sie nur noch die kurze Ersteinrichtung (Firmendaten, Steuersätze, erste Artikel) durch — auf Wunsch mit unserer Einrichtungshilfe.",
      disclaimer:
        "Hinweis: Die folgenden Pakete sind vorgeschlagene Handelskonfigurationen. Komponenten, Preise und Verfügbarkeit werden je nach Bedarf und aktuellem Angebot individuell abgestimmt.",
      includedLabel: "Enthaltene Komponenten",
      idealForLabel: "Ideal für",
      packages: [
        {
          id: "essential",
          badge: "Package A",
          name: "Essential POS",
          tagline: "Kompakte, zuverlässige Kassenlösung für den schnellen Einstieg.",
          image: "/images/hardware-essential-pos.jpg",
          components: [
            "Touchscreen-POS-Terminal (Windows)",
            "Ergonomischer 2D-Barcodescanner",
            "80mm Thermobondrucker",
            "Robuste Stahl-Kassenschublade",
            "MARHABA POS vorinstalliert & vorkonfiguriert",
          ],
          idealFor: "Boutiquen, Parfümerien, Kioske, Fachgeschäfte & kleine Einzelhändler",
          ctaLabel: "Angebot anfragen",
          quoteParam: "Package A - Essential POS",
        },
        {
          id: "professional",
          badge: "Package B · Empfohlen",
          name: "Professional POS",
          tagline: "Leistungsstarke Doppelbildschirm-Station für hohen Kundenverkehr.",
          image: "/images/hardware-pro-pos.jpg",
          featured: true,
          components: [
            "Professionelles Touchscreen-POS-Terminal",
            "Kundendisplay (bei entsprechender Konfiguration)",
            "Tisch- / Omnidirektionaler Barcodescanner",
            "Hochgeschwindigkeits-Bondrucker",
            "Kassenschublade & vollständiges Kabel-/Zubehörset",
            "MARHABA POS vorinstalliert & einsatzbereit eingerichtet",
          ],
          idealFor: "Supermärkte, Elektronik- & Mobilfunkläden, Modegeschäfte mit hoher Frequenz",
          ctaLabel: "Angebot anfragen",
          quoteParam: "Package B - Professional POS",
        },
        {
          id: "complete",
          badge: "Package C",
          name: "Complete Retail Setup",
          tagline: "Schlüsselfertige Komplett-Kassenstation inklusive Einrichtung & Einführung.",
          image: "/images/hardware-complete-retail.jpg",
          components: [
            "Komplette All-in-One POS-Arbeitsstation mit Touchscreen",
            "Barcodescanner, Thermobondrucker & Kassenschublade",
            "Ladenwaage oder weiteres kompatibles Zubehör nach Bedarf",
            "MARHABA POS installiert & auf Ihr Sortiment vorbereitet",
            "Persönliche Ersteinrichtung & Kurzeinweisung für Ihr Team",
          ],
          idealFor: "Supermärkte, Lebensmittelhandel, Feinkost & wachsende Mehrabteilungs-Betriebe",
          ctaLabel: "Beratung & Angebot anfragen",
          quoteParam: "Package C - Complete Retail Setup",
        },
      ],
    },
    storeSection: {
      badge: "MARHABA STORE — Ihr eigener Online-Shop",
      slogan: "Your Store. Your Brand. Your Online Business.",
      title: "Kein fremder Marktplatz. Ihr eigener professioneller Online-Shop.",
      subtitle:
        "Mit MARHABA erhalten Sie nicht nur eine einfache Artikelliste, sondern eine eigenständige E-Commerce-Präsenz unter Ihrer Marke — mit Produktkategorien, Warenkorb, mobilem Checkout, Bestellverfolgung und Händler-Dashboard über MARHABA CLOUD.",
      imageAlt: "Unabhängiger MARHABA Online-Shop auf Laptop und Smartphone mit Produktkatalog und Warenkorb",
      highlights: [
        { title: "Eigene Marke & Design", desc: "Eigenes Logo, eigene Markenfarben, Slogan, Shop-Einstellungen und strikte Mandantenisolation." },
        { title: "Komplettes Einkaufserlebnis", desc: "Startseite, Kategoriefilter, Produktsuche, Detailansichten, Warenkorb, Kasse und Bestellstatus-Tracking." },
        { title: "Mobile-First optimiert", desc: "Schnell, übersichtlich und bequem per Daumen bedienbar auf jedem Smartphone." },
        { title: "Zentrale Verwaltung im Dashboard", desc: "Produkte, Preise, MwSt (19%/7%/0%), Bestellungen und Zahlungsbuch bequem online steuern." },
      ],
      statusLiveTitle: "Bereits heute live verfügbar",
      statusLiveItems: [
        "Eigenständiger Online-Shop pro Händler mit individuellem Branding",
        "Händler-Dashboard für Produkte, Kategorien, Bestellungen & Versandzonen",
        "Warenkorb, Checkout (Nachnahme & Überweisung) und Bestellverfolgung",
        "Mandantenisolierte MARHABA Cloud mit PostgreSQL Row-Level Security (RLS)",
      ],
      statusRoadmapTitle: "In Entwicklung (Phase 4 — transparent ausgewiesen)",
      statusRoadmapItems: [
        "Automatische Echtzeit-Zwei-Wege-Synchronisation zwischen Desktop-POS und Online-Shop",
        "Eigene Wunschdomains mit automatischem Custom-TLS",
        "Direkte Online-Zahlungsanbieter- & Paketdienst-APIs",
      ],
      ctaDemoStore: "Live Demo-Shop ansehen",
      ctaStartStore: "Online-Shop starten",
      ctaSales: "Vertrieb kontaktieren",
    },
    sectorsSection: {
      badge: "Branchenlösungen",
      title: "Flexibel einsetzbar für den modernen Einzelhandel",
      subtitle:
        "Ob schneller Barcodescan im Supermarkt, übersichtliche Kataloge in der Parfümerie oder individueller Kundenservice im Fachhandel — MARHABA passt sich Ihrem Geschäftsmodell an.",
      note: "Die dargestellten Branchen zeigen typische Einsatzszenarien der vorhandenen Kassen-, Lager- und Online-Shop-Funktionen.",
      items: [
        { id: "supermarket", title: "Supermärkte & Lebensmittel", desc: "Schnelle Artikelerfassung per Barcode, geparkte Belege, Mindestbestands-Warnungen und übersichtliche Tagesabschlüsse.", image: "/images/sector-supermarket.jpg" },
        { id: "perfume", title: "Parfümerie & Kosmetik", desc: "Elegante Produktpräsentation im eigenen Online-Shop kombiniert mit gepflegtem Katalog und Kundenhistorie an der Kasse.", image: "/images/sector-perfume.jpg" },
        { id: "electronics", title: "Elektronik & Mobilfunk", desc: "Klare SKU- und Barcode-Verwaltung, Lieferanten- und Einkaufsübersicht sowie integrierte Kunden- und Belegverwaltung.", image: "/images/sector-electronics.jpg" },
        { id: "fashion", title: "Mode & Bekleidung", desc: "Schneller Verkauf auf der Fläche, Rabattfunktionen (F8) und ein eigener Online-Shop im Design Ihrer Marke.", image: "/images/sector-fashion.jpg" },
        { id: "general", title: "Allgemeiner Einzelhandel", desc: "Vollständige Kontrolle über Kasse, Einkauf, Lagerbestand, offene Posten und Kassenbuch an einem Ort.", image: "/images/sector-general-retail.jpg" },
        { id: "specialty", title: "Fach- & Spezialgeschäfte", desc: "Ideal für Kaffeeröstereien, Feinkost, Geschenkartikel und Concept Stores — vor Ort und online.", image: "/images/sector-specialty.jpg" },
      ],
    },
    howItWorks: {
      badge: "In 5 klaren Schritten",
      title: "So einfach starten Sie mit MARHABA",
      subtitle: "Kein kompliziertes IT-Projekt — eine klare, geführte Reise von der Auswahl bis zum laufenden Betrieb.",
      steps: [
        { num: "01", title: "Passende Lösung wählen", desc: "Entscheiden Sie sich für MARHABA POS Software, ein komplettes POS-Hardware-Paket, Ihren Online-Shop oder das Gesamtpaket." },
        { num: "02", title: "POS-System startklar machen", desc: "Auf Ihrem bestehenden Windows-PC installieren oder eine vorinstallierte POS-Kassenstation anschließen und einrichten." },
        { num: "03", title: "Produkte & Shop einrichten", desc: "Kategorien, Artikel, Preise, deutsche MwSt-Sätze (19%/7%/0%) und Ihr Shop-Design anlegen." },
        { num: "04", title: "Online-Shop aktivieren", desc: "Veröffentlichen Sie Ihren eigenen Marken-Online-Shop und nehmen Sie Online-Bestellungen über MARHABA CLOUD entgegen." },
        { num: "05", title: "Geschäft zentral steuern", desc: "Behalten Sie tägliche Verkäufe, Bestände, Kunden und Online-Bestellungen jederzeit im Blick." },
      ],
    },
    finalCta: {
      badge: "Bereit für den nächsten Schritt?",
      title: "Ein System für Ihren Laden — und Ihr Wachstum im Internet.",
      subtitle: "Fordern Sie eine unverbindliche Demo an, lassen Sie sich ein POS-Hardware-Angebot erstellen oder testen Sie die Plattform direkt.",
      btnDemo: "Demo anfragen",
      btnPosSetup: "POS-Setup anfragen",
      btnOnlineStore: "Online-Shop anfragen",
      btnSales: "Vertrieb kontaktieren",
    },
    inquiryForm: {
      topicLabel: "Wofür interessieren Sie sich?",
      topics: [
        { value: "demo", label: "Live-Demo anfragen (MARHABA POS & Plattform)" },
        { value: "pos-setup", label: "Komplettes POS-Hardware-Setup anfragen" },
        { value: "online-store", label: "Eigenen Online-Shop (MARHABA STORE) starten" },
        { value: "sales", label: "Allgemeine Vertriebsanfrage / Beratung" },
      ],
      packageLabel: "Gewünschtes Paket (optional)",
      packagePlaceholder: "z. B. Package B - Professional POS",
      businessLabel: "Geschäft / Firmenname",
      businessPlaceholder: "z. B. Muster Supermarkt GmbH",
      phoneLabel: "Telefonnummer (optional)",
      phonePlaceholder: "+49 ...",
      refPrefix: "Anfragenummer",
      submitting: "Anfrage wird übermittelt...",
      errorFallback: "Die Anfrage konnte nicht übermittelt werden. Bitte versuchen Sie es erneut.",
      liveSavedNote: "Ihre Anfrage wird direkt über die MARHABA Cloud API gespeichert und im Administrationsbereich protokolliert.",
    },
  },

  en: {
    hero: {
      eyebrow: "MARHABA Commerce Ecosystem · Software · POS Hardware · Online Store · Cloud",
      slogan: "Everything Your Business Needs. One Complete System.",
      title: "Run Your Physical Store and Your Online Store From One Complete System.",
      subtitle:
        "MARHABA unites offline-first Windows point-of-sale software (MARHABA POS), turnkey POS hardware bundles, your own independent branded online store, and MARHABA CLOUD into one unified retail platform.",
      ctaPos: "Discover MARHABA POS",
      ctaHardware: "Explore Complete POS Systems",
      ctaStore: "Get Your Online Store",
      ctaDemo: "Request a Demo",
      heroImageAlt: "Complete MARHABA POS retail checkout station with touchscreen terminal, barcode scanner, thermal receipt printer, and cash drawer in a modern supermarket",
      floatingBadgeTop: "MARHABA POS v2.0.0",
      floatingBadgeMain: "100% Offline-Ready · Windows",
      floatingBadgeSub: "SQLite WAL · 80mm/58mm/A4 · 4 Languages",
      pillars: [
        { title: "MARHABA POS", sub: "Windows POS & Retail Management" },
        { title: "POS Hardware", sub: "Pre-configured Turnkey Bundles" },
        { title: "MARHABA STORE", sub: "Independent Store Per Merchant" },
        { title: "MARHABA CLOUD", sub: "Dashboard, Orders & RLS Security" },
      ],
    },
    posSection: {
      badge: "MARHABA POS v2.0.0 — The In-Store Engine",
      title: "Fast, Reliable Windows POS Built for Real Daily Retail",
      subtitle:
        "Engineered for checkout speed and zero downtime: MARHABA POS runs locally on Windows with a protected SQLite WAL database, keeping your cash register, inventory, and invoicing running smoothly even when the internet drops.",
      tabOverview: "Daily Overview (Real App)",
      tabQuickPos: "Quick POS F1 (Real App)",
      captionOverview: "Authentic screenshot from MARHABA POS v2.0.0 — Daily overview with revenue, stock alerts, cash book, customers, and one-click profit privacy toggle.",
      captionQuickPos: "Authentic screenshot from MARHABA POS v2.0.0 — Quick POS (F1) with barcode scanning, parked receipts (F6), discounts (F8), and flexible payment modes.",
      zoomHint: "Open full-size view",
      verifiedLabel: "Authentic UI · MARHABA POS v2.0.0",
      workflowTitle: "Your Daily Checkout Workflow With MARHABA POS",
      workflowSteps: [
        { step: "01", title: "Scan Barcode or Search", desc: "Capture items instantly via barcode scanner or F2 quick search." },
        { step: "02", title: "Cart, Discounts & Park", desc: "Adjust quantities, apply discounts (F8), or park a customer receipt (F6)." },
        { step: "03", title: "Complete Payment", desc: "Accept cash, card, open balance, or split payment with instant change calculation (F4)." },
        { step: "04", title: "Print Invoice", desc: "Print clean 80mm / 58mm thermal receipts or A4 invoices with VAT breakdown." },
        { step: "05", title: "Inventory & Cash Book", desc: "Automatic stock movements, low-stock alerts, cash book, and daily reports." },
      ],
      featuresTitle: "Verified Capabilities in MARHABA POS v2.0.0",
      features: [
        { title: "100% Offline Reliability", desc: "Local SQLite WAL database with offline Ed25519 licensing ensures uninterrupted in-store sales regardless of connectivity." },
        { title: "Quick POS (F1) & Full Counter", desc: "Touchscreen and keyboard-shortcut workflow (F1/F2/F4/F6/F8), parked receipts, walk-in sales, and customer accounts." },
        { title: "Catalog, Inventory & Purchasing", desc: "Product catalog with SKUs & barcodes, supplier purchases, immutable stock ledger, and shortage alerts." },
        { title: "Customers, Suppliers & Balances", desc: "Track receivables, payables, partial payments, and complete account histories." },
        { title: "Cash Book, Reports & Profit Privacy", desc: "Daily sales summaries, cash drawer ledger, analytics, and instant profit masking at the counter." },
        { title: "4 Languages, Backups & LAN Mobile", desc: "German, English, French & Arabic (RTL), live backups (.mpbak), and local LAN mobile view (/mobile)." },
      ],
      ctaDemo: "Request a POS Demo",
      ctaDetails: "View POS Architecture",
    },
    hardwareSection: {
      badge: "Complete POS Hardware Solutions · Plug & Play",
      title: "Turnkey Retail Hardware — Ready for Your Counter",
      subtitle:
        "Skip the hassle of sourcing compatible screens, scanners, printers, and cash drawers separately. Choose a matched POS hardware package pre-loaded with MARHABA POS.",
      plugPlayTitle: "The Plug & Play Advantage — Clearly Explained",
      plugPlayDesc:
        "Receive a matched POS station with MARHABA POS pre-installed and peripherals configured for compatibility. Connect power, peripherals, and network, then complete a short guided store setup (company info, tax rates, initial catalog) — with optional onboarding assistance.",
      disclaimer:
        "Note: Hardware bundles shown below are proposed commercial configurations. Exact components, pricing, and regional availability are tailored per quote.",
      includedLabel: "Included Components",
      idealForLabel: "Ideal For",
      packages: [
        {
          id: "essential",
          badge: "Package A",
          name: "Essential POS",
          tagline: "Compact, dependable checkout workstation for everyday retail.",
          image: "/images/hardware-essential-pos.jpg",
          components: [
            "Windows Touchscreen POS Terminal",
            "Ergonomic 2D Barcode Scanner",
            "80mm Thermal Receipt Printer",
            "Heavy-Duty Steel Cash Drawer",
            "MARHABA POS Pre-Installed & Configured",
          ],
          idealFor: "Boutiques, perfume & cosmetics shops, kiosks, and specialty stores",
          ctaLabel: "Request a Quote",
          quoteParam: "Package A - Essential POS",
        },
        {
          id: "professional",
          badge: "Package B · Recommended",
          name: "Professional POS",
          tagline: "High-speed dual-screen station built for busy retail counters.",
          image: "/images/hardware-pro-pos.jpg",
          featured: true,
          components: [
            "Professional Touchscreen POS Terminal",
            "Customer-Facing Display (when selected in bundle)",
            "Desktop Omnidirectional Barcode Scanner",
            "High-Speed Thermal Receipt Printer",
            "Cash Drawer & Complete Cable / Accessory Kit",
            "MARHABA POS Pre-Installed & Ready for Setup",
          ],
          idealFor: "Supermarkets, electronics & mobile shops, high-traffic fashion retail",
          ctaLabel: "Request a Quote",
          quoteParam: "Package B - Professional POS",
        },
        {
          id: "complete",
          badge: "Package C",
          name: "Complete Retail Setup",
          tagline: "Full supermarket-grade POS station with onboarding & initial training.",
          image: "/images/hardware-complete-retail.jpg",
          components: [
            "Complete All-in-One Touchscreen POS Workstation",
            "Barcode Scanner, Thermal Printer & Cash Drawer",
            "Retail Scale or Additional Compatible Peripherals as Needed",
            "MARHABA POS Installed & Prepared for Your Store",
            "Guided System Setup & Initial Staff Onboarding",
          ],
          idealFor: "Supermarkets, grocery stores, delicatessens & multi-aisle retail operations",
          ctaLabel: "Contact Sales",
          quoteParam: "Package C - Complete Retail Setup",
        },
      ],
    },
    storeSection: {
      badge: "MARHABA STORE — Your Independent E-Commerce Channel",
      slogan: "Your Store. Your Brand. Your Online Business.",
      title: "Not a Shared Marketplace. Your Own Branded Online Store.",
      subtitle:
        "Every merchant receives a standalone online store with their own brand identity, catalog, shopping cart, checkout, and order tracking — managed cleanly through MARHABA CLOUD and the Merchant Dashboard.",
      imageAlt: "Independent MARHABA online store displayed on a modern laptop and smartphone with product catalog and shopping cart",
      highlights: [
        { title: "Your Brand Identity", desc: "Custom logo, brand colors, tagline, shipping zones, and strict tenant isolation." },
        { title: "Complete Shopping Flow", desc: "Store homepage, category browsing, search, product details, cart, checkout, and order tracking." },
        { title: "Mobile-First Experience", desc: "Designed for fast browsing and effortless checkout on every smartphone." },
        { title: "Unified Cloud Management", desc: "Manage products, German VAT rates (19%/7%/0%), orders, and payment ledger from one dashboard." },
      ],
      statusLiveTitle: "Available & Working Today",
      statusLiveItems: [
        "Independent branded online storefront per merchant",
        "Merchant Dashboard for products, categories, orders & shipping zones",
        "Shopping cart, Wave 1 checkout (COD & Bank Transfer) & order tracking",
        "Tenant-isolated MARHABA CLOUD backed by PostgreSQL Row-Level Security (RLS)",
      ],
      statusRoadmapTitle: "In Development (Phase 4 — Clearly Distinguished)",
      statusRoadmapItems: [
        "Automated two-way real-time sync between desktop MARHABA POS and MARHABA STORE",
        "Custom domain provisioning with automated TLS certificates",
        "Direct online payment gateway & shipping carrier API integrations",
      ],
      ctaDemoStore: "Explore Live Demo Store",
      ctaStartStore: "Get Your Online Store",
      ctaSales: "Contact Sales",
    },
    sectorsSection: {
      badge: "Built for Retail Sectors",
      title: "One Flexible Ecosystem Across Diverse Retail Businesses",
      subtitle:
        "From rapid barcode checkouts in grocery stores to curated digital storefronts for boutiques, MARHABA adapts cleanly to how you sell.",
      note: "Sector showcases illustrate practical retail use cases supported by MARHABA's core POS, inventory, and online store capabilities.",
      items: [
        { id: "supermarket", title: "Supermarkets & Grocery Stores", desc: "Rapid barcode scanning, parked receipts, low-stock alerts, cash book tracking, and high-volume checkout speed.", image: "/images/sector-supermarket.jpg" },
        { id: "perfume", title: "Perfume & Cosmetics Shops", desc: "Pair an elevated, brand-first online store with refined catalog management and customer history in-store.", image: "/images/sector-perfume.jpg" },
        { id: "electronics", title: "Electronics & Mobile Stores", desc: "Structured SKU & barcode tracking, supplier purchasing records, customer balances, and clean invoicing.", image: "/images/sector-electronics.jpg" },
        { id: "fashion", title: "Fashion & Clothing", desc: "Smooth counter checkout, flexible discounting (F8), and an independent mobile-ready online storefront.", image: "/images/sector-fashion.jpg" },
        { id: "general", title: "General Retail", desc: "Complete visibility over daily sales, stock movements, suppliers, expenses, and cash drawer balances.", image: "/images/sector-general-retail.jpg" },
        { id: "specialty", title: "Specialty Shops", desc: "Ideal for coffee roasteries, delicatessens, gift shops, and concept stores selling both locally and online.", image: "/images/sector-specialty.jpg" },
      ],
    },
    howItWorks: {
      badge: "How It Works",
      title: "Five Clear Steps From Setup to Daily Growth",
      subtitle: "Built to be straightforward for every store owner — no technical background required.",
      steps: [
        { num: "01", title: "Choose Your MARHABA Solution", desc: "Select MARHABA POS software, a complete POS hardware bundle, your independent online store, or the full ecosystem." },
        { num: "02", title: "Get Your POS System Ready", desc: "Install on your existing Windows PC or connect a pre-configured POS workstation and complete quick initial setup." },
        { num: "03", title: "Set Up Your Products and Store", desc: "Add your categories, products, prices, VAT rates, and custom store branding." },
        { num: "04", title: "Connect Your Online Store", desc: "Launch your branded MARHABA STORE and receive online orders durably in MARHABA CLOUD." },
        { num: "05", title: "Manage Your Business", desc: "Monitor sales, inventory, customers, and incoming online orders effortlessly every day." },
      ],
    },
    finalCta: {
      badge: "Ready to Upgrade Your Store?",
      title: "One Complete System — From Your Counter to Your Online Store.",
      subtitle: "Request a tailored demo, ask for a POS hardware quote, or launch your independent online store today.",
      btnDemo: "Request a Demo",
      btnPosSetup: "Request a POS Setup",
      btnOnlineStore: "Get Your Online Store",
      btnSales: "Contact Sales",
    },
    inquiryForm: {
      topicLabel: "How can we help your business?",
      topics: [
        { value: "demo", label: "Request a Demo (MARHABA POS & Platform)" },
        { value: "pos-setup", label: "Request a Complete POS Hardware Quote" },
        { value: "online-store", label: "Get Your Own Online Store (MARHABA STORE)" },
        { value: "sales", label: "Contact Sales / General Inquiry" },
      ],
      packageLabel: "Preferred Hardware Package (optional)",
      packagePlaceholder: "e.g. Package B - Professional POS",
      businessLabel: "Business / Store Name",
      businessPlaceholder: "e.g. City Market Retail GmbH",
      phoneLabel: "Phone Number (optional)",
      phonePlaceholder: "+49 ...",
      refPrefix: "Reference Code",
      submitting: "Sending inquiry...",
      errorFallback: "Could not submit your inquiry. Please try again.",
      liveSavedNote: "Your request is saved directly through the MARHABA Cloud API and logged for review in MARHABA ADMIN.",
    },
  },

  fr: {
    hero: {
      eyebrow: "Écosystème Commercial MARHABA · Logiciel · Matériel POS · Boutique en ligne · Cloud",
      slogan: "Everything Your Business Needs. One Complete System.",
      title: "Pilotez votre magasin physique et votre boutique en ligne dans un seul système.",
      subtitle:
        "MARHABA réunit le logiciel de caisse Windows hors ligne MARHABA POS, des packs matériel POS prêts à l'emploi, votre propre boutique en ligne et MARHABA CLOUD dans une solution commerciale complète.",
      ctaPos: "Découvrir MARHABA POS",
      ctaHardware: "Explorer les systèmes POS",
      ctaStore: "Lancer votre boutique en ligne",
      ctaDemo: "Demander une démo",
      heroImageAlt: "Station de caisse complète MARHABA POS avec écran tactile, lecteur code-barres, imprimante thermique et tiroir-caisse dans un supermarché moderne",
      floatingBadgeTop: "MARHABA POS v2.0.0",
      floatingBadgeMain: "100% Hors ligne · Windows",
      floatingBadgeSub: "SQLite WAL · 80mm/58mm/A4 · 4 Langues",
      pillars: [
        { title: "MARHABA POS", sub: "Caisse Windows & gestion commerciale" },
        { title: "Matériel POS", sub: "Packs complets préconfigurés" },
        { title: "MARHABA STORE", sub: "Boutique indépendante par marchand" },
        { title: "MARHABA CLOUD", sub: "Tableau de bord, commandes & RLS" },
      ],
    },
    posSection: {
      badge: "MARHABA POS v2.0.0 — Le cœur de votre point de vente",
      title: "Un logiciel de caisse Windows rapide, fiable et conçu pour le quotidien",
      subtitle:
        "Conçu pour la rapidité au comptoir et une fiabilité totale : MARHABA POS fonctionne localement sur Windows avec une base SQLite protégée (WAL) et continue d'encaisser même sans connexion Internet.",
      tabOverview: "Vue du jour (Interface réelle)",
      tabQuickPos: "Caisse rapide F1 (Interface réelle)",
      captionOverview: "Capture réelle de MARHABA POS v2.0.0 — Vue quotidienne : chiffre d'affaires, alertes de stock, livre de caisse, clients et masquage des marges.",
      captionQuickPos: "Capture réelle de MARHABA POS v2.0.0 — Caisse rapide (F1) avec scan code-barres, tickets en attente (F6), remises (F8) et paiements multiples.",
      zoomHint: "Afficher en grand",
      verifiedLabel: "Interface authentique · MARHABA POS v2.0.0",
      workflowTitle: "Le cycle de vente quotidien avec MARHABA POS",
      workflowSteps: [
        { step: "01", title: "Scanner ou rechercher", desc: "Identifiez chaque article par lecteur code-barres ou recherche rapide (F2)." },
        { step: "02", title: "Panier, remises & attente", desc: "Ajustez les quantités, appliquez une remise (F8) ou mettez un ticket en attente (F6)." },
        { step: "03", title: "Encaisser simplement", desc: "Espèces, carte, solde ouvert ou paiement partiel avec calcul immédiat du rendu (F4)." },
        { step: "04", title: "Imprimer le ticket", desc: "Impression thermique 80mm / 58mm ou facture A4 avec détail de TVA." },
        { step: "05", title: "Stock & livre de caisse", desc: "Mise à jour automatique du stock, alertes de seuil bas et rapports journaliers." },
      ],
      featuresTitle: "Fonctionnalités vérifiées dans MARHABA POS v2.0.0",
      features: [
        { title: "Fonctionnement 100% hors ligne", desc: "Base SQLite locale (WAL) et licence hors ligne Ed25519 : aucune interruption en caisse si Internet coupe." },
        { title: "Caisse rapide (F1) & Comptoir", desc: "Optimisé tactile et raccourcis clavier (F1/F2/F4/F6/F8), tickets en attente et ventes clients." },
        { title: "Catalogue, stock & achats", desc: "Gestion des articles, codes-barres, achats fournisseurs, journal de stock et alertes de rupture." },
        { title: "Clients, fournisseurs & soldes", desc: "Suivi des créances, dettes fournisseurs, paiements partiels et historique complet." },
        { title: "Livre de caisse, rapports & confidentialité", desc: "Synthèses quotidiennes, journal de caisse et masquage en un clic des marges au comptoir." },
        { title: "4 langues, sauvegardes & accès LAN", desc: "Allemand, anglais, français et arabe (RTL), sauvegardes (.mpbak) et interface mobile locale (/mobile)." },
      ],
      ctaDemo: "Demander une démo POS",
      ctaDetails: "Détails techniques POS",
    },
    hardwareSection: {
      badge: "Solutions Matériel POS Complètes · Plug & Play",
      title: "Stations de caisse complètes — préinstallées et prêtes pour votre comptoir",
      subtitle:
        "Évitez les incompatibilités entre écrans, imprimantes et scanners. Choisissez un pack matériel cohérent livré avec MARHABA POS déjà installé et préparé.",
      plugPlayTitle: "L'approche Plug & Play — expliquée avec transparence",
      plugPlayDesc:
        "Vous recevez une station POS avec MARHABA POS préinstallé et des périphériques compatibles. Branchez l'alimentation, les périphériques et le réseau, puis finalisez l'installation initiale (coordonnées, TVA, premiers articles) — avec accompagnement disponible.",
      disclaimer:
        "Note : Les configurations ci-dessous sont des packs commerciaux proposés. Les composants, tarifs et disponibilités sont ajustés sur devis.",
      includedLabel: "Composants inclus",
      idealForLabel: "Idéal pour",
      packages: [
        {
          id: "essential",
          badge: "Pack A",
          name: "Essential POS",
          tagline: "Station compacte et fiable pour démarrer rapidement.",
          image: "/images/hardware-essential-pos.jpg",
          components: [
            "Terminal tactile POS (Windows)",
            "Lecteur code-barres 2D ergonomique",
            "Imprimante thermique 80mm",
            "Tiroir-caisse en acier robuste",
            "MARHABA POS préinstallé et configuré",
          ],
          idealFor: "Boutiques, parfumeries, kiosques et commerces spécialisés",
          ctaLabel: "Demander un devis",
          quoteParam: "Package A - Essential POS",
        },
        {
          id: "professional",
          badge: "Pack B · Recommandé",
          name: "Professional POS",
          tagline: "Station double écran performante pour les points de vente à fort passage.",
          image: "/images/hardware-pro-pos.jpg",
          featured: true,
          components: [
            "Terminal tactile POS professionnel",
            "Écran client (selon la configuration retenue)",
            "Scanner code-barres de comptoir omnidirectionnel",
            "Imprimante thermique haute vitesse",
            "Tiroir-caisse et kit complet d'accessoires",
            "MARHABA POS préinstallé et prêt à configurer",
          ],
          idealFor: "Supermarchés, boutiques d'électronique et magasins de mode à forte affluence",
          ctaLabel: "Demander un devis",
          quoteParam: "Package B - Professional POS",
        },
        {
          id: "complete",
          badge: "Pack C",
          name: "Complete Retail Setup",
          tagline: "Poste de caisse complet avec mise en service et prise en main initiale.",
          image: "/images/hardware-complete-retail.jpg",
          components: [
            "Station POS tout-en-un complète avec écran tactile",
            "Lecteur code-barres, imprimante thermique et tiroir-caisse",
            "Balance commerciale ou accessoires compatibles selon besoin",
            "MARHABA POS installé et préparé pour votre activité",
            "Accompagnement de mise en route et formation initiale",
          ],
          idealFor: "Supermarchés, épiceries, commerces alimentaires et points de vente multi-rayons",
          ctaLabel: "Contacter le service commercial",
          quoteParam: "Package C - Complete Retail Setup",
        },
      ],
    },
    storeSection: {
      badge: "MARHABA STORE — Votre propre boutique en ligne",
      slogan: "Your Store. Your Brand. Your Online Business.",
      title: "Pas une place de marché partagée. Votre propre boutique à votre marque.",
      subtitle:
        "Chaque commerçant dispose de son propre site e-commerce avec son identité, son catalogue, son panier, son tunnel de commande et son tableau de bord via MARHABA CLOUD.",
      imageAlt: "Boutique en ligne indépendante MARHABA affichée sur ordinateur portable et smartphone",
      highlights: [
        { title: "Votre identité de marque", desc: "Logo, couleurs, slogan, zones de livraison et isolation stricte des données par marchand." },
        { title: "Parcours d'achat complet", desc: "Page d'accueil, catégories, recherche, fiches produits, panier, commande et suivi en ligne." },
        { title: "Expérience mobile-first", desc: "Navigation fluide et commande rapide pensées d'abord pour le smartphone." },
        { title: "Gestion centralisée", desc: "Gérez produits, TVA (19%/7%/0%), commandes et journal des paiements depuis le tableau de bord." },
      ],
      statusLiveTitle: "Disponible dès aujourd'hui",
      statusLiveItems: [
        "Boutique en ligne indépendante et personnalisée par commerçant",
        "Tableau de bord marchand (produits, catégories, commandes, livraison)",
        "Panier, commande (COD & virement bancaire) et suivi client",
        "Cloud multi-tenant MARHABA avec isolation PostgreSQL RLS",
      ],
      statusRoadmapTitle: "En développement (Phase 4 — indiqué en toute transparence)",
      statusRoadmapItems: [
        "Synchronisation bidirectionnelle automatique en temps réel POS Windows ↔ Boutique en ligne",
        "Domaines personnalisés avec gestion TLS automatisée",
        "Intégrations directes de passerelles de paiement et transporteurs",
      ],
      ctaDemoStore: "Voir la boutique démo",
      ctaStartStore: "Créer votre boutique",
      ctaSales: "Contacter les ventes",
    },
    sectorsSection: {
      badge: "Secteurs commerciaux",
      title: "Adapté aux réalités de nombreux commerces de détail",
      subtitle:
        "Du passage en caisse rapide en supermarché à la boutique en ligne soignée en parfumerie ou prêt-à-porter, MARHABA s'adapte à votre activité.",
      note: "Ces exemples illustrent comment les fonctionnalités existantes de caisse, stock et boutique en ligne servent différents secteurs.",
      items: [
        { id: "supermarket", title: "Supermarchés & Épiceries", desc: "Scan rapide par code-barres, tickets en attente, alertes de stock bas et clôture de caisse claire.", image: "/images/sector-supermarket.jpg" },
        { id: "perfume", title: "Parfumeries & Cosmétiques", desc: "Alliez une boutique en ligne élégante à une gestion précise du catalogue et de vos clients en magasin.", image: "/images/sector-perfume.jpg" },
        { id: "electronics", title: "Électronique & Téléphonie", desc: "Suivi structuré par SKU/code-barres, achats fournisseurs, facturation et comptes clients.", image: "/images/sector-electronics.jpg" },
        { id: "fashion", title: "Mode & Prêt-à-porter", desc: "Encaissement fluide en boutique, gestion des remises (F8) et boutique mobile à votre image.", image: "/images/sector-fashion.jpg" },
        { id: "general", title: "Commerce de détail général", desc: "Contrôle complet des ventes, mouvements de stock, fournisseurs et livre de caisse.", image: "/images/sector-general-retail.jpg" },
        { id: "specialty", title: "Boutiques spécialisées", desc: "Idéal pour torréfacteurs, épiceries fines, cadeaux et concept stores — en magasin et sur le web.", image: "/images/sector-specialty.jpg" },
      ],
    },
    howItWorks: {
      badge: "Comment ça marche",
      title: "Démarrez en 5 étapes simples",
      subtitle: "Une mise en place claire et accessible, même sans expertise technique.",
      steps: [
        { num: "01", title: "Choisissez votre solution MARHABA", desc: "Logiciel MARHABA POS, pack matériel complet, boutique en ligne ou écosystème complet." },
        { num: "02", title: "Préparez votre système POS", desc: "Installez sur votre PC Windows ou branchez votre station POS préconfigurée et terminez le réglage initial." },
        { num: "03", title: "Configurez produits et boutique", desc: "Ajoutez vos catégories, articles, tarifs, taux de TVA et identité visuelle." },
        { num: "04", title: "Activez votre boutique en ligne", desc: "Mettez votre boutique en ligne et recevez les commandes dans MARHABA CLOUD." },
        { num: "05", title: "Pilotez votre activité", desc: "Suivez ventes, stocks, clients et commandes en ligne au quotidien." },
      ],
    },
    finalCta: {
      badge: "Prêt à équiper votre commerce ?",
      title: "Un seul système complet — du comptoir à la vente en ligne.",
      subtitle: "Demandez une démonstration, un devis matériel POS ou lancez votre boutique en ligne dès maintenant.",
      btnDemo: "Demander une démo",
      btnPosSetup: "Demander un pack POS",
      btnOnlineStore: "Lancer votre boutique",
      btnSales: "Contacter les ventes",
    },
    inquiryForm: {
      topicLabel: "Quel est votre projet ?",
      topics: [
        { value: "demo", label: "Demander une démo (MARHABA POS & Plateforme)" },
        { value: "pos-setup", label: "Demander un devis matériel POS complet" },
        { value: "online-store", label: "Lancer votre boutique en ligne (MARHABA STORE)" },
        { value: "sales", label: "Contacter le service commercial" },
      ],
      packageLabel: "Pack matériel souhaité (facultatif)",
      packagePlaceholder: "ex. Package B - Professional POS",
      businessLabel: "Nom du commerce / société",
      businessPlaceholder: "ex. Boutique Exemple SARL",
      phoneLabel: "Téléphone (facultatif)",
      phonePlaceholder: "+49 ...",
      refPrefix: "Référence",
      submitting: "Envoi en cours...",
      errorFallback: "Impossible d'envoyer votre demande. Veuillez réessayer.",
      liveSavedNote: "Votre demande est enregistrée directement via l'API MARHABA Cloud et consultable dans MARHABA ADMIN.",
    },
  },

  ar: {
    hero: {
      eyebrow: "منظومة MARHABA التجارية · برنامج الكاشير · أجهزة POS · المتجر الإلكتروني · السحابة",
      slogan: "كل ما يحتاجه عملك التجاري. في نظام واحد متكامل.",
      title: "أدِر متجرك على أرض الواقع ومتجرك الإلكتروني من منظومة واحدة متكاملة.",
      subtitle:
        "تجمع MARHABA بين برنامج نقاط البيع MARHABA POS لنظام Windows، وحلول أجهزة POS الجاهزة للتشغيل، ومتجرك الإلكتروني المستقل بهويتك الخاصة، والبنية السحابية MARHABA CLOUD في حل تجاري واحد مترابط.",
      ctaPos: "اكتشف MARHABA POS",
      ctaHardware: "استكشف باقات أجهزة POS",
      ctaStore: "احصل على متجرك الإلكتروني",
      ctaDemo: "اطلب عرضًا تجريبيًا",
      heroImageAlt: "محطة نقاط بيع MARHABA POS متكاملة بشاشة لمس وقارئ باركود وطابعة حرارية ودرج نقود داخل سوبرماركت حديث",
      floatingBadgeTop: "MARHABA POS v2.0.0",
      floatingBadgeMain: "يعمل 100% دون إنترنت · Windows",
      floatingBadgeSub: "SQLite WAL · طباعة 80mm/58mm/A4 · 4 لغات",
      pillars: [
        { title: "MARHABA POS", sub: "برنامج نقاط البيع وإدارة المتجر" },
        { title: "أجهزة POS متكاملة", sub: "محطات مهيأة وجاهزة للتشغيل" },
        { title: "MARHABA STORE", sub: "متجر إلكتروني مستقل لكل تاجر" },
        { title: "MARHABA CLOUD", sub: "لوحة تحكم وطلبات وعزل RLS" },
      ],
    },
    posSection: {
      badge: "MARHABA POS v2.0.0 — المحرك الأساسي داخل متجرك",
      title: "برنامج نقاط بيع وإدارة متاجر صُمّم لسرعة العمل اليومي",
      subtitle:
        "يعمل MARHABA POS محليًا على نظام Windows بقاعدة بيانات SQLite محمية (وضع WAL)، ليضمن استمرار البيع وطباعة الفواتير وإدارة المخزون بكفاءة عالية حتى عند انقطاع الإنترنت بالكامل.",
      tabOverview: "النظرة اليومية (لقطة حقيقية)",
      tabQuickPos: "البيع السريع F1 (لقطة حقيقية)",
      captionOverview: "لقطة حقيقية من برنامج MARHABA POS v2.0.0 — النظرة اليومية للمبيعات، تنبيهات المخزون، دفتر الصندوق، العملاء وإخفاء الأرباح بضغطة زر.",
      captionQuickPos: "لقطة حقيقية من برنامج MARHABA POS v2.0.0 — شاشة البيع السريع (F1) مع مسح الباركود، تعليق الفواتير (F6)، الخصم (F8) وطرق الدفع المتعددة.",
      zoomHint: "عرض بالحجم الكامل",
      verifiedLabel: "الواجهة الحقيقية · MARHABA POS v2.0.0",
      workflowTitle: "هكذا يعمل متجرك يوميًا مع MARHABA POS",
      workflowSteps: [
        { step: "01", title: "مسح الباركود أو البحث", desc: "التقاط المنتج فورًا بقارئ الباركود أو البحث السريع عبر اختصار F2." },
        { step: "02", title: "السلة والخصومات والتعليق", desc: "تعديل الكميات، تطبيق خصم (F8)، أو تعليق فاتورة مؤقتًا (F6) لخدمة الزبون التالي." },
        { step: "03", title: "إتمام عملية الدفع", desc: "نقدًا، بطاقة، آجل (رصيد مفتوح) أو دفع جزئي مع حساب الباقي تلقائيًا (F4)." },
        { step: "04", title: "طباعة الفاتورة فورًا", desc: "طباعة فواتير حرارية 80mm / 58mm أو فواتير A4 بتفصيل ضريبة القيمة المضافة." },
        { step: "05", title: "تحديث المخزون والصندوق", desc: "حركة مخزون تلقائية، تنبيهات النقص، دفتر الصندوق وتقارير المبيعات اليومية." },
      ],
      featuresTitle: "المزايا الفعلية المتحققة في MARHABA POS v2.0.0",
      features: [
        { title: "استقلالية كاملة دون إنترنت (100% Offline)", desc: "قاعدة بيانات SQLite WAL محلية وترخيص مشفّر بـ Ed25519 — لا توقف في البيع أبدًا." },
        { title: "شاشة البيع السريع (F1) والكاشير", desc: "واجهة مهيأة لشاشات اللمس واختصارات لوحة المفاتيح (F1/F2/F4/F6/F8) والفواتير المعلقة." },
        { title: "المنتجات والمخزون والمشتريات", desc: "كتالوج متكامل بالباركود، فواتير المشتريات، سجل حركات المخزون وتنبيهات الحد الأدنى." },
        { title: "العملاء والموردون والذمم", desc: "متابعة المبالغ المستحقة، الدفعات الجزئية، وسجل الحسابات الكامل لكل عميل ومورد." },
        { title: "دفتر الصندوق والتقارير وحماية الأرباح", desc: "تقارير المبيعات والسيولة مع ميزة إخفاء هوامش الربح عن شاشة الكاشير بضغطة واحدة." },
        { title: "4 لغات ونسخ احتياطي وواجهة LAN", desc: "الألمانية والإنجليزية والفرنسية والعربية (RTL)، نسخ احتياطي (.mpbak) ودخول محلي عبر الشبكة (/mobile)." },
      ],
      ctaDemo: "اطلب عرضًا لبرنامج POS",
      ctaDetails: "التفاصيل التقنية للبرنامج",
    },
    hardwareSection: {
      badge: "حلول أجهزة POS المتكاملة · Plug & Play",
      title: "محطات نقاط بيع متكاملة — جاهزة للعمل على طاولة متجرك",
      subtitle:
        "وفّر على نفسك عناء البحث عن شاشات وطابعات وقارئات باركود متوافقة. نوفر تشكيلات أجهزة متكاملة يأتي عليها MARHABA POS مثبتًا ومهيأً مسبقًا.",
      plugPlayTitle: "مبدأ Plug & Play — بوضوح وشفافية",
      plugPlayDesc:
        "تستلم محطة POS متكاملة مع برنامج MARHABA POS مثبتًا ومهيأً وملحقات متوافقة. بعد توصيل الكهرباء والملحقات والشبكة، تُكمل خطوات الإعداد الأولي السريعة (بيانات المتجر، الضرائب، المنتجات الأولى) — مع إمكانية الإعداد والتدريب المرافق.",
      disclaimer:
        "ملاحظة: الباقات التالية هي تشكيلات تجارية مقترحة، وتخضع المكونات والأسعار والتوفر للتخصيص والتأكيد حسب الطلب.",
      includedLabel: "المكونات المقترحة",
      idealForLabel: "مناسبة لـ",
      packages: [
        {
          id: "essential",
          badge: "الباقة A",
          name: "Essential POS",
          tagline: "محطة كاشير عملية وموثوقة للانطلاق السريع في متجرك.",
          image: "/images/hardware-essential-pos.jpg",
          components: [
            "شاشة لمس POS تعمل بنظام Windows",
            "قارئ باركود 2D عملي مع قاعدة",
            "طابعة فواتير حرارية 80mm",
            "درج نقود معدني متين",
            "برنامج MARHABA POS مثبت ومهيأ مسبقًا",
          ],
          idealFor: "البوتيكات، متاجر العطور ومستحضرات التجميل، والمتاجر المتخصصة",
          ctaLabel: "اطلب عرض سعر",
          quoteParam: "Package A - Essential POS",
        },
        {
          id: "professional",
          badge: "الباقة B · الأكثر طلبًا",
          name: "Professional POS",
          tagline: "محطة احترافية بشاشتين لخدمة سريعة في المتاجر المزدحمة.",
          image: "/images/hardware-pro-pos.jpg",
          featured: true,
          components: [
            "شاشة لمس POS احترافية عالية الأداء",
            "شاشة عرض للزبون (عند اختيارها في التشكيلة)",
            "قارئ باركود مكتبي متعدد الاتجاهات",
            "طابعة فواتير حرارية عالية السرعة",
            "درج نقود وجميع الكابلات والملحقات اللازمة",
            "برنامج MARHABA POS مثبت ومجهز للإعداد الأولي",
          ],
          idealFor: "السوبرماركت، متاجر الإلكترونيات والهواتف، ومتاجر الأزياء عالية الإقبال",
          ctaLabel: "اطلب عرض سعر",
          quoteParam: "Package B - Professional POS",
        },
        {
          id: "complete",
          badge: "الباقة C",
          name: "Complete Retail Setup",
          tagline: "تجهيز متكامل لمحطة البيع مع الإعداد الأولي والتدريب.",
          image: "/images/hardware-complete-retail.jpg",
          components: [
            "محطة POS متكاملة بشاشة لمس احترافية",
            "قارئ باركود، طابعة فواتير حرارية ودرج نقود",
            "ميزان تجاري أو ملحقات متوافقة أخرى حسب الحاجة",
            "برنامج MARHABA POS مثبت ومهيأ لمتجرك",
            "إعداد أولي للنظام وتدريب تعريفي لفريق العمل",
          ],
          idealFor: "السوبرماركت، محلات المواد الغذائية، والمتاجر متعددة الأقسام",
          ctaLabel: "تواصل مع المبيعات",
          quoteParam: "Package C - Complete Retail Setup",
        },
      ],
    },
    storeSection: {
      badge: "MARHABA STORE — متجرك الإلكتروني المستقل",
      slogan: "متجرك. علامتك التجارية. تجارتك على الإنترنت.",
      title: "ليس سوقًا مشتركًا — بل متجر إلكتروني خاص بعلامتك التجارية.",
      subtitle:
        "يحصل كل تاجر على متجر إلكتروني مستقل باسمه وألوانه ومنتجاته وعملائه، مع سلة مشتريات وإتمام طلب وتجربة جوال سلسة، وإدارة منظمة عبر لوحة التاجر وMARHABA CLOUD.",
      imageAlt: "متجر إلكتروني مستقل من MARHABA معروض على حاسوب محمول وهاتف ذكي مع شبكة منتجات وسلة مشتريات",
      highlights: [
        { title: "هويتك التجارية الخاصة", desc: "شعارك وألوانك ووصف متجرك ومناطق التوصيل مع عزل تام لبياناتك عن أي تاجر آخر." },
        { title: "تجربة تسوق متكاملة", desc: "صفحة رئيسية، تصنيفات، بحث فوري، تفاصيل المنتج، سلة مشتريات، إتمام الطلب وتتبع الحالة." },
        { title: "تصميم مصمم للجوال أولاً", desc: "تصفح سريع وشراء مريح من الهاتف المحمول في خطوات واضحة." },
        { title: "إدارة مركزية عبر لوحة التاجر", desc: "إدارة المنتجات والأسعار وضرائب القيمة المضافة والطلبات ودفتر المدفوعات بسهولة." },
      ],
      statusLiveTitle: "متاح ويعمل فعليًا اليوم",
      statusLiveItems: [
        "متجر إلكتروني مستقل لكل تاجر بهوية وتصميم قابل للتخصيص",
        "لوحة تحكم تاجر للمنتجات والتصنيفات والطلبات ومناطق الشحن",
        "سلة مشتريات وإتمام طلب (الدفع عند الاستلام والتحويل البنكي) وتتبع الطلبات",
        "بنية MARHABA CLOUD معزولة بـ PostgreSQL Row-Level Security (RLS)",
      ],
      statusRoadmapTitle: "قيد التطوير (المرحلة الرابعة — موضّح بشفافية)",
      statusRoadmapItems: [
        "المزامنة التلقائية الثنائية الفورية بين برنامج MARHABA POS المكتبي والمتجر الإلكتروني",
        "ربط النطاقات الخاصة مع شهادات TLS التلقائية",
        "التكامل المباشر مع بوابات الدفع الإلكتروني وشركات الشحن",
      ],
      ctaDemoStore: "تصفّح المتجر التجريبي الحي",
      ctaStartStore: "احصل على متجرك الإلكتروني",
      ctaSales: "تواصل مع المبيعات",
    },
    sectorsSection: {
      badge: "القطاعات التجارية",
      title: "منظومة مرنة تخدم مختلف أنشطة التجزئة",
      subtitle:
        "سواء كنت تدير سوبرماركت سريع الحركة، متجر عطور فاخر، أو محل إلكترونيات وأزياء — تتكيف MARHABA مع أسلوب بيعك اليومي.",
      note: "تعرض هذه القطاعات أمثلة تطبيقية لاستخدام وظائف الكاشير والمخزون والمتجر الإلكتروني المتوفرة في المنظومة.",
      items: [
        { id: "supermarket", title: "السوبرماركت والمواد الغذائية", desc: "مسح باركود فائق السرعة، تعليق الفواتير، تنبيهات نفاد المخزون وتقارير إغلاق يومية دقيقة.", image: "/images/sector-supermarket.jpg" },
        { id: "perfume", title: "العطور ومستحضرات التجميل", desc: "متجر إلكتروني أنيق يبرز علامتك التجارية مع كتالوج منظم وسجل عملاء داخل المحل.", image: "/images/sector-perfume.jpg" },
        { id: "electronics", title: "الإلكترونيات والهواتف", desc: "إدارة دقيقة للأصناف والباركود وفواتير المشتريات والموردين والذمم والضمانات في الفواتير.", image: "/images/sector-electronics.jpg" },
        { id: "fashion", title: "الأزياء والملابس", desc: "بيع سريع على الكاشير مع خيارات الخصم (F8) ومتجر إلكتروني متجاوب مع الهواتف.", image: "/images/sector-fashion.jpg" },
        { id: "general", title: "التجزئة العامة", desc: "رؤية كاملة للمبيعات والمخزون والموردين والمصروفات ودفتر الصندوق من مكان واحد.", image: "/images/sector-general-retail.jpg" },
        { id: "specialty", title: "المتاجر المتخصصة", desc: "مثالي لمحامص القهوة، الهدايا، المتاجر الحرفية والـ Concept Stores — في المحل وعبر الإنترنت.", image: "/images/sector-specialty.jpg" },
      ],
    },
    howItWorks: {
      badge: "كيف تعمل المنظومة",
      title: "5 خطوات واضحة للانطلاق بمتجرك",
      subtitle: "رحلة بسيطة ومفهومة لكل صاحب متجر دون الحاجة لخبرة تقنية.",
      steps: [
        { num: "01", title: "اختر حل MARHABA المناسب", desc: "برنامج MARHABA POS، أو باقة أجهزة POS متكاملة، أو متجرك الإلكتروني، أو المنظومة الكاملة." },
        { num: "02", title: "جهّز نظام نقاط البيع", desc: "ثبّت البرنامج على جهاز Windows لديك أو استلم محطة POS مهيأة وأكمل الإعداد الأولي السريع." },
        { num: "03", title: "أضف منتجاتك وهوية متجرك", desc: "أدخل التصنيفات والمنتجات والأسعار والضرائب وألوان وشعار متجرك." },
        { num: "04", title: "أطلق متجرك الإلكتروني", desc: "فعّل متجرك المستقل MARHABA STORE وابدأ باستقبال الطلبات عبر MARHABA CLOUD." },
        { num: "05", title: "أدِر عملك بثقة يوميًا", desc: "تابع المبيعات والمخزون والعملاء والطلبات الإلكترونية بوضوح من نظام واحد." },
      ],
    },
    finalCta: {
      badge: "جاهز لنقل متجرك إلى المستوى التالي؟",
      title: "منظومة كاملة لمتجرك — من جهاز البيع داخل المحل إلى متجرك على الإنترنت.",
      subtitle: "اطلب عرضًا تجريبيًا، أو عرض سعر لباقة أجهزة POS، أو ابدأ متجرك الإلكتروني اليوم.",
      btnDemo: "اطلب عرضًا تجريبيًا",
      btnPosSetup: "اطلب تجهيز POS",
      btnOnlineStore: "احصل على متجرك الإلكتروني",
      btnSales: "تواصل مع المبيعات",
    },
    inquiryForm: {
      topicLabel: "ما هو الحل الذي تبحث عنه؟",
      topics: [
        { value: "demo", label: "طلب عرض تجريبي (MARHABA POS والمنصة)" },
        { value: "pos-setup", label: "طلب عرض سعر لباقة أجهزة POS متكاملة" },
        { value: "online-store", label: "إنشاء متجر إلكتروني مستقل (MARHABA STORE)" },
        { value: "sales", label: "التواصل مع المبيعات / استفسار تجاري" },
      ],
      packageLabel: "باقة الأجهزة المفضلة (اختياري)",
      packagePlaceholder: "مثال: Package B - Professional POS",
      businessLabel: "اسم المتجر / النشاط التجاري",
      businessPlaceholder: "مثال: سوبرماركت النخبة",
      phoneLabel: "رقم الهاتف (اختياري)",
      phonePlaceholder: "+49 ...",
      refPrefix: "رقم المرجع",
      submitting: "جارٍ إرسال الطلب...",
      errorFallback: "تعذر إرسال الطلب حاليًا. يرجى المحاولة مجددًا.",
      liveSavedNote: "يتم حفظ طلبك فعليًا عبر واجهة MARHABA Cloud API ويظهر مباشرة للمراجعة في لوحة الإدارة MARHABA ADMIN.",
    },
  },
};
