// PRICE_RULES_DAY (D1C step 6): value history recorded before the new price rules is never compared with values after them. The
// collection and deck value charts break at that day, "since", 7- and 30-day changes and low/high count only the latest stretch, and a
// change reaching back past the day says so. The stored history (S.hist {d, v}, d.vh [day, value]) is unchanged.
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  w.fetch = async () => { throw new Error("no network in this test"); };
  const app = fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8");
  w.eval(app + ";window.T={valueHistory,valueHistoryHTML,histChange,spark,deckValueHTML,PRICE_RULES_DAY,today,getS:()=>S};");
  await new Promise(r => setTimeout(r, 300));
  const T = w.T, S = T.getS(), R = T.PRICE_RULES_DAY, text = h => new JSDOM("<div>" + h + "</div>").window.document.body.textContent.replace(/\s+/g, " ");
  ok(Number.isInteger(R) && /const PRICE_RULES_DAY = \d+;/.test(app) && !/PRICE_RULES_DAY\s*=\s*today\(/.test(app), `PRICE_RULES_DAY is a fixed whole day (${R}), not worked out while running`);
  const setDay = n => { w.Date.now = () => n * 864e5 + 12 * 36e5; };
  setDay(R + 40);                                           // "today" is 40 days after the rules changed
  // history: 30 days before the change at $100 rising $1 a day, then 41 days from the change day at $200 rising $2 a day
  const pts = [...Array.from({ length: 30 }, (_, i) => ({ d: R - 30 + i, v: 100 + i })), ...Array.from({ length: 41 }, (_, i) => ({ d: R + i, v: 200 + 2 * i }))];
  const H = T.valueHistory(pts);
  ok(H.split === 30 && H.seg.length === 41 && H.seg[0].d === R, "the history splits at the change day: 30 points before, 41 from it");
  ok(H.change(7) === 14 && H.change(30) === 60, `7 and 30 days count within the new stretch: +$${H.change(7)}, +$${H.change(30)}`);
  setDay(R + 10); const H2 = T.valueHistory(pts.filter(x => x.d <= R + 10));
  ok(H2.change(7) === 14 && H2.change(30) === "split", "10 days after the change: 7 days compares within the new stretch; 30 days would reach back past it, so it's “not comparable”");
  setDay(R + 40);
  const box = text(T.valueHistoryHTML("Collection value", pts, "lowhigh"));
  ok(/Collection value ?\+\$80\.00 since/.test(box) && /7 days: \+\$14\.00/.test(box) && /30 days: \+\$60\.00/.test(box) && /Low \$200\.00 · High \$280\.00/.test(box), `the box counts only the new stretch: ${box.slice(0, 160)}`);
  ok(/The dashed line marks .*when Deckhand started counting prices a new way/.test(box), "and explains the dashed line");
  const svg = T.spark(pts.map(x => x.v), 30), paths = (svg.match(/class="ln"/g) || []).length;
  ok(paths === 2 && /stroke-dasharray/.test(svg), "the chart is drawn as two lines with a dashed mark between, not one line joining old and new values");
  // nothing before the change: one line, no mark, no note (the same chart as before)
  const only = pts.slice(30), b2 = text(T.valueHistoryHTML("Deck value", only));
  ok(T.valueHistory(only).split === 0 && (T.spark(only.map(x => x.v)).match(/class="ln"/g) || []).length === 1 && !/dashed line/.test(b2) && /\+\$80\.00 since/.test(b2), "a history that starts on or after the change day: one line, no note");
  // one point after the change so far: no "since" number that would mix the two
  const one = pts.slice(0, 31), b3 = text(T.valueHistoryHTML("Collection value", one, "lowhigh"));
  ok(/price rules changed .*: changes count from then/.test(b3) && !/since/.test(b3) && /7 days: not comparable/.test(b3), `only one point under the new rules: ${b3.slice(0, 120)}`);
  // the collection's 7/30-day changes and the deck value panel use the same rules; the stored formats don't change
  S.hist.length = 0; S.hist.push(...pts.map(x => ({ d: x.d, v: x.v })));
  ok(T.histChange(7) === 14 && T.histChange(30) === 60 && S.hist.every(x => Object.keys(x).join() === "d,v"), "the collection's changes count from the change day; S.hist stays {d, v}");
  const d = { id: "x", name: "X", format: "commander", cmdr: [], cards: {}, vh: pts.map(x => [x.d, x.v]) };
  const dv = text(T.deckValueHTML(d));
  ok(/Deck value ?\+\$80\.00 since/.test(dv) && /dashed line/.test(dv) && d.vh.every(x => Array.isArray(x) && x.length === 2), "the deck value panel splits the same way; d.vh stays [day, value]");
  process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); process.exit(1); });
