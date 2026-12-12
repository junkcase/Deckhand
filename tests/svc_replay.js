// A stand-in for Scryfall's /cards/search, answering from the captured rows (real_decks_prices.js). No network.
// Answers the two searches the cheapest-printing lookup makes:
//   (!"a" or !"b" …) game:paper -st:memorabilia -border:gold usd>0   → every captured row for those names, 175 a page
//   !"a" game:paper include:extras                                   → the captured foil-fallback rows for that name
// A search that matches nothing answers 404, as Scryfall does. Every request is logged.
"use strict";
function makeReplayFetch(FX, opts = {}) {
  const log = [], PAGE = 175;
  const answer = async (u, o) => {
    const url = new URL(String(u)); log.push({ path: url.pathname, q: url.searchParams.get("q"), page: +(url.searchParams.get("page") || 1), method: (o && o.method) || "GET" });
    if (opts.fail && opts.fail(url)) return { ok: false, status: 500, json: async () => ({ object: "error", details: "test failure" }) };
    if (url.pathname !== "/cards/search") return opts.other ? opts.other(url, o) : { ok: false, status: 404, json: async () => ({ object: "error" }) };
    const q = url.searchParams.get("q") || "", names = [...q.matchAll(/!"([^"]+)"/g)].map(m => m[1]);
    const fallback = !/usd>0/.test(q);
    let rows = [];
    for (const n of names) rows.push(...(fallback ? (FX.foilRows(n) || []) : FX.svcRows(n)));
    if (!rows.length) return { ok: false, status: 404, json: async () => ({ object: "error", details: "Your query didn't match any cards." }) };
    const pg = +(url.searchParams.get("page") || 1), chunk = rows.slice((pg - 1) * PAGE, pg * PAGE), more = pg * PAGE < rows.length;
    const next = new URL(url); next.searchParams.set("page", pg + 1);
    return { ok: true, status: 200, json: async () => ({ object: "list", data: JSON.parse(JSON.stringify(chunk)), has_more: more, next_page: more ? next.toString() : undefined }) };
  };
  return { fetch: answer, log };
}
module.exports = { makeReplayFetch };
