"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Activity, LogOut, ShieldAlert, ShieldCheck, Store, Users } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { apiRequest, clearSession, formatDateDE, formatEUR, getSession } from "@/lib/api";

export default function AdminPortalPage() {
  const router = useRouter();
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
      setError("Zugriff verweigert: MARHABA ADMIN erfordert Plattform-Administratorrechte.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ov, m, s, p, a, h] = await Promise.all([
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
      setAuditLogs(a);
      setHealth(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin-Daten konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [router]);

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
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-600">MARHABA ADMIN wird geladen...</div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F9FC]">
        <div className="max-w-md rounded-2xl bg-white border border-rose-200 p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#0B1528]">Zugriff eingeschränkt</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link href="/login" className="inline-block px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold">
            Als Plattform-Admin anmelden
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0F172A]">
      <header className="h-16 bg-[#0B1528] text-white px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/"><BrandLogo dark size="sm" /></Link>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#38CAC8]/20 text-[#38CAC8] font-semibold">
            MARHABA ADMIN
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            clearSession();
            router.push("/login");
          }}
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
        >
          <LogOut className="w-4 h-4" /> Abmelden
        </button>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        {overview && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Händler</div>
              <div className="text-2xl font-bold mt-1">{overview.metrics.merchants_total}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5"><Store className="w-3.5 h-3.5" /> Online-Shops</div>
              <div className="text-2xl font-bold mt-1">{overview.metrics.stores_public} / {overview.metrics.stores_total}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> Bestellungen</div>
              <div className="text-2xl font-bold mt-1">{overview.metrics.orders_total}</div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Systemstatus</div>
              <div className="text-lg font-bold text-emerald-700 mt-1">{health?.status || "ok"} ({health?.database_dialect})</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold">Mandanten &amp; Online-Shops</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {stores.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{s.display_name}</div>
                    <div className="text-xs font-mono text-slate-500">{s.slug}.localhost:3000 · {s.status}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleStore(s.id, s.status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${s.status === "ACTIVE" ? "border border-rose-200 text-rose-700" : "bg-emerald-600 text-white"}`}
                  >
                    {s.status === "ACTIVE" ? "Sperren" : "Aktivieren"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold">Tarif-Grundlagen (EUR — ohne automatische Abrechnung)</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {plans.map((p) => (
                <div key={p.id} className="py-3 flex justify-between">
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.code} · max. {p.max_products} Produkte · {p.max_pos_devices} POS-Gerät</div>
                  </div>
                  <span className="font-bold">{formatEUR(p.monthly_price_eur)}/Mo.</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
          <h2 className="text-base font-bold">Plattform-Audit-Protokoll ({auditLogs.length})</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {auditLogs.map((l) => (
              <div key={l.id} className="py-2 flex justify-between gap-4">
                <span className="font-mono text-[#234292]">{l.action} ({l.entity_type})</span>
                <span className="text-slate-500">{l.actor_type} · {formatDateDE(l.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
