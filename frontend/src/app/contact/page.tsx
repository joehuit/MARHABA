"use client";

import { useState } from "react";
import { CheckCircle2, Mail, MapPin, ShieldAlert } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { FadeUp } from "@/components/MotionPrimitives";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  return (
    <PublicShell>
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <FadeUp>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#234292]">Kontakt</span>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-[#0B1528]">Sprechen Sie mit dem MARHABA-Team</h1>
          <p className="mt-2 text-slate-600">
            Lokale Entwicklungsinstanz — das Kontaktformular sendet keine echten externen E-Mails.
          </p>
        </FadeUp>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 text-sm">
              <div className="flex items-center gap-2.5 font-semibold text-[#0B1528]">
                <MapPin className="w-4 h-4 text-[#234292]" /> Wave 1 Markt: Deutschland (DE)
              </div>
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="w-4 h-4 text-[#234292]" /> kontakt@marhaba.local
              </div>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 flex gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Lokaler Modus: Es werden keine externen E-Mail- oder SMS-Dienste angesprochen.
              </span>
            </div>
          </div>

          <div className="md:col-span-3 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
            {sent ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="text-lg font-bold text-[#0B1528]">Lokale Demo-Anfrage erfasst</h2>
                <p className="text-sm text-slate-600">
                  In dieser lokalen Entwicklungsumgebung wird keine externe E-Mail versendet.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Name</label>
                  <input required className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder="Max Mustermann" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-Mail</label>
                  <input required type="email" className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder="name@unternehmen.de" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nachricht</label>
                  <textarea required rows={4} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" placeholder="Ihre Anfrage zu MARHABA..." />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] text-white text-sm font-semibold transition-colors"
                >
                  Nachricht lokal absenden
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
