const {test,mock}=require('node:test');
mock.timers.enable({apis:['Date'],now:new Date('2026-12-12T12:00:00-08:00')});
const assert=require('node:assert/strict');
const {loader}=require('./wedding-test-loader.cjs');
function harness(seed=[]){
 let doc={season:'nov09-dec20-half-hour-owner-blocks-v6',slots:seed},version=0;
 class ConflictError extends Error{}
 const load=loader({'@/lib/portal/store':{ConflictError,readJson:async path=>path.endsWith('calendar.json')?{data:structuredClone(doc),etag:String(version)}:null,writeJson:async(path,data,opts)=>{assert.ok(path.endsWith('calendar.json'));if(opts.etag!==String(version))throw new ConflictError();doc=structuredClone(data);version++;}}});
 return {catalog:load('@/lib/christmas/catalog'),inventory:load('@/lib/christmas/inventory'),store:load('@/lib/christmas/store'),rows:()=>doc.slots};
}
const reservation=(id,status='pending')=>({id,tokenHash:'a'.repeat(64),packageId:'santa',name:'Offline',email:'offline@example.invalid',phone:'6045550100',createdAt:Date.now(),expiresAt:Date.now()+2100000,subtotalCents:15000,totalCents:15750,status,offerVersion:'dec18-20-full-v1',packageSnapshot:{name:'Christmas',minutes:60,images:10,sets:3,santa:true},bookingDetails:{studioAddress:'Offline',postalCode:'V7N1J2',arrivalNotes:'',cancellationPolicy:'Offline'}});
test('the current offer is exactly two Friday hours and six hours each Saturday and Sunday',()=>{
 const h=harness(),slots=h.catalog.offeredSlots();assert.equal(slots.length,14);
 assert.deepEqual(slots.filter(s=>s.date.endsWith('18')).map(s=>s.time),['15:00','16:00']);
 for(const d of ['19','20'])assert.deepEqual(slots.filter(s=>s.date.endsWith(d)).map(s=>s.time),['12:00','13:00','14:00','15:00','16:00','17:00']);
 for(const s of slots)assert.equal(h.catalog.isOfferedSlot(s.date,s.time),true);
 for(const [d,t]of[['2026-12-17','15:00'],['2026-12-18','14:00'],['2026-12-18','16:30'],['2026-12-19','11:00'],['2026-12-20','18:00']])assert.equal(h.catalog.isOfferedSlot(d,t),false);
});
test('calendar migration retains original bookings and atomically opens only the fourteen current hours',async()=>{
 const old={id:'2026-12-05_1000',date:'2026-12-05',time:'10:00',santa:true,published:true,reservation:{...reservation('old','paid'),paymentPlan:{kind:'deposit-50-v1'},totalCents:26250,paidCents:5000}};
 const h=harness([old]);await Promise.all([h.store.allSlots(),h.store.allSlots()]);
 assert.deepEqual(h.rows().find(s=>s.id===old.id).reservation,old.reservation);assert.equal(h.rows().find(s=>s.id===old.id).published,false);
 assert.equal(h.rows().filter(s=>s.published).length,14);assert.deepEqual(h.inventory.bookingCapacity(h.rows()),{limit:14,remaining:14,checkoutAvailable:14});
 assert.equal((await h.store.allSlots()).length,15);
});
test('twenty simultaneous buyers can claim only one final dated hour; paid and expired holds are preserved',async()=>{
 const h=harness();await h.store.allSlots();for(const s of h.rows().slice(0,13))await h.store.updateSlot(s.id,x=>{x.reservation=reservation(s.id,'paid');});
 const id=h.rows().at(-1).id,results=await Promise.allSettled(Array.from({length:20},(_,n)=>h.inventory.claimSlot(h.store.inventoryStore,id,reservation('buyer-'+n),true)));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.deepEqual(h.inventory.bookingCapacity(h.rows()),{limit:14,remaining:1,checkoutAvailable:0});
 await h.store.updateSlot(id,s=>{s.reservation.expiresAt=1;});assert.equal(h.inventory.bookingCapacity(h.rows()).checkoutAvailable,0);
 await h.store.updateSlot(id,s=>{s.reservation.status='paid';s.reservation.paidCents=15750;});assert.equal(h.inventory.bookingCapacity(h.rows()).remaining,0);
});
test('real legacy overlaps block a whole new hour while a historical owner payment check stays in storage without blocking',async()=>{
 const real={id:'2026-12-19_1430',date:'2026-12-19',time:'14:30',santa:true,published:false,reservation:{...reservation('old','paid'),packageSnapshot:{minutes:30}}};
 const owner={...structuredClone(real),id:'2026-12-20_1430',date:'2026-12-20'};owner.reservation.ownerPaymentCheck=true;
 const h=harness([real,owner]);await h.store.allSlots();const slots=h.inventory.offeredAvailability(h.rows());
 assert.equal(slots.find(s=>s.id==='2026-12-19_1400').status,'sold');assert.equal(slots.find(s=>s.id==='2026-12-20_1400').available,true);
 await assert.rejects(h.inventory.claimSlot(h.store.inventoryStore,'2026-12-19_1400',reservation('new'),true),/overlaps|available/);
 assert.equal(h.rows().find(s=>s.id===owner.id).reservation.ownerPaymentCheck,true);
 assert.deepEqual(h.inventory.bookingCapacity(h.rows()),{limit:14,remaining:13,checkoutAvailable:13});
});
test('the last Saturday and Sunday hours end at six and are bookable for sixty minutes',async()=>{
 const h=harness();await h.store.allSlots();for(const date of ['2026-12-19','2026-12-20'])await h.inventory.claimSlot(h.store.inventoryStore,date+'_1700',reservation(date),true);
 assert.equal(h.inventory.bookingCapacity(h.rows()).checkoutAvailable,12);
});
test('current full-payment emails confirm the hour and contain no deposit or future balance instructions',()=>{
 const load=loader(),slot=load('@/lib/christmas/email-preview').christmasEmailExample(),emails=load('@/lib/christmas/email-messages').bookingEmails(slot,{preview:true});
 for(const body of [emails.welcome.html,emails.welcome.text]){assert.match(body,/December 19, 2026 at 1:00 pm Pacific/);assert.match(body,/paid in full/i);assert.match(body,/Nothing remains owing/);assert.match(body,/48 hours/);assert.doesNotMatch(body,/\$50|107.50|December 1–14|date.*arranged|balance invoice/i);}
 for(const body of [emails.survey.html,emails.survey.text]){assert.match(body,/appointment is already confirmed/);assert.doesNotMatch(body,/agree on your appointment|days and times that work/);}
});
