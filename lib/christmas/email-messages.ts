import "server-only";
import { APP_URL, BUSINESS } from "@/lib/portal/business";
import { esc, layout } from "@/lib/portal/email";
import { dateLabel, timeLabel, money, packageById, FLEXIBLE_SESSION_WINDOW } from "./catalog";
import { bookingLink } from "./access";
import { awaitingSchedule, type Slot } from "./inventory";
import { bookingPaymentSummary, bookingPaymentText, balanceDeadline } from "./payment-plan";
import { christmasEmailLayout, christmasNote, christmasParagraph as p, christmasSection } from "./email-layout";

interface EmailMessage { subject: string; html: string; text: string }
interface EmailOptions { preview?: boolean }
const firstName = (slot: Slot) => slot.reservation!.name.trim().split(/\s+/)[0];
const appointment = (slot: Slot) => `${dateLabel(slot.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${timeLabel(slot.time)} Pacific`;
const link = (slot: Slot, purpose: "confirmation" | "questionnaire", preview: boolean) => preview ? `${APP_URL}/christmas/${purpose}/preview` : bookingLink(slot.id, slot.reservation!, purpose);
const signature = `<p style="margin:23px 0 0">With a little Christmas magic,<br><span style="font-family:Georgia,'Times New Roman',serif;font-size:25px;color:#254b3a">Arman</span></p>`;

function testEmail(message: EmailMessage, testMode?: boolean): EmailMessage {
  if (!testMode) return message;
  return { subject: `[TEST BOOKING · NO REAL APPOINTMENT] ${message.subject}`,
    html: message.html.replace(/(<body[^>]*>)/, '$1<p data-test-booking="true" style="margin:0;padding:16px;text-align:center;background:#fff2cc;color:#543f17">TEST PAYMENT · NO REAL APPOINTMENT · DO NOT ATTEND</p>'),
    text: `TEST PAYMENT · NO REAL APPOINTMENT · DO NOT ATTEND\n\n${message.text}` };
}

function paymentNote(slot: Slot) {
  const r = slot.reservation!, payment = bookingPaymentSummary(r);
  if (!r.paymentPlan) return christmasNote("Your payment", p(`${money(payment.paid)} paid, including tax. Your session is paid in full. Nothing remains owing for this order.`));
  const due = payment.balance ? `Remaining balance: ${money(payment.balance)}, due ${balanceDeadline(slot.date, slot.time)}.` : "Paid in full. Nothing remains owing.";
  return christmasNote("All the little details, together", `<p style="margin:0 0 7px">Full order total: <strong>${esc(money(payment.total))}</strong> including tax<br>Paid so far: <strong>${esc(money(payment.paid))}</strong></p>${p(due)}${payment.balance ? p(awaitingSchedule(slot) ? "Your deposit is credited in full. I’ll have your balance invoice ready once we’ve agreed on your appointment." : "Your deposit is credited in full. You can pay through your balance invoice or settle up at the studio before we begin.") : ""}${r.paymentPlan.balanceInvoiceUrl ? `<p style="margin:0"><a href="${esc(r.paymentPlan.balanceInvoiceUrl)}" style="color:#8a2932">${payment.balance ? "View your balance invoice" : "View your balance receipt"}</a></p>` : ""}`);
}

/** Pure message builders are shared by delivery and the synthetic email preview. */
export function bookingEmails(slot: Slot, { preview = false }: EmailOptions = {}) {
  const r = slot.reservation!, cfg = r.bookingDetails, pkg = r.packageSnapshot ?? packageById(r.packageId)!;
  const pending = awaitingSchedule(slot), first = firstName(slot);
  const when = pending ? `Date and time to be arranged · ${FLEXIBLE_SESSION_WINDOW}` : appointment(slot);
  const confirmation = link(slot, "confirmation", preview), questionnaire = link(slot, "questionnaire", preview);
  const paymentText = bookingPaymentText(r, slot.date, slot.time) + (r.paymentPlan ? "" : ". Paid in full, including tax. Nothing remains owing for this order.");
  const imageCount = pkg.minutes === 60 ? `at least ${pkg.images}` : String(pkg.images);
  const album = r.albums ? `${r.albums} printed album${r.albums > 1 ? "s" : ""}, with 10 pages and 20 photographs each. Hand delivery across Greater Vancouver through Surrey is arranged after your selections. Delivery before Christmas is not guaranteed.` : "No printed albums added.";
  const details = `${when}\n${cfg.studioAddress}, ${cfg.postalCode}\n${cfg.arrivalNotes}\n${pkg.minutes} minutes · ${imageCount} edited digital photographs · ${pkg.sets} Christmas sets · Santa included\n${album}\n${paymentText} · ${r.id}${r.paymentPlan?.balanceInvoiceUrl ? `\nBalance invoice: ${r.paymentPlan.balanceInvoiceUrl}` : ""}`;
  const introduction = "Thank you for inviting me to be a little part of your family’s Christmas. I’m looking forward to the small, lovely things: a first hello to Santa, a giggle between cuddles, and a photograph you’ll bring out for years.";
  const scheduling = pending ? `Your ${r.paymentPlan ? "$50 deposit has" : "payment has"} arrived, and your family session is reserved. I’ll be in touch personally to find your Christmas date during ${FLEXIBLE_SESSION_WINDOW}. Your appointment time is not assigned yet — we’ll agree on it together.` : `Your ${r.paymentPlan ? "$50 deposit has" : "full payment has"} arrived, and your Christmas visit is confirmed for ${when}. I can’t wait to welcome you.`;
  const nextStep = "A separate email with your family questionnaire follows this one. It’s a chance to tell me who’s coming, what makes your little ones smile, and how they feel about Santa.";
  const delivery = `Your gallery includes ${imageCount} edited digital photographs, ready to download, print and share, within ${slot.date >= "2026-12-18" ? "48 hours. Sessions from December 18 onward have a 48-hour turnaround" : "five days"}. RAW files are not included.`;
  const guide = [
    { title: "Your cozy Christmas visit", paragraphs: [`We’ll have ${pkg.minutes} minutes together across ${pkg.sets} Christmas sets, with Santa, cookies and warm milk along the way. There’s room for little personalities; nobody needs to have a perfect smile ready.`, "Your session is for one household of up to five people, including parents. Reply if your group has changed or you need help with access."] },
    { title: "Finding the Christmas studio", paragraphs: [`${cfg.studioAddress}, ${cfg.postalCode}. ${cfg.arrivalNotes}`, pending ? "Once we’ve agreed on your appointment, arrive dressed and ready for your start time so we can enjoy every minute together." : "Arrive dressed and ready for your booked start time so we can enjoy every minute together."] },
    { title: "A little outfit inspiration", paragraphs: ["Cream knits, burgundy, olive and warm neutrals look lovely with the Christmas sets. Think colours that feel happy together, rather than matching every outfit. One outfit keeps the visit relaxed and gives us more time for photographs.", "Water, wipes, spare clothes and a favourite comfort toy are always welcome."] },
    { title: "Meeting Santa, at your child’s pace", paragraphs: ["A shy hello is just as welcome as an excited one. Your child can stay close to you, and we can begin with family photographs. There’s no pressure to sit on Santa’s lap or smile on cue.", "Please tell me about food allergies or dietary needs in your questionnaire before the visit. We can skip the cookies and warm milk if that suits your family better."] },
    { title: "Photographs to keep the feeling", paragraphs: [delivery] },
    { title: "A little Christmas in the post", paragraphs: ["A Santa letter and your complimentary printed keepsake will be mailed separately to the BC address you shared. BC postage is included. Reply if the children’s names or mailing address need a little correction; postal arrival before Christmas is not guaranteed."] },
    { title: r.albums ? "Your Christmas keepsake album" : "Printed albums & delivery", paragraphs: [r.albums ? album : "No printed albums were added to your booking. Your edited digital photographs will arrive in your private gallery.", "Each album has 10 pages and 20 photographs. The first costs $67, the second $55 and the third $45, plus tax. Album buyers receive 20 edited digital photographs. Hand delivery across Greater Vancouver through Surrey is arranged after your selections; delivery before Christmas is not guaranteed."] },
    { title: "If your plans change", paragraphs: [cfg.cancellationPolicy] },
  ];
  const guideHtml = guide.map(section => christmasSection(section.title, section.paragraphs)).join("");
  const guideText = guide.map(section => `${section.title.toUpperCase()}\n${section.paragraphs.join("\n\n")}`).join("\n\n");
  const receipt = `Stripe emails your ${r.paymentPlan ? "deposit" : "payment"} receipt separately. ${r.invoiceUrl ? "Your receipt is also linked below." : "The receipt link will appear on your booking page once it’s ready."}`;
  const welcome: EmailMessage = {
    subject: pending ? "A little Christmas magic — your session is reserved 🎄" : `You’re booked! Your Christmas visit awaits · ${dateLabel(slot.date)}`,
    html: christmasEmailLayout({ preheader: pending ? `Your ${r.paymentPlan ? "deposit" : "payment"} is in. Next, we’ll find your Christmas date and get to know your family.` : "Your Christmas date is confirmed. Here’s everything for a cozy, happy visit.", eyebrow: "A Christmas welcome", heading: "A little wonder is on its way.", photograph: true, reference: r.id,
      bodyHtml: `${p(`Hi ${first},`)}${p(introduction)}${p(scheduling)}${christmasNote(pending ? "What happens next?" : "Let’s make it feel like your family", `${p(nextStep)}<p style="margin:0"><a href="${esc(questionnaire)}" style="color:#8a2932;font-weight:bold">Tell me about your family</a></p>`)}${paymentNote(slot)}${p(receipt)}${r.invoiceUrl ? `<p><a href="${esc(r.invoiceUrl)}" style="color:#8a2932">View your ${r.paymentPlan ? "deposit receipt" : "paid invoice"}</a></p>` : ""}<h2 style="margin:30px 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:29px;font-weight:normal;color:#254b3a">Your Christmas session guide</h2>${guideHtml}${p("Keep this note somewhere handy. If there’s anything you’d like me to know, just reply — I’m happy to help.")}${signature}`,
      button: { label: "View your Christmas booking", href: confirmation } }),
    text: `Hi ${first},\n\n${introduction}\n\n${scheduling}\n\nWHAT HAPPENS NEXT?\n${nextStep}\nFamily questionnaire: ${questionnaire}\n\nYOUR BOOKING\n${details}\n\nYOUR CHRISTMAS SESSION GUIDE\n${guideText}\n\n${receipt}${r.invoiceUrl ? `\nReceipt: ${r.invoiceUrl}` : ""}\nView your Christmas booking: ${confirmation}\n\nKeep this note handy, and reply with any questions: ${BUSINESS.email}\n\nWith a little Christmas magic,\nArman`,
  };
  const surveyIntro = "Every family brings its own kind of Christmas magic. I’d love to know a little about yours before you come through the door.";
  const surveyQuestions = "Who’s coming? What are the children’s first names and approximate ages? What makes them smile, which photographs would you love, and is Santa an old friend or someone they’d like to meet slowly?";
  const privacy = "Food and access notes are optional. Share only what will help me make your visit comfortable; medical diagnoses are not needed. Your answers are private and used to plan your booking.";
  const survey: EmailMessage = {
    subject: "A few merry details for your Christmas visit ✨",
    html: christmasEmailLayout({ preheader: "Names, little personalities and a few wishes — help me make the visit feel like you.", eyebrow: "A little hello before the big hello", heading: "Tell me about your merry little crew.", reference: r.id,
      bodyHtml: `${p(`Hi ${first},`)}${p(surveyIntro)}${p("Your family questionnaire is ready. There’s no need for perfect answers — a few little details will help me plan a visit that feels easy and personal.")}${christmasNote("The little things I’d love to know", p(surveyQuestions) + p(pending ? "You can also share the days and times that work for your family. I’ll contact you personally to agree on your appointment." : `Your Christmas visit is booked for ${when}.`))}${p("Feel free to tell me about outfits, a favourite comfort toy, or anything that will help your children settle in. A quiet cuddle counts as Christmas magic too.")}${p(privacy)}${p(`Please complete it before your visit. You can use the same link to update your answers. ${pending ? "Your session is already reserved; we’ll arrange your date and time together." : "Your appointment is already confirmed."} This is just about getting to know your family — there’s no payment step here.`)}${signature}`,
      button: { label: "Complete family questionnaire", href: questionnaire } }),
    text: `Hi ${first},\n\n${surveyIntro}\n\nPlease complete your family questionnaire before your visit:\n${questionnaire}\n\n${surveyQuestions}\n${pending ? "Share the days and times that work for you, too. I’ll contact you personally to agree on your appointment." : `Your Christmas visit: ${when}.`}\n\nTell me about outfits, a favourite comfort toy, or anything that will help your children settle in. A quiet cuddle counts as Christmas magic too.\n\n${privacy}\n\nYou can return to the same link to update your answers. ${pending ? "Your family session is already reserved; we’ll arrange your date and time together." : "Your appointment is already confirmed."} There’s no payment step here.\n\nWith a little Christmas magic,\nArman`,
  };
  // Keep the studio alert concise and operational; it is never sent to clients.
  const studio: EmailMessage = {
    subject: pending ? `Christmas deposit received · CONTACT TO SCHEDULE · ${r.name}` : `New Christmas booking · ${dateLabel(slot.date)} · ${timeLabel(slot.time)} · ${r.name}`,
    html: layout({ heading: pending ? "Deposit paid · Awaiting scheduling" : r.paymentPlan ? "Christmas deposit received · Session confirmed" : "A Christmas session was purchased", bodyHtml: `<h2 style="font-size:21px;color:#264232">${esc(when)}</h2><p><strong>${esc(r.name)}</strong><br>${esc(r.email)}<br>${esc(r.phone)}</p><p>${esc(details).replace(/\n/g, "<br>")}</p><p>${pending ? "Contact this family to agree on a date/time for December 1–14, then assign it in the dashboard. The balance invoice, appointment email and Google Calendar sync follow assignment." : "The appointment is marked sold in your booking calendar."}</p>`, button: { label: "Open Christmas calendar", href: `${APP_URL}/admin/christmas?date=${slot.date}` } }),
    text: `NEW PAID CHRISTMAS BOOKING\n\n${r.name} · ${r.email} · ${r.phone}\n${details}\n\n${APP_URL}/admin/christmas?date=${slot.date}`,
  };
  return { welcome: testEmail(welcome, r.testMode), survey: testEmail(survey, r.testMode), studio: testEmail(studio, r.testMode), details, confirmation, questionnaire };
}

export function scheduleConfirmationEmail(slot: Slot, { preview = false }: EmailOptions = {}): EmailMessage {
  if (!slot.date || !slot.time || awaitingSchedule(slot) || slot.reservation?.status !== "paid") throw Error("The agreed Christmas appointment is not ready.");
  const r = slot.reservation!, cfg = r.bookingDetails, first = firstName(slot), when = appointment(slot);
  const confirmation = link(slot, "confirmation", preview);
  const intro = "It’s a date! Your spot by the Christmas tree is ready, and I’m looking forward to welcoming your family for a little Santa magic.";
  const note = "I’ve attached a calendar invitation so your Christmas visit is easy to find. Your session guide and family questionnaire links still work; you can update your answers whenever you need to.";
  return testEmail({ subject: `It’s a date! Your Christmas visit is confirmed · ${dateLabel(slot.date)}`,
    html: christmasEmailLayout({ preheader: `${when}. Your Christmas date, studio details and calendar invitation are here.`, eyebrow: "Put a little Christmas in your calendar", heading: "It’s a date. Let the countdown begin!", reference: r.id,
      bodyHtml: `${p(`Hi ${first},`)}${p(intro)}${christmasNote("Your Christmas date", `<p style="margin:0 0 14px;font-size:17px;font-weight:bold;color:#254b3a">${esc(when)}</p>${p(`${cfg.studioAddress}, ${cfg.postalCode}`)}${p(cfg.arrivalNotes)}`)}${p("Come dressed and ready for your start time, with your favourite people and a little room for wonder. Shy hellos, excited giggles and cuddles with someone you love are all welcome.")}${paymentNote(slot)}${p(note)}${p("If you have a question or something has changed, reply to this email. I’ll help you work through the details.")}${signature}`,
      button: { label: "View your Christmas appointment", href: confirmation } }),
    text: `Hi ${first},\n\n${intro}\n\nYOUR CHRISTMAS DATE\n${when}\n${cfg.studioAddress}, ${cfg.postalCode}\n${cfg.arrivalNotes}\n\nCome dressed and ready for your start time. Shy hellos, excited giggles and cuddles with someone you love are all welcome.\n\n${bookingPaymentText(r, slot.date, slot.time)}\n\n${note}\nView your appointment: ${confirmation}\n\nReply if you have a question or something has changed: ${BUSINESS.email}\n\nWith a little Christmas magic,\nArman`,
  }, r.testMode);
}

export function balanceReceiptEmail(slot: Slot, { preview = false }: EmailOptions = {}): EmailMessage {
  const r = slot.reservation!, plan = r.paymentPlan!, summary = bookingPaymentSummary(r), first = firstName(slot);
  if (r.status !== "paid" || !plan?.balancePaidCents || summary.balance !== 0 || (!preview && !plan.balanceInvoiceUrl)) throw Error("The balance receipt is not ready.");
  const receipt = preview ? `${APP_URL}/christmas/confirmation/preview` : plan.balanceInvoiceUrl!;
  const thankYou = "Thank you for your balance payment — your Christmas session is now paid in full. That’s one more little thing ticked off the Christmas list.";
  const paid = `${money(plan.depositPaidCents ?? plan.depositCents)} deposit + ${money(plan.balancePaidCents!)} balance = ${money(summary.total)} paid, including tax. Nothing remains owing.`;
  const next = "Your appointment and family questionnaire stay just as you arranged them. If there’s a little detail you’d like to add or a question on your mind, you can always reply here.";
  return testEmail({ subject: "All wrapped up — your Christmas balance is paid 🎁",
    html: christmasEmailLayout({ preheader: `Paid in full: ${money(summary.total)} including tax. Thank you for sharing a little Christmas with me.`, eyebrow: "One more thing wrapped up", heading: "Paid in full. A little more Christmas joy.", reference: r.id,
      bodyHtml: `${p(`Hi ${first},`)}${p(thankYou)}${christmasNote("Your payment, all together", p(paid))}${p(next)}${p("Thank you for choosing me to capture a little of your family’s Christmas. Those small moments mean a lot.")}${signature}`,
      button: { label: "View your payment receipt", href: receipt } }),
    text: `Hi ${first},\n\n${thankYou}\n\n${paid}\n\n${next}\n\nThank you for choosing me to capture a little of your family’s Christmas. Those small moments mean a lot.\n\nReceipt: ${receipt}\nBooking: ${r.id}\n\nWith a little Christmas magic,\nArman`,
  }, r.testMode);
}
