// The eleven real decks' Deck analysis, compared with a recorded baseline (real_decks_expected.js), at computer and phone widths.
// Each deck in real_decks_fixture.js (EDHREC average decklists, Scryfall Oracle data) is built in the app and analysed the way the Deck
// analysis view does it (optAnalyze, as strategies_r2.test.js), and its theme line is read from that view itself. Compared, per deck:
// weaknesses, notes, healthy role counts, categories, multi-role cards, the theme line and the imbalance keys.
// MOCKED: Scryfall and EDHREC answer as in strategies_r2.test.js (the card data is the fixture's; EDHREC has nothing).
//   node real_decks_baseline.test.js            compare (never writes anything)
//   node real_decks_baseline.test.js --record   after an intended change to the analysis: records the baseline again, only if both
//                                               widths agree and all eleven decks were read; then review the change with git diff
// This baseline was newly recorded in Stage 2K-6-4; it is not the lost historical Stage 1–2C outputs. The "before" records in
// real_decks_fixture.js (Krenko, Mizzix and Shorikai, commit 23365e10) are separate and are checked by strategies_r2.test.js.
const { chromium, devices } = require("playwright"), { spawn, execSync } = require("child_process"), fs = require("fs"), path = require("path");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
const FIX = require("./real_decks_fixture.js"), FILE = path.join(__dirname, "real_decks_expected.js"), RECORD = process.argv.includes("--record");
const FIELDS = ["weak", "notes", "healthy", "cats", "multi", "theme", "imbKeys"];
const THEME = { krenko: "Goblins", mizzix: "Spellslinger", shorikai: "Vehicles", teysa: "Aristocrats", meren: "Reanimator", atraxa: "Counters (+1/+1)", sythis: "Enchantments", tatyova: "Landfall", wyleth: "Equipment", brago: "Blink", lathril: "Elves" };
// the baseline as recorded, if it is there and well formed (every deck, every field, a list of text for each)
const wellFormed = E => E && typeof E === "object" && E.decks && Object.keys(FIX.decks).every(id => E.decks[id] && FIELDS.every(f => Array.isArray(E.decks[id][f]) && E.decks[id][f].every(x => typeof x === "string")));
const loadExpected = () => { if (!fs.existsSync(FILE)) return { missing: true }; try { delete require.cache[FILE]; return { E: require(FILE) }; } catch (e) { return { bad: e.message }; } };
// what differs in one deck, field by field: the lines only one side has
const differences = (got, want) => FIELDS.filter(f => JSON.stringify(got[f]) !== JSON.stringify(want[f])).map(f => {
  const only = (a, b) => a.filter(x => !b.includes(x)); const gone = only(want[f], got[f]), extra = only(got[f], want[f]);
  return `${f}: ${gone.length || extra.length ? `expected but not found ${JSON.stringify(gone.slice(0, 3))}${gone.length > 3 ? ` (+${gone.length - 3})` : ""}; found but not expected ${JSON.stringify(extra.slice(0, 3))}${extra.length > 3 ? ` (+${extra.length - 3})` : ""}` : "the same lines in another order"}`; });
(async () => {
  const srv = spawn("python3", ["-m", "http.server", "9619", "--bind", "127.0.0.1"], { cwd: __dirname, stdio: "ignore" }); await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch(), seen = {};
  try {
    for (const [label, opts] of [["computer", { viewport: { width: 1280, height: 900 } }], ["phone", devices["Pixel 7"]]]) {
      const ctx = await b.newContext(opts), p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
      const byName = {}; for (const n in FIX.cards) { byName[n] = FIX.cards[n]; byName[FIX.cards[n].name] = FIX.cards[n]; byName[FIX.cards[n].name.split(" // ")[0]] = byName[FIX.cards[n].name.split(" // ")[0]] || FIX.cards[n]; }
      await p.route("https://api.scryfall.com/**", r => { const u = r.request().url();
        if (u.includes("/cards/collection")) { const ids = JSON.parse(r.request().postData()).identifiers;
          return r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ data: ids.map(i => byName[i.name] || Object.values(FIX.cards).find(c => c.id === i.id)).filter(Boolean), not_found: [] }) }); }
        return r.fulfill({ status: 404, headers: { "Access-Control-Allow-Origin": "*" }, body: "{}" }); });
      await p.route(u => /^https:/.test(u.href) && !/api\.scryfall/.test(u.hostname), r => r.fulfill({ status: 404, headers: { "Access-Control-Allow-Origin": "*" }, body: "{}" }));
      await p.goto("http://127.0.0.1:9619/app_real.html"); await p.waitForTimeout(500);
      const got = seen[label] = {};
      for (const [id, list] of Object.entries(FIX.decks)) {
        got[id] = await p.evaluate(async ({ id, list, cards, theme }) => {
          const d = { id, name: id, format: "commander", cmdr: [], cards: {}, themes: theme ? [theme] : [], created: 1, updated: 1 }; S.decks[id] = d;
          const [cmd, ...rest] = list; addToDeck(d, cards[cmd[0]], 1, false, true); d.cmdr = Object.keys(d.cards);
          for (const [n, q] of rest) addToDeck(d, cards[n], q, false, true);
          await optTexts(list.map(x => cards[x[0]].name));
          const A = optAnalyze(d, { cmd: "", theme: "", R: null, stat: new Map(), tstat: new Map() }, { combos: null });
          return { weak: A.weak.map(w => `${w.title}: ${w.counts}`), notes: A.notes.map(w => `${w.title}: ${w.counts}`), healthy: A.healthy.map(h => `${h.role} ${h.v}`),
            cats: A.strat.cats.map(g => `${g.label}: ${g.cards.length} cards/${g.copies} copies · en ${g.en.length} · pay ${g.pay.length}${g.amp.length ? " · amp " + g.amp.length : ""}${g.fod.length ? " · fodder " + g.fod.length : ""}`),
            multi: A.strat.multi.map(r => r.name), imbKeys: A.strat.imb.map(o => o.key) };
        }, { id, list, cards: FIX.cards, theme: THEME[id] });
        // the theme line, as the Deck analysis view shows it
        await p.evaluate(id => { deckTab[id] = "balance"; balMode[id] = "optimize"; go("decks", id); }, id);
        await p.waitForSelector("#opStratTheme p", { state: "attached", timeout: 20000 });
        got[id].theme = [await p.evaluate(() => document.querySelector("#opStratTheme p").textContent.replace(/\s+/g, " ").trim())];
      }
      ok(Object.keys(got).length === 11 && !errs.length, `${label}: all eleven decks built and analysed (${Object.keys(got).join(", ")}), no page errors` + (errs.length ? ": " + errs[0] : ""));
      await ctx.close();
    }
    const same = JSON.stringify(seen.computer) === JSON.stringify(seen.phone);
    ok(same, "the computer and phone widths give the same analysis for every deck");

    if (RECORD) {
      // record only from a complete, consistent run; never over a file that is there but can't be read as a baseline
      const L = loadExpected();
      if (process.exitCode) { console.log("Not recorded: the run above has a problem."); return; }
      if (L.bad || (L.E && !wellFormed(L.E))) { console.log(`Not recorded: ${path.basename(FILE)} is there but isn't a complete baseline (${L.bad || (L.E.decks ? "a deck or field is missing or not text" : "no decks")}); look at it, or delete it, first.`); process.exitCode = 1; return; }
      let commit = "unknown", clean = false; try { commit = execSync("git rev-parse HEAD", { cwd: __dirname }).toString().trim(); clean = !execSync("git status --porcelain -- ../index.html", { cwd: __dirname }).toString().trim(); } catch (e) {}
      const out = { recorded: { commit, appUnchangedFromCommit: clean, widths: ["computer 1280×900", "phone (Pixel 7)"], fields: FIELDS }, decks: seen.computer };
      fs.writeFileSync(FILE, `// The eleven real decks' Deck analysis, recorded by: node real_decks_baseline.test.js --record (checked by real_decks_baseline.test.js).
// A newly established baseline (Stage 2K-6-4), recorded from the app at the commit below; not the historical Stage 1–2C outputs.
// Both widths gave exactly this. Fields: weaknesses, notes, healthy role counts, categories, multi-role cards, the theme line,
// and the imbalance keys. Re-record only after an intended change to the analysis, and review the difference in git diff.
module.exports = ${JSON.stringify(out, null, 2)};
`);
      const was = L.E && L.E.decks ? Object.keys(FIX.decks).filter(id => JSON.stringify(L.E.decks[id]) !== JSON.stringify(out.decks[id])) : null;
      console.log(`Recorded ${path.basename(FILE)} from ${commit}${clean ? "" : " (with uncommitted changes to index.html)"}: ${was ? (was.length ? "changed for " + was.join(", ") : "no change") : "new file"}.`);
      return;
    }

    // compare (this run writes nothing)
    const L = loadExpected();
    ok(!L.missing && !L.bad && wellFormed(L.E), `the recorded baseline ${path.basename(FILE)} is there and well formed (all eleven decks, every field)` + (L.missing ? ": missing; record it with --record" : L.bad ? ": " + L.bad : ""));
    if (!wellFormed(L.E)) return;
    ok(/^[0-9a-f]{40}$/.test(L.E.recorded.commit) && L.E.recorded.widths.length === 2 && JSON.stringify(L.E.recorded.fields) === JSON.stringify(FIELDS), `it says where it came from: commit ${L.E.recorded.commit}, ${L.E.recorded.widths.join(" and ")}, fields ${L.E.recorded.fields.join(", ")}`);
    for (const label of ["computer", "phone"]) for (const id of Object.keys(FIX.decks)) {
      const d = differences(seen[label][id], L.E.decks[id]);
      ok(!d.length, `${label}: ${id} (${FIX.decks[id][0][0]}) matches the baseline: ${FIELDS.map(f => `${f} ${seen[label][id][f].length}`).join(", ")}` + (d.length ? `. Differs: ${d.join(" | ")}` : ""));
    }
  } finally { await b.close(); srv.kill(); }
})().catch(e => { console.log("FAIL crashed:", e && e.stack); process.exit(1); });
