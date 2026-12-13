// Checking saved printings (D1C): a saved card is "estimate · printing not yet verified" until its own Scryfall record says paper;
// lookups go 75 at a time, one request at a time in the background queue, each printing once per visit; they wait while a price
// update runs, and while offline. Last: something you're waiting on waits behind at most one background request (real pacing).
const { JSDOM } = require("jsdom"); const fs = require("fs"); const path = require("path"); const { IDBFactory } = require("fake-indexeddb");
const { load } = require("../real_decks_prices.js"), { makeReplayFetch } = require("../svc_replay.js");
const html = fs.readFileSync(path.join(__dirname, "../../index.html"), "utf8").replace(/<script src=[^>]+><\/script>/, "").replace(/<link[^>]+>/g, "");
const ok = (c, m) => { console.log(c ? "ok  " : "FAIL", m); if (!c) process.exitCode = 1; };
(async () => {
  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "https://x.github.io/" }); const w = dom.window; w.scrollTo = () => {}; w.indexedDB = new IDBFactory();
  let online = true; Object.defineProperty(w.navigator, "onLine", { get: () => online, configurable: true });
  w.fetch = async () => { throw new Error("no network in this test"); };
  // 30-second retry timers are caught so the test can run them at once
  const later = []; const realST = w.setTimeout.bind(w);
  w.setTimeout = (f, ms, ...a) => { if (ms === 30000) { later.push(f); return 0; } return realST(f, ms, ...a); };
  w.eval(fs.readFileSync(path.join(__dirname, "../.build/app.js"), "utf8") + ";window.T={resolvePrice,needVerify,verifyKick,VERIFY,PRINTMETA,physicalStatus,wantCheapest,svcRun,PRICESVC,realSf:sf,setSf:f=>{sf=f}};");
  await new Promise(r => realST(r, 300));
  const T = w.T, FX = load(), C = FX.cards, wait = ms => new Promise(r => realST(r, ms));
  const idle = async () => { for (let i = 0; i < 200 && (T.VERIFY.busy || T.VERIFY.q.size) && !T.VERIFY.paused && online; i++) await wait(5); await wait(5); };
  // a fast stand-in for sf(): /cards/collection answers from `records`; searches from the captured rows
  let records = new Map(), failPosts = 0; const posts = [], asked = [];
  const R = makeReplayFetch(FX);
  T.setSf(async (p, body, opts = {}) => {
    if (p === "/cards/collection") { posts.push({ n: body.identifiers.length, lane: !!body && !opts.now }); body.identifiers.forEach(i => asked.push(i.id));
      if (failPosts > 0) { failPosts--; throw Object.assign(new Error("Couldn't reach Scryfall"), { net: true }); }
      const data = [], not_found = []; for (const i of body.identifiers) { const c = records.get(i.id); if (c) data.push(c); else not_found.push(i); } return { object: "list", data, not_found }; }
    const r = await R.fetch(p.startsWith("http") ? p : "https://api.scryfall.com" + p), j = await r.json(); if (!r.ok) throw Object.assign(new Error("x"), { status: r.status }); return j;
  });
  const strip = p => { const { digital, games, border_color, oversized, set_type, oracle_id, ...rest } = p; return { ...rest, oid: C[p.name].oracle_id }; };
  // 1. first view: a saved paper card is an estimate (not yet verified) with its own price; after the check, exact, same amount
  const sol = C["Sol Ring"].prints.find(p => p.id === FX.fixturePrint("Sol Ring").id), saved = strip(sol);
  let r = T.resolvePrice(saved, "nonfoil", "owned");
  ok(r.status === "estimate" && r.how === "unverified-printing" && r.v === Number(sol.prices.usd), `before its check, a saved paper card shows estimate · not yet verified at its own price ($${r.v}), never exact`);
  records.set(sol.id, sol); T.needVerify([saved.id]); await idle();
  r = T.resolvePrice(saved, "nonfoil", "owned");
  ok(r.status === "exact" && r.v === Number(sol.prices.usd), "after its record says paper: exact, same amount");
  // a saved card whose record says digital: never exact; the cheapest paper printing instead (pending, then a labelled estimate)
  const lackey = FX.fixturePrint("Goblin Lackey"), sl = strip(lackey);
  records.set(lackey.id, lackey); T.needVerify([sl.id]); await idle();
  r = T.resolvePrice({ ...sl, prices: { usd: "0.10" } }, "nonfoil", "owned");
  ok(r.status === "pending", "a saved card whose record says digital-only: never exact; pending while the paper replacement is looked up");
  await wait(5); await T.svcRun();
  r = T.resolvePrice({ ...sl, prices: { usd: "0.10" } }, "nonfoil", "owned");
  ok(r.status === "estimate" && r.how === "cheapest-nonfoil" && r.from.id === C["Goblin Lackey"].role("eligibleNonfoil").id, `then the cheapest eligible paper printing, labelled an estimate (${r.from && r.from.set}/${r.from && r.from.num})`);
  // 2. batching and no repeats: 6,424 printings → 86 requests of up to 75; asking again while it runs, or after, adds nothing
  posts.length = 0; asked.length = 0; records = new Map();
  const ids = [...Array(6424)].map((_, i) => "syn-" + i);
  for (const id of ids) records.set(id, { id, digital: false, games: ["paper"] });
  T.needVerify(ids); T.needVerify(ids.slice(0, 500)); await wait(1); T.needVerify(ids.slice(3000, 3100)); await idle();
  ok(posts.length === 86 && posts.every(p => p.n <= 75), `6,424 printings: ${posts.length} requests of at most 75 (expected 86)`);
  ok(asked.length === 6424 && new Set(asked).size === 6424, `each printing asked about exactly once (${asked.length} asked, ${new Set(asked).size} different)`);
  ok(posts.every(p => p.lane), "every check goes in the background queue (a bulk request, never the immediate lane)");
  T.needVerify(ids); await idle();
  ok(posts.length === 86, "asking again for printings already checked: 0 requests");
  // 3. not found, or a record without digital/games: stays not-yet-verified, and isn't asked again this visit
  posts.length = 0; records.set("syn-incomplete", { id: "syn-incomplete", digital: false });
  T.needVerify(["syn-missing", "syn-incomplete"]); await idle(); T.needVerify(["syn-missing", "syn-incomplete"]); await idle();
  ok(posts.length === 1 && T.physicalStatus({ id: "syn-missing" }) === "unverified" && T.physicalStatus({ id: "syn-incomplete" }) === "unverified",
    "a printing not found, or one whose record lacks digital/games, stays not yet verified and isn't asked again");
  // 4. a failed request: those printings stay not-yet-verified; asked again only when a screen next needs them, once 30 seconds have
  //    passed (no timer keeps retrying on its own, so a long outage doesn't keep sending requests)
  posts.length = 0; asked.length = 0; failPosts = 1; later.length = 0; records.set("syn-f1", { id: "syn-f1", digital: false, games: ["paper"] });
  T.needVerify(["syn-f1"]); await idle();
  ok(posts.length === 1 && T.physicalStatus({ id: "syn-f1" }) === "unverified" && later.length === 0, "a failed check: still not verified, and no retry timer is set");
  T.needVerify(["syn-f1"]); await idle();
  ok(posts.length === 1, "asked for again within 30 seconds: not sent again yet");
  T.VERIFY.state.get("syn-f1").failedAt -= 30000; T.needVerify(["syn-f1"]); await idle();
  ok(posts.length === 2 && T.physicalStatus({ id: "syn-f1" }) === "paper", "asked for again 30 seconds later: checked, and verified");
  // 5. offline: nothing is sent; back online, it carries on
  posts.length = 0; online = false; records.set("syn-o1", { id: "syn-o1", digital: false, games: ["paper"] });
  T.needVerify(["syn-o1"]); await wait(30);
  ok(posts.length === 0, "offline: no check is sent");
  online = true; w.dispatchEvent(new w.Event("online")); await idle();
  ok(posts.length === 1 && T.physicalStatus({ id: "syn-o1" }) === "paper", "back online: the check goes out");
  // 6. during a price update: checks wait, then skip printings the update already learned about
  posts.length = 0; asked.length = 0; T.VERIFY.paused = true;
  for (const id of ["syn-p1", "syn-p2"]) records.set(id, { id, digital: false, games: ["paper"] });
  T.needVerify(["syn-p1", "syn-p2"]); await wait(30);
  ok(posts.length === 0, "while prices are updating: no checks are sent");
  T.PRINTMETA.set("syn-p1", { digital: false, games: ["paper"] });            // as if the update's own fetch had seen it
  T.VERIFY.paused = false; T.verifyKick(); await idle();
  ok(posts.length === 1 && asked.join() === "syn-p2", "after the update: only what it didn't already learn is checked");
  // 7. real pacing: something you're waiting on goes ahead of the background queue, behind at most one background request
  T.setSf(T.realSf); const log = [];
  w.fetch = async (u, o) => { const url = new URL(u); log.push({ path: url.pathname, t: Date.now() }); await new Promise(r => realST(r, 30));
    if (url.pathname === "/cards/collection") { const ids = JSON.parse(o.body).identifiers; return { ok: true, status: 200, json: async () => ({ data: ids.map(i => ({ id: i.id, digital: false, games: ["paper"] })), not_found: [] }) }; }
    return { ok: true, status: 200, json: async () => ({ object: "card", id: "x", name: "Sol Ring" }) }; };
  const big = [...Array(900)].map((_, i) => "pace-" + i);
  T.needVerify(big);
  while (log.filter(e => e.path === "/cards/collection").length < 2) await wait(10);
  const t0 = Date.now(), before = log.length;
  await T.realSf("/cards/named?exact=Sol%20Ring", null, { now: true });
  const named = log.findIndex(e => e.path === "/cards/named"), ahead = log.slice(before, named).filter(e => e.path === "/cards/collection").length;
  ok(ahead <= 1, `a lookup you're waiting on, made while 900 printings are being checked: ${ahead} background request(s) went first (at most 1), after ${log[named].t - t0} ms`);
  for (let i = 0; i < 400 && (T.VERIFY.busy || T.VERIFY.q.size); i++) await wait(50);
  const cols = log.filter(e => e.path === "/cards/collection"), slow = log.filter(e => /collection|named/.test(e.path));
  const gaps = slow.slice(1).map((e, i) => e.t - slow[i].t);
  ok(cols.length === 12 && big.every(id => T.physicalStatus({ id }) === "paper"), `the background checks carry on afterwards: all 900 checked in ${cols.length} requests`);
  ok(Math.min(...gaps) >= 500, `the shared 2-a-second limit still holds for both (smallest gap ${Math.min(...gaps)} ms)`);
  process.exit();
})();
