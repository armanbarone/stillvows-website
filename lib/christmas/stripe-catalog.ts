import "server-only";
import { stripeClient } from "@/lib/portal/stripe";
import { GST_PERCENT, PST_PERCENT, ALBUM_ADDON, PACKAGES } from "./catalog";
import { christmasPaymentMode } from "./environment";
import { DEPOSIT } from "./payment-plan";
export const CHRISTMAS_PRODUCT = "prod_VRv3xk15KZIIXJ";
export const CHRISTMAS_PRICE = "price_1UR1DrJ13FhTkCj17wPfWMTM";
const sessionLookup = "aa_ca_xmas_session_150_60min_2026";
export const ALBUM_PRODUCT = "aa_ca_christmas_album_2026";
const lookupKeys = ["aa_ca_xmas_album_first_2026", "aa_ca_xmas_album_second_2026", "aa_ca_xmas_album_third_2026"];
let cached: { at: number; value: Awaited<ReturnType<typeof provision>> } | undefined;
let pending: Promise<Awaited<ReturnType<typeof provision>>> | undefined;
async function provision() {
  const stripe = stripeClient(), mode = christmasPaymentMode();
  if (!mode) throw Error("Christmas payments are not enabled in this environment.");
  const live = mode === "live", productId = live ? CHRISTMAS_PRODUCT : "aa_ca_christmas_session_2026_test";
  // This known live catalog entry also guards against provisioning the wrong merchant.
  if (live) {
    const merchantAnchor = await stripe.prices.retrieve(CHRISTMAS_PRICE);
    if (!merchantAnchor.livemode || merchantAnchor.currency !== "cad" || merchantAnchor.product !== CHRISTMAS_PRODUCT) throw Error("The Christmas Stripe product does not match this merchant.");
  } else {
    try { await stripe.products.retrieve(productId); }
    catch (e) {
      if (!(e instanceof Error) || !("code" in e) || e.code !== "resource_missing") throw e;
      await stripe.products.create({ id: productId, name: "TEST · Christmas with Santa", metadata: { service: "christmas-2026", testOnly: "true" } }, { idempotencyKey: "aa-ca-xmas-test-session-product-v1" });
    }
  }
  // Stripe amounts are immutable. Create a new price after approved deployment;
  // leave old prices intact so existing paid/open bookings retain their terms.
  let base = (await stripe.prices.list({ active: true, lookup_keys: [sessionLookup], limit: 10 })).data.find(p => p.lookup_key === sessionLookup);
  base ??= await stripe.prices.create({ product: productId, currency: "cad", unit_amount: PACKAGES[0].price, tax_behavior: "exclusive", lookup_key: sessionLookup, nickname: "60-minute Christmas session · $150", metadata: { service: "christmas-2026", minutes: "60" } }, { idempotencyKey: "aa-ca-xmas-session-150-60min-2026-v1" });
  if (!base.active || base.livemode !== live || base.currency !== "cad" || base.unit_amount !== PACKAGES[0].price || base.tax_behavior !== "exclusive" || base.product !== productId) throw Error("The Christmas Stripe price does not match the advertised package.");
  await stripe.products.update(productId, { default_price: base.id, description: "60 minutes with Santa across three Christmas sets. Includes at least 10 edited digital photographs, a mailed Santa letter, a complimentary printed keepsake, cookies and warm milk. December 18–20, 2026. Paid in full at booking." });
  const depositProduct = `aa_ca_christmas_deposit_2026${live ? "" : "_test"}`;
  try { await stripe.products.retrieve(depositProduct); }
  catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "resource_missing") throw error;
    await stripe.products.create({ id: depositProduct, name: "Christmas session reservation deposit", description: "$50 including GST, credited toward your Christmas session. Remaining balance due on arrival before your session starts.", metadata: { service: "christmas-2026", payment_kind: "deposit" } }, { idempotencyKey: `aa-ca-xmas-deposit-product-${live}-v1` });
  }
  await stripe.products.update(depositProduct, { description: "$50 including GST, credited toward your Christmas session. Remaining balance due on arrival before your session starts." });
  const stagedPrices: string[] = [];
  for (const [key, product, amount, name] of [
    ["aa_ca_xmas_deposit_50_2026", depositProduct, DEPOSIT.subtotal, "$50 reservation deposit, including GST"],
    ["aa_ca_xmas_balance_150_after_50_2026", productId, PACKAGES[0].price - DEPOSIT.subtotal, "Session balance after $50 deposit"],
  ] as const) {
    let p = (await stripe.prices.list({ active: true, lookup_keys: [key], limit: 10 })).data.find(p => p.lookup_key === key);
    p ??= await stripe.prices.create({ product, currency: "cad", unit_amount: amount, tax_behavior: "exclusive", lookup_key: key, nickname: name, metadata: { service: "christmas-2026" } }, { idempotencyKey: `${key}-v1` });
    if (!p.active || p.livemode !== live || p.currency !== "cad" || p.unit_amount !== amount || p.tax_behavior !== "exclusive" || p.product !== product) throw Error("The Christmas deposit or balance price does not match the booking terms.");
    stagedPrices.push(p.id);
  }
  try { await stripe.products.retrieve(ALBUM_PRODUCT); }
  catch (e) {
    if (!(e instanceof Error) || !("code" in e) || e.code !== "resource_missing") throw e;
    await stripe.products.create({ id: ALBUM_PRODUCT, name: ALBUM_ADDON.name, description: ALBUM_ADDON.description + " Album buyers receive 20 edited digital photographs. First album $67, second $55, third $45. Plus tax.", metadata: { service: "christmas-2026", pages: "10", photographs: "20", delivery: "Greater Vancouver through Surrey" } }, { idempotencyKey: "aa-ca-xmas-album-product-2026-v1" });
  }
  await stripe.products.update(ALBUM_PRODUCT, { description: ALBUM_ADDON.description + " Album buyers receive 20 edited digital photographs. First album $67, second $55, third $45. Plus tax." });
  const existing = (await stripe.prices.list({ active: true, lookup_keys: lookupKeys, limit: 100 })).data;
  const albumPrices: string[] = [];
  for (const [i, unit_amount] of ALBUM_ADDON.prices.entries()) {
    const price = existing.find(p => p.lookup_key === lookupKeys[i]) ?? await stripe.prices.create({ product: ALBUM_PRODUCT, currency: "cad", unit_amount, tax_behavior: "exclusive", lookup_key: lookupKeys[i], nickname: ["First album", "Second album", "Third album"][i], metadata: { service: "christmas-2026", albumNumber: String(i + 1) } }, { idempotencyKey: `aa-ca-xmas-album-price-2026-${i + 1}-v1` });
    if (!price.active || price.livemode !== live || price.currency !== "cad" || price.unit_amount !== unit_amount || price.product !== ALBUM_PRODUCT || price.tax_behavior !== "exclusive") throw Error("The album Stripe price does not match the advertised price.");
    albumPrices.push(price.id);
  }
  const rates = (await stripe.taxRates.list({ active: true, inclusive: false, limit: 100 })).data;
  let gst = rates.find(r => r.percentage === GST_PERCENT && r.country === "CA" && r.display_name === "GST" && r.tax_type === "gst");
  if (!gst) gst = await stripe.taxRates.create({ display_name: "GST", description: "5% Canadian GST", jurisdiction: "Canada", country: "CA", percentage: GST_PERCENT, inclusive: false, tax_type: "gst" }, { idempotencyKey: "aa-ca-xmas-gst-2026-v1" });
  let pst = rates.find(r => r.percentage === PST_PERCENT && r.country === "CA" && r.state === "BC" && r.display_name === "PST" && r.tax_type === "pst");
  if (!pst) pst = await stripe.taxRates.create({ display_name: "PST", description: "7% BC PST — optional printed albums", jurisdiction: "British Columbia", country: "CA", state: "BC", percentage: PST_PERCENT, inclusive: false, tax_type: "pst" }, { idempotencyKey: "aa-ca-xmas-pst-2026-v1" });
  if (gst.livemode !== live || pst.livemode !== live) throw Error("Christmas tax rates do not match the payment environment.");
  return { price: base.id, depositPrice: stagedPrices[0], balancePrice: stagedPrices[1], albumPrices, taxRates: [gst.id], albumTaxRates: [gst.id, pst.id] };
}
export async function christmasCheckoutCatalog() {
  if (cached && Date.now() - cached.at < 300000) return cached.value;
  if (!pending) pending = provision().then(value => { cached = { at: Date.now(), value }; return value; }).finally(() => { pending = undefined; });
  return pending;
}

// A later offer must never change the balance owed by an earlier booking.
export async function christmasLegacyBalancePrice(sessionSubtotal: number) {
  if (!Number.isSafeInteger(sessionSubtotal) || sessionSubtotal <= DEPOSIT.subtotal) throw Error("Invalid original session price.");
  const stripe = stripeClient(), live = christmasPaymentMode() === "live";
  const product = live ? CHRISTMAS_PRODUCT : "aa_ca_christmas_session_2026_test";
  const key = sessionSubtotal === 25000 ? "aa_ca_xmas_balance_after_50_2026" : `aa_ca_xmas_balance_${sessionSubtotal}_after_50_2026`;
  const amount = sessionSubtotal - DEPOSIT.subtotal;
  let price = (await stripe.prices.list({ active: true, lookup_keys: [key], limit: 10 })).data.find(p => p.lookup_key === key);
  price ??= await stripe.prices.create({ product, currency: "cad", unit_amount: amount, tax_behavior: "exclusive", lookup_key: key, nickname: "Original session balance after $50 deposit", metadata: { service: "christmas-2026" } }, { idempotencyKey: `${key}-v1` });
  if (!price.active || price.livemode !== live || price.currency !== "cad" || price.unit_amount !== amount || price.tax_behavior !== "exclusive" || price.product !== product) throw Error("The original Christmas balance price does not match the booking.");
  return price.id;
}
