"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Lock } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { useLocale } from "@/i18n/LocaleContext";
import { apiRequest, saveSession, StoredSession } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLocale();
  const a = t.auth;
  const [email, setEmail] = useState("merchant@marhaba-demo.de");
  const [password, setPassword] = useState("MerchantMarhaba2026!");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<StoredSession>("/auth/login", {
        method: "POST",
        token: null,
        body: { email, password },
      });
      saveSession(res);
      if (res.user.is_platform_admin) {
        router.push("/admin");
      } else {
        router.push("/app");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : a.loginError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicShell>
      <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-1">
            <div className="w-10 h-10 rounded-xl bg-[#101E3F] text-[#38CAC8] flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-[#0B1528]">{a.loginTitle}</h1>
            <p className="text-sm text-slate-600">{a.loginSubtitle}</p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{a.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] ltr-isolate focus:outline-none focus:ring-2 focus:ring-[#234292]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">{a.password}</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:outline-none focus:ring-2 focus:ring-[#234292]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#234292] hover:bg-[#1A3374] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              {loading ? a.loginBusy : a.loginBtn}
            </button>
          </form>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
            <div className="font-semibold text-slate-800">{a.demoHeading}</div>
            <div>
              {a.demoMerchant}{" "}
              <code className="font-mono ltr-isolate">merchant@marhaba-demo.de</code> /{" "}
              <code className="font-mono ltr-isolate">MerchantMarhaba2026!</code>
            </div>
            <div>
              {a.demoAdmin}{" "}
              <code className="font-mono ltr-isolate">admin@marhaba-demo.de</code> /{" "}
              <code className="font-mono ltr-isolate">AdminMarhaba2026!</code>
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            {a.noAccount}{" "}
            <Link href="/register" className="font-semibold text-[#234292] hover:underline">
              {a.createAccountLink}
            </Link>
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
