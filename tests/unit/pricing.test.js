// What a price means (D1C): the 51 approved decision cases, run against the app's own resolvePrice / physicalStatus / pickCheapest.
// Real cases use the accepted v3 capture (tests/real_decks_prices.js); synthetic ones are marked SYNTHETIC. Expected values come
// from the capture itself (a printing's own price, or the capture's eligible winner), never from typed-in dollar amounts.
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const { load } = require("../real_decks_prices.js");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  w.fetch = async () => { throw new Error("no network in this test"); };
  w.eval(fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8") + ";window.T={resolvePrice,physicalStatus,pickCheapest,validPrice,PRINTMETA};");
  await new Promise(r => setTimeout(r, 300));
  const T = w.T, FX = load(), C = FX.cards;
  const ctx = { english: (s, n) => FX.english.get(`${s}|${n}`) || null, cheapest: c => T.pickCheapest(C[c.name].prints, C[c.name].oracle_id) };
  const W = (n, k) => Number(C[n].role(k === "usd_foil" ? "eligibleFoil" : "eligibleNonfoil").prices[k]), WS = n => C[n].role("eligibleNonfoil");
  const fp = FX.fixturePrint, findP = FX.findPrint, SYN = "SYNTHETIC";
  const show = (label, kind, p, finish, mode, expect, c = ctx) => { const r = T.resolvePrice(p, finish, mode, c);
    ok(expect(r), `[${kind}] ${label}: ${p.name} ${p.set}/${p.num} ${mode} ${finish} → ${r.status}${r.why ? "/" + r.why : ""} · ${r.how} · ${r.finish || "—"} · ${r.v == null ? "—" : "$" + r.v.toFixed(2)}${r.from ? " from " + r.from.set + "/" + r.from.num : ""}`); return r; };
  // 1. Wyleth (real)
  const wy = fp("Wyleth, Soul of Steel");
  show("Wyleth quote regular", "real", wy, "nonfoil", "quote", r => r.status === "estimate" && r.how === "foil-only printing" && r.finish === "foil" && r.v === Number(wy.prices.usd_foil));
  show("Wyleth quote foil", "real", wy, "foil", "quote", r => r.status === "exact" && r.how === "exact" && r.v === Number(wy.prices.usd_foil));
  show("Wyleth replacement", "real", wy, "nonfoil", "replace", r => r.status === "estimate" && r.how === "foil-replacement" && r.finish === "foil" && r.v === W("Wyleth, Soul of Steel", "usd_foil"));
  // 2. the seven foil-only reference printings, quoted as regular (real)
  for (const n of ["Warren Instigator", "Impact Tremors", "Wyleth, Soul of Steel", "Boros Charm", "Venser, the Sojourner", "Ezuri, Renegade Leader", "Imperious Perfect"]) {
    const p = fp(n); show("foil-only reference printing, regular quote", "real", p, "nonfoil", "quote", r => r.status === "estimate" && r.how === "foil-only printing" && r.finish === "foil" && r.v === Number(p.prices.usd_foil)); }
  // 3. the two digital-only reference printings (real)
  for (const n of ["Goblin Lackey", "Goblin Chirurgeon"]) { const p = fp(n);
    show("digital-only reference printing, regular quote", "real", p, "nonfoil", "quote", r => r.status === "unknown" && r.v == null);
    show("digital-only reference printing, foil quote", "real", p, "foil", "quote", r => r.status === "unknown" && r.v == null); }
  { const p = { ...fp("Goblin Lackey"), id: "syn-dig", prices: { usd: "3.00", usd_foil: "5.00", usd_etched: null } };
    show("digital-only printing WITH prices, regular quote", SYN, p, "nonfoil", "quote", r => r.status === "unknown"); }
  // 4. regular-only printing requested as foil (real)
  { const p = findP("Beast Whisperer", "khc", "54");
    show("regular-only printing, foil quote", "real", p, "foil", "quote", r => r.status === "estimate" && r.how === "regular-only printing" && r.finish === "nonfoil" && r.v === Number(p.prices.usd));
    show("regular-only printing, regular quote", "real", p, "nonfoil", "quote", r => r.status === "exact" && r.how === "exact" && r.v === Number(p.prices.usd)); }
  // 5. foil-only printing requested as regular (real S1)
  { const p = FX.tuple(FX.O.scenarios.S1[0].print, "Abrade");
    show("foil-only printing (S1), regular quote", "real", p, "nonfoil", "quote", r => r.status === "estimate" && r.how === "foil-only printing" && r.finish === "foil" && r.v === Number(p.prices.usd_foil)); }
  // 6. etched-only (real Ixhel onc/29)
  { const p = findP("Ixhel, Scion of Atraxa", "onc", "29");
    show("etched-only printing, etched quote", "real", p, "etched", "quote", r => r.status === "exact" && r.v === Number(p.prices.usd_etched));
    show("etched-only printing, regular quote", "real", p, "nonfoil", "quote", r => r.status === "unknown");
    show("etched-only printing, foil quote", "real", p, "foil", "quote", r => r.status === "unknown");
    show("etched-only printing, owned etched", "real", p, "etched", "owned", r => r.status === "exact" && r.v === Number(p.prices.usd_etched)); }
  { const p = { ...findP("Beast Whisperer", "khc", "54"), id: "syn-fo", finishes: ["foil"], prices: { usd: null, usd_foil: "2.00", usd_etched: null } };
    show("foil-only printing, ETCHED quote", SYN, p, "etched", "quote", r => r.status === "unknown"); }
  { const p = { ...findP("Beast Whisperer", "khc", "54"), id: "syn-two", finishes: ["foil", "etched"], prices: { usd: null, usd_foil: "2.00", usd_etched: "3.00" } };
    show("foil+etched printing (two other finishes), regular quote", SYN, p, "nonfoil", "quote", r => r.status === "unknown"); }
  // 7. replacements (real)
  show("replacement, regular printing", "real", fp("Sol Ring"), "nonfoil", "replace", r => r.status === "estimate" && r.how === "cheapest-nonfoil" && r.finish === "nonfoil" && r.v === W("Sol Ring", "usd"));
  show("replacement, collector printing excluded", "real", fp("Swords to Plowshares"), "nonfoil", "replace", r => r.status === "estimate" && r.how === "cheapest-nonfoil" && r.v === W("Swords to Plowshares", "usd"));
  // 8. quote with the requested finish available (real S2)
  { const p = FX.tuple(FX.O.scenarios.S2[0].print, "Abrade");
    show("quote, requested finish available (regular)", "real", p, "nonfoil", "quote", r => r.status === "exact" && r.how === "exact" && r.v === Number(p.prices.usd));
    show("quote, requested finish available (foil)", "real", p, "foil", "quote", r => r.status === "exact" && r.how === "exact" && r.v === Number(p.prices.usd_foil));
    const q = { ...p, id: "syn-gap", prices: { usd: null, usd_foil: "5.31", usd_etched: null } };
    show("finish made but unpriced → no foil substitute", SYN, q, "nonfoil", "quote", r => r.status === "unknown"); }
  { const p = findP("Beast Whisperer", "khc", "54");
    show("owned foil copy of a regular-only printing (regular-price estimate)", "real", p, "foil", "owned", r => r.status === "estimate" && r.how === "regular-estimate" && r.v === Number(p.prices.usd)); }
  // ---- digital printings ----
  const slimOf = p => { const { digital, games, ...rest } = p; return rest; };        // a saved card: Deckhand keeps neither field
  { const p = fp("Goblin Lackey");
    show("digital: known digital-only printing, no USD price — quote", "real", p, "nonfoil", "quote", r => r.status === "unknown");
    show("digital: same printing owned — eligible paper printing as a labelled estimate", "real", p, "nonfoil", "owned", r => r.status === "estimate" && r.how === "cheapest-nonfoil" && r.from && r.from.id === WS("Goblin Lackey").id && r.v === W("Goblin Lackey", "usd"));
    show("digital: same printing — replacement is never the digital printing", "real", p, "nonfoil", "replace", r => r.status === "estimate" && r.from && r.from.id !== p.id && r.from.id === WS("Goblin Lackey").id); }
  { const p = { ...fp("Goblin Lackey"), id: "syn-dig-usd", prices: { usd: "0.10", usd_foil: "0.20", usd_etched: null } };
    show("digital: synthetic digital-only printing with a USD price — quote", SYN, p, "nonfoil", "quote", r => r.status === "unknown");
    show("digital: same, owned — never exact; paper estimate", SYN, p, "nonfoil", "owned", r => r.status === "estimate" && r.how === "cheapest-nonfoil" && r.v === W("Goblin Lackey", "usd"));
    show("digital: same, owned foil never takes its own regular price", SYN, p, "foil", "owned", r => r.status === "unknown"); }
  show("digital: paper printing with a USD price — quote (metadata present)", "real", fp("Sol Ring"), "nonfoil", "quote", r => r.status === "exact" && r.v === Number(fp("Sol Ring").prices.usd));
  { const saved = slimOf(fp("Sol Ring"));
    show("SAVED printing, no per-printing metadata — quote", SYN + " (real printing, metadata removed)", saved, "nonfoil", "quote", r => r.status === "estimate" && r.how === "unverified-printing");
    show("SAVED printing, same, owned", SYN + " (real printing, metadata removed)", saved, "nonfoil", "owned", r => r.status === "estimate" && r.how === "unverified-printing");
    show("SAVED printing after this visit's check says paper", SYN + " (real printing)", saved, "nonfoil", "quote", r => r.status === "exact" && r.how === "exact", { ...ctx, printMeta: id => id === saved.id ? { digital: false, games: ["paper"] } : null }); }
  { const saved = slimOf(fp("Goblin Lackey"));
    show("SAVED printing in an all-digital set, no valid USD — unknown (no price), not classified by its set", SYN + " (real printing)", saved, "nonfoil", "quote", r => r.status === "unknown" && T.physicalStatus(saved) === "unverified");
    const priced = { ...saved, id: "syn-vma-priced", prices: { usd: "0.10", usd_foil: null, usd_etched: null } };
    show("SAVED printing in an all-digital set WITH a USD price — estimate · not yet verified", SYN, priced, "nonfoil", "quote", r => r.status === "estimate" && r.how === "unverified-printing");
    const dctx = { ...ctx, printMeta: id => id === priced.id ? { digital: true, games: ["mtgo"] } : null };
    show("same, after its own record says digital — quote unknown", SYN, priced, "nonfoil", "quote", r => r.status === "unknown", dctx);
    show("same, owned — never exact; paper replacement estimate", SYN, priced, "nonfoil", "owned", r => r.status === "estimate" && r.how === "cheapest-nonfoil" && r.from && r.from.id !== priced.id, dctx);
    show("lookup not finished / failed / offline — stays estimate · not yet verified", SYN, priced, "nonfoil", "quote", r => r.status === "estimate" && r.how === "unverified-printing" && r.v === 0.1, { ...ctx, printMeta: () => null }); }
  { const sol = slimOf(fp("Sol Ring")), noUsd = { ...sol, id: "syn-nousd", prices: { usd: null, usd_foil: null, usd_etched: null } };
    ok(T.physicalStatus(noUsd, id => id === noUsd.id ? { digital: false, games: ["paper"] } : null) === "paper", "[SYNTHETIC] a paper printing with no USD price is paper, not digital");
    ok(T.physicalStatus(noUsd) === "unverified", "[SYNTHETIC] a saved printing with no USD price and no record is unverified, not digital");
    show("incomplete record (games missing) is not proof — stays unverified estimate", SYN, sol, "nonfoil", "quote", r => r.status === "estimate" && r.how === "unverified-printing", { ...ctx, printMeta: id => id === sol.id ? { digital: false } : null }); }
  { const arena = { ...slimOf(fp("Sol Ring")), id: "syn-arena-only" }, m = { ...ctx, printMeta: id => id === arena.id ? { digital: false, games: ["arena"] } : null };
    show("not digital but not sold in paper (games lacks paper) — no exact", SYN, arena, "nonfoil", "quote", r => r.status !== "exact", m); }
  { const k = { ...slimOf(C["Flooded Strand"].role("eligibleNonfoil")), id: "syn-ktk-digital" };
    show("SAVED printing in ktk (a paper set holding one digital printing) — never verified by its set", SYN + " (real set)", k, "nonfoil", "quote", r => r.status !== "exact"); }
  { const card = { name: "Synthetic Card", oracle_id: "syn-oracle-1" };
    const paper = { id: "syn-paper", name: card.name, oracle_id: card.oracle_id, set: "syn", num: "1", lang: "en", finishes: ["nonfoil"], digital: false, games: ["paper"], border_color: "black", oversized: false, set_type: "expansion", prices: { usd: "1.00", usd_foil: null, usd_etched: null } };
    const digital = { ...paper, id: "syn-digital", digital: true, games: ["mtgo"], prices: { usd: "0.05", usd_foil: null, usd_etched: null } };
    const noMeta = { ...paper, id: "syn-nometa", prices: { usd: "0.04", usd_foil: null, usd_etched: null } }; delete noMeta.digital; delete noMeta.games;
    show("replacement candidates — digital $0.05 and a no-record $0.04 both rejected; paper $1.00 chosen", SYN, paper, "nonfoil", "replace", r => r.from && r.from.id === "syn-paper" && r.v === 1,
      { cheapest: () => T.pickCheapest([digital, noMeta, paper], card.oracle_id) }); }
  // validPrice: the same 21 inputs as the prototype
  const bad = [null, undefined, "", " ", "0", "0.00", 0, -1, "-1", "abc", "12abc", NaN, Infinity, "Infinity", {}, []], good = [["1.81", 1.81], [1.81, 1.81], ["0.01", 0.01], [" 2.5 ", 2.5], ["1e1", 10]];
  ok(bad.every(x => T.validPrice(x) == null) && good.every(([x, v]) => T.validPrice(x) === v), "validPrice: 16 invalid inputs give no price; 5 valid ones parse");
  process.exit();
})();
