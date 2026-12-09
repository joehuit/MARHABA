"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { Locale, SUPPORTED_LOCALES } from "@/i18n/types";

export function LanguageSelector({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const { locale, setLocale, t } = useLocale();

  return (
    <label className="inline-flex items-center gap-1.5 relative shrink-0">
      <span className="sr-only">{t.common.languageLabel}</span>
      <Globe
        className={`w-4 h-4 shrink-0 ${dark ? "text-[#38CAC8]" : "text-slate-500"}`}
        aria-hidden="true"
      />
      <select
        aria-label={t.common.languageLabel}
        data-testid="language-selector"
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className={`rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#38CAC8] cursor-pointer transition-colors ${
          compact ? "py-1.5 px-2" : "py-1.5 ps-2 pe-2.5"
        } ${
          dark
            ? "bg-white/10 text-white border border-white/20 hover:bg-white/15"
            : "bg-white text-[#0B1528] border border-slate-200 hover:bg-slate-50"
        }`}
      >
        {SUPPORTED_LOCALES.map((item) => (
          <option
            key={item.code}
            value={item.code}
            className="bg-white text-[#0B1528]"
          >
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
