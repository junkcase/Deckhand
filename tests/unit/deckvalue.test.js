// Deck value (D1C step 4): each copy a deck needs valued once — copies you own at their own printing and finish, the rest at the
// cheapest paper printing — main deck and sideboard apart and together, "share copies between decks" on and off, the daily deck
// value history (never written while prices are pending or a lookup failed), and the screens that show a deck's value.
// Scryfall is replaced by the captured rows (tests/svc_replay.js); the collection is the frozen synthetic one (real_decks_ownership.js).
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const { load, V3_DECK_TOTALS } = require("../real_decks_prices.js"), { makeReplayFetch } = require("../svc_replay.js");
const { ENTRIES, V3_OWNED, V3_SIDEBOARD, V3_HISTORY_GUARDS } = require("../real_decks_ownership.js");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
const near = (a, b) => Math.abs(a - b) < 0.005;
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  w.fetch = async () => { throw new Error("no network in this test"); };
  const app = fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8");
  w.eval(app + ";window.T={deckValue,deckValueText,deckValueBasis,recordDeckHistory,svcIdle,PRICESVC,staleIndex,deckValueHTML,upgValueLine,upgSnapshot:typeof upgSnapshot==='function'?upgSnapshot:null,deckStats,PRICE_RULES_DAY,today,go,renderDeck_,compareSheet,priceChanged,getS:()=>S,PRINTMETA,VERIFY,setSf:f=>{sf=f},setDeckOpen:id=>{deckOpen=id}};");
  await new Promise(r => setTimeout(r, 300));
  const T = w.T, S = T.getS(), FX = load(), C = FX.cards;
  const R = makeReplayFetch(FX);
  T.setSf(async (p, body, opts = {}) => { const r = await R.fetch(p.startsWith("http") ? p : "https://api.scryfall.com" + p); const j = await r.json();
    if (!r.ok) { const e = new Error(j.details || "Scryfall returned " + r.status); e.status = r.status; throw e; } return j; });
  // printings as Deckhand saves them (slim fields), and their paper/digital records for the checks
  const allPrints = new Map(); for (const c of Object.values(C)) for (const p of c.prints) allPrints.set(p.id, p);
  for (const p of FX.nonEnglish) allPrints.set(p.id, p);
  const printOf = (name, id) => allPrints.get(id) || FX.svcRows(name).find(p => p.id === id);
  const saved = p => ({ id: p.id, oid: p.oracle_id, name: p.name, set: p.set, num: p.num, lang: p.lang, finishes: p.finishes.slice(), prices: Object.assign({}, p.prices) });
  const ctx = { english: (s, n) => FX.english.get(`${s}|${n}`) || null, printMeta: id => { const p = allPrints.get(id); return p ? { digital: p.digital, games: p.games } : undefined; } };
  for (const e of ENTRIES) { const p = printOf(e[0], e[1]); if (!allPrints.has(p.id)) allPrints.set(p.id, p); }
  const order = Object.keys(FX.decks);
  const mkDeck = id => { const d = { id, name: id[0].toUpperCase() + id.slice(1), format: "commander", cmdr: [], cards: {}, created: 1, updated: 1 };
    for (const c of FX.decks[id]) { const p = FX.fixturePrint(c.name), k = p.id + "|0"; if (d.cards[k]) d.cards[k].qty += c.qty; else d.cards[k] = Object.assign(saved(p), { qty: c.qty, side: false }); }
    return d; };
  const setColl = list => { for (const k in S.coll) delete S.coll[k];
    list.forEach(([name, id, finish, qty, wish], i) => { const p = printOf(name, id); S.coll["e" + i] = Object.assign(saved(p), { finish, qty, binder: wish ? "wish" : "main" }); }); T.staleIndex(); };
  S.binders.main = S.binders.main || { id: "main", name: "Collection" }; S.binders.wish = { id: "wish", name: "Wishlist", wish: true };
  for (const k in S.decks) delete S.decks[k]; for (const id of order) S.decks[id] = mkDeck(id);
  S.settings = S.settings || {};
  const share = on => { S.settings.shareCopies = on; T.staleIndex(); };

  // 1. nothing owned: every copy at its cheapest paper printing; the totals equal the v3 reference (looked up through the replayed service)
  setColl([]); share(true);
  for (const id of order) T.deckValue(S.decks[id], ctx);
  await T.svcIdle();
  for (const id of order) {
    const v = T.deckValue(S.decks[id], ctx);
    ok(near(v.combined.total, V3_DECK_TOTALS[id]) && v.n.estimate === v.cards && v.n.cheapest + v.n.foilRepl === v.cards && v.status === "complete" && v.history.record && near(v.history.value, V3_DECK_TOTALS[id]),
      `${id}, nothing owned: $${v.combined.total.toFixed(2)} (v3 $${V3_DECK_TOTALS[id].toFixed(2)}), all ${v.cards} estimated, complete`);
  }
  ok(T.deckValue(S.decks.wyleth, ctx).n.foilRepl === 1, "Wyleth (no regular price anywhere) is valued at its cheapest foil, labelled as a foil replacement");

  // 2. the frozen synthetic collection, sharing on and off: every deck equals the v3 prototype
  setColl(ENTRIES);
  for (const id of order) T.deckValue(S.decks[id], ctx);
  await T.svcIdle();
  for (const on of [true, false]) {
    share(on);
    for (const id of order) {
      const v = T.deckValue(S.decks[id], ctx), x = V3_OWNED[id];
      if (on) ok(near(v.combined.total, x.on) && v.n.exact === x.exact && v.n.estimate === x.estimate && v.main.ownedN === x.ownedN && v.status === "complete",
        `${id}, sharing on: $${v.combined.total.toFixed(2)} (v3 $${x.on.toFixed(2)}), ${v.n.exact} exact / ${v.n.estimate} estimate (v3 ${x.exact}/${x.estimate}), ${v.main.ownedN} owned copies`);
      else ok(near(v.combined.total, x.off) && v.main.ownedN === x.ownedOff, `${id}, sharing off: $${v.combined.total.toFixed(2)} (v3 $${x.off.toFixed(2)}), ${v.main.ownedN} owned copies free (v3 ${x.ownedOff})`);
    }
  }
  share(true);
  // the wishlist entry (Sol Ring) is never counted as owned
  const solDeck = order.find(id => FX.decks[id].some(c => c.name === "Sol Ring"));
  ok(T.deckValue(S.decks[solDeck], ctx).main.units.filter(u => u.name === "Sol Ring").every(u => u.kind === "missing"), `${solDeck}: Sol Ring is only on the wishlist, so it's valued as missing, not owned`);
  // without paper/digital records, saved printings are estimates ("not yet verified") and are queued for checking; the amount is the same
  T.PRINTMETA.clear();
  const lath = T.deckValue(S.decks.lathril, { english: ctx.english }), lathC = T.deckValue(S.decks.lathril, ctx);
  ok(near(lath.combined.total, lathC.combined.total) && lath.n.exact === 0 && lath.main.units.some(u => u.kind === "owned" && u.r.how === "unverified-printing") && T.VERIFY.state.size > 0,
    `first view (printings not checked yet): Lathril $${lath.combined.total.toFixed(2)}, the same amount, with no copy shown as exact, and its printings queued for checking`);

  // 3. sideboard: Krenko plus Blood Moon and Lightning Bolt in the sideboard
  const sb = mkDeck("krenko"); sb.id = "krenko-sb";
  for (const n of ["Blood Moon", "Lightning Bolt"]) { const p = FX.fixturePrint(n); sb.cards[p.id + "|1"] = Object.assign(saved(p), { qty: 1, side: true }); }
  T.deckValue(sb, ctx); await T.svcIdle();
  const vs = T.deckValue(sb, ctx);
  ok(near(vs.main.total, V3_SIDEBOARD.main) && near(vs.side.total, V3_SIDEBOARD.side) && near(vs.combined.total, V3_SIDEBOARD.combined) && near(vs.history.value, V3_SIDEBOARD.combined),
    `sideboard: main $${vs.main.total.toFixed(2)} / side $${vs.side.total.toFixed(2)} / combined $${vs.combined.total.toFixed(2)} (v3 ${V3_SIDEBOARD.main} / ${V3_SIDEBOARD.side} / ${V3_SIDEBOARD.combined})`);

  // 4. history guards: one card pending or its lookup failed (Brago, nothing owned)
  setColl([]);
  const stub = state => Object.assign({}, ctx, { cheapest: c => c.name === "Brago, King Eternal" ? { state } : T.PRICESVC.get(c.name.toLowerCase()) });
  const vp = T.deckValue(S.decks.brago, stub("pending")), vf = T.deckValue(S.decks.brago, stub("failed"));
  ok(vp.status === "incomplete" && !vp.history.record && vp.history.why === V3_HISTORY_GUARDS.pending.history.why && near(vp.combined.total, V3_HISTORY_GUARDS.pending.shown),
    `one price pending: not recorded ("${vp.history.why}"), shown so far $${vp.combined.total.toFixed(2)} (v3 $${V3_HISTORY_GUARDS.pending.shown})`);
  ok(vf.status === "incomplete" && !vf.history.record && vf.history.why === V3_HISTORY_GUARDS.failed.history.why, `a failed lookup: not recorded ("${vf.history.why}")`);
  ok(/1 pending/.test(T.deckValueText(vp)) && /1 couldn't be looked up/.test(T.deckValueText(vf)), `the value says what's missing: "${T.deckValueText(vp)}" / "${T.deckValueText(vf)}"`);
  // recordDeckHistory, with the real service state
  const day = T.today(), keep = Object.assign({}, S.decks); for (const k in S.decks) if (k !== "brago") delete S.decks[k];
  const brago = S.decks.brago, bk = "brago, king eternal", good = T.PRICESVC.get(bk);
  brago.vh = [[day - 1, 250]];
  T.PRICESVC.set(bk, { state: "failed", at: Date.now() });
  let rec = await T.recordDeckHistory();
  ok(rec.wrote === 0 && rec.skipped[0] === "Brago: 1 lookup(s) failed" && JSON.stringify(brago.vh) === JSON.stringify([[day - 1, 250]]), "a deck with a failed lookup isn't recorded that day; earlier history is untouched");
  T.PRICESVC.set(bk, { state: "pending" });
  rec = await T.recordDeckHistory();
  ok(rec.wrote === 0 && /pending/.test(rec.skipped[0]) && brago.vh.length === 1, "a deck with a price still pending (and nothing left to look it up) isn't recorded");
  T.PRICESVC.set(bk, good);
  rec = await T.recordDeckHistory();
  ok(rec.wrote === 1 && JSON.stringify(brago.vh.at(-1)) === JSON.stringify([day, V3_DECK_TOTALS.brago]), `all prices in: recorded as [day, value] = [${brago.vh.at(-1)}]`);
  brago.cards[Object.keys(brago.cards)[1]].qty++;
  rec = await T.recordDeckHistory();
  ok(brago.vh.length === 2 && brago.vh.at(-1)[0] === day && brago.vh.at(-1)[1] > V3_DECK_TOTALS.brago, "a second update the same day replaces that day's value (one point a day)");
  brago.cards[Object.keys(brago.cards)[1]].qty--;
  brago.vh = Array.from({ length: 365 }, (_, i) => [day - 365 + i, 1]); await T.recordDeckHistory();
  ok(brago.vh.length === 365 && brago.vh.at(-1)[0] === day && brago.vh[0][0] === day - 364, "history keeps at most 365 days");
  // a deck whose prices are being looked up waits for them, then records
  T.PRICESVC.delete(bk); brago.vh = [];
  rec = await T.recordDeckHistory();
  ok(rec.wrote === 1 && brago.vh.length === 1 && near(brago.vh[0][1], V3_DECK_TOTALS.brago), "a price not looked up yet: recording waits for the lookup, then writes the full value");
  Object.assign(S.decks, keep);

  // 5. the screens that show a deck's value: never blank, NaN or $0.00 for a priced deck; they fill in when prices arrive
  setColl([]); share(true);
  const txt = el => el.textContent.replace(/\s+/g, " ");
  const vals = () => [...w.document.querySelectorAll("[data-dval]")].filter(e => e.dataset.dvpart !== "basis");
  const bad = s => /NaN|undefined|\$0\.00|^\s*$|—/.test(s);
  T.go("decks"); await new Promise(r => setTimeout(r, 20));
  let spans = vals();
  ok(spans.length === order.length && spans.every(e => !bad(txt(e))), `decks list: every deck shows a value (${spans.slice(0, 3).map(txt).join(" · ")}…)`);
  const line = id => txt(w.document.querySelector(`[data-dval="${id}"]`));
  ok(order.every(id => line(id) === "$" + V3_DECK_TOTALS[id].toFixed(2)), `decks list: each value equals the deck's value (Wyleth ${line("wyleth")}, Atraxa ${line("atraxa")})`);
  // cold: the lookups haven't run yet → "pricing…", then the same spans update in place when the answers arrive
  T.PRICESVC.clear(); T.go("decks"); await new Promise(r => setTimeout(r, 0));
  const cold = line("krenko");
  await T.svcIdle(); await new Promise(r => setTimeout(r, 20));
  ok(cold === "pricing…" && line("krenko") === "$" + V3_DECK_TOTALS.krenko.toFixed(2), `before the lookups: "${cold}" (never $0.00); after: "${line("krenko")}", updated in place`);
  // deck screen: header and summary tile; the value chart's "Now"
  T.setDeckOpen("atraxa"); T.renderDeck_(S.decks.atraxa); await new Promise(r => setTimeout(r, 20));
  const sub = w.document.querySelector("#viewSub").textContent, tile = vals().map(txt);
  ok(/· \$713\.24$/.test(sub) && tile.includes("$713.24"), `deck screen: header "${sub}", summary tile ${tile.join(", ")}`);
  const ch = new JSDOM("<div>" + T.deckValueHTML(S.decks.atraxa) + "</div>").window.document;
  ok(/Now \$713\.24\./.test(ch.body.textContent), "deck value panel: \"Now $713.24.\" before the chart starts");
  const sbAll = Object.assign(mkDeck("krenko"), { id: "ksb" }); for (const n of ["Blood Moon", "Lightning Bolt"]) { const p = FX.fixturePrint(n); sbAll.cards[p.id + "|1"] = Object.assign(saved(p), { qty: 1, side: true }); }
  S.decks.ksb = sbAll; T.setDeckOpen("ksb"); T.renderDeck_(sbAll); await new Promise(r => setTimeout(r, 20));
  const sbTile = txt(w.document.querySelector(".summary"));
  ok(/\$287\.44/.test(sbTile) && /main \$280\.97 · side \$6\.47/.test(sbTile), `deck screen with a sideboard (nothing owned): the tile shows $287.44 with main and side (${(sbTile.match(/main \$[\d.]+ · side \$[\d.]+/) || ["—"])[0]})`);
  delete S.decks.ksb;
  // Compare: both decks' values, and the cheaper one marked only when both are complete
  const cmpHTML = (() => { try { T.compareSheet("wyleth", "atraxa"); return w.document.querySelector("#sheetRoot").innerHTML; } catch (e) { return "ERR " + e.message; } })();
  const cd = new JSDOM("<table>" + cmpHTML + "</table>").window.document, vr = [...cd.querySelectorAll("tr")].find(tr => /^Value/.test(tr.textContent.trim()));
  ok(vr && /\$215\.39/.test(vr.textContent) && /\$713\.24/.test(vr.textContent) && vr.querySelector(".cmpw") && /215\.39/.test(vr.querySelector(".cmpw").textContent), `Compare: the value row shows both decks (${vr ? txt(vr) : "no row"}), the cheaper one marked`);
  // Upgrade report: a snapshot from before the new rules isn't compared; one from after is
  const before = { at: (T.PRICE_RULES_DAY - 3) * 864e5, value: 999 }, after = { at: T.PRICE_RULES_DAY * 864e5 + 1000, value: 700 }, unknownStart = { at: T.PRICE_RULES_DAY * 864e5 + 1000, value: null };
  const ul = b => new JSDOM("<p>" + T.upgValueLine(S.decks.atraxa, b) + "</p>").window.document.body.textContent;
  ok(/value comparison unavailable: the starting snapshot used the earlier price rules/.test(ul(before)) && /\$713\.24/.test(ul(before)) && !/999/.test(ul(before)), `Upgrade report, old snapshot: "${ul(before)}"`);
  ok(ul(after) === "value $700.00 → $713.24", `Upgrade report, new snapshot: "${ul(after)}"`);
  ok(/starting value wasn't known/.test(ul(unknownStart)), `Upgrade report, a snapshot taken while prices were loading: "${ul(unknownStart)}"`);
  // the old per-card sum is gone: nothing reads a value off deckStats any more, and every deck-value screen uses deckValue
  ok(!("value" in T.deckStats(S.decks.atraxa)), "deckStats no longer returns a value");
  ok(!/deckStats\([^)]*\)\.value|\bst\.value\b/.test(app), "no code reads .value from a deckStats result");
  const uses = (app.match(/deckValue\(/g) || []).length;
  ok(/value \$\{dvSpan\(d, deckValue\(d\)\)\}<\/div>/.test(app) && /value: \(v => v\.status === "incomplete" \? null : v\.combined\.total\)\(deckValue\(d\)\)/.test(app) && uses >= 9,
    `the Upgrade header and the Upgrade snapshot use deckValue (${uses} uses of deckValue in the app)`);
  process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
