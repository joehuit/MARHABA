# Deliverable C — MARHABA CLOUD Versioned API Specification (`/api/v1`)

**Base URL:** `https://api.marhaba.com/api/v1`  
**Protocol:** HTTPS (TLS 1.3), JSON UTF-8 (`application/json`)  
**Wave 1 Enforcement (`OQ-02`):** Germany (`DE`), `EUR` only (`"currency": "EUR"`), default locale `de-DE`, timezone `Europe/Berlin`. Non-EUR currencies are rejected with `422 CURRENCY_NOT_ENABLED_IN_WAVE1` while keeping the schema currency-extensible.

---

## 1. Global Conventions

### Authentication Principals
- **`MerchantUser`**: `Authorization: Bearer <access_jwt>` (15m TTL + rotating `HttpOnly` refresh cookie) — scoped to verified `merchant_id`.
- **`PosDevice`**: `Authorization: Device <device_id>:<device_token>` — scoped to `(merchant_id, store_id, device_id)`. Wave 1 enforces **1 active primary device per store** (`OQ-05`).
- **`StorefrontPublic`**: Resolved server-side from verified `Host` (`{slug}.marhaba.com`); optional `CustomerSession` token for shoppers.
- **`PlatformAdmin`**: Separate `Authorization: Bearer <admin_jwt>` with mandatory TOTP MFA (`amr: ["pwd", "totp"]`).

### Standard Headers & Envelopes
- **`Idempotency-Key: <uuid>`**: Mandatory on order creation, order transitions, payment ledger mutations, refunds, and sync pushes.
- **`Accept-Language`**: `de` (default) | `en` | `fr` | `ar` (extensible to `es` and future locales).
- **Monetary Values**: Decimal strings + ISO-4217 currency: `{ "amount": "19.99", "currency": "EUR" }`.

---

## 2. Authentication & Device Registry (`/api/v1/auth`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | Public | Wave 1 | Register merchant owner user (email verification). |
| `POST` | `/auth/login` | Public | Wave 1 | Issue access JWT + refresh cookie (or `mfa_required`). |
| `POST` | `/auth/mfa/setup` & `/auth/mfa/verify` | Auth / Pending MFA | Wave 1 | TOTP MFA enrollment and challenge verification. |
| `POST` | `/auth/refresh` & `/auth/logout` | Refresh / Auth | Wave 1 | Rotate or revoke refresh token family. |
| `GET` | `/auth/me` | Authenticated | Wave 1 | Current user profile, memberships, roles, locale. |
| `POST` | `/auth/devices/pairing-code` | `MerchantUser` (Owner/Admin) | Wave 1 | Generate 10-min pairing code for store POS PC. |
| `POST` | `/auth/devices/pair` | Public (Pairing Code) | Wave 1 | Exchange pairing code + `pos_machine_id` (`WLP-...`) for scoped `device_id` credentials. Returns `409 DEVICE_LIMIT_EXCEEDED` if an active primary device already exists in Wave 1 (`OQ-05`). |
| `GET` | `/auth/devices` | `MerchantUser` (Owner/Admin) | Wave 1 | List registered `device_id`s, status, `last_sync_at`, `last_heartbeat_at`. |
| `POST` | `/auth/devices/{device_id}/revoke` | `MerchantUser` (Owner/Admin) | Wave 1 | Immediately revoke device token (frees primary slot for replacement PC). |

---

## 3. Merchant Endpoints (`/api/v1/merchants`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `GET` / `PATCH` | `/merchants/current` | `MerchantUser` | Wave 1 | Read/update merchant profile, German legal/tax details (e.g., USt-IdNr / Kleinunternehmer flag), `Europe/Berlin` timezone, locale. |
| `GET` / `POST` / `PATCH` | `/merchants/current/members` | `MerchantUser` (Owner/Admin) | Wave 1 | List, invite, update, or deactivate dashboard team members. |
| `GET` | `/merchants/current/audit-logs` | `MerchantUser` (Owner/Admin) | Wave 1 | Paginated tenant-scoped audit log. |

---

## 4. Store, Shipping Zones & Storefront Endpoints (`/api/v1/stores` & `/api/v1/storefront`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/stores` | `MerchantUser` (Owner) | Wave 1 | Provision store subdomain `https://{slug}.marhaba.com` (checks reserved blocklist & tombstone cooldown; defaults `DE`/`EUR`/`de-DE`). |
| `GET` / `PATCH` | `/stores/{store_id}` | `MerchantUser` | Wave 1 | Read/update branding, policies (Impressum, Privacy, Terms, Widerrufsbelehrung), COD/Bank Transfer instructions, pickup toggle, stale-stock safeguards. |
| `GET` / `POST` / `PATCH` / `DELETE` | `/stores/{store_id}/shipping-zones` | `MerchantUser` (Admin) | Wave 1 | Configure German delivery zones (`DE`), manual shipping rates (`EUR`), and pickup options (`OQ-06`). |
| `POST` | `/stores/{store_id}/domains` | `MerchantUser` (Owner) | **Deferred (Post-Wave 1)** | Register custom domain (`www.merchant-domain.com`) for DNS TXT verification (`OQ-07`). Not active in Phase 1. |
| `POST` | `/stores/{store_id}/domains/{domain_id}/verify` | `MerchantUser` (Owner) | **Deferred (Post-Wave 1)** | Verify DNS & provision custom-domain TLS (`OQ-07`). Not active in Phase 1. |
| `GET` | `/storefront/config` | `StorefrontPublic` | Wave 1 | Resolve store branding, `EUR` currency, `de-DE` default locale, enabled languages, policies, manual shipping options, and checkout freshness state. |
| `GET` | `/storefront/categories` | `StorefrontPublic` | Wave 1 | Active categories for resolved subdomain store. |
| `GET` | `/storefront/products` & `/storefront/products/{slug}` | `StorefrontPublic` | Wave 1 | Public catalog, multi-image gallery, VAT display (`19%`/`7%`/`0%` Brutto/Netto), and live `available_online_stock`. |

---

## 5. Product & Media Endpoints (`/api/v1/stores/{store_id}/products`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/stores/{store_id}/products` & `/{product_id}` | `MerchantUser` | Wave 1 | List/inspect merged POS + Online product records with product-level VAT rate and conflict status. |
| `PATCH` | `/stores/{store_id}/products/{product_id}/online` | `MerchantUser` | Wave 1 | Update online-only fields (`online_title`, `online_description`, `is_published_online`, `slug`, `seo_*`, `promo_price`, `tax_rate` when store-created). Never overwrites POS cost or physical stock. |
| `POST` | `/stores/{store_id}/products/{product_id}/images/presign` | `MerchantUser` / `PosDevice` | Wave 1 | Issue tenant-prefixed S3 pre-signed upload URL (enforces MIME, size, and storage quota). |
| `POST` / `DELETE` | `/stores/{store_id}/products/{product_id}/images/...` | `MerchantUser` / `PosDevice` | Wave 1 | Confirm upload (triggers WebP/EXIF-strip worker), reorder, or delete gallery images. |

---

## 6. Inventory Endpoints (`/api/v1/stores/{store_id}/inventory`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/stores/{store_id}/inventory` | `MerchantUser` | Wave 1 | Physical stock, reserved online stock, safety stock, max online allocation, available online stock, `last_pos_sync_at`. |
| `PATCH` | `/stores/{store_id}/inventory/{product_id}/policy` | `MerchantUser` | Wave 1 | Configure `safety_stock` and `max_online_allocation`. |
| `GET` | `/stores/{store_id}/inventory/reservations` | `MerchantUser` | Wave 1 | List active stock reservations tied to accepted/pending pre-dispatch orders. |

---

## 7. Order Endpoints (`/api/v1/storefront/orders` & `/api/v1/stores/{store_id}/orders`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/storefront/orders` | `StorefrontPublic` + `Idempotency-Key` | Wave 1 | Validate cart (`EUR` only), reserve stock atomically, compute German VAT snapshot (`19%`/`7%`/`0%`) & manual shipping rate, create `NEW` order + initial `payment_ledger_entry` (`cod` or `bank_transfer`), enqueue `CLOUD_TO_POS` event. |
| `GET` | `/storefront/orders/{order_number}/track` | `StorefrontPublic` (Tracking Token) | Wave 1 | Customer order status timeline, fulfillment type (`SHIPPING` / `PICKUP`), and manual shipping tracking reference. |
| `GET` | `/stores/{store_id}/orders` & `/{order_id}` | `MerchantUser` / `PosDevice` | Wave 1 | List/inspect orders, items, delivery address, payment ledger entries, linked `pos_sale_id`, and status history. |
| `POST` | `/stores/{store_id}/orders/{order_id}/transition` | `MerchantUser` / `PosDevice` + `Idempotency-Key` | Wave 1 | Enforces state machine (`OQ-03`):<br>• `ACCEPTED`: confirms stock reservation (**no POS sale**).<br>• `SHIPPED` (for shipping) or `DELIVERED` (for pickup): requires/links `pos_sale_id` & `pos_invoice_number` from POS sale conversion + optional `tracking_reference`.<br>• `CANCELLED`/`REJECTED` pre-dispatch: releases reservation without creating a sale.<br>• `REFUNDED` post-dispatch: links explicit return/refund ledger entry. |

---

## 8. Payment & Settlement Ledger Endpoints (`/api/v1/stores/{store_id}/payments`) — `OQ-04`

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/stores/{store_id}/payments` | `MerchantUser` / `PosDevice` | Wave 1 | List payment ledger entries filterable by `payment_method`, `payment_status`, `settlement_status`, `collection_channel`, `refund_status`. |
| `POST` | `/stores/{store_id}/payments/{payment_id}/confirm-bank-transfer` | `MerchantUser` (Admin) + `Idempotency-Key` | Wave 1 | Mark Bank Transfer as `PAID` + `SETTLED` (`collection_channel = BANK_TRANSFER`, `transaction_reference`). Never creates POS physical cash-drawer inflow. |
| `POST` | `/stores/{store_id}/payments/{payment_id}/confirm-cod-collection` | `MerchantUser` / `PosDevice` + `Idempotency-Key` | Wave 1 | Record actual COD payment collection (`IN_STORE_PICKUP_CASH`, `IN_STORE_PICKUP_CARD`, or `COURIER_COD` remittance) and transition `settlement_status` → `SETTLED`. |
| `POST` | `/stores/{store_id}/payments/{payment_id}/refund` | `MerchantUser` (Owner/Admin) + `Idempotency-Key` | Wave 1 | Record explicit refund entry (`PARTIAL` / `COMPLETED`) linked to order and optional POS return. |
| `GET` | `/stores/{store_id}/reports/financial-reconciliation` | `MerchantUser` (Owner/Admin) | Wave 1 | Financial summary explicitly separating: *(1) Dispatched/Handed-Over Sales*, *(2) Collected Payments*, *(3) Pending COD Collections*, *(4) Refunds*, and *(5) External Prepaid Settlements*. |
| `POST` | `/webhooks/payments/{provider}` | Provider HMAC Signature | **Deferred (Post-Wave 1)** | Reserved adapter webhook endpoint for future verified online payment providers (`OQ-06`). |

---

## 9. Synchronization Endpoints (`/api/v1/sync`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/sync/heartbeat` | `PosDevice` | Wave 1 (Phase 4) | Report POS version, `sync_epoch`, pending outbox count; detects `.mpbak` rollback drift. |
| `POST` | `/sync/events/push` | `PosDevice` + `Idempotency-Key` | Wave 1 (Phase 4) | Batch-ingest POS outbox events (`product.upserted`, `category.upserted`, `inventory.snapshot`, `order.dispatched_sale_created`, `order.status_updated`). |
| `GET` | `/sync/events/pull` | `PosDevice` | Wave 1 (Phase 4) | Pull durable `CLOUD_TO_POS` events after `?cursor=...` (orders, cancellations, payment confirmations, catalog updates). |
| `POST` | `/sync/events/ack` | `PosDevice` | Wave 1 (Phase 4) | Advance device cursor after atomic SQLite commit. |
| `GET` / `POST` | `/sync/conflicts` & `/{conflict_id}/resolve` | `MerchantUser` / `PosDevice` | Wave 1 (Phase 4) | List and explicitly resolve conflicts (`KEEP_POS`, `KEEP_CLOUD`, `MERGED_PAYLOAD`). |
| `GET` | `/sync/stream` | `PosDevice` | Wave 1 (Phase 4) | Optional SSE wake-up stream (always backed by durable `/sync/events/pull`). |

---

## 10. Subscriptions & Super-Admin Endpoints (`/api/v1/subscriptions` & `/api/v1/admin`)

| Method | Endpoint | Auth | Scope | Purpose |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/subscriptions/plans` & `/subscriptions/current` | Public / `MerchantUser` | Wave 1 | View `EUR` plans (`POS License`, `Store Starter`, `Store Business`, `POS + Store Bundle`) and live tenant quota usage (including 1-primary-device limit). |
| `POST` | `/subscriptions/checkout` | `MerchantUser` (Owner) | Wave 1 | Initiate EUR subscription upgrade/billing workflow. |
| `GET` | `/licenses/pos-status` | `MerchantUser` / `PosDevice` | Wave 1 | Read-only cloud tracking of linked POS `WL2` license metadata (offline Ed25519 verification remains untouched). |
| `GET` / `POST` | `/admin/merchants`, `/suspend`, `/activate` | `PlatformAdmin` + MFA | Wave 1 | Manage merchant tenants and store suspension (never disables offline local POS). |
| `GET` / `POST` / `PATCH` | `/admin/plans`, `/admin/licenses`, `/admin/system/health`, `/admin/audit-logs`, `/admin/translations/{locale}` | `PlatformAdmin` + MFA | Wave 1 | Platform governance, usage/storage monitoring, immutable audit logs, and shared web UI translations. |
