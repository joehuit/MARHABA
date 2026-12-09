"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Store } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { useLocale } from "@/i18n/LocaleContext";
import { apiRequest, saveSession, StoredSession } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { t, locale } = useLocale();
  const a = t.auth;
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    merchant_legal_name: "",
    initial_store_slug: "",
    initial_store_name: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<StoredSession>("/auth/register", {
        method: "POST",
        token: null,
        body: {
          ...form,
          preferred_language: locale,
        },
      });
      saveSession(res);
      router.push("/app");
    } catch (err) {
      setError(err instanceof Error ? err.message : a.regError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicShell>
      <section className="mx-auto max-w-lg px-4 py-10 sm:py-14">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <div className="w-10 h-10 rounded-xl bg-[#101E3F] text-[#38CAC8] flex items-center justify-center mb-3">
              <Store className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B1528]">{a.regTitle}</h1>
            <p className="text-sm text-slate-600">{a.regSubtitle}</p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{a.fullName}</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder={a.fullNamePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{a.email}</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={a.emailPlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] ltr-isolate"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{a.passwordMin}</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{a.companyName}</label>
              <input
                required
                value={form.merchant_legal_name}
                onChange={(e) => setForm({ ...form, merchant_legal_name: e.target.value })}
                placeholder={a.companyPlaceholder}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{a.storeName}</label>
                <input
                  required
                  value={form.initial_store_name}
                  onChange={(e) => setForm({ ...form, initial_store_name: e.target.value })}
                  placeholder={a.storeNamePlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{a.storeSlug}</label>
                <input
                  required
                  value={form.initial_store_slug}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      initial_store_slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    })
                  }
                  placeholder={a.storeSlugPlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono min-h-[44px] ltr-isolate"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {a.localHint}{" "}
                  <code className="ltr-isolate">{form.initial_store_slug || "mein-shop"}.localhost:3000</code>
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              {loading ? a.regBusy : a.regBtn}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600">
            {a.haveAccount}{" "}
            <Link href="/login" className="font-semibold text-[#234292] hover:underline">
              {a.loginNowLink}
            </Link>
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
