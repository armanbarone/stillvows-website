import Link from "next/link";
import { requireAdmin } from "@/lib/portal/auth";
import { settings, allSlots } from "@/lib/christmas/store";
import { dateLabel, timeLabel, money, packageById } from "@/lib/christmas/catalog";
import ChristmasReservationQueue from "@/components/christmas/ChristmasReservationQueue";
import ChristmasAdminCalendar from "@/components/christmas/ChristmasAdminCalendar";
import { QUESTIONNAIRE_LABELS, SANTA_CHOICES } from "@/lib/christmas/questionnaire-schema";
import { validSlot } from "@/lib/christmas/inventory";
import { saveChristmasSettings, releaseChristmasSlot, toggleChristmasSlot, connectChristmasGoogleCalendar, syncChristmasGoogleCalendar, recordChristmasBalancePayment } from "./actions";
import { calendarConnectionState, calendarConnectionHealth } from "@/lib/christmas/google-calendar";
import { bookingPaymentSummary, balanceDeadline } from "@/lib/christmas/payment-plan";
import { BUSINESS } from "@/lib/portal/business";
export const dynamic = "force-dynamic";
export default async function ChristmasAdmin({ searchParams }: { searchParams: Promise<{ date?: string; month?: string }> }) {
  await requireAdmin();
  const [cfg, rows, googleHealth] = await Promise.all([settings(), allSlots(), calendarConnectionHealth()]);
  const query = await searchParams;
  const requested = query.date ?? "";
  const parsedDate = new Date(requested + "T12:00:00Z");
  const selectedDate = /^2026-(11|12)-\d{2}$/.test(requested) && Number.isFinite(parsedDate.getTime()) && parsedDate.toISOString().slice(0,10) === requested ? requested : "2026-12-18";
  const month = query.month === "12" || selectedDate.startsWith("2026-12") ? 12 : 11;
  const selectedRows = rows.filter(s => s.date === selectedDate && !s.reservationBlocked);
  const google = calendarConnectionState(), paidRows = rows.filter(s => s.reservation?.status === "paid" && s.date && s.time);
  const calendarPending = paidRows.filter(s => !s.reservation?.googleCalendarSyncedAt || s.reservation.googleCalendarLastError).length;
  return <div><p className="wp-eyebrow">CHRISTMAS · NORTH VANCOUVER 2026</p><h1 className="wp-title">Christmas sessions</h1>
    <p>Your Christmas calendar, paid bookings, album orders and private family questionnaires. New bookings select a full hour on December 18–20 and pay the entire order at checkout. Earlier bookings retain their original terms.</p>
    <section className="wp-card"><h2>Booking alerts &amp; Google Calendar</h2><p>Email alerts go to <strong>{BUSINESS.email}</strong> after payment is confirmed, independently of the client’s welcome and questionnaire emails.</p><p>Main Google Calendar: <strong>{google.calendarEmail}</strong><br />New paid appointments automatically block the selected 60 minutes. Existing bookings keep their original allocation. Family questionnaire answers stay in this dashboard.</p><p>{googleHealth.status === "preview" ? "Preview only. Google Calendar events are not created from test deployments." : googleHealth.status === "setup_required" ? "Google Calendar needs its one-time website connection before automatic syncing can begin." : googleHealth.status === "connected" ? "Connected to your main Google Calendar. Assigned paid appointments sync automatically." : "Google Calendar is not connected. Complete Google authorization, or reconnect and refresh to check again."}</p><p>{paidRows.length - calendarPending} booking(s) synced · {calendarPending} waiting for sync or retry.</p><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><form action={connectChristmasGoogleCalendar}><button className="wp-button" disabled={!google.activeEnvironment || !google.configured}>Connect Google Calendar</button></form><form action={syncChristmasGoogleCalendar}><button className="wp-text-button" disabled={googleHealth.status !== "connected"}>Sync paid bookings / retry</button></form></div></section>
    <p><Link href="/christmas">View Christmas page ↗</Link> · <Link href="/admin/payment-settings">Stripe connection settings ↗</Link></p>
    <ChristmasReservationQueue rows={rows} />
    <ChristmasAdminCalendar rows={rows} date={selectedDate} month={month} />
    <details className="wp-card"><summary>Studio settings and opening hours</summary><h2>Booking settings</h2><p>New bookings are paid in full: $150 + 5% GST ($157.50 total), plus any selected albums and their taxes. Stripe sends a paid invoice. Earlier deposit bookings keep their original balances and receipts.</p>
      <form action={saveChristmasSettings} style={{ display: "grid", gap: 16 }}>
        <label className="wp-label">Studio street address<input className="wp-input" name="studioAddress" defaultValue={cfg.studioAddress} maxLength={250} /></label>
        <label className="wp-label">Postal code<input className="wp-input" name="postalCode" defaultValue={cfg.postalCode} maxLength={20} /></label>
        <label className="wp-label">Arrival and parking instructions<textarea className="wp-input" name="arrivalNotes" defaultValue={cfg.arrivalNotes} maxLength={2000} /></label>
        <label className="wp-label">Cancellation and rescheduling policy<textarea className="wp-input" name="cancellationPolicy" defaultValue={cfg.cancellationPolicy} maxLength={2000} required /></label>
        <label className="wp-label">Legacy publishable key (optional; hosted checkout does not need it)<input className="wp-input" name="publishableKey" defaultValue={cfg.publishableKey} pattern="pk_live_.+" /></label>
        <label><input type="checkbox" name="enabled" defaultChecked={cfg.enabled} /> Open bookings and accept live payments</label>
        <button className="wp-button">Save booking settings</button>
      </form>
    </details>
    <details className="wp-card"><summary>Offer or block an appointment</summary><h2>Release an appointment</h2><p>December 18: 3–5 pm (2 hours). December 19–20: noon–6 pm (6 hours each). Appointments last 60 minutes and start on the hour. Only these fourteen hours are offered. Use Unrelease for real breaks or times you cannot offer.</p>
      <form action={releaseChristmasSlot} style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: 16 }}>
        <label className="wp-label">Date<input className="wp-input" type="date" name="date" min="2026-12-18" max="2026-12-20" required /></label>
        <label className="wp-label">Start<input className="wp-input" type="time" name="time" min="12:00" max="17:00" step="3600" required /></label>
        <span>Santa included in every appointment</span><button className="wp-button">Release appointment</button>
      </form>
    </details>
    <section className="wp-card" id="appointments"><h2>{dateLabel(selectedDate, { weekday: "long", month: "long", day: "numeric" })}</h2><div style={{ overflowX: "auto" }}><table className="xc-day-table" style={{fontSize:14}}><thead><tr><th>Date / time</th><th>Santa</th><th>Status</th><th>Family / package</th><th>Payments</th><th>Questionnaire / emails</th><th>Action</th></tr></thead><tbody>
      {selectedRows.map(s => <tr key={s.id}><td style={{ padding: "16px 8px" }}>{dateLabel(s.date)}<br />{timeLabel(s.time)}</td><td>{s.santa ? "Yes" : "No"}</td><td>{s.reservation?.status === "paid" ? `Paid ${money(s.reservation.paidCents ?? 0)}` : s.reservation ? "Payment hold" : !validSlot(s.date,s.time) ? "Closed" : s.manuallySoldOut ? "Sold out (marked by studio)" : s.published ? "Available" : "Blocked"}</td><td>{s.reservation ? <>{s.reservation.name}<br /><a href={`mailto:${s.reservation.email}`}>{s.reservation.email}</a><br />{s.reservation.phone}<br />{s.reservation.packageSnapshot?.name || packageById(s.reservation.packageId)?.name}{s.reservation.albums ? ` + ${s.reservation.albums} album(s)` : s.reservation.grinch ? " + legacy Grinch appearance" : ""}<br />
      {s.reservation.delivery && <><strong>Santa letter &amp; print</strong><br />{s.reservation.delivery.letterNames}<br />{s.reservation.name}<br />{s.reservation.delivery.line1}<br />{s.reservation.delivery.line2 && <>{s.reservation.delivery.line2}<br /></>}{s.reservation.delivery.city}, BC {s.reservation.delivery.postalCode}<br /></>}
      <small>{s.reservation.id}</small></> : "—"}</td><td>{s.reservation && <><p>Order total: {money(bookingPaymentSummary(s.reservation).total)}<br />Paid: {money(bookingPaymentSummary(s.reservation).paid)}<br /><strong>Remaining: {money(bookingPaymentSummary(s.reservation).balance)}</strong></p>{s.reservation.paymentPlan && <p>Balance due {balanceDeadline(s.date,s.time)}.</p>}{s.reservation.invoiceUrl && <p><a href={s.reservation.invoiceUrl} target="_blank" rel="noreferrer">{s.reservation.paymentPlan ? "Deposit receipt" : "Paid invoice"} ↗</a></p>}{s.reservation.paymentPlan?.balanceInvoiceUrl && <p><a href={s.reservation.paymentPlan.balanceInvoiceUrl} target="_blank" rel="noreferrer">Balance invoice ↗</a></p>}{s.reservation.status === "paid" && s.reservation.paymentPlan && bookingPaymentSummary(s.reservation).balance > 0 && <form action={recordChristmasBalancePayment}><input type="hidden" name="id" value={s.id} /><label><input type="checkbox" name="received" required /> I have received the full remaining balance in person.</label><br /><button className="wp-text-button">Record balance received</button></form>}</>}</td><td>{s.reservation?.status === "paid" ? <><p>Welcome: {s.reservation.welcomeSentAt || s.reservation.emailsSent ? "sent" : "pending"}<br />Questionnaire email: {s.reservation.questionnaireSentAt ? "sent" : "pending"}<br />Your email alert: {s.reservation.studioSentAt || s.reservation.emailsSent ? "sent" : "pending"}<br />Google Calendar: {s.reservation.googleCalendarSyncedAt ? "synced" : "waiting for connection / retry"}</p>{s.reservation.googleCalendarEventUrl && <p><a href={s.reservation.googleCalendarEventUrl} target="_blank" rel="noreferrer">Open Google event ↗</a></p>}{s.reservation.googleCalendarLastError && <p role="status">{s.reservation.googleCalendarLastError}</p>}{s.reservation.questionnaire ? <details className="xc-answers"><summary>View completed questionnaire</summary><dl>{Object.entries(s.reservation.questionnaire.answers).filter(([k])=>k!=="consent").map(([key,value])=><div key={key}><dt>{QUESTIONNAIRE_LABELS[key] || key}</dt><dd>{key==="children" && Array.isArray(value) ? value.map(c=>`${c.firstName} (${c.age || "age not provided"})`).join(", ") || "No children listed" : key==="santaComfort" ? SANTA_CHOICES[value as keyof typeof SANTA_CHOICES] : String(value || "Not provided")}</dd></div>)}</dl><p>Updated {new Date(s.reservation.questionnaire.updatedAt).toLocaleString("en-CA",{timeZone:"America/Vancouver"})} Pacific</p></details> : <strong>Awaiting family answers</strong>}</> : "—"}</td><td>{!s.reservation && validSlot(s.date,s.time) && <form action={toggleChristmasSlot}><input type="hidden" name="id" value={s.id} /><button className="wp-text-button">{s.published ? "Unrelease" : "Release"}</button></form>}</td></tr>)}
      {!selectedRows.length && <tr><td colSpan={7} style={{ padding: 20 }}>No appointments released. Add your first real appointment above.</td></tr>}
    </tbody></table></div></section>
  </div>;
}
