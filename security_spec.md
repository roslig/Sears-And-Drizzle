# Sear & Drizzle Security Specification

## 1. Data Invariants
1. **Default Deny**: No path is accessible unless explicitly matched and permitted.
2. **Store Config**: `/store/config` is publicly readable (non-PII operational metadata only), and writable strictly by a verified admin (`isAdmin()`).
3. **Orders PII Isolation**: `/orders/{orderId}` contains customer `customerPhone` and `address`. Reads (`get` and `list`) are strictly restricted to the order owner (`resource.data.customerUid == request.auth.uid`) or verified admin (`isAdmin()`).
4. **Order Integrity on Create**: Customers can only create orders with `customerUid == request.auth.uid`, initial `status == 'pending'`, valid server timestamps (`request.time`), bounded line items (`1 <= items.size() <= 15`), and positive bounded totals (`total >= subtotal`, `bowlCount >= 1 && bowlCount <= 50`).
5. **Immutable Order Ownership**: `customerUid`, `orderCode`, and `createdAt` cannot be altered after creation.
6. **Checklist Isolation**: `/checklists/{ownerId}` is strictly readable and writable only by the matching verified user (`ownerId == request.auth.uid`).

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated `create` on `/orders/ord_1` -> DENIED
2. Unverified email (`email_verified: false`) pretending to be `Roslig@gmail.com` reading `/orders` -> DENIED
3. Customer A creating `/orders/ord_2` with `customerUid: "customerB"` (Identity Spoofing) -> DENIED
4. Customer creating `/orders/ord_3` with initial `status: "completed"` (State Shortcutting) -> DENIED
5. Customer creating `/orders/ord_4` with shadow field `isPaid: true` -> DENIED
6. Customer updating `/orders/ord_1` to change `total: 0.01` -> DENIED
7. Customer A reading or listing Customer B's order (PII Leak) -> DENIED
8. Customer creating `/orders/ord_5` with client-forged `createdAt` != `request.time` -> DENIED
9. Injecting a 1500-char ID `/orders/aaa...` (ID Poisoning) -> DENIED
10. Non-admin updating `/store/config` to set `deliveryFee: 0` or `isOpen: false` -> DENIED
11. Customer sending 100 items in `items` array (DoW array bloat) -> DENIED
12. User A writing to `/checklists/userB` -> DENIED
