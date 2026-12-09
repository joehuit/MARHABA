import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function AboutPage() {
  return (
    <InfoPageTemplate
      badge="Über MARHABA"
      title="Gebaut für unabhängige Händler — nicht für anonyme Marktplätze"
      subtitle="MARHABA verfolgt ein klares Prinzip: Das lokale Kassensystem gehört dem Händler, die Kundenbeziehung gehört dem Händler, und der Online-Shop trägt die Marke des Händlers."
      sections={[
        {
          title: "Architektur mit Substanz",
          description: "Statt überladener Spielereien setzt MARHABA auf klare Datenmodelle, exakte Finanzberechnungen, mandantenisolierte Datenbanken und vollständige Offline-Stabilität im Laden.",
        },
        {
          title: "Transparenz & Ehrlichkeit",
          description: "Wir behaupten keine ungetesteten Zahlungsanbieter, keine fiktiven Zertifizierungen und keine automatische Rechtskonformität ohne juristische Prüfung.",
        },
      ]}
    />
  );
}
