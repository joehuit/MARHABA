import { InfoPageTemplate } from "@/components/InfoPageTemplate";

export default function StoreInfoPage() {
  return (
    <InfoPageTemplate
      badge="MARHABA STORE"
      title="Ein eigenständiger Online-Shop für jeden Händler"
      subtitle="Unter seiner eigenen Subdomain präsentiert jeder Händler seine Marke, seinen Katalog und seine Lieferbedingungen — schnell, mobilfreundlich und vollständig von anderen Händlern isoliert."
      ctaLabel="Demo-Shop ansehen"
      ctaHref="/s/berliner-kaffee"
      sections={[
        {
          title: "Eigene Markenidentität",
          description: "Eigenes Logo, Primär- und Akzentfarben, eigene Kategorien, Produktgalerien und rechtliche Hinweisseiten.",
          bullets: ["Subdomain-Routing (z. B. berliner-kaffee.localhost:3000)", "Mobil-optimierter Checkout in EUR", "Bestellstatus-Verfolgung per sicherem Tracking-Link"],
        },
        {
          title: "Präzise Bestands- & Steuerlogik",
          description: "Verfügbarer Online-Bestand berücksichtigt physischen Bestand, Reservierungen, Sicherheitsbestand und maximale Online-Zuteilung.",
          bullets: ["Brutto-/Netto-Darstellung", "Produktspezifische MwSt (19%, 7%, 0%)", "Konfigurierbare Versandzonen & Abholung"],
        },
      ]}
    />
  );
}
