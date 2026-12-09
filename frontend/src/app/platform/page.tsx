import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function PlatformPage() {
  return (
    <InfoPageTemplate
      badge="MARHABA Plattform"
      title="Ein modulares Handelsökosystem mit klarer Verantwortungsteilung"
      subtitle="MARHABA POS führt den täglichen Ladenbetrieb lokal und offline-sicher. MARHABA STORE erschließt den Online-Vertrieb. MARHABA CLOUD verbindet beide über idempotente, mandantenisolierte APIs."
      sections={[
        {
          title: "Mandantenisolation (Multi-Tenancy)",
          description: "Jeder Händler ist ein vollständig isolierter Mandant mit eigener Datenbank-Policy (PostgreSQL Row-Level Security) und getrennter Medienablage.",
          bullets: ["Keine gemeinsame Marktplatz-Katalogdatenbank", "Server-seitige Subdomain-Auflösung", "Automatisierte Cross-Tenant-Tests"],
        },
        {
          title: "Dauerhafte Auftragsverarbeitung",
          description: "Online-Bestellungen gehen niemals verloren — auch wenn der lokale Windows-Kassen-PC über Nacht oder am Wochenende ausgeschaltet ist.",
          bullets: ["Bestandsreservierung bei Bestelleingang", "POS-Rechnung erst bei Versand oder Übergabe", "Idempotency-Key gegen Doppelbestellungen"],
        },
        {
          title: "Deutschland Wave 1 Fokus",
          description: "Klar fokussierter Start in Deutschland mit EUR (€), de-DE Formatierung, Europe/Berlin Zeitzone und produktspezifischer MwSt.",
          bullets: ["19% Regelsteuersatz, 7% ermäßigt, 0% steuerfrei", "Nachnahme (COD) & Banküberweisung", "Manuelle deutsche Versandzonen"],
        },
        {
          title: "Erweiterbar für internationale Märkte",
          description: "Währungscodes, Zeitzonen, Steuerprofile und Provider-Adapter sind von Anfang an international erweiterbar angelegt.",
          bullets: ["Saubere Payment- & Shipping-Adapter-Schnittstellen", "Vorbereitet für zukünftige Länder & Sprachen", "Modulare FastAPI + Next.js Architektur"],
        },
      ]}
    />
  );
}
