# Deckhand tests

```
cd tests
npm install
npx playwright install chromium
pip install ijson      # Python: the price history and opportunities tests run tools/*.py, which read big files with it
node run.js            # everything (about 22 minutes, two files at a time; it varies with the computer and how busy it is)
node run.js --quick    # skips the slow text-reader tests
node run.js sync deck  # only files whose names contain "sync" or "deck"
```

- `real_decks_baseline.test.js` checks the eleven real decks' Deck analysis against `real_decks_expected.js`, a baseline recorded
  from the app (Stage 2K-6-4, commit 3405c80c; not the historical Stage 1–2C outputs). After an intended change to the analysis,
  record it again with `node real_decks_baseline.test.js --record` and review the change with `git diff real_decks_expected.js`.
  A normal run never writes it.

- `unit/` run the app in a simulated browser (jsdom): collection, sync, decks, scanning logic, imports.
- `*.test.js` here run the app in real Chromium with simulated Scryfall/EDHREC/GitHub responses.
- `scanner-benchmark.js` and `speed-benchmark.js` are measurements, not pass/fail tests.

GitHub runs `node run.js` on every push (see `.github/workflows/tests.yml`).
