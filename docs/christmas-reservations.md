# Christmas weekend bookings

Current offer: December 18–20, 2026. Friday has two one-hour appointments, 15:00–16:00 and 16:00–17:00 Pacific. Saturday and Sunday each have six, starting on the hour from noon through 17:00 and ending at 18:00. Only these fourteen starts can be purchased through the public cart and checkout APIs.

The 60-minute session costs 15000 cents plus 750 cents GST, paid in full at booking. It includes at least 10 edited digital photos and three Christmas sets with Santa. Optional albums are charged in the same Checkout Session: 6700, 5500 and 4500 cents, each with 5% GST and 7% BC PST. The total for zero through three albums is 15750, 23254, 29414 or 34454 cents. Album buyers receive 20 digital photographs. No deposit plan or future balance invoice is created for new orders.

## Inventory and payment

The private shared calendar migrates once to version dec18-20-full-hour-v7 using conditional ETag writes. Only the fourteen current appointments are published; all earlier reservations, paid amounts, package snapshots and private access remain intact. Real earlier appointments block any overlapping hour. Historical owner payment checks are retained as records but do not represent actual appointments. The former 25-session cap and five offline allocations do not reduce this dated offer.

The full 60-minute interval must fit before closing and avoid reserved or manually blocked time. Concurrent claims use the same shared document and cannot oversell a final hour. Pending holds display as in checkout and reduce checkout availability, while confirmed payments reduce the remaining counter. A local expiry clock alone never frees a payable Stripe session. Reconciliation or authenticated cancellation must establish expiry first.

Only verified signed Stripe events mark paid. Reconciliation verifies booking/session identity, mode, currency, stored full subtotal and total, and full-payment metadata for this offer. Legacy deposit reconciliation remains supported against original stored amounts. InitiateCheckout and Purchase use the actual verified amount; stable event IDs, privacy preferences and delivery retries remain unchanged.

## After payment

1. A joyful Christmas welcome confirms the selected date, time, payment in full and no amount owing. It includes the complete session guide and an ICS calendar attachment.
2. A separate private family questionnaire asks about the family and confirms their booked appointment. Dated bookings are not asked to arrange another date.

Stripe sends the paid invoice/receipt separately. Studio alerts and the existing Google Calendar sync run independently after verified payment. Calendar synchronization still requires a working Google grant. Notifications keep their existing idempotency keys and sent flags, so publishing does not resend previously completed emails.

The guide promises a 48-hour gallery turnaround for December 18 onward. Mailing and album delivery before Christmas remain unguaranteed. Pre-payment reminders require explicit opt-in, quote the full total and return to current availability; retired undated carts no longer send reminders.

The public page, checkout form, confirmation, metadata, reminders, private questionnaire, admin controls and synthetic email/operations previews reflect full payment. Existing deposit clients retain their original scheduling, balance invoices and balance receipts. The shared wedding flow is unchanged.

## Verification

Automated checks cover exact starts, closing hours, migration without losing original records, shared-document concurrency, held versus paid counters, real legacy overlaps, full session/album tax totals, rejection of retired deposit inputs, paid-only notifications, actual conversion amounts, private access, no balance invoice for new orders, and legacy payment and email retries. Preview checks do not establish real inbox delivery or a new live paid conversion. No new charge is authorized or needed for this change.
