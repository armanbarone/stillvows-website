import "server-only";
import { APP_URL } from "@/lib/portal/business";
import { BOOKING_POLICY, FULL_PAYMENT_POLICY, BOOKING_OFFER, reservationPolicy } from "./catalog";
import { DEPOSIT, DEPOSIT_PLAN, depositQuote } from "./payment-plan";
import type { Slot } from "./inventory";

/** Synthetic only. This never reads a customer record or delivers an email. */
export function christmasEmailExample(stage: "full" | "reserved" | "scheduled" | "balance" = "full"): Slot {
  if (stage === "full") {
    const slot = christmasEmailExample("scheduled"), r = slot.reservation!;
    slot.id = "2026-12-19_1300"; slot.date = "2026-12-19"; slot.flexible = false;
    delete r.paymentPlan; r.offerVersion = BOOKING_OFFER; r.paidCents = r.totalCents;
    r.bookingDetails.cancellationPolicy = FULL_PAYMENT_POLICY;
    return slot;
  }
  const scheduled = stage !== "reserved", quote = depositQuote(0);
  return {
    id: "2026-reservation_00000000000000000000", flexible: true,
    date: scheduled ? "2026-12-13" : "", time: scheduled ? "13:00" : "", santa: true, published: false,
    reservation: {
      id: "SAMPLE-CHRISTMAS-EMAIL", tokenHash: "", packageId: "santa", name: "Jamie Morgan",
      email: "sample@example.invalid", phone: "6045550100", createdAt: 0, expiresAt: 0, status: "paid", albums: 0,
      subtotalCents: quote.subtotal, totalCents: quote.total, paidCents: stage === "balance" ? quote.total : DEPOSIT.total,
      packageSnapshot: { name: "Christmas with Santa", minutes: 60, images: 10, sets: 3, santa: true },
      paymentPlan: {
        kind: DEPOSIT_PLAN, depositSubtotalCents: DEPOSIT.subtotal, depositGstCents: DEPOSIT.gst,
        depositCents: DEPOSIT.total, depositPaidCents: DEPOSIT.total,
        balanceDueAt: scheduled ? new Date("2026-12-13T13:00:00-08:00").getTime() : undefined,
        balancePaidCents: stage === "balance" ? quote.balance : undefined,
        balanceInvoiceUrl: scheduled ? `${APP_URL}/christmas/confirmation/preview` : undefined,
      },
      bookingDetails: { studioAddress: "583 E Kings Rd, North Vancouver, BC", postalCode: "V7N 1J2", arrivalNotes: "Plenty of street parking. Please arrive dressed and ready for your appointment.", cancellationPolicy: reservationPolicy(BOOKING_POLICY) },
    },
  };
}
