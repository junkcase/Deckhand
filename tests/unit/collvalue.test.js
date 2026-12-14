// Collection and card prices (D1C step 5): the collection value from the frozen synthetic collection (owned copies, the wishlist
// left out), the English-printing fallback (same set and number only), invalid stored prices, quotes for single printings
// (foil-only and digital-only), alerts and price history on exact prices only, and the CSV "Price basis" column.
// Scryfall is replaced by the captured rows (tests/svc_replay.js); nothing goes to the network.
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const { load } = require("../real_decks_prices.js"), { makeReplayFetch } = require("../svc_replay.js");
const { ENTRIES, V3_COLLECTION, V3_QUOTES } = require("../real_decks_ownership.js");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
const near = (a, b) => a != null && Math.abs(a - b) < 0.005;
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  w.fetch = async () => { throw new Error("no network in this test"); };
  const app = fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8");
  w.eval(app + ";window.T={collTotals,priceFallback,entryPrice,ownedPrice,quotePrice,exactPrice,alertPrice,priceBasis,csvBasis,noteMeta,svcIdle,staleIndex,PRINTMETA,ioSheet,getS:()=>S,setSf:f=>{sf=f},setDownload:f=>{download=f}};");
  await new Promise(r => setTimeout(r, 300));
  const T = w.T, S = T.getS(), FX = load(), C = FX.cards;
  const R = makeReplayFetch(FX), posted = [];
  T.setSf(async (p, body) => {
    if (p === "/cards/collection") {                       // the English-printing fallback: answered from the captured English printings
      posted.push(body.identifiers); const data = [];
      for (const id of body.identifiers) { const en = id.set && FX.english.get(`${id.set}|${id.collector_number}`); if (en) data.push(Object.assign({}, en, { collector_number: en.num })); }
      return { data, not_found: [] };
    }
    const r = await R.fetch(p.startsWith("http") ? p : "https://api.scryfall.com" + p); const j = await r.json();
    if (!r.ok) { const e = new Error(j.details || "Scryfall returned " + r.status); e.status = r.status; throw e; } return j;
  });
  const allPrints = new Map(); for (const c of Object.values(C)) for (const p of c.prints) allPrints.set(p.id, p);
  for (const p of FX.nonEnglish) allPrints.set(p.id, p);
  const printOf = (name, id) => allPrints.get(id) || FX.svcRows(name).find(p => p.id === id);
  const saved = p => ({ id: p.id, oid: p.oracle_id, name: p.name, set: p.set, num: p.num, lang: p.lang, finishes: p.finishes.slice(), prices: Object.assign({}, p.prices), rarity: "rare" });
  const meta = p => T.noteMeta({ id: p.id, digital: p.digital, games: p.games });    // what a price update learns about each printing
  S.binders.main = S.binders.main || { id: "main", name: "Collection" }; S.binders.wish = { id: "wish", name: "Wishlist", wish: true };
  const setColl = list => { for (const k in S.coll) delete S.coll[k]; list.forEach((e, i) => { S.coll["e" + i] = e; }); T.staleIndex(); };

  // 1. the collection value: $2,328.25, 414 exact and 11 estimated, one English price and one cheapest regular printing
  const entries = ENTRIES.map(([name, id, finish, qty, wish]) => { const p = printOf(name, id); meta(p); return Object.assign(saved(p), { finish, qty, binder: wish ? "wish" : "main" }); });
  setColl(entries);
  const filled = await T.priceFallback();
  const ab = Object.values(S.coll).find(e => e.name === "Abomination of Llanowar");
  ok(filled === 1 && ab.priceFrom === "en" && ab.prices.usd === "1.44" && posted.length === 1 && posted[0].every(x => x.set && x.collector_number && !x.name),
    `English fallback: 1 copy filled from its English printing (KHC #81, $1.44), asked by set and number only (${posted.flat().length} asked)`);
  T.collTotals("all"); await T.svcIdle();
  const t = T.collTotals("all"), x = V3_COLLECTION;
  ok(near(t.value, x.value) && t.n.exact === x.n.exact && t.n.estimate === x.n.estimate && t.n.english === x.n.english && t.n.cheapest === x.n.cheapest && !t.n.unknown && !t.n.pending && t.complete,
    `collection: $${t.value.toFixed(2)} (v3 $${x.value}), ${t.n.exact} exact / ${t.n.estimate} estimated, ${t.n.english} English, ${t.n.cheapest} cheapest regular (v3 ${x.n.exact}/${x.n.estimate}/${x.n.english}/${x.n.cheapest})`);
  const lackey = Object.values(S.coll).find(e => e.name === "Goblin Lackey" && e.binder === "main"), lr = T.ownedPrice(lackey);
  ok(lr.status === "estimate" && lr.how === "cheapest-nonfoil" && near(lr.v, 9.28), `Goblin Lackey (an online-only printing you own): valued at the cheapest paper printing, $${lr.v} (v3 $9.28), labelled "${T.priceBasis(lr)}"`);
  const wishT = T.collTotals("wish"), wishE = Object.values(S.coll).filter(e => e.binder === "wish");
  ok(wishE.length === 1 && wishT.cards === wishE[0].qty && T.entryPrice(wishE[0]).how !== "cheapest-nonfoil", `the wishlist entry (${wishE[0].name}) isn't in the collection value; it's priced as a quote of its own printing`);
  // a later update doesn't keep an old English price: the merge clears priceFrom (checked in the source: refreshPrices)
  ok(/delete e\.priceFrom; Object\.assign\(e, s, keep\)/.test(app), "a price update clears the English-price mark before merging fresh prices");
  // the fallback never fills the wishlist, and never by name
  const deW = Object.assign(saved(printOf("Abomination of Llanowar", ab.id)), { finish: "nonfoil", qty: 1, binder: "wish" }); setColl([deW]); posted.length = 0;
  ok(await T.priceFallback() === 0 && posted.length === 0 && !deW.priceFrom, "the English fallback skips the wishlist");
  ok(!/name\|/.test(app.slice(app.indexOf("async function priceFallback"), app.indexOf("async function priceFallback") + 1600)), "the fallback has no by-name step any more");

  // 2. invalid stored prices: never $0; an owned copy is valued at the cheapest regular printing instead
  const sol = FX.fixturePrint("Sol Ring"); meta(sol);
  const bad = ["", " ", "0", "0.00", "-1", "abc", "12abc", "NaN", "Infinity", null, undefined, 0, -3, NaN, Infinity, "1e400", {}];
  setColl(bad.map(v => Object.assign(saved(sol), { prices: { usd: v, usd_foil: null, usd_etched: null }, finish: "nonfoil", qty: 1, binder: "main" })));
  T.collTotals("all"); await T.svcIdle();
  const rs = Object.values(S.coll).map(T.ownedPrice), tb = T.collTotals("all");
  ok(rs.every(r => r.status === "estimate" && r.how === "cheapest-nonfoil" && near(r.v, 1.22) && r.from.set === "fdc" && r.from.num === "286") && near(tb.value, 1.22 * bad.length),
    `${bad.length} Sol Ring copies with an invalid stored price: each valued at FDC #286 $1.22 (v3), never $0; total $${tb.value.toFixed(2)}`);

  // 3. quotes for a single printing: foil-only printings show their foil price, labelled; digital-only printings have no price
  for (const [name, pr, status, how, value] of V3_QUOTES) {
    const [set, num] = pr.split("/"), p = C[name].prints.find(q => q.set === set && q.num === num); meta(p);
    const r = T.quotePrice(saved(p), "nonfoil");
    ok(r.status === status && r.how === how && (value == null ? r.v == null : near(r.v, value)), `quote ${name} ${pr}: ${r.status} ${r.how} ${r.v ?? "—"} (v3 ${status} ${how} ${value ?? "—"})`);
  }

  // 4. alerts, price history, the watchlist and movers: this printing's own price in this finish, never another printing's or digital-only
  const venser = C["Venser, the Sojourner"].prints.find(q => q.set === "ddi" && q.num === "1"), vk = `${venser.id}|nonfoil`;
  ok(T.exactPrice(saved(venser), "nonfoil") === null && T.exactPrice(saved(venser), "foil") > 0, "exact price of a foil-only printing: none as regular, its own price as foil");
  const fresh = { id: "unchecked-1", name: "Test", set: "tst", num: "1", lang: "en", finishes: ["nonfoil"], prices: { usd: "5.00" } };
  ok(T.quotePrice(fresh).status === "estimate" && T.exactPrice(fresh) === 5, "a printing not yet verified: quoted as an estimate, but its own price still counts for alerts and history ($5.00)");
  T.noteMeta({ id: "unchecked-1", digital: true, games: ["mtgo"] });
  ok(T.exactPrice(fresh) === null && T.quotePrice(fresh).v == null, "a digital-only printing: no price at all");
  setColl([Object.assign(saved(sol), { id: "unchecked-2", finish: "nonfoil", qty: 1, binder: "main" })]);
  ok(near(T.alertPrice("unchecked-2|nonfoil", { prices: sol.prices }), 1.83), "an alert watches its printing's own price, even before the paper check ($1.83)");
  T.noteMeta({ id: "unchecked-2", digital: true, games: ["mtgo"] });
  ok(T.alertPrice("unchecked-2|nonfoil", { prices: sol.prices }) === null, "an alert on a printing known to be digital-only never fires");
  setColl([Object.assign(saved(printOf("Abomination of Llanowar", ab.id)), { finish: "nonfoil", qty: 1, binder: "main", priceFrom: "en", prices: { usd: "1.44" } })]);
  ok(T.alertPrice(`${ab.id}|nonfoil`, null) === null, "an alert never watches a borrowed English price");

  // 5. CSV export: the existing columns are as before; "Price basis" is added at the end
  const csvE = [Object.assign(saved(sol), { id: "csv-1", finish: "nonfoil", qty: 2, binder: "main", setName: "Mystery", cond: "NM", added: 0 }),
    Object.assign(saved(sol), { id: "csv-2", prices: { usd: "abc" }, finish: "nonfoil", qty: 1, binder: "main", setName: "Mystery", cond: "NM", added: 0 })];
  T.noteMeta({ id: "csv-1", digital: false, games: ["paper"] }); T.noteMeta({ id: "csv-2", digital: false, games: ["paper"] });
  setColl(csvE);
  let out = null; T.setDownload((name, text) => { out = text; }); T.ioSheet(); w.document.querySelector("#ioCsv").click();
  const lines = out ? out.split("\n") : [], head = lines[0] || "";
  ok(head === "Name,Set code,Set name,Collector number,Foil,Rarity,Quantity,Binder Name,Scryfall ID,Price USD,Condition,Language,Purchase price,Date added,Last scanned,First scanned,Price basis",
    "CSV header: the 16 existing columns unchanged, then Price basis");
  ok(lines[1] === `"Sol Ring","msc","Mystery","211",normal,rare,2,"Collection",csv-1,1.83,NM,en,,,,,"exact"`, `an exact row: ${lines[1]}`);
  ok(lines[2] === `"Sol Ring","msc","Mystery","211",normal,rare,1,"Collection",csv-2,NaN,NM,en,,,,,"estimate: cheapest regular printing (FDC #286): 1.22"`, `an invalid stored price: Price USD exactly as before ("NaN"), and Price basis says how Deckhand values it: ${lines[2]}`);
  process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
