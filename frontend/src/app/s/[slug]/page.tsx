"use client";

import { use, useEffect, useState } from "react";
import { CheckCircle2, Minus, PackageSearch, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useLocale } from "@/i18n/LocaleContext";
import { API_BASE, apiRequest } from "@/lib/api";

interface StoreInfo {
  id: string;
  slug: string;
  display_name: string;
  tagline: string | null;
  primary_color: string;
  accent_color: string;
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  policies_json: Record<string, string>;
}

interface StoreProduct {
  id: string;
  sku: string;
  slug: string;
  online_title: string;
  online_description: string | null;
  price_amount: string;
  tax_rate: string;
  category_id: string | null;
  inventory: { available_online_stock: string } | null;
  images: { id: string; url: string; alt_text: string | null }[];
}

export default function IndependentStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { t, formatMoney, formatDate } = useLocale();
  const s = t.storefront;

  const [store, setStore] = useState<StoreInfo | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [zones, setZones] = useState<{ id: string; name: string; price_amount: string; estimated_days: string; is_pickup: boolean }[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>("");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<{ product: StoreProduct; qty: number }[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState<{ order_number: string; tracking_token: string; total_amount: string } | null>(null);
  const [trackOrderNum, setTrackOrderNum] = useState("");
  const [trackToken, setTrackToken] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [checkoutForm, setCheckoutForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    fulfillment_type: "SHIPPING",
    shipping_zone_id: "",
    street: "",
    postal_code: "",
    city: "",
    payment_method: "bank_transfer",
    delivery_notes: "",
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [st, cats, prods, zns] = await Promise.all([
          apiRequest<StoreInfo>(`/storefront/resolve?slug=${encodeURIComponent(slug)}`, { token: null }),
          apiRequest<any[]>(`/storefront/categories?slug=${encodeURIComponent(slug)}`, { token: null }),
          apiRequest<StoreProduct[]>(`/storefront/products?slug=${encodeURIComponent(slug)}`, { token: null }),
          apiRequest<any[]>(`/storefront/shipping-zones?slug=${encodeURIComponent(slug)}`, { token: null }),
        ]);
        setStore(st);
        setCategories(cats);
        setProducts(prods);
        setZones(zns);
        if (zns.length > 0) {
          setCheckoutForm((f) => ({ ...f, shipping_zone_id: zns[0].id }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : s.unavailableFallback);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug, s.unavailableFallback]);

  function addToCart(product: StoreProduct) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.product.id === product.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { product, qty: 1 }];
    });
    setCartOpen(true);
  }

  function adjustQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((x) => (x.product.id === productId ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0)
    );
  }

  const cartSubtotal = cart.reduce((sum, item) => sum + parseFloat(item.product.price_amount) * item.qty, 0);

  async function submitCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!store || cart.length === 0) return;
    setError(null);
    try {
      const idempKey = `web-${store.slug}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiRequest<any>(`/storefront/orders?slug=${encodeURIComponent(store.slug)}`, {
        method: "POST",
        token: null,
        headers: { "Idempotency-Key": idempKey },
        body: {
          items: cart.map((c) => ({ product_id: c.product.id, quantity: c.qty.toFixed(3) })),
          customer_name: checkoutForm.customer_name,
          customer_email: checkoutForm.customer_email || null,
          customer_phone: checkoutForm.customer_phone,
          fulfillment_type: checkoutForm.fulfillment_type,
          shipping_zone_id: checkoutForm.shipping_zone_id || null,
          shipping_address:
            checkoutForm.fulfillment_type === "SHIPPING"
              ? {
                  street: checkoutForm.street,
                  postal_code: checkoutForm.postal_code,
                  city: checkoutForm.city,
                  country_code: "DE",
                }
              : null,
          delivery_notes: checkoutForm.delivery_notes || null,
          payment_method: checkoutForm.payment_method,
        },
      });
      setCheckoutDone({
        order_number: res.order_number,
        tracking_token: res.tracking_token,
        total_amount: res.total_amount,
      });
      setCart([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    }
  }

  async function lookupTracking(e: React.FormEvent) {
    e.preventDefault();
    if (!store) return;
    setError(null);
    try {
      const res = await apiRequest<any>(
        `/storefront/orders/${encodeURIComponent(trackOrderNum)}/track?slug=${encodeURIComponent(store.slug)}&token=${encodeURIComponent(trackToken)}`,
        { token: null }
      );
      setTrackedOrder(res);
    } catch (err) {
      setTrackedOrder(null);
      setError(err instanceof Error ? err.message : "Order not found.");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-600 px-4 text-center">
        {s.loading}
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
          <h1 className="text-xl font-bold text-[#0B1528]">{s.unavailableTitle}</h1>
          <p className="text-sm text-slate-600">{error || s.unavailableFallback}</p>
        </div>
      </div>
    );
  }

  const visibleProducts = products.filter((p) => {
    const matchCat = !selectedCat || p.category_id === selectedCat;
    const matchQ = !search.trim() || p.online_title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQ;
  });

  const cartCount = cart.reduce((sum, c) => sum + c.qty, 0);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col overflow-x-clip">
      {/* STORE HEADER */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{ backgroundColor: store.primary_color }}
            >
              {store.display_name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="font-bold text-sm sm:text-base leading-tight truncate">{store.display_name}</div>
              <div className="text-[11px] text-slate-500 truncate hidden sm:block">{s.independentBadge}</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector compact />
            <button
              type="button"
              data-testid="storefront-cart-btn"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-semibold shadow-sm whitespace-nowrap"
              style={{ backgroundColor: store.primary_color }}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{s.cartBtn} ({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* STORE HERO */}
      <section className="text-white py-10 sm:py-12 px-4 sm:px-6" style={{ backgroundColor: store.primary_color }}>
        <div className="mx-auto max-w-6xl space-y-3">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">{store.display_name}</h1>
          {store.tagline && <p className="text-white/85 max-w-2xl text-sm sm:text-base">{store.tagline}</p>}
          <div className="text-xs text-white/75 pt-1">{s.heroNote}</div>
        </div>
      </section>

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-10 space-y-8 sm:space-y-10">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">{error}</div>
        )}

        {/* FILTERS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat("")}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border ${
                !selectedCat ? "bg-[#0B1528] text-white border-[#0B1528]" : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              {s.allProducts}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border ${
                  selectedCat === c.id ? "bg-[#0B1528] text-white border-[#0B1528]" : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={s.searchPh}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm w-full sm:w-64"
          />
        </div>

        {/* PRODUCT GRID */}
        {visibleProducts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            {s.emptyCatalog}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {visibleProducts.map((p) => {
              const avail = p.inventory ? parseFloat(p.inventory.available_online_stock) : 0;
              return (
                <div key={p.id} className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="h-44 bg-slate-100 flex items-center justify-center overflow-hidden">
                      {p.images[0] ? (
                        <img src={`${API_BASE.replace("/api/v1", "")}${p.images[0].url}`} alt={p.online_title} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs font-mono text-slate-400 ltr-isolate">{p.sku}</span>
                      )}
                    </div>
                    <div className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-bold text-[#0B1528] leading-snug">{p.online_title}</h2>
                        <span className="text-base font-bold shrink-0 ltr-isolate" style={{ color: store.primary_color }}>
                          {formatMoney(p.price_amount)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">{p.online_description || s.defaultDesc}</p>
                      <div className="text-[11px] text-slate-500 pt-1">
                        {s.inclVat} {p.tax_rate}% · {avail > 0 ? `${avail} ${s.availableSuffix}` : s.outOfStock}
                      </div>
                    </div>
                  </div>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      disabled={avail <= 0}
                      onClick={() => addToCart(p)}
                      className="w-full py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-40 transition-opacity"
                      style={{ backgroundColor: store.primary_color }}
                    >
                      {s.addToCart}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ORDER TRACKING */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#0B1528] flex items-center gap-2">
            <PackageSearch className="w-4 h-4 shrink-0" /> {s.trackTitle}
          </h2>
          <form onSubmit={lookupTracking} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required value={trackOrderNum} onChange={(e) => setTrackOrderNum(e.target.value)} placeholder={s.orderNumPh} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono ltr-isolate" />
            <input required value={trackToken} onChange={(e) => setTrackToken(e.target.value)} placeholder={s.tokenPh} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono ltr-isolate" />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0B1528] text-white text-sm font-semibold">
              {s.trackBtn}
            </button>
          </form>
          {trackedOrder && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1">
              <div className="font-bold">
                <span className="ltr-isolate font-mono">{trackedOrder.order_number}</span> — {s.statusPrefix}: {trackedOrder.status}
              </div>
              <div className="text-xs text-slate-600">
                {s.totalPrefix}: <span className="ltr-isolate font-semibold">{formatMoney(trackedOrder.total_amount)}</span> · {s.paymentPrefix}: {trackedOrder.payment_status}
                {trackedOrder.tracking_reference ? ` · ${s.trackingRefPrefix}: ${trackedOrder.tracking_reference}` : ""}
              </div>
              <div className="text-xs text-slate-500">
                {s.createdPrefix}: <span className="ltr-isolate">{formatDate(trackedOrder.created_at)}</span>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 px-4 text-center text-xs text-slate-500 space-y-1">
        <div>
          {store.display_name} · {store.contact_address || "Deutschland"} ·{" "}
          <span className="ltr-isolate">{store.contact_email || ""}</span>
        </div>
        <div>{s.footerLegalNote}</div>
      </footer>

      {/* SLIDE-OVER CART & CHECKOUT */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-5 sm:p-6 flex flex-col justify-between gap-6 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <h2 className="text-lg font-bold text-[#0B1528]">{s.drawerTitle}</h2>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                  aria-label={t.common.cancel}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {checkoutDone ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                  <h3 className="font-bold text-emerald-950">{s.orderSuccessTitle}</h3>
                  <div className="text-sm text-emerald-900 space-y-1">
                    <div>
                      {s.orderNumLabel}: <strong className="font-mono ltr-isolate">{checkoutDone.order_number}</strong>
                    </div>
                    <div>
                      {s.tokenLabel}: <code className="font-mono text-xs break-all ltr-isolate">{checkoutDone.tracking_token}</code>
                    </div>
                    <div>
                      {s.totalLabel}: <strong className="ltr-isolate">{formatMoney(checkoutDone.total_amount)}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTrackOrderNum(checkoutDone.order_number);
                      setTrackToken(checkoutDone.tracking_token);
                      setCheckoutDone(null);
                      setCartOpen(false);
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                  >
                    {s.copyToTrackBtn}
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">{s.cartEmpty}</p>
              ) : (
                <>
                  <div className="divide-y divide-slate-100">
                    {cart.map((c) => (
                      <div key={c.product.id} className="py-3 flex items-center justify-between gap-2 text-sm">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{c.product.online_title}</div>
                          <div className="text-xs text-slate-500 ltr-isolate">
                            {c.qty} × {formatMoney(c.product.price_amount)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustQty(c.product.id, -1)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                            aria-label="-"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold ltr-isolate">{c.qty}</span>
                          <button
                            type="button"
                            onClick={() => adjustQty(c.product.id, 1)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                            aria-label="+"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((x) => x.product.id !== c.product.id))}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            aria-label="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between font-bold text-base border-t border-slate-200 pt-3">
                    <span>{s.subtotal}</span>
                    <span className="ltr-isolate">{formatMoney(cartSubtotal)}</span>
                  </div>

                  <form onSubmit={submitCheckout} className="space-y-3 pt-2">
                    <input required placeholder={s.custNamePh} value={checkoutForm.customer_name} onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <input type="email" placeholder={s.custEmailPh} value={checkoutForm.customer_email} onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_email: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                    <input required type="tel" placeholder={s.custPhonePh} value={checkoutForm.customer_phone} onChange={(e) => setCheckoutForm({ ...checkoutForm, customer_phone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />

                    <select value={checkoutForm.fulfillment_type} onChange={(e) => setCheckoutForm({ ...checkoutForm, fulfillment_type: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                      <option value="SHIPPING">{s.fulfillShipping}</option>
                      <option value="PICKUP">{s.fulfillPickup}</option>
                    </select>

                    {zones.length > 0 && (
                      <select value={checkoutForm.shipping_zone_id} onChange={(e) => setCheckoutForm({ ...checkoutForm, shipping_zone_id: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name} ({formatMoney(z.price_amount)} · {z.estimated_days})
                          </option>
                        ))}
                      </select>
                    )}

                    {checkoutForm.fulfillment_type === "SHIPPING" && (
                      <div className="space-y-2">
                        <input required placeholder={s.streetPh} value={checkoutForm.street} onChange={(e) => setCheckoutForm({ ...checkoutForm, street: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                        <div className="grid grid-cols-2 gap-2">
                          <input required placeholder={s.postalPh} value={checkoutForm.postal_code} onChange={(e) => setCheckoutForm({ ...checkoutForm, postal_code: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                          <input required placeholder={s.cityPh} value={checkoutForm.city} onChange={(e) => setCheckoutForm({ ...checkoutForm, city: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
                        </div>
                      </div>
                    )}

                    <select value={checkoutForm.payment_method} onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
                      <option value="bank_transfer">{s.payBank}</option>
                      <option value="cod">{s.payCod}</option>
                    </select>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl text-white text-sm font-semibold shadow-sm"
                      style={{ backgroundColor: store.primary_color }}
                    >
                      {s.placeOrderBtn}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
