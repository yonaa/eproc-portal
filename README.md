# Kalandra eProcurement

Clickable demo (POC) of an e-procurement tool for PT Kalandra Pangan Distribusi, a fictional food-service distributor. Built from an EProc comparison-table design and restyled in the Time Blocking design style (dark and light, teal outline buttons, Libre Franklin with Tomorrow for figures). Demo data only: company, people, vendors and products are invented.

- Introduction: https://yonaa.github.io/eproc-portal/
- Demo: https://yonaa.github.io/eproc-portal/demo/
- Single self-contained page: `demo/index.html` (vanilla JS, no backend, state in localStorage)
- Source: `src/` (head, TB base CSS, eproc CSS, embedded fonts, seeded data library, app); `./build.sh` concatenates it into `demo/index.html`
- Test: `node smoke.js` (jsdom integration smoke test; set `JSDOM_PATH` if jsdom lives elsewhere)

## What it does

- Sign in with a demo account (procurement team or requester; requesters are read-only)
- Procurements as a list or as cards, status chips with counts, search, sort, filters by person, vendor or item
- Procurement detail: request, invited vendors and their offer state, items with budget and lowest price
- Compare offers: equal vendor columns in one card with a fixed header and sideways scroll, vendors, scores and the award beside it, a Package tab and one tab per item, a product dropdown per vendor that previews alternatives without changing the offer, scores or award, best value marked in the cell, weighted score (price 50, lead time 20, warranty 15, rating 15)
- Missing items are priced at the highest other offer, and an incomplete package cannot be the top score
- Award with a required reason when it is not the recommended package, undo, hold with reason, resume, close
- Questions and answers per procurement, activity log, vendor profiles, notifications, Ctrl K search

claude.ai artifact: https://claude.ai/artifact/4LgJVH4wLsgNxN1KMfhW4C (slug 1b0ac49d-533d-43eb-be2a-e22625ab1c6d). Republish demo/index.html there after every push.

## Spacing

Comfort or Compact, in the same menu as the theme. Compact is the default with a mouse on a wide window; touch screens start on Comfort and phones always use it. Test: `node smoke-density.js`.
