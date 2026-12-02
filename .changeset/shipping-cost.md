---
"mollie-ecommerce": minor
---

Checkout accepts an optional flat `shipping` amount. It is stored on `Order.shipping`, included in `order.total` and in the Mollie payment, and sent as a `shipping_fee` line when lines are sent. A full refund gives it back; line refunds do not.

Storage handlers must now persist `Order.shipping` (the conformance suite checks the round-trip); orders without shipping are unchanged.
