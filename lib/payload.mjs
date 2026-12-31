import { INGREDIENTS, buildCatalogue } from './ingredients.mjs';
import { RECIPES, CUISINES } from './recipes.mjs';
import { nutrition } from './nutrition.mjs';
import { RO, CUISINES_RO } from './recipes.ro.mjs';

const recipes = RECIPES.map(r => { const [title, blurb, tools, steps] = RO[r.id]; return { ...r, nutrition: nutrition(r), ro: { title, blurb, tools: tools.split(', '), steps } }; });

/** Everything the page needs, from one reading of the offers. */
export const payload = d => ({
  updated: d.updated, status: d.status, ingredients: INGREDIENTS, recipes, cuisines: { en: CUISINES, ro: CUISINES_RO },
  catalogue: Object.fromEntries(Object.entries(buildCatalogue(d.offers)).map(([k, l]) => [k, l.map(({ detail, per, ...o }) => o)])),
});
