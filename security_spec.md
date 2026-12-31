# ItunusFruitJuice Security Specification

## 1. Data Invariants
1. **Product Integrity**: Only verified administrators can create, edit, or delete documents in `/products/{productId}`. Product prices must be non-negative numbers within `0..1000000`.
2. **Order Immutability & PII Protection**: Customers may create `/orders/{orderId}` without signing in (no customer registration), strictly with `status == "Pending"`, `paymentMethod == "Cash on Delivery"`, `totalAmount == subtotal + deliveryFee`, and server timestamps (`request.time`). Only administrators may `get`, `list`, `update`, or `delete` orders so customer phone numbers and addresses remain private.
3. **Settings Integrity**: Public visitors may `get` `/settings/business` to load the WhatsApp number, delivery fee, location, and hours. Only administrators may `list` or modify settings.
4. **Admin Escalation Lock**: `/admins/{adminUid}` can only be created/updated/deleted by an existing verified administrator. The bootstrapped admin email `itunuawo18@gmail.com` requires `request.auth.token.email_verified == true`.
5. **No Shadow Fields**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)`. Every `update` verifies `affectedKeys().hasOnly(...)` inside an explicit action branch guarded by the entity validation blueprint.
6. **ID Poisoning & Volumetric Limits**: All single-document operations validate `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length `<= 128`). Every string and array enforces explicit size bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated user attempts `create` on `/products/p1` (Product Tampering).
2. Authenticated non-admin attempts `update` on `/products/p1` to change `price` to `1`.
3. Public user attempts `list` on `/orders` to scrape customer phone numbers and addresses.
4. Public user attempts `get` on `/orders/order-123` (PII Leak).
5. Public user submits order with `status: "Delivered"` instead of `"Pending"` (State Shortcutting).
6. Public user submits order with `paymentMethod: "Card"` instead of `"Cash on Delivery"`.
7. Public user submits order with manipulated `totalAmount: 100` when `subtotal + deliveryFee == 5000`.
8. Public user submits order with forged `createdAt` timestamp instead of `request.time`.
9. Public user submits order with ghost shadow field `isPaid: true` (Shadow Update).
10. Unverified Google account with spoofed email matching admin email attempts `list` on `/orders` (Email Spoofing).
11. Public user submits order with 31 items or 2KB `customerName` (Resource Exhaustion / Value Poisoning).
12. Non-admin authenticated user attempts `create` on `/admins/{theirUid}` with `role: "admin"` (Privilege Escalation).
