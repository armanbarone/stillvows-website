"use client";
import { BOOKING_DAYS, dateLabel, timeLabel, money, sessionQuote, appointmentLabel, type Availability } from "../../lib/christmas/catalog";

export default function ChristmasReservations({ data, loading, albums, busy, selectedSlot, onSlot, onAlbums, onBook }: {
  data: Availability; loading: boolean; albums: number; busy: boolean; selectedSlot: string;
  onSlot: (id: string) => void; onAlbums: (n: number) => void; onBook: () => void;
}) {
  const capacity = data.capacity, quote = sessionQuote(albums);
  const collectionSlots = 30;
  const selected = data.slots.find(s => s.id === selectedSlot && s.available);
  const soldOut = capacity?.remaining === 0;
  const open = !loading && data.mode !== "closed" && !!selected;
  return <div className="xm-reservation-panel">
    <div className="xm-reservation-count" role="status" aria-live="polite">
      {loading || !capacity ? <p>{data.mode === "closed" && !loading ? data.message || "Reservations are currently closed." : "Checking remaining sessions…"}</p> : <>
        <strong>{capacity.remaining}<span> / {collectionSlots}</span></strong><p>slots are now available</p>
        <div className="xm-reservation-meter" aria-hidden="true"><span style={{ width: `${capacity.remaining / collectionSlots * 100}%` }} /></div>
      </>}
    </div>
    <p className="xm-reservation-inclusions">60 minutes · 3 Christmas sets · Santa · At least 10 edited photos</p>
    <div className="xm-weekend-days" aria-label="Choose your Christmas appointment">
      {BOOKING_DAYS.map(date => <fieldset key={date} className="xm-weekend-day" disabled={busy || loading || data.mode === "closed"}>
        <legend>{dateLabel(date, { weekday: "long", month: "short", day: "numeric" })}</legend>
        <p>{date.endsWith("18") ? "3–5 pm · 2 one-hour slots" : "12–6 pm · 6 one-hour slots"}</p>
        <div className="xm-weekend-times">{data.slots.filter(s => s.date === date).map(s => <button type="button" key={s.id} disabled={!s.available} aria-pressed={selectedSlot === s.id} onClick={() => onSlot(s.id)}>
          <span>{timeLabel(s.time)}–{timeLabel(`${Number(s.time.slice(0, 2)) + 1}:00`)}</span>
          {!s.available && <small>{s.status === "sold" ? "Booked" : s.status === "reserved" ? "In checkout" : "Unavailable"}</small>}
        </button>)}</div>
      </fieldset>)}
    </div>
    <p className="xm-small">All times are Pacific. Each appointment is a full hour.</p>
    <details className="xm-reservation-albums"><summary>Add a printed album <span>Optional extra</span></summary><p>10 pages · 20 photos. Hand-delivered across Greater Vancouver through Surrey.</p>
      <label htmlFor="reservation-albums">Number of printed albums</label><select id="reservation-albums" value={albums} onChange={e => onAlbums(Number(e.target.value))} disabled={busy}>
        <option value={0}>No albums</option><option value={1}>1 album · $67 + tax</option><option value={2}>2 albums · $122 + tax</option><option value={3}>3 albums · $167 + tax</option>
      </select><p>Album buyers receive 20 edited digital photos. Selected albums and their taxes are paid with your booking.</p>
    </details>
    {selected && <p className="xm-weekend-selection" role="status">Your Christmas visit<br /><strong>{appointmentLabel(selected.date, selected.time)}</strong></p>}
    <p className="xm-reservation-payment"><strong>{money(quote.total)} total</strong><span>Including tax · Pay in full at booking{albums ? " · Albums included" : ""}</span></p>
    <button type="button" className="xm-button" disabled={!open || busy} onClick={onBook}>{soldOut ? "Sold out" : selected ? `Book this hour · ${money(quote.total)}` : "Choose your Christmas hour"} <span aria-hidden="true">↗</span></button>
    {!loading && capacity && capacity.remaining > 0 && !capacity.checkoutAvailable && <p role="status">The remaining sessions are currently in checkout. Please try again shortly.</p>}
    <p className="xm-small">Successful payment confirms your selected date and time. Your Christmas welcome, session guide and family questionnaire follow by email. Nothing left to pay for this order.</p>
  </div>;
}
