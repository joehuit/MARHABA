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
  Menu,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  Store as StoreIcon,
  Truck,
  Upload,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLocale } from "@/i18n/LocaleContext";
import { API_BASE, apiRequest, clearSession, getSession } from "@/lib/api";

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
  const { t, formatMoney, formatDate } = useLocale();
  const d = t.dashboard;

  const [tab, setTab] = useState<Tab>("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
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
      setErrorMsg(err instanceof Error ? err.message : t.auth.loginError);
    } finally {
      setLoading(false);
    }
  }, [loadStoreData, router, t.auth.loginError]);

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
      notify(d.notices.productCreated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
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
      notify(d.notices.imageUploaded);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload error");
    }
  }

  async function handleArchiveProduct(productId: string) {
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/products/${productId}`, { method: "DELETE" });
      await loadStoreData(activeStore);
      notify(d.notices.productArchived);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Archive error");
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
      notify(`${d.notices.orderUpdated}: ${toStatus}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Transition error");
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
      notify(d.notices.paymentConfirmed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Payment confirmation error");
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
      notify(d.notices.storeSaved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save error");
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
      notify(d.notices.zoneAdded);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Zone error");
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
      notify(d.notices.deviceRegistered);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Device registration error");
    }
  }

  async function handleRevokeDevice(deviceId: string) {
    if (!activeStore) return;
    try {
      await apiRequest(`/stores/${activeStore.id}/devices/${deviceId}/revoke`, { method: "POST" });
      await loadStoreData(activeStore);
      notify(d.notices.deviceRevoked);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Revoke error");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] text-slate-600 text-sm px-4 text-center">
        {d.loading}
      </div>
    );
  }

  const filteredProducts = products.filter(
    (p) =>
      !searchQ.trim() ||
      p.online_title.toLowerCase().includes(searchQ.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQ.toLowerCase())
  );

  const navItems: { id: Tab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: d.tabs.overview, shortLabel: d.shortTabs.overview, icon: LayoutDashboard },
    { id: "products", label: d.tabs.products, shortLabel: d.shortTabs.products, icon: Package },
    { id: "orders", label: d.tabs.orders, shortLabel: d.shortTabs.orders, icon: ShoppingCart },
    { id: "store", label: d.tabs.store, shortLabel: d.shortTabs.store, icon: StoreIcon },
    { id: "customers", label: d.tabs.customers, shortLabel: d.shortTabs.customers, icon: Users },
    { id: "settings", label: d.tabs.settings, shortLabel: d.shortTabs.settings, icon: Settings },
  ];

  function renderSidebarContent(onSelectTab?: () => void) {
    return (
      <>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" onClick={onSelectTab}>
              <BrandLogo dark size="sm" />
            </Link>
            {onSelectTab && (
              <button
                type="button"
                onClick={onSelectTab}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
                aria-label={t.common.cancel}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {activeStore && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
              <div className="text-xs font-semibold text-white truncate">{activeStore.display_name}</div>
              <div className="text-[11px] font-mono text-[#38CAC8] truncate ltr-isolate">
                {activeStore.slug}.localhost:3000
              </div>
              <Link
                href={`/s/${activeStore.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white pt-1"
              >
                {d.openStore} <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          )}

          {stores.length > 1 && (
            <select
              value={activeStore?.id || ""}
              onChange={(e) => {
                const chosen = stores.find((s) => s.id === e.target.value);
                if (chosen) {
                  setActiveStore(chosen);
                  loadStoreData(chosen);
                }
              }}
              className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs text-white"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id} className="text-slate-900">
                  {s.display_name}
                </option>
              ))}
            </select>
          )}

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  onSelectTab?.();
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-start whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? "bg-[#234292] text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" /> {t.common.logout}
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] text-[#0F172A] overflow-x-clip">
      {/* DESKTOP SIDEBAR */}
      <aside className="w-64 bg-[#0B1528] text-slate-200 hidden md:flex flex-col justify-between p-5 shrink-0">
        {renderSidebarContent()}
      </aside>

      {/* MOBILE SLIDE-OVER DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex bg-black/50">
          <aside className="w-72 max-w-[85vw] bg-[#0B1528] text-slate-200 h-full flex flex-col justify-between p-5 overflow-y-auto shadow-2xl">
            {renderSidebarContent(() => setDrawerOpen(false))}
          </aside>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-16 bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              data-testid="dashboard-mobile-menu"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
              aria-label={t.common.menuToggle}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#0B1528] truncate">{d.title}</h1>
            <span className="hidden sm:inline-flex text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium shrink-0 ltr-isolate">
              DE · EUR (€)
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector compact />
            {activeStore && (
              <Link
                href={`/s/${activeStore.slug}`}
                target="_blank"
                className="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#234292] hover:bg-slate-50 items-center gap-1.5 whitespace-nowrap"
              >
                {d.storePreview} <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => activeStore && loadStoreData(activeStore)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title={t.common.refresh}
              aria-label={t.common.refresh}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* MOBILE QUICK TAB STRIP */}
        <div className="md:hidden bg-[#0B1528] text-white px-3 py-2 flex gap-1.5 overflow-x-auto">
          {navItems.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setTab(m.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                tab === m.id ? "bg-[#234292] text-white" : "bg-white/10 text-slate-300"
              }`}
            >
              {m.shortLabel}
            </button>
          ))}
        </div>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6 min-w-0">
          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> <span>{statusMsg}</span>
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
                  {
                    label: d.kpi.totalOrders,
                    value: String(overview.kpis.total_orders),
                    sub: `${overview.kpis.pending_orders} ${d.kpi.openSuffix}`,
                  },
                  {
                    label: d.kpi.dispatchedRevenue,
                    value: formatMoney(overview.kpis.dispatched_revenue_eur),
                    sub: `${d.kpi.orderVolumePrefix}: ${formatMoney(overview.kpis.gross_order_volume_eur)}`,
                  },
                  {
                    label: d.kpi.activeProducts,
                    value: String(overview.kpis.total_products),
                    sub: `${overview.kpis.low_stock_products} ${d.kpi.lowStockSuffix}`,
                  },
                  {
                    label: d.kpi.customers,
                    value: String(overview.kpis.total_customers),
                    sub: `${d.kpi.posDevicesPrefix}: ${overview.pos_sync.active_devices}/${overview.pos_sync.max_primary_devices_wave1}`,
                  },
                ].map((k) => (
                  <div key={k.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">{k.label}</div>
                    <div className="mt-2 text-2xl font-bold text-[#0B1528] ltr-isolate">{k.value}</div>
                    <div className="mt-1 text-xs text-slate-500">{k.sub}</div>
                  </div>
                ))}
              </div>

              {reconciliation && (
                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
                  <h2 className="text-base font-bold text-[#0B1528] mb-4">{d.ledger.title}</h2>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 text-sm">
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-xs text-slate-500">{d.ledger.dispatched}</div>
                      <div className="font-bold mt-1 ltr-isolate">{formatMoney(reconciliation.dispatched_sales_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50">
                      <div className="text-xs text-emerald-700">{d.ledger.collected}</div>
                      <div className="font-bold text-emerald-900 mt-1 ltr-isolate">{formatMoney(reconciliation.collected_payments_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50">
                      <div className="text-xs text-amber-800">{d.ledger.pendingCod}</div>
                      <div className="font-bold text-amber-950 mt-1 ltr-isolate">{formatMoney(reconciliation.pending_cod_collections_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-50">
                      <div className="text-xs text-blue-800">{d.ledger.externalPrepaid}</div>
                      <div className="font-bold text-blue-950 mt-1 ltr-isolate">{formatMoney(reconciliation.external_prepaid_settlements_eur)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50 col-span-2 md:col-span-1">
                      <div className="text-xs text-rose-800">{d.ledger.refunds}</div>
                      <div className="font-bold text-rose-950 mt-1 ltr-isolate">{formatMoney(reconciliation.refunds_total_eur)}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
                <h2 className="text-base font-bold text-[#0B1528] mb-3">{d.recentActivity}</h2>
                <div className="divide-y divide-slate-100 text-sm">
                  {overview.recent_activity.map((a: any) => (
                    <div key={a.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="font-mono text-xs text-[#234292] break-all ltr-isolate">{a.action}</span>
                      <span className="text-xs text-slate-500 ltr-isolate shrink-0">{formatDate(a.created_at)}</span>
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
                <form onSubmit={handleCreateProduct} className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                  <h2 className="text-base font-bold text-[#0B1528] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#234292] shrink-0" /> {d.products.newTitle}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input required placeholder={d.products.skuPh} value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <input required placeholder={d.products.namePh} value={newProd.pos_name} onChange={(e) => setNewProd({ ...newProd, pos_name: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <input required type="number" step="0.01" placeholder={d.products.pricePh} value={newProd.price_amount} onChange={(e) => setNewProd({ ...newProd, price_amount: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <select value={newProd.tax_rate} onChange={(e) => setNewProd({ ...newProd, tax_rate: e.target.value, tax_class: e.target.value === "7.00" ? "REDUCED" : e.target.value === "0.00" ? "EXEMPT" : "STANDARD" })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                      <option value="19.00">{d.products.vat19}</option>
                      <option value="7.00">{d.products.vat7}</option>
                      <option value="0.00">{d.products.vat0}</option>
                    </select>
                    <input required type="number" step="1" placeholder={d.products.stockPh} value={newProd.initial_stock} onChange={(e) => setNewProd({ ...newProd, initial_stock: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <select value={newProd.category_id} onChange={(e) => setNewProd({ ...newProd, category_id: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                      <option value="">{d.products.noCategory}</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <textarea placeholder={d.products.descPh} value={newProd.online_description} onChange={(e) => setNewProd({ ...newProd, online_description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" rows={2} />
                  <button type="submit" className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold hover:bg-[#1A3374]">
                    {d.products.saveBtn}
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                  <h2 className="text-base font-bold text-[#0B1528]">{d.products.categoriesTitle}</h2>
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
                      notify(d.notices.categoryCreated);
                    }}
                    className="flex gap-2"
                  >
                    <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder={d.products.newCatPh} className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                    <button type="submit" className="px-4 py-2 rounded-xl bg-[#101E3F] text-white text-sm font-semibold shrink-0">+</button>
                  </form>
                  <ul className="space-y-1.5 text-sm">
                    {categories.map((c) => (
                      <li key={c.id} className="px-3 py-2 rounded-lg bg-slate-50 flex justify-between gap-2">
                        <span className="truncate">{c.name}</span>
                        <span className="font-mono text-xs text-slate-400 shrink-0 ltr-isolate">{c.slug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-[#0B1528]">{d.products.catalogTitle} ({filteredProducts.length})</h2>
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder={d.products.searchPh} className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm w-full sm:w-64" />
                </div>

                {/* MOBILE PRODUCT CARDS */}
                <div className="md:hidden space-y-3">
                  {filteredProducts.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {p.images[0] ? (
                            <img src={`${API_BASE.replace("/api/v1", "")}${p.images[0].url}`} alt={p.online_title} className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0" />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400 shrink-0">IMG</div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0B1528] truncate">{p.online_title}</div>
                            <div className="text-xs font-mono text-slate-500 ltr-isolate">{p.sku}</div>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${p.is_published_online && p.is_active_pos ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {p.is_published_online && p.is_active_pos ? d.products.statusOnline : d.products.statusArchived}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-lg p-2.5">
                        <div>
                          <div className="font-bold text-[#0B1528] ltr-isolate">{formatMoney(p.price_amount)}</div>
                          <div className="text-slate-500">{p.tax_rate}% {d.products.vatLabel}</div>
                        </div>
                        <div>
                          <div>{d.products.available}: <strong>{p.inventory ? parseFloat(p.inventory.available_online_stock) : 0}</strong></div>
                          <div className="text-slate-500">{d.products.reserved}: {p.inventory ? parseFloat(p.inventory.reserved_online_stock) : 0}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50">
                          <Upload className="w-3.5 h-3.5" /> {d.products.uploadImage}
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
                          <button type="button" onClick={() => handleArchiveProduct(p.id)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-xs text-rose-700 hover:bg-rose-50">
                            <Archive className="w-3.5 h-3.5" /> {d.products.archiveBtn}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* DESKTOP PRODUCT TABLE */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm text-start">
                    <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 pe-4 text-start">{d.products.colProduct}</th>
                        <th className="py-2.5 pe-4 text-start">{d.products.colPriceVat}</th>
                        <th className="py-2.5 pe-4 text-start">{d.products.colStock}</th>
                        <th className="py-2.5 pe-4 text-start">{d.products.colStatus}</th>
                        <th className="py-2.5 text-end">{d.products.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pe-4">
                            <div className="flex items-center gap-3">
                              {p.images[0] ? (
                                <img src={`${API_BASE.replace("/api/v1", "")}${p.images[0].url}`} alt={p.online_title} className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">IMG</div>
                              )}
                              <div>
                                <div className="font-semibold text-[#0B1528]">{p.online_title}</div>
                                <div className="text-xs font-mono text-slate-500 ltr-isolate">{p.sku}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pe-4">
                            <div className="font-semibold ltr-isolate">{formatMoney(p.price_amount)}</div>
                            <div className="text-xs text-slate-500">{p.tax_rate}% {d.products.vatLabel}</div>
                          </td>
                          <td className="py-3 pe-4 text-xs">
                            <div>{d.products.available}: <strong>{p.inventory ? parseFloat(p.inventory.available_online_stock) : 0}</strong></div>
                            <div className="text-slate-500">{d.products.reserved}: {p.inventory ? parseFloat(p.inventory.reserved_online_stock) : 0}</div>
                          </td>
                          <td className="py-3 pe-4">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_published_online && p.is_active_pos ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                              {p.is_published_online && p.is_active_pos ? d.products.statusOnline : d.products.statusArchived}
                            </span>
                          </td>
                          <td className="py-3 text-end space-x-2">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50">
                              <Upload className="w-3.5 h-3.5" /> {d.products.uploadImage}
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
                                <Archive className="w-3.5 h-3.5" /> {d.products.archiveBtn}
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
              <h2 className="text-base font-bold text-[#0B1528]">{d.orders.title} ({orders.length})</h2>
              {orders.length === 0 ? (
                <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                  {d.orders.empty}
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#0B1528] ltr-isolate">{o.order_number}</span>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#234292]/10 text-[#234292] font-semibold">
                            {o.status}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {o.fulfillment_type === "PICKUP" ? d.orders.pickup : d.orders.shipping}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 break-words">
                          {o.customer_name} · <span className="ltr-isolate">{o.customer_phone}</span> · <span className="ltr-isolate">{formatDate(o.created_at)}</span>
                        </div>
                      </div>
                      <div className="sm:text-end shrink-0">
                        <div className="text-lg font-bold text-[#0B1528] ltr-isolate">{formatMoney(o.total_amount)}</div>
                        <div className="text-xs text-slate-500">
                          {o.payment_method === "cod" ? d.orders.cod : d.orders.bankTransfer} · {o.payment_status}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs bg-slate-50 rounded-xl p-3 space-y-1">
                      {o.items.map((it) => (
                        <div key={it.id} className="flex justify-between gap-2">
                          <span className="min-w-0 break-words">
                            {parseFloat(it.quantity)}× {it.product_title} (<span className="ltr-isolate font-mono">{it.sku}</span>)
                          </span>
                          <span className="font-semibold shrink-0 ltr-isolate">{formatMoney(it.gross_amount)}</span>
                        </div>
                      ))}
                      {o.sale_converted_at && (
                        <div className="pt-2 border-t border-slate-200 text-emerald-700 font-medium">
                          {d.orders.saleConvertedAt} <span className="ltr-isolate">{formatDate(o.sale_converted_at)}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {o.status === "NEW" && (
                        <>
                          <button type="button" onClick={() => handleOrderTransition(o.id, "ACCEPTED")} className="px-3.5 py-2 rounded-lg bg-[#234292] text-white text-xs font-semibold">
                            {d.orders.acceptBtn}
                          </button>
                          <button type="button" onClick={() => handleOrderTransition(o.id, "REJECTED")} className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold">
                            {d.orders.rejectBtn}
                          </button>
                        </>
                      )}
                      {o.status === "ACCEPTED" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "READY_FOR_SHIPPING")} className="px-3.5 py-2 rounded-lg bg-[#101E3F] text-white text-xs font-semibold">
                          {d.orders.readyBtn}
                        </button>
                      )}
                      {o.status === "READY_FOR_SHIPPING" && o.fulfillment_type === "SHIPPING" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "SHIPPED")} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5" /> {d.orders.shipBtn}
                        </button>
                      )}
                      {o.status === "READY_FOR_SHIPPING" && o.fulfillment_type === "PICKUP" && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "DELIVERED")} className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          {d.orders.handoverBtn}
                        </button>
                      )}
                      {["NEW", "ACCEPTED", "PROCESSING", "READY_FOR_SHIPPING"].includes(o.status) && (
                        <button type="button" onClick={() => handleOrderTransition(o.id, "CANCELLED")} className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium">
                          {d.orders.cancelBtn}
                        </button>
                      )}
                      {o.payments[0] && o.payments[0].payment_status !== "PAID" && o.payments[0].payment_status !== "REFUNDED" && (
                        <button
                          type="button"
                          onClick={() => handleConfirmPayment(o.payments[0].id, o.payments[0].payment_method)}
                          className="px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                        >
                          {o.payments[0].payment_method === "bank_transfer" ? d.orders.confirmBankBtn : d.orders.confirmCodBtn}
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
              <form onSubmit={handleSaveStore} className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1528]">{d.storeTab.identityTitle}</h2>
                <input value={storeForm.display_name} onChange={(e) => setStoreForm({ ...storeForm, display_name: e.target.value })} placeholder={d.storeTab.namePh} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
                <input value={storeForm.tagline} onChange={(e) => setStoreForm({ ...storeForm, tagline: e.target.value })} placeholder={d.storeTab.taglinePh} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-semibold text-slate-700">
                    {d.storeTab.primaryColor}
                    <input type="color" value={storeForm.primary_color} onChange={(e) => setStoreForm({ ...storeForm, primary_color: e.target.value })} className="mt-1 block w-full h-10 rounded-lg border border-slate-300" />
                  </label>
                  <label className="text-xs font-semibold text-slate-700">
                    {d.storeTab.accentColor}
                    <input type="color" value={storeForm.accent_color} onChange={(e) => setStoreForm({ ...storeForm, accent_color: e.target.value })} className="mt-1 block w-full h-10 rounded-lg border border-slate-300" />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={storeForm.is_public} onChange={(e) => setStoreForm({ ...storeForm, is_public: e.target.checked })} />
                  {d.storeTab.publicToggle}
                </label>
                <button type="submit" className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold">
                  {d.storeTab.saveBtn}
                </button>
              </form>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
                <h2 className="text-base font-bold text-[#0B1528]">{d.storeTab.zonesTitle}</h2>
                <form onSubmit={handleAddZone} className="space-y-3">
                  <input required value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} placeholder={d.storeTab.zoneNamePh} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" step="0.01" value={newZone.price_amount} onChange={(e) => setNewZone({ ...newZone, price_amount: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <input value={newZone.estimated_days} onChange={(e) => setNewZone({ ...newZone, estimated_days: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                  </div>
                  <button type="submit" className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#101E3F] text-white text-xs font-semibold">
                    {d.storeTab.addZoneBtn}
                  </button>
                </form>
                <ul className="divide-y divide-slate-100 text-sm">
                  {zones.map((z) => (
                    <li key={z.id} className="py-2.5 flex justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{z.name}</div>
                        <div className="text-xs text-slate-500">{z.estimated_days}</div>
                      </div>
                      <span className="font-semibold shrink-0 ltr-isolate">{formatMoney(z.price_amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* TAB: CUSTOMERS */}
          {tab === "customers" && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#0B1528]">{d.customersTab.title} ({customers.length})</h2>
              {customers.length === 0 ? (
                <p className="text-sm text-slate-500">{d.customersTab.empty}</p>
              ) : (
                <div className="divide-y divide-slate-100 text-sm">
                  {customers.map((c) => (
                    <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold">{c.full_name}</div>
                        <div className="text-xs text-slate-500 break-all ltr-isolate">{c.email || "—"} · {c.phone || "—"}</div>
                      </div>
                      <div className="sm:text-end shrink-0">
                        <div className="font-semibold ltr-isolate">{formatMoney(c.total_spent_eur)}</div>
                        <div className="text-xs text-slate-500">{c.order_count} {d.customersTab.ordersSuffix}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: SETTINGS & POS DEVICES */}
          {tab === "settings" && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0B1528]">{d.settingsTab.title}</h2>
                <p className="text-xs text-slate-500 mt-1">{d.settingsTab.phase4Note}</p>
              </div>
              {createdDeviceToken && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
                  <strong>{d.settingsTab.tokenWarning}</strong>{" "}
                  <code className="font-mono break-all ltr-isolate">{createdDeviceToken}</code>
                </div>
              )}
              <form onSubmit={handleRegisterDevice} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={newDevice.device_name} onChange={(e) => setNewDevice({ ...newDevice, device_name: e.target.value })} placeholder={d.settingsTab.deviceNamePh} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                <input required value={newDevice.pos_machine_id} onChange={(e) => setNewDevice({ ...newDevice, pos_machine_id: e.target.value })} placeholder="WLP-XXXX-XXXX-XXXX-XXXX" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono ltr-isolate" />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#234292] text-white text-sm font-semibold">
                  {d.settingsTab.registerBtn}
                </button>
              </form>
              <div className="divide-y divide-slate-100 text-sm">
                {devices.map((dev) => (
                  <div key={dev.id} className="py-3 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold">{dev.device_name}</div>
                      <div className="text-xs font-mono text-slate-500 break-all ltr-isolate">
                        {dev.pos_machine_id} · {d.settingsTab.statusPrefix}: {dev.status}
                      </div>
                    </div>
                    {dev.status === "ACTIVE" && (
                      <button type="button" onClick={() => handleRevokeDevice(dev.id)} className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-rose-200 text-xs text-rose-700">
                        {d.settingsTab.revokeBtn}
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
