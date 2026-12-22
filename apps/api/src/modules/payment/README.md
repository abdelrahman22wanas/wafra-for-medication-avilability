# S13 Payment

**Owner:** M4 Ahmed Hesham Gebreil

Components (from PM2 Level 2 and Level 3): PaymentController, OrderManager, PaymobClient, CallbackVerifier, OrderRepository.

Tasks: see section 7 of `docs/WAFRA-Bonus-Team-Plan.pdf`.

## What works now

Reservations, paid at the pharmacy: `POST /orders`, `GET /orders`, `POST /orders/:id/cancel`, `GET /pharmacy/orders`, `PATCH /pharmacy/orders/:id`.

- RESERVED → READY → COLLECTED. The patient or the pharmacy can cancel before it is collected.
- A patient can have 5 open reservations, and one for each medicine at a pharmacy.
- The pharmacist sees a pickup code and nothing about the patient.
- A reservation does not change the stock status and does not expire.

## Still to do

Card payments: `PaymobClient`, D9 `Payment`, the statuses PENDING_PAYMENT and PAID, the callback (check it with `CallbackVerifier` first), checkout and receipt. Decide which amount to charge: catalogue prices are for reference only.
