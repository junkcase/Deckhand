// The accepted D1C v3 price capture for the 11 reference decks, and the captured cheapest-printing search rows, as test data.
// Nothing here goes online. The capture file is kept byte-for-byte as accepted, and its checksum is checked on every load.
//   capture: real_decks_prices_v3.json          SHA-256 a5aade147e5bb9f10db31c09ae7f915c053953c5d45e7af7a48c293836f6fb5a
//            (its raw audit file, not kept here: 4c0c508fa4be2480e49965251d9496505c6f038e762e34691eb74c76a569b44f)
//   search rows: real_decks_svc_replay.json.gz  (built from that audit; records the audit's checksum inside)
// Prices are Scryfall's (TCGplayer market) as captured on 2026-12-07; they are a fixed snapshot, not current prices.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), zlib = require("zlib");
const ACCEPTED = { fixture: "a5aade147e5bb9f10db31c09ae7f915c053953c5d45e7af7a48c293836f6fb5a", audit: "4c0c508fa4be2480e49965251d9496505c6f038e762e34691eb74c76a569b44f" };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
let cached = null;
function load() {
  if (cached) return cached;
  const raw = fs.readFileSync(path.join(__dirname, "real_decks_prices_v3.json"));
  if (sha(raw) !== ACCEPTED.fixture) throw new Error("real_decks_prices_v3.json isn't the accepted capture");
  const O = JSON.parse(raw);
  const fxText = fs.readFileSync(path.join(__dirname, "real_decks_fixture.js"), "utf8");
  if (O.fixture.sha256 !== sha(fxText)) throw new Error("the capture doesn't match tests/real_decks_fixture.js");
  const F = JSON.parse(fxText.slice(fxText.indexOf("module.exports = ") + 17).trim().replace(/;\s*$/, ""));
  const replay = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, "real_decks_svc_replay.json.gz"))));
  if (replay.source.auditSha256 !== ACCEPTED.audit || replay.source.fixtureSha256 !== ACCEPTED.fixture) throw new Error("search rows aren't from the accepted capture");
  const PF = O.schema.print, R = O.schema.roles, RF = replay.fields;
  // a stored capture printing, shaped like a fresh Scryfall card for the fields pricing uses (num = collector number, as Deckhand keeps it)
  const fromTuple = (t, name, card) => {
    const p = Object.fromEntries(PF.map((k, i) => [k, t[i]])), s = O.sets[p.set] || [];
    return { id: p.id, name, oracle_id: card.o, set: p.set, num: p.collector_number, lang: p.lang, finishes: p.finishes ? p.finishes.split(",") : [],
      digital: p.digital === 1, games: p.games ? p.games.split(",") : [], border_color: p.border_color, oversized: p.oversized === 1,
      set_type: s[1] || null, prices: { usd: p.usd, usd_foil: p.usd_foil, usd_etched: p.usd_etched } };
  };
  // a captured search row, as the Scryfall card object the search returned (with collector_number) plus num
  const fromRow = t => {
    const r = Object.fromEntries(RF.map((k, i) => [k, t[i]]));
    return { object: "card", id: r.id, name: r.name, oracle_id: r.oracle_id, set: r.set, collector_number: r.collector_number, num: r.collector_number,
      lang: r.lang, finishes: r.finishes ? r.finishes.split(",") : [], digital: r.digital, games: r.games ? r.games.split(",") : [],
      border_color: r.border_color, oversized: !!r.oversized, set_type: r.set_type, prices: { usd: r.usd, usd_foil: r.usd_foil, usd_etched: r.usd_etched } };
  };
  const cards = {};
  for (const [name, c] of Object.entries(O.cards)) {
    const prints = c.p.map(t => fromTuple(t, name, c)), role = k => { const i = c.r[R.indexOf(k)]; return i == null ? null : prints[i]; };
    cards[name] = { name, oracle_id: c.o, prints, role, ties: c.t.map(l => l.map(i => prints[i])), tieCount: c.tc, raw: c };
  }
  const decks = {};
  for (const [id, list] of Object.entries(F.decks)) decks[id] = list.map(([k, q], i) => ({ name: F.cards[k].name, qty: q, fixtureId: F.cards[k].id, commander: i === 0, card: F.cards[k] }));
  const english = new Map(), nonEnglish = O.nonEnglishCandidates.map(e => {
    const card = O.cards[e.name], ne = fromTuple(e.print, e.name, card), en = fromTuple(e.englishSameSetNum, e.name, card);
    english.set(`${en.set}|${en.num}`, en); return ne; });
  const svcRows = name => (replay.byName[name] || []).map(fromRow), foilRows = name => replay.foilFallback[name] ? replay.foilFallback[name].map(fromRow) : null;
  // a printing by set and number: stored in the capture, else from the captured search rows
  const findPrint = (name, set, num) => cards[name].prints.find(p => p.set === set && p.num === num) || svcRows(name).find(p => p.set === set && p.num === num) || null;
  const fixturePrint = name => { const d = Object.values(decks).flat().find(x => x.name === name); return cards[name].prints.find(p => p.id === d.fixtureId); };
  cached = { O, F, replay, cards, decks, english, nonEnglish, svcRows, foilRows, findPrint, fixturePrint, tuple: (t, name) => fromTuple(t, name, O.cards[name]), sets: O.sets };
  return cached;
}
// v3 reference values (from the accepted D1C v3 prototype report), nothing owned: every card valued as its cheapest replacement
const V3_DECK_TOTALS = { wyleth: 215.39, brago: 278.66, sythis: 342.67, tatyova: 325.17, teysa: 465.84, lathril: 325.93, meren: 333.07, krenko: 280.97, mizzix: 339.6, shorikai: 376.12, atraxa: 713.24 };
// the approved every-page cheapest-printing search: requests per deck from a cold start (names in deck order)
const V3_SVC_REQUESTS = { wyleth: 20, brago: 20, sythis: 17, tatyova: 19, teysa: 18, lathril: 17, meren: 19, krenko: 11, mizzix: 18, shorikai: 18, atraxa: 26 };
module.exports = { load, ACCEPTED, V3_DECK_TOTALS, V3_SVC_REQUESTS };
