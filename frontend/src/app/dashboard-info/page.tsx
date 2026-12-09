import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function DashboardInfoPage() {
  return (
    <InfoPageTemplate
      badge="MARHABA Händler-Dashboard"
      title="Remote-Steuerung für Ihren Online-Shop — kein zweites Kassensystem"
      subtitle="Überwachen Sie Online-Bestellungen, pflegen Sie Produktbeschreibungen und Bilder, steuern Sie Versandzonen und prüfen Sie das Cloud-Zahlungsbuch bequem im Browser."
      ctaLabel="Zum Händler-Dashboard"
      ctaHref="/app"
      sections={[
        {
          title: "Auftrags- & Versandsteuerung",
          description: "Eingehende Bestellungen prüfen, annehmen, vorbereiten, versenden oder übergeben — mit klarem 10-Status-Lebenszyklus.",
          bullets: ["Annahme reserviert Bestand ohne vorzeitige Rechnung", "Versand/Übergabe löst einmalige Verkaufsbuchung aus", "Stornierung vor Versand gibt Bestand sofort frei"],
        },
        {
          title: "Separates Zahlungs- & Abgleichsbuch",
          description: "Unterscheidet klar zwischen versendeten Umsätzen, bestätigten Banküberweisungen, offenen Nachnahmen und Erstattungen.",
          bullets: ["Kein falsches Einbuchen in die physische Kasse", "Nachnahme wird nicht als Kundenschuld verfälscht", "Vollständige Audit-Historie"],
        },
      ]}
    />
  );
}
