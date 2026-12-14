// For tests that aren't about PRICE_RULES_DAY: serve the app with that day moved to the start (day 0), so a value history the test makes
// up from "today" is all under one set of price rules, whenever the test runs. (Value histories that cross the real day are split, which
// tests/unit/rulesday.test.js checks.)
"use strict";
async function allNewRules(page) {
  await page.route(/\/app(_real)?\.html(\?.*)?$/, async r => {
    const res = await r.fetch(), body = (await res.text()).replace(/const PRICE_RULES_DAY = \d+;/, "const PRICE_RULES_DAY = 0;");
    await r.fulfill({ response: res, body });
  });
}
module.exports = { allNewRules };
