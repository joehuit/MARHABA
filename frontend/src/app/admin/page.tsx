"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Activity, LogOut, ShieldAlert, ShieldCheck, Store, Users } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLocale } from "@/i18n/LocaleContext";
import { apiRequest, clearSession, getSession } from "@/lib/api";

export default function AdminPortalPage() {
  const router = useRouter();
  const { t, formatMoney, formatDate } = useLocale();
  const a = t.admin;

  const [overview, setOverview] = useState<any | null>(null);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [health, setHealth] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    const sess = getSession();
    if (!sess) {
      router.push("/login");
      return;
    }
    if (!sess.user.is_platform_admin) {
      setError(a.accessDeniedMsg);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ov, m, s, p, al, h] = await Promise.all([
        apiRequest<any>("/admin/overview"),
        apiRequest<any[]>("/admin/merchants"),
        apiRequest<any[]>("/admin/stores"),
        apiRequest<any[]>("/admin/plans"),
        apiRequest<any[]>("/admin/audit-logs?limit=25"),
        apiRequest<any>("/admin/system/health"),
      ]);
      setOverview(ov);
      setMerchants(m);
      setStores(s);
      setPlans(p);
      setAuditLogs(al);
      setHealth(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : a.accessDeniedMsg);
    } finally {
      setLoading(false);
    }
  }, [router, a.accessDeniedMsg]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function toggleStore(storeId: string, currentStatus: string) {
    const action = currentStatus === "ACTIVE" ? "suspend" : "activate";
    await apiRequest(`/admin/stores/${storeId}/${action}`, {
      method: "POST",
      body: { reason: "Admin status toggle via MARHABA ADMIN" },
    });
    await loadAll();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-600 px-4 text-center">
        {a.loading}
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F9FC]">
        <div className="max-w-md w-full rounded-2xl bg-white border border-rose-200 p-6 sm:p-8 text-center space-y-4">
          <div className="flex justify-end">
            <LanguageSelector compact />
          </div>
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#0B1528]">{a.accessDeniedTitle}</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link href="/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold">
            {a.loginAsAdminBtn}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A] overflow-x-clip">
      <header className="min-h-16 bg-[#0B1528] text-white px-4 sm:px-6 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link href="/" className="shrink-0">
            <BrandLogo dark size="sm" />
          </Link>
          <span className="hidden sm:inline-flex text-xs px-2.5 py-0.5 rounded-full bg-[#38CAC8]/20 text-[#38CAC8] font-semibold whitespace-nowrap">
            {a.badge}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSelector dark compact />
          <button
            type="button"
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-2.5 py-2 rounded-lg hover:bg-white/10"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.common.logout}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {overview && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 shrink-0" /> {a.merchants}
              </div>
              <div className="text-2xl font-bold mt-1 ltr-isolate">{overview.metrics.merchants_total}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 shrink-0" /> {a.stores}
              </div>
              <div className="text-2xl font-bold mt-1 ltr-isolate">
                {overview.metrics.stores_public} / {overview.metrics.stores_total}
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 shrink-0" /> {a.orders}
              </div>
              <div className="text-2xl font-bold mt-1 ltr-isolate">{overview.metrics.orders_total}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> {a.systemHealth}
              </div>
              <div className="text-sm sm:text-lg font-bold text-emerald-700 mt-1 break-words ltr-isolate">
                {health?.status || "ok"} ({health?.database_dialect})
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold">
              {a.tenantsTitle} ({merchants.length})
            </h2>
            <div className="divide-y divide-slate-100 text-sm">
              {stores.map((s) => (
                <div key={s.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{s.display_name}</div>
                    <div className="text-xs font-mono text-slate-500 break-all ltr-isolate">
                      {s.slug}.localhost:3000 · {s.status}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStore(s.id, s.status)}
                    className={`self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                      s.status === "ACTIVE" ? "border border-rose-200 text-rose-700" : "bg-emerald-600 text-white"
                    }`}
                  >
                    {s.status === "ACTIVE" ? a.suspendBtn : a.activateBtn}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold">{a.plansTitle}</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {plans.map((p) => (
                <div key={p.id} className="py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <div className="min-w-0">
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      <span className="ltr-isolate font-mono">{p.code}</span> · {a.maxProducts} {p.max_products} · {p.max_pos_devices} {a.posDevice}
                    </div>
                  </div>
                  <span className="font-bold shrink-0 ltr-isolate">
                    {formatMoney(p.monthly_price_eur)}
                    {a.perMonth}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold">
            {a.auditTitle} ({auditLogs.length})
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-mono text-[#234292] break-all ltr-isolate">
                  {l.action} ({l.entity_type})
                </span>
                <span className="text-slate-500 shrink-0 ltr-isolate">
                  {l.actor_type} · {formatDate(l.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
