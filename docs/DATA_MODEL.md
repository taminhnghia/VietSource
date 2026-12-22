# VietSource Global — Firestore Data Model (V4.8)

23 security-hardened Firestore collections synchronized across `firestore.rules` and `firebase-blueprint.json`:

- **Identity & Access (1–2):** `/users/{userId}`, `/admins/{adminUid}`
- **Catalog & Suppliers (3–5):** `/suppliers/{supplierId}`, `/suppliers/{supplierId}/staff/{staffId}`, `/products/{productId}`
- **Sourcing & RFQs (6–8, 13–14):** `/rfqs/{rfqId}`, `/rfqs/{rfqId}/quotes/{quoteId}`, `/rfq_matches/{matchId}`, `/reverse_auctions/{auctionId}` (+ `/bids`)
- **Orders & QC (9–10):** `/orders/{orderId}`, `/qc_inspections/{inspectionId}`
- **Messaging & Tours (11–12):** `/inquiries/{inquiryId}` (+ `/messages`), `/factory_tours/{tourId}`
- **Trade Channels & Compliance (15–20):** `/lcl_pools/{poolId}` (+ `/bookings`), `/product_passports/{passportId}`, `/bonded_inventory/{itemId}`, `/invoice_factorings/{factoringId}`, `/blanket_orders/{contractId}`, `/compliance_certs/{certId}`
- **Retail, Dropship, Credit & Watchlist:** `/group_buys/{poolId}`, `/dropship_listings/{listingId}`, `/credit_lines/{creditId}`, `/supplier_watchlist/{watchId}`
- **V4.6–V4.8 Operating Platform (21–23):**
  - `/trade_rooms/{roomId}` (+ immutable `/messages`, `/quotes`, `/audit_events`)
  - `/service_listings/{serviceId}`
  - `/sourcing_requests/{requestId}` (`supplier_onboarding`, `buyer_profile`, `buying_office`)

All financial records remain tagged as Demo/Sandbox until licensed payment/escrow partners are activated.
