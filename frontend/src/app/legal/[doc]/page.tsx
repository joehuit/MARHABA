import { AlertTriangle } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";

const DOCS: Record<string, { title: string; summary: string }> = {
  impressum: {
    title: "Impressum (§ 5 DDG / TMG) — Platzhalter",
    summary:
      "Hier sind vor dem kommerziellen Start vollständige Unternehmensangaben, Vertretungsberechtigte, Registergericht, Handelsregisternummer und USt-IdNr. einzutragen.",
  },
  datenschutz: {
    title: "Datenschutzerklärung (DSGVO / GDPR) — Platzhalter",
    summary:
      "Vor dem kommerziellen Betrieb in Deutschland muss eine rechtsanwaltlich geprüfte DSGVO-Datenschutzerklärung (Verantwortlicher, Rechtsgrundlagen, Betroffenenrechte, Auftragsverarbeitung) hinterlegt werden.",
  },
  widerruf: {
    title: "Widerrufsbelehrung (Verbraucherrecht DE) — Platzhalter",
    summary:
      "Vor dem Verkauf an Verbraucher in Deutschland sind die gesetzliche Widerrufsbelehrung, das Muster-Widerrufsformular sowie PAngV-Preisangaben juristisch zu prüfen.",
  },
};

export default async function LegalDocPage({
  params,
}: {
  params: Promise<{ doc: string }>;
}) {
  const { doc } = await params;
  const info = DOCS[doc] || {
    title: "Rechtlicher Hinweis — Platzhalter",
    summary: "Dieses Dokument erfordert eine fachkundige juristische Prüfung vor dem kommerziellen Start in Deutschland.",
  };

  return (
    <PublicShell>
      <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 flex items-start gap-3 text-amber-950">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div className="text-sm leading-relaxed">
            <strong>Rechtlicher Prüfhinweis:</strong> Diese Seite ist ein bewusster Platzhalter.
            Die MARHABA Plattform erhebt keinen Anspruch auf automatische Rechts-, Steuer-, GoBD-
            oder DSGVO-Konformität ohne qualifizierte deutsche Rechts- und Steuerberatung vor dem
            kommerziellen Start.
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-8 space-y-4 shadow-sm">
          <h1 className="text-2xl font-bold text-[#0B1528]">{info.title}</h1>
          <p className="text-slate-600 leading-relaxed">{info.summary}</p>
        </div>
      </section>
    </PublicShell>
  );
}
