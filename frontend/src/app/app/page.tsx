"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  Store as StoreIcon,
  Truck,
  Upload,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { API_BASE, apiRequest, clearSession, formatDateDE, formatEUR, getSession } from "@/lib/api";

type Tab = "overview" | "products" | "orders" | "store" | "customers" | "settings";

interface StoreItem {
  id: string;
  slug: string;
  subdomain: string;
  local_url: string;
  display_name: string;
  tagline: string | null;
  primary_color: string;
  accent_color: string;
  pricing_mode: string;
  tax_mode: string;
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  is_public: boolean;
  status: string;
}

interface ProductItem {
  id: string;
  sku: string;
  barcode: string | null;
  pos_name: string;
  online_title: string;
  slug: string;
  online_description: string | null;
  price_amount: string;
  tax_rate: string;
  tax_class: string;
  is_published_online: boolean;
  is_active_pos: boolean;
  inventory: {
    physical_stock: string;
    reserved_online_stock: string;
    safety_stock: string;
    available_online_stock: string;
  } | null;
  images: { id: string; url: string; alt_text: string | null }[];
}

interface OrderItem {
  id: string;
  order_number: string;
  status: string;
  fulfillment_type: string;
  payment_method: string;
  payment_status: string;
  total_amount: string;
  tax_amount: string;
  shipping_amount: string;
  customer_name: string;
  customer_phone: string | null;
  tracking_reference: string | null;
  sale_converted_at: string | null;
  created_at: string;
  items: { id: string; sku: string; product_title: string; quantity: string; gross_amount: string }[];
  payments: {
    id: string;
    payment_method: string;
    payment_status: string;
    settlement_status: string;
    collection_channel: string;
    amount: string;
    refunded_amount: string;
  }[];
}

export default function MerchantDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [activeStore, setActiveStore] = useState<StoreItem | null>(null);
  const [overview, setOverview] = useState<Record<string, any> | null>(null);
  const [reconciliation, setReconciliation] = useState<Record<string, string> | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Forms
  const [newProd, setNewProd] = useState({
    sku: "",
    pos_name: "",
    online_description: "",
    price_amount: "19.90",
    tax_rate: "19.00",
    tax_class: "STANDARD",
    initial_stock: "15.000",
    safety_stock: "1.000",
    category_id: "",
  });
  const [newCatName, setNewCatName] = useState("");
  const [newZone, setNewZone] = useState({ name: "", price_amount: "4.90", estimated_days: "2-3 Werktage", is_pickup: false });
  const [newDevice, setNewDevice] = useState({ device_name: "Hauptkasse Windows", pos_machine_id: "WLP-DEMO-0001-0002-0003" });
  const [createdDeviceToken, setCreatedDeviceToken] = useState<string | null>(null);
  const [storeForm, setStoreForm] = useState({
    display_name: "",
    tagline: "",
    primary_color: "#234292",
    accent_color: "#38CAC8",
    contact_email: "",
    contact_phone: "",
    is_public: true,
  });

  const loadStoreData = useCallback(async (store: StoreItem) => {
    const sid = store.id;
    const [ov, rec, prods, cats, ords, custs, zns, devs] = await Promise.all([
      apiRequest<any>(`/stores/${sid}/overview`),
      apiRequest<any>(`/stores/${sid}/reports/financial-reconciliation`),
      apiRequest<ProductItem[]>(`/stores/${sid}/products`),
      apiRequest<any[]>(`/stores/${sid}/categories`),
      apiRequest<OrderItem[]>(`/stores/${sid}/orders`),
      apiRequest<any[]>(`/stores/${sid}/customers`),
      apiRequest<any[]>(`/stores/${sid}/shipping-zones`),
      apiRequest<any[]>(`/stores/${sid}/devices`),
    ]);
    setOverview(ov);
    setReconciliation(rec);
    setProducts(prods);
    setCategories(cats);
    setOrders(ords);
    setCustomers(custs);
    setZones(zns);
    setDevices(devs);
    setStoreForm({
      display_name: store.display_name,
      tagline: store.tagline || "",
      primary_color: store.primary_color,
      accent_color: store.accent_color,
      contact_email: store.contact_email || "",
      contact_phone: store.contact_phone || "",
      is_public: store.is_public,
    });
  }, []);

  const bootstrap = useCallback(async () => {
    const session = getSession();
    if (!session) {
      router.push("/login");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await apiRequest<StoreItem[]>("/stores");
      setStores(list);
      if (list.length > 0) {
        const chosen = list[0];
        setActiveStore(chosen);
        await loadStoreData(chosen);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sitzung abgelaufen.");
    } finally {
      setLoading(false);
    }
  }, [loadStoreData, router]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  function notify(msg: string) {
    setStatusMsg(msg);
    setErrorMsg(null);
    setTimeout(() => setStatusMsg(null), 4000);
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/products`, {
        method: "POST",
        body: {
          ...newProd,
          currency_code: "EUR",
          category_id: newProd.category_id || null,
        },
      });
      setNewProd({
        sku: "",
        pos_name: "",
        online_description: "",
        price_amount: "19.90",
        tax_rate: "19.00",
        tax_class: "STANDARD",
        initial_stock: "15.000",
        safety_stock: "1.000",
        category_id: "",
      });
      await loadStoreData(activeStore);
      notify("Produkt erfolgreich angelegt.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Fehler beim Anlegen.");
    }
  }

  async function handleUploadProductImage(productId: string, file: File) {
    if (!activeStore) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("is_primary", "true");
    try {
      await apiRequest(`/stores/${activeStore.id}/products/${productId}/images`, {
        method: "POST",
        body: fd,
        isFormData: true,
      });
      await loadStoreData(activeStore);
      notify("Produktbild hochgeladen & EXIF-bereinigt.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload fehlgeschlagen.");
    }
  }

  async function handleArchiveProduct(productId: string) {
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/products/${productId}`, { method: "DELETE" });
      await loadStoreData(activeStore);
      notify("Produkt archiviert.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Archivierung fehlgeschlagen.");
    }
  }

  async function handleOrderTransition(orderId: string, toStatus: string) {
    if (!activeStore) return;
    try {
      const tracking = toStatus === "SHIPPED" ? `DE-MAN-${Date.now().toString().slice(-6)}` : undefined;
      await apiRequest(`/stores/${activeStore.id}/orders/${orderId}/transition`, {
        method: "POST",
        body: { to_status: toStatus, tracking_reference: tracking },
      });
      await loadStoreData(activeStore);
      notify(`Bestellstatus aktualisiert: ${toStatus}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Statuswechsel nicht erlaubt.");
    }
  }

  async function handleConfirmPayment(paymentId: string, method: string) {
    if (!activeStore) return;
    try {
      const path =
        method === "bank_transfer"
          ? `/stores/${activeStore.id}/payments/${paymentId}/confirm-bank-transfer`
          : `/stores/${activeStore.id}/payments/${paymentId}/confirm-cod-collection`;
      await apiRequest(path, {
        method: "POST",
        body: { transaction_reference: `REF-${Date.now().toString().slice(-6)}` },
      });
      await loadStoreData(activeStore);
      notify("Zahlung im Cloud-Zahlungsbuch bestätigt.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Bestätigung fehlgeschlagen.");
    }
  }

  async function handleSaveStore(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) return;
    try {
      const updated = await apiRequest<StoreItem>(`/stores/${activeStore.id}`, {
        method: "PATCH",
        body: {
          ...storeForm,
          contact_email: storeForm.contact_email || null,
        },
      });
      setActiveStore(updated);
      await loadStoreData(updated);
      notify("Shop-Einstellungen gespeichert.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Speichern fehlgeschlagen.");
    }
  }

  async function handleAddZone(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/shipping-zones`, {
        method: "POST",
        body: newZone,
      });
      setNewZone({ name: "", price_amount: "4.90", estimated_days: "2-3 Werktage", is_pickup: false });
      await loadStoreData(activeStore);
      notify("Versandzone angelegt.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Fehler bei Versandzone.");
    }
  }

  async function handleRegisterDevice(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStore) return;
    try {
      const res = await apiRequest<any>(`/stores/${activeStore.id}/devices`, {
        method: "POST",
        body: newDevice,
      });
      setCreatedDeviceToken(res.device_token || null);
      await loadStoreData(activeStore);
      notify("Primäres POS-Gerät registriert.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Geräteregistrierung fehlgeschlagen.");
    }
  }

  async function handleRevokeDevice(deviceId: string) {
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/devices/${deviceId}/revoke`, { method: "POST" });
      await loadStoreData(activeStore);
      notify("POS-Gerät widerrufen.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Widerruf fehlgeschlagen.");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] text-slate-600 text-sm">
        MARHABA Händler-Dashboard wird geladen...
      </div>
    );
  }

  const filteredProducts = products.filter(
    (p) =>
      !searchQ.trim() ||
      p.online_title.toLowerCase().includes(searchQ.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQ.toLowerCase())
  );

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] text-[#0F172A]">
      {/* SIDEBAR */}
      <aside className="w-64 bg-[#0B1528] text-slate-200 hidden md:flex flex-col justify-between p-5 shrink-0">
        <div className="space-y-6">
          <Link href="/">
            <BrandLogo dark size="sm" />
          </Link>

          {activeStore && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <div className="text-xs font-semibold text-white truncate">{activeStore.display_name}</div>
              <div className="text-[11px] font-mono text-[#38CAC8] truncate">{activeStore.slug}.localhost:3000</div>
              <Link
                href={`/s/${activeStore.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white pt-1"
              >
                Online-Shop öffnen <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          <nav className="space-y-1">
            {[
              { id: "overview", label: "Übersicht", icon: LayoutDashboard },
              { id: "products", label: "Produkte & Kategorien", icon: Package },
              { id: "orders", label: "Bestellungen & Zahlungen", icon: ShoppingCart },
              { id: "store", label: "Shop & Versand", icon: StoreIcon },
              { id: "customers", label: "Kunden", icon: Users },
              { id: "settings", label: "Einstellungen & POS", icon: Settings },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as Tab)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-left whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? "bg-[#234292] text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => {
            clearSession();
            router.push("/login");
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Abmelden
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-[#0B1528]">Händler-Dashboard</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
              DE · EUR (€)
            </span>
          </div>
          <div className="flex items-center gap-2">
            {activeStore && (
              <Link
                href={`/s/${activeStore.slug}`}
                target="_blank"
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#234292] hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                Storefront-Vorschau <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => activeStore && loadStoreData(activeStore)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Aktualisieren"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="md:hidden bg-[#0B1528] text-white px-4 py-2.5 flex gap-2 overflow-x-auto">
          {[
            { id: "overview", label: "Übersicht" },
            { id: "products", label: "Produkte" },
            { id: "orders", label: "Bestellungen" },
            { id: "store", label: "Shop" },
            { id: "customers", label: "Kunden" },
            { id: "settings", label: "POS" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTab(m.id as Tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                tab === m.id ? "bg-[#234292] text-white" : "bg-white/10 text-slate-300"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {tab === "overview" && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Bestellungen gesamt", value: overview.kpis.total_orders, sub: `${overview.kpis.pending_orders} offen` },
                  { label: "Versendeter Umsatz", value: formatEUR(overview.kpis.dispatched_revenue_eur), sub: `Bestellvolumen: ${formatEUR(overview.kpis.gross_order_volume_eur)}` },
                  { label: "Aktive Produkte", value: overview.kpis.total_products, sub: `${overview.kpis.low_stock_products} niedriger Bestand` },
                  { label: "Kunden", value: overview.kpis.total_customers, sub: `POS-Geräte: ${overview.pos_sync.active_devices}/${overview.pos_sync.max_primary_devices_wave1}` },
                ].map((k) => (
                  <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">{k.label}</div>
                    <div className="mt-2 text-2xl font-bold text-[#0B1528]">{k.value}</div>
                    <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
                  </div>
                ))}
              </div>

              {reconciliation && (
                <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
                  <h2 className="text-base font-bold text-[#0B1528] mb-4">
                    Cloud-Zahlungs- &amp; Abgleichsbuch (Wave 1 · EUR)
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-xs text-slate-500">Versendete Umsätze</div>
                      <div className="font-bold mt-1">{formatEUR(reconciliation.dispatched_sales_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50">
                      <div className="text-xs text-emerald-700">Eingegangen</div>
                      <div className="font-bold text-emerald-900 mt-1">{formatEUR(reconciliation.collected_payments_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50">
                      <div className="text-xs text-amber-800">Offene Nachnahme (COD)</div>
                      <div className="font-bold text-amber-950 mt-1">{formatEUR(reconciliation.pending_cod_collections_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-50">
                      <div className="text-xs text-blue-800">Externe Überweisungen</div>
                      <div className="font-bold text-blue-950 mt-1">{formatEUR(reconciliation.external_prepaid_settlements_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50">
                      <div className="text-xs text-rose-800">Erstattungen</div>
                      <div className="font-bold text-rose-950 mt-1">{formatEUR(reconciliation.refunds_total_eur)}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-[#0B1528] mb-3">Letzte Aktivitäten (Audit-Protokoll)</h2>
                <div className="divide-y divide-slate-100 text-sm">
                  {overview.recent_activity.map((a: any) => (
                    <div key={a.id} className="py-2.5 flex items-center justify-between">
                      <span className="font-mono text-xs text-[#234292]">{a.action}</span>
                      <span className="text-xs text-slate-500">{formatDateDE(a.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {tab === "products" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={handleCreateProduct} className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                  <h2 className="text-base font-bold text-[#0B1528] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#234292]" /> Neues Produkt anlegen (EUR · DE MwSt)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input required placeholder="SKU (z. B. PROD-101)" value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <input required placeholder="Produktname" value={newProd.pos_name} onChange={(e) => setNewProd({ ...newProd, pos_name: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <input required type="number" step="0.01" placeholder="Preis (EUR)" value={newProd.price_amount} onChange={(e) => setNewProd({ ...newProd, price_amount: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <select value={newProd.tax_rate} onChange={(e) => setNewProd({ ...newProd, tax_rate: e.target.value, tax_class: e.target.value === "7.00" ? "REDUCED" : e.target.value === "0.00" ? "EXEMPT" : "STANDARD" })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                      <option value="19.00">19% MwSt (Regelsteuersatz)</option>
                      <option value="7.00">7% MwSt (Ermäßigt)</option>
                      <option value="0.00">0% MwSt (Steuerfrei)</option>
                    </select>
                    <input required type="number" step="1" placeholder="Anfangsbestand" value={newProd.initial_stock} onChange={(e) => setNewProd({ ...newProd, initial_stock: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <select value={newProd.category_id} onChange={(e) => setNewProd({ ...newProd, category_id: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                      <option value="">Ohne Kategorie</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <textarea placeholder="Online-Produktbeschreibung" value={newProd.online_description} onChange={(e) => setNewProd({ ...newProd, online_description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" rows={2} />
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold hover:bg-[#1A3374]">
                    Produkt speichern
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                  <h2 className="text-base font-bold text-[#0B1528]">Kategorien</h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!activeStore || !newCatName.trim()) return;
                      await apiRequest(`/stores/${activeStore.id}/categories`, {
                        method: "POST",
                        body: { name: newCatName },
                      });
                      setNewCatName("");
                      await loadStoreData(activeStore);
                      notify("Kategorie erstellt.");
                    }}
                    className="flex gap-2"
                  >
                    <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Neue Kategorie" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <button type="submit" className="px-3.5 py-2 rounded-xl bg-[#101E3F] text-white text-sm font-semibold">+</button>
                  </form>
                  <ul className="space-y-1.5 text-sm">
                    {categories.map((c) => (
                      <li key={c.id} className="px-3 py-2 rounded-lg bg-slate-50 flex justify-between">
                        <span>{c.name}</span>
                        <span className="font-mono text-xs text-slate-400">{c.slug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-[#0B1528]">Produktkatalog ({filteredProducts.length})</h2>
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Nach Name oder SKU suchen..." className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm w-64" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 pr-4">Produkt</th>
                        <th className="py-2.5 pr-4">Preis / MwSt</th>
                        <th className="py-2.5 pr-4">Bestand (Online)</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Aktionen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              {p.images[0] ? (
                                <img src={`${API_BASE.replace("/api/v1", "")}${p.images[0].url}`} alt={p.online_title} className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">IMG</div>
                              )}
                              <div>
                                <div className="font-semibold text-[#0B1528]">{p.online_title}</div>
                                <div className="text-xs font-mono text-slate-500">{p.sku}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-semibold">{formatEUR(p.price_amount)}</div>
                            <div className="text-xs text-slate-500">{p.tax_rate}% MwSt</div>
                          </td>
                          <td className="py-3 pr-4 text-xs">
                            <div>Verfügbar: <strong>{p.inventory ? parseFloat(p.inventory.available_online_stock) : 0}</strong></div>
                            <div className="text-slate-500">Reserviert: {p.inventory ? parseFloat(p.inventory.reserved_online_stock) : 0}</div>
                          </td>
                          <td className="py-3 pr-4">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_published_online && p.is_active_pos ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                              {p.is_published_online && p.is_active_pos ? "Online" : "Archiviert"}
                            </span>
                          </td>
                          <td className="py-3 text-right space-x-2">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50">
                              <Upload className="w-3.5 h-3.5" /> Bild
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadProductImage(p.id, f);
                                }}
                              />
                            </label>
                            {p.is_active_pos && (
                              <button type="button" onClick={() => handleArchiveProduct(p.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs text-rose-700 hover:bg-rose-50">
                                <Archive className="w-3.5 h-3.5" /> Archiv
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#0B1528]">Eingehende Online-Bestellungen ({orders.length})</h2>
              {orders.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                  Noch keine Online-Bestellungen eingegangen. Testen Sie den Checkout direkt in Ihrer Storefront!
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-[#0B1528]">{o.order_number}</span>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#234292]/10 text-[#234292] font-semibold">
                            {o.status}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {o.fulfillment_type === "PICKUP" ? "Abholung" : "Versand"}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {o.customer_name} · {o.customer_phone} · {formatDateDE(o.created_at)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-[#0B1528]">{formatEUR(o.total_amount)}</div>
                        <div className="text-xs text-slate-500">
                          {o.payment_method === "cod" ? "Nachnahme (COD)" : "Banküberweisung"} · {o.payment_status}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs bg-slate-50 rounded-xl p-3 space-y-1">
                      {o.items.map((it) => (
                        <div key={it.id} className="flex justify-between">
                          <span>{parseFloat(it.quantity)}× {it.product_title} ({it.sku})</span>
                          <span className="font-semibold">{formatEUR(it.gross_amount)}</span>
                        </div>
                      ))}
                      {o.sale_converted_at && (
                        <div className="pt-2 border-t border-slate-200 text-emerald-700 font-medium">
                          Verkaufsbuchung bei Versand/Übergabe erfolgt am {formatDateDE(o.sale_converted_at)}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {o.status === "NEW" && (
                        <>
                          <button type="button" onClick={() => handleOrderTransition(o.id, "ACCEPTED")} className="px-3.5 py-1.5 rounded-lg bg-[#234292] text-white text-xs font-semibold">
                            Annehmen (Bestand reserviert)
                          </button>
                          <button type="button" onClick={() => handleOrderTransition(o.id, "REJECTED")} className="px-3.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold">
                            Ablehnen
                          </button>
                        </>
                      )}
                      {o.status === "ACCEPTED" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "READY_FOR_SHIPPING")} className="px-3.5 py-1.5 rounded-lg bg-[#101E3F] text-white text-xs font-semibold">
                          Versand- / Abholbereit markieren
                        </button>
                      )}
                      {o.status === "READY_FOR_SHIPPING" && o.fulfillment_type === "SHIPPING" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "SHIPPED")} className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" /> Versenden (Verkauf buchen)
                        </button>
                      )}
                      {o.status === "READY_FOR_SHIPPING" && o.fulfillment_type === "PICKUP" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "DELIVERED")} className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          Übergabe bestätigen (Verkauf buchen)
                        </button>
                      )}
                      {["NEW", "ACCEPTED", "PROCESSING", "READY_FOR_SHIPPING"].includes(o.status) && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "CANCELLED")} className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium">
                          Stornieren (Bestand freigeben)
                        </button>
                      )}
                      {o.payments[0] && o.payments[0].payment_status !== "PAID" && o.payments[0].payment_status !== "REFUNDED" && (
                        <button
                          type="button"
                          onClick={() => handleConfirmPayment(o.payments[0].id, o.payments[0].payment_method)}
                          className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                        >
                          {o.payments[0].payment_method === "bank_transfer" ? "Überweisung bestätigen" : "Nachnahme-Eingang bestätigen"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB: STORE & SHIPPING */}
          {tab === "store" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleSaveStore} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1528]">Shop-Identität &amp; Branding</h2>
                <input value={storeForm.display_name} onChange={(e) => setStoreForm({ ...storeForm, display_name: e.target.value })} placeholder="Shop-Name" className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
                <input value={storeForm.tagline} onChange={(e) => setStoreForm({ ...storeForm, tagline: e.target.value })} placeholder="Untertitel / Slogan" className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-slate-700">
                    Primärfarbe
                    <input type="color" value={storeForm.primary_color} onChange={(e) => setStoreForm({ ...storeForm, primary_color: e.target.value })} className="mt-1 block w-full h-10 rounded-lg border border-slate-300" />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    Akzentfarbe
                    <input type="color" value={storeForm.accent_color} onChange={(e) => setStoreForm({ ...storeForm, accent_color: e.target.value })} className="mt-1 block w-full h-10 rounded-lg border border-slate-300" />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={storeForm.is_public} onChange={(e) => setStoreForm({ ...storeForm, is_public: e.target.checked })} />
                  Online-Shop öffentlich erreichbar
                </label>
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold">
                  Änderungen speichern
                </button>
              </form>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1528]">Versandzonen (Deutschland · Manuell)</h2>
                <form onSubmit={handleAddZone} className="space-y-3">
                  <input required value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} placeholder="Name (z. B. Express Deutschland)" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" step="0.01" value={newZone.price_amount} onChange={(e) => setNewZone({ ...newZone, price_amount: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <input value={newZone.estimated_days} onChange={(e) => setNewZone({ ...newZone, estimated_days: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[#101E3F] text-white text-xs font-semibold">
                    Versandzone hinzufügen
                  </button>
                </form>
                <ul className="divide-y divide-slate-100 text-sm">
                  {zones.map((z) => (
                    <li key={z.id} className="py-2.5 flex justify-between">
                      <div>
                        <div className="font-medium">{z.name}</div>
                        <div className="text-xs text-slate-500">{z.estimated_days}</div>
                      </div>
                      <span className="font-semibold">{formatEUR(z.price_amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* TAB: CUSTOMERS */}
          {tab === "customers" && (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#0B1528]">Kundenverzeichnis ({customers.length})</h2>
              <div className="divide-y divide-slate-100 text-sm">
                {customers.map((c) => (
                  <div key={c.id} className="py-3 flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{c.full_name}</div>
                      <div className="text-xs text-slate-500">{c.email || "—"} · {c.phone || "—"}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{formatEUR(c.total_spent_eur)}</div>
                      <div className="text-xs text-slate-500">{c.order_count} Bestellungen</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: SETTINGS & POS DEVICES */}
          {tab === "settings" && (
            <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0B1528]">POS-Geräteregistrierung (Wave 1: 1 Primärgerät pro Shop)</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Hinweis: Die Desktop-Integration in MARHABA POS erfolgt in Phase 4 über diese API-Schnittstelle. Das bestehende MARHABA POS bleibt unverändert.
                </p>
              </div>
              {createdDeviceToken && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
                  <strong>Einmaliges Geräte-Token (sicher aufbewahren):</strong>{" "}
                  <code className="font-mono break-all">{createdDeviceToken}</code>
                </div>
              )}
              <form onSubmit={handleRegisterDevice} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={newDevice.device_name} onChange={(e) => setNewDevice({ ...newDevice, device_name: e.target.value })} placeholder="Gerätename" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                <input required value={newDevice.pos_machine_id} onChange={(e) => setNewDevice({ ...newDevice, pos_machine_id: e.target.value })} placeholder="WLP-XXXX-XXXX-XXXX-XXXX" className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#234292] text-white text-sm font-semibold">
                  POS-Gerät registrieren
                </button>
              </form>
              <div className="divide-y divide-slate-100 text-sm">
                {devices.map((d) => (
                  <div key={d.id} className="py-3 flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{d.device_name}</div>
                      <div className="text-xs font-mono text-slate-500">{d.pos_machine_id} · Status: {d.status}</div>
                    </div>
                    {d.status === "ACTIVE" && (
                      <button type="button" onClick={() => handleRevokeDevice(d.id)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs text-rose-700">
                        Widerrufen
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
