# Ce gătim azi?

Recipe ideas and shopping routes from this week's Romanian supermarket offers.

    npm start        # then open http://localhost:4173
    npm run refresh  # re-read all offers now (add chain names to limit it)
    npm test

Needs Node 18 or newer and nothing else. Offers older than 12 hours are refreshed on their own when you open the app.

## On a phone
`npm run build` writes the whole app as plain files into `site/`, which any static host can serve over https. `.github/workflows/publish.yml` does this on GitHub Pages twice a day, with fresh offers. On the phone, open the address and choose "Add to Home Screen" (iPhone, Safari) or "Install app" (Android, Chrome). It then also works without signal, except for the map background.

## Where prices come from
| Chain | Source | What you get |
|---|---|---|
| Kaufland, Lidl, Penny | public weekly offer pages | offers, with validity dates and loyalty-card prices |
| Auchan | public online catalogue | offers and regular shelf prices |
| Carrefour | public online grocery pages | mostly regular prices for dry goods; its weekly leaflet is images only |
| Mega Image, Profi | none, both sites refuse automated reading | add offers by hand under "Preferences and pantry" |

Prices marked ≈ are estimates, based on Auchan's regular price plus 10%. Shops come from OpenStreetMap (ODbL) and are stored in `data/stores.json`; delete that file to fetch them again.

## Changing things
- Recipes: `lib/recipes.mjs`, with the Romanian text in `lib/recipes.ro.mjs`
- Nutritional values per ingredient: `lib/nutrition.mjs`; each dish is worked out from its amounts. `oil:300/80` in a recipe means 80 of the 300 is eaten
- Interface texts, English and Romanian: `public/i18n.js`
- Which products count as which ingredient: `lib/ingredients.mjs`
- How shops are chosen: `public/engine.js`
- One file per chain: `lib/scrapers/`
