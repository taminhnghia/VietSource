# Smart Trade Room Architecture (V4.6–V4.8)

## Data Model & Room Isolation
- Collection: `/trade_rooms/{roomId}` (`roomId = room_${safeId(orderId)}`)
- Subcollections (immutable — `allow update, delete: if false;`):
  - `/trade_rooms/{roomId}/messages/{msgId}`
  - `/trade_rooms/{roomId}/quotes/{quoteId}`
  - `/trade_rooms/{roomId}/audit_events/{eventId}`
- Repository Service: `src/services/tradeRoomService.ts`
- UI Workspace: `src/components/SmartTradeRoom.tsx`

## Preventing Cross-Order State Leakage
Whenever `selectedOrderId` changes, `SmartTradeRoom` immediately clears `roomDoc`, `messages`, `quotes`, `audits`, and form states, unsubscribes previous Firestore listeners, and attaches listeners scoped strictly to the newly selected `roomId`.

## 12-Stage Workflow & Sandbox Financials
`rfq → quotation → negotiation → sample → contract → payment_sandbox → production → inspection → shipping → delivery → completion → review`

- Non-admins can **only** create trade rooms with `financialMode: "sandbox_disabled"`.
- Only verified participants (`buyerUid`, `supplierOwnerUid`, or `isAdmin()`) can read or append messages, quote revisions, and audit records.
