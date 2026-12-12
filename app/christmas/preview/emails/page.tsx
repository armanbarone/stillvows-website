import type { Metadata } from "next";
import Link from "next/link";
import { bookingEmails } from "@/lib/christmas/email-messages";
import { christmasEmailExample } from "@/lib/christmas/email-preview";
import "./preview.css";

export const metadata: Metadata = { title: "Christmas email sequence · Preview", robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer" };

export default async function ChristmasEmailPreview({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const query = await searchParams;
  const initial = bookingEmails(christmasEmailExample(), { preview: true });
  const sequence = [
    { id: "welcome", name: "Confirmation & Christmas guide", timing: "After full payment · Includes appointment and calendar invitation", message: initial.welcome },
    { id: "family", name: "Family questionnaire", timing: "Follows the welcome email", message: initial.survey },
  ];
  const selected = sequence.find(email => email.id === query.email) ?? sequence[0];
  return <main className="xe-preview">
    <div className="xe-preview-wrap">
      <p className="xe-preview-notice">EMAIL DESIGN PREVIEW · SAMPLE FAMILY · NO EMAILS SENT</p>
      <Link className="xe-back" href="/christmas">← Christmas with Santa</Link>
      <p className="xe-eyebrow">A LITTLE CHRISTMAS IN THEIR INBOX</p>
      <h1>From their first hello<br />to all wrapped up.</h1>
      <p className="xe-intro">Two joyful notes: their chosen Christmas hour is confirmed, their order is paid in full, and their family questionnaire is ready.</p>
      <nav className="xe-tabs" aria-label="Email sequence">
        {sequence.map((email, index) => <Link key={email.id} href={`?email=${email.id}`} aria-current={selected.id === email.id ? "page" : undefined}><span>0{index + 1}</span>{email.name}</Link>)}
      </nav>
      <section className="xe-message" aria-label={selected.name}>
        <div className="xe-message-head"><p>{selected.timing}</p><h2>{selected.message.subject}</h2><span>To: Jamie Morgan · sample@example.invalid</span></div>
        <iframe title={`${selected.name} email preview`} srcDoc={selected.message.html} sandbox="" className="xe-email-frame" />
        <details className="xe-plain"><summary>Read the plain-text version</summary><pre>{selected.message.text}</pre></details>
      </section>
      <p className="xe-preview-foot">December 18–20, 2026 · 60 minutes · $157.50 including GST, paid in full at booking. Stripe sends the payment receipt separately. Existing bookings retain their original terms.</p>
    </div>
  </main>;
}
