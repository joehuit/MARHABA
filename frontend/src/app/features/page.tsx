import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function FeaturesPage() {
  return (
    <InfoPageTemplate
      badge="Funktionen"
      title="Technologische Präzision für modernen Einzelhandel"
      subtitle="Alle Funktionen der Wave-1-Plattform sind real an das FastAPI-Backend und die PostgreSQL-Architektur angebunden."
      sections={[
        {
          title: "Sicherheit & Authentifizierung",
          description: "Scrypt-Passwort-Hashing, kurzlebige JWT-Access-Tokens, Refresh-Token-Rotation mit Replay-Erkennung und Audit-Logs.",
        },
        {
          title: "Katalog & Medienverwaltung",
          description: "Produkt- und Kategorieverwaltung mit SKU/Barcode, EXIF-bereinigtem Bildupload (PNG/JPEG/WebP) und mandantengetrennten Pfaden.",
        },
        {
          title: "Bestands- & Reservierungsschutz",
          description: "Atomare Reservierungen gegen Überverkäufe, Sicherheitsbestand, maximale Online-Menge und Offline-Sync-Schutzschwellen.",
        },
        {
          title: "MARHABA ADMIN",
          description: "Getrennte Plattform-Administration für Händlerkonten, Shop-Status, Tarifgrundlagen, Audit-Protokolle und Systemgesundheit.",
        },
      ]}
    />
  );
}
