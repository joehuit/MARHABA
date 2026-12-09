import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function PosPage() {
  return (
    <InfoPageTemplate
      badge="MARHABA POS — Windows Desktop"
      title="Das geschützte, offline-erste Windows-Kassensystem"
      subtitle="MARHABA POS (v2.0.0) bleibt das primäre Betriebssystem im Geschäft. Die Cloud-Plattform greift niemals direkt auf Ihre lokale SQLite-Datenbank zu und verändert weder Ihre Offline-Lizenz noch historische Rechnungen."
      sections={[
        {
          title: "100% Offline-fähig",
          description: "Verkauf, Rechnungsdruck (80mm/58mm/A4), Lagerverwaltung, Kunden, Lieferanten und Kassenabschluss laufen vollständig lokal ohne Internetzwang.",
          bullets: ["Lokale SQLite-Datenbank im WAL-Modus", "C# WebView2 Desktop-Host + FastAPI Backend", "Ed25519 Offline-Lizenzierung (WL2) bleibt unberührt"],
        },
        {
          title: "Künftige Synchronisations-Schnittstelle",
          description: "Die Desktop-Integration ist als separater, additiver Adapter (Phase 4) über authentifizierte Cloud-APIs spezifiziert — aktuell dokumentiert, nicht in das bestehende POS-Paket eingegriffen.",
          bullets: ["1 primäres POS-Gerät pro Shop in Wave 1", "Geräteregistrierung über eindeutige device_id", "Transactional Outbox & Konflikterkennung"],
        },
      ]}
    />
  );
}
