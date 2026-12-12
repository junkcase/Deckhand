// The cheapest-printing lookup (D1C): every page read, the choice made locally (lowest price, then lowest id), one request at a
// time in the background queue. Scryfall is replaced by the captured rows (tests/svc_replay.js); request pacing itself is covered by
// ratelimit.test.js, so here sf() answers at once from the replay and records which lane each request asked for.
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const { load, V3_DECK_TOTALS, V3_SVC_REQUESTS } = require("../real_decks_prices.js"), { makeReplayFetch } = require("../svc_replay.js");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  w.fetch = async () => { throw new Error("no network in this test"); };
  w.eval(fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8") + ";window.T={resolvePrice,wantCheapest,cheapestAnswer,svcRun,PRICESVC,replacementWhy,validPrice,setSf:f=>{sf=f}};");
  await new Promise(r => setTimeout(r, 300));
  const T = w.T, FX = load(), C = FX.cards;
  let failNext = 0; const lanes = [];
  const R = makeReplayFetch(FX, { fail: () => failNext > 0 && failNext-- > 0 });
  // sf() stand-in: no pacing, the replay's answers; a 404 throws as the real sf() does
  T.setSf(async (p, body, opts = {}) => { lanes.push(opts); const r = await R.fetch(p.startsWith("http") ? p : "https://api.scryfall.com" + p); const j = await r.json();
    if (!r.ok) { const e = new Error(j.details || "Scryfall returned " + r.status); e.status = r.status; throw e; } return j; });
  const card = n => ({ name: n, oid: C[n].oracle_id });
  const settle = async () => { await new Promise(r => setTimeout(r, 5)); await T.svcRun(); await new Promise(r => setTimeout(r, 5)); };
  const reset = () => { T.PRICESVC.clear(); R.log.length = 0; lanes.length = 0; };
  // 1. all 696 names (sorted, as the capture batched them): every answer equals the capture's exhaustive winner, tie set and price
  const names = Object.keys(C).sort();
  reset(); T.wantCheapest(names.map(card)); await settle();
  let win = 0, ties = 0, price = 0; const bad = [];
  for (const n of names) {
    const s = T.PRICESVC.get(n.toLowerCase()), reg = !!s.nonfoil, a = s.nonfoil || s.foil, ex = C[n].role(reg ? "eligibleNonfoil" : "eligibleFoil"), key = reg ? "usd" : "usd_foil";
    const exTies = C[n].ties[reg ? 0 : 1].map(p => p.id).sort().join(",");
    if (a && ex && a.print.id === ex.id) win++; else bad.push(n);
    if ((s.ties || []).slice().sort().join(",") === exTies) ties++;
    if (a && ex && a.price === T.validPrice(ex.prices[key])) price++;
  }
  ok(win === 696, `all 696 names: the chosen printing equals the capture's exhaustive winner (${win}/696${bad.length ? "; differs: " + bad.slice(0, 5).join(", ") : ""})`);
  ok(ties === 696, `all 696 names: the set of printings tied at the lowest price equals the capture's (${ties}/696)`);
  ok(price === 696, `all 696 names: the price equals the capture's (${price}/696)`);
  ok(R.log.length === 79, `every page of every batch was read: 78 search pages + 1 foil look-up (Wyleth) = 79 requests (got ${R.log.length})`);
  ok(lanes.every(o => o.queue === true && !o.now), "every lookup asked for the background queue (queue: true), never the immediate lane");
  const wy = T.PRICESVC.get("wyleth, soul of steel");
  ok(wy && !wy.nonfoil && wy.foil && wy.foil.print.id === C["Wyleth, Soul of Steel"].role("eligibleFoil").id, "Wyleth (no regular price anywhere): the foil look-up finds the capture's cheapest eligible foil");
  // unrelated rows the search returns are never chosen: back faces that share a name, a same-name token (different card), oversized
  let token = 0, oversized = 0;
  for (const n of names) for (const p of FX.svcRows(n)) { if (p.name.split(" // ")[0] !== n.split(" // ")[0]) continue;
    const why = T.replacementWhy(p, C[n].oracle_id); if (why.includes("different card")) token++; if (why.includes("oversized")) oversized++; }
  ok(token >= 1 && oversized === 4, `the oracle-id check rejects same-name rows of a different card (${token}) and the 4 oversized rows are rejected (${oversized})`);
  // 2. the 11 reference decks, nothing owned: each card valued as its cheapest replacement adds up to the v3 reference total
  for (const [id, deck] of Object.entries(FX.decks)) {
    let total = 0, est = 0, other = 0;
    for (const c of deck) { const r = T.resolvePrice({ name: c.name, oid: C[c.name].oracle_id }, "nonfoil", "replace"); if (r.v != null) total += r.v * c.qty; if (r.status === "estimate") est += c.qty; else other += c.qty; }
    ok(Math.abs(total - V3_DECK_TOTALS[id]) < 0.005 && other === 0, `${id}: nothing owned = $${total.toFixed(2)} (v3 reference $${V3_DECK_TOTALS[id].toFixed(2)}), all ${est} cards estimate`);
  }
  // 3. requests per deck from a cold start equal the approved figures, whichever order the decks are tried in
  const perDeck = order => { const out = {}; return (async () => { for (const id of order) { reset(); T.wantCheapest(FX.decks[id].map(c => card(c.name))); await settle(); out[id] = R.log.length; } return out; })(); };
  const ids = Object.keys(FX.decks), fwd = await perDeck(ids), rev = await perDeck(ids.slice().reverse());
  for (const id of ids) ok(fwd[id] === V3_SVC_REQUESTS[id] && rev[id] === fwd[id], `${id}: ${fwd[id]} requests from a cold start (approved ${V3_SVC_REQUESTS[id]}), the same in reverse deck order (${rev[id]})`);
  // 4. warm: asking again costs nothing; a second deck costs only its new names; three asks at once share one lookup
  reset(); T.wantCheapest(FX.decks.krenko.map(c => card(c.name))); await settle(); R.log.length = 0;
  T.wantCheapest(FX.decks.krenko.map(c => card(c.name))); await settle();
  ok(R.log.length === 0, "asking again for a deck already looked up: 0 requests");
  const known = new Set(FX.decks.krenko.map(c => c.name)), fresh = [...new Set(FX.decks.mizzix.map(c => c.name))].filter(n => !known.has(n));
  let pages = 0; for (let i = 0; i < fresh.length;) { let q = "", j = i, rows = 0; for (; j < fresh.length && (!q || q.length + fresh[j].length < 870); j++) { q += (q ? " or " : "") + `!"${fresh[j]}"`; rows += FX.svcRows(fresh[j]).length; } pages += Math.max(1, Math.ceil(rows / 175)); i = j; }
  T.wantCheapest(FX.decks.mizzix.map(c => card(c.name))); await settle();
  ok(R.log.length === pages, `a second deck after the first: only its ${fresh.length} new names are looked up (${R.log.length} requests, expected ${pages})`);
  reset(); T.wantCheapest([card("Sol Ring")]); T.wantCheapest([card("Sol Ring")]); T.cheapestAnswer(card("Sol Ring")); await settle();
  ok(R.log.length === 1, "three asks for the same card at once: one request");
  // 5. a failed lookup: unknown (failed), not $0; tried again after 30 seconds
  reset(); failNext = 1; T.wantCheapest([card("Arcane Signet")]); await settle();
  const f = T.resolvePrice(card("Arcane Signet"), "nonfoil", "replace");
  ok(f.status === "unknown" && f.why === "lookup-failed" && f.v == null, "a lookup that fails: unknown (lookup failed), never $0");
  ok(T.resolvePrice(card("Arcane Signet"), "nonfoil", "replace").status === "unknown" && R.log.length === 1, "within 30 seconds it isn't asked again");
  T.PRICESVC.get("arcane signet").at -= 31000;
  const again = T.resolvePrice(card("Arcane Signet"), "nonfoil", "replace"); await settle();
  ok(again.status === "pending" && T.PRICESVC.get("arcane signet").state === "ok" && R.log.length === 2, "after 30 seconds: pending while it's asked again, then a price");
  process.exit();
})();
