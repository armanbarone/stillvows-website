const {test}=require('node:test');
const assert=require('node:assert/strict');
const {loader}=require('./wedding-test-loader.cjs');
process.env.PORTAL_SECRET='offline-christmas-email-fixture-only';
const load=loader();
const {bookingEmails,scheduleConfirmationEmail,balanceReceiptEmail}=load('@/lib/christmas/email-messages');
const {christmasEmailExample}=load('@/lib/christmas/email-preview');
const {LEGACY_CHRISTMAS_BOOKING:SAMPLE_CHRISTMAS_BOOKING}=load('@/lib/christmas/preview');

test('a reserved family receives accurate next steps, current inclusions and purpose-specific private links',()=>{
 const slot=christmasEmailExample("reserved"),emails=bookingEmails(slot);
 for(const message of [emails.welcome,emails.survey]){
  assert.doesNotMatch(message.html,/Invalid Date|NaN|\bCAD\b|appointment is confirmed/i);
  assert.doesNotMatch(message.text,/Invalid Date|NaN|\bCAD\b|appointment is confirmed/i);
  assert.match(message.html,/Christmas/);assert.ok(Buffer.byteLength(message.html)<80000,'keep the HTML below common inbox clipping limits');
 }
 for(const body of [emails.welcome.html,emails.welcome.text]){
  for(const expected of ['157.50','50','107.50','60 minutes','at least 10 edited digital photographs','five days','December 1–14','appointment time is not assigned'])assert.ok(body.includes(expected),expected);
  assert.doesNotMatch(body,/December 18|48-hour turnaround/);
 }
 const confirmation=new URL(emails.confirmation),questionnaire=new URL(emails.questionnaire);
 assert.equal(confirmation.pathname,'/christmas/confirmation');assert.equal(questionnaire.pathname,'/christmas/questionnaire');
 assert.notEqual(confirmation.searchParams.get('token'),questionnaire.searchParams.get('token'));
 assert.match(emails.welcome.html,/https:\/\/www\.armanarai\.ca\/christmas\/questionnaire\?slot=/);
});

test('existing packages retain their promised duration, image count, price and late-season delivery policy',()=>{
 const slot=structuredClone(SAMPLE_CHRISTMAS_BOOKING);slot.date='2026-12-18';
 const message=bookingEmails(slot).welcome;
 for(const body of [message.html,message.text]){
  for(const expected of ['30 minutes','20 edited digital photographs','337.54','287.54','48-hour turnaround'])assert.ok(body.includes(expected),expected);
  assert.doesNotMatch(body,/60 minutes|at least 10 edited/);
 }
 delete slot.reservation.paymentPlan;slot.reservation.paidCents=slot.reservation.totalCents;
 const fullPaid=bookingEmails(slot).welcome;
 assert.doesNotMatch(fullPaid.html,/\$50 deposit|remaining balance:|balance due/i);
 assert.match(fullPaid.html,/paid in full/);
});

test('family input is escaped and saved questionnaire answers never appear in any email',()=>{
 const slot=christmasEmailExample("reserved");slot.reservation.name='Jamie<img/src=x/onerror=alert(1)> Family';
 slot.reservation.bookingDetails.arrivalNotes='<script>not-an-email-script</script>';
 slot.reservation.questionnaire={answers:{notes:'PRIVATE_QUESTIONNAIRE_ANSWER'},submittedAt:1,updatedAt:1};
 const emails=bookingEmails(slot);
 for(const message of [emails.welcome,emails.survey,emails.studio]){
  assert.doesNotMatch(message.html,/<script|<img\/src=|PRIVATE_QUESTIONNAIRE_ANSWER/);
  assert.doesNotMatch(message.text,/PRIVATE_QUESTIONNAIRE_ANSWER/);
  assert.match(message.html,/Jamie&lt;img/);
 }
 assert.match(emails.welcome.html,/&lt;script&gt;not-an-email-script&lt;\/script&gt;/);
});

test('date and balance emails require their actual milestone and show the correct payment state',()=>{
 assert.throws(()=>scheduleConfirmationEmail(christmasEmailExample("reserved")),/appointment is not ready/);
 assert.throws(()=>balanceReceiptEmail(christmasEmailExample('scheduled')),/receipt is not ready/);
 const scheduled=scheduleConfirmationEmail(christmasEmailExample('scheduled'));
 for(const body of [scheduled.html,scheduled.text]){
  assert.match(body,/Sunday, December 13, 2026 at 1:00 pm Pacific/);
  assert.match(body,/107.50/);assert.match(body,/calendar invitation/);
 }
 const receipt=balanceReceiptEmail(christmasEmailExample('balance'));
 for(const body of [receipt.html,receipt.text]){
  assert.match(body,/\$50 deposit \+ \$107.50 balance = \$157.50 paid/);
  assert.match(body,/Nothing remains owing/);assert.doesNotMatch(body,/balance due|pay remaining balance/i);
 }
});

test('previews use only synthetic records and sample links; all client stages keep their test banner when needed',()=>{
 const reserved=christmasEmailExample("reserved"),scheduled=christmasEmailExample('scheduled'),paid=christmasEmailExample('balance');
 for(const s of [reserved,scheduled,paid])s.reservation.testMode=true;
 const a=bookingEmails(reserved,{preview:true});
 for(const message of [a.welcome,a.survey,scheduleConfirmationEmail(scheduled,{preview:true}),balanceReceiptEmail(paid,{preview:true})]){
  assert.match(message.subject,/TEST BOOKING/);assert.match(message.html,/data-test-booking="true"/);assert.match(message.text,/DO NOT ATTEND/);
  assert.doesNotMatch(message.html,/token=|slot=|<script|<form/);
  assert.match(message.html,/role="presentation"/);
 }
});
