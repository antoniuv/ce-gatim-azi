import { INGREDIENTS } from './ingredients.mjs';

/* Average values per 100 g (per 100 ml for liquids), raw or as sold: kcal, protein, carbohydrates without fibre, fat, fibre.
   The sixth number, where there is one, is the share that gets eaten, without bones, peel or stalks.
   Chickpeas are cooked and drained, red beans are weighed with the liquid in the tin. */
export const PER_100 = {
  chicken_breast: [120, 22.5, 0, 2.6, 0], chicken_legs: [214, 16.4, .2, 16, 0, .73], chicken_wings: [191, 17.5, 0, 12.8, 0, .55], chicken_liver: [119, 16.9, .7, 4.8, 0],
  pork_neck: [215, 17, 0, 16.3, 0], pork_loin: [190, 20, 0, 12, 0], pork_shoulder: [236, 17.2, 0, 18, 0], pork_ribs: [277, 15.5, 0, 23.4, 0, .65],
  minced: [250, 17, 0, 20, 0], sausages: [302, 14, 2, 26.5, 0], bacon: [390, 13, 1, 37, 0], ham: [110, 18, 1.5, 3.5, 0],
  salmon: [208, 20.4, 0, 13.4, 0], white_fish: [82, 18, 0, 1.1, 0], tuna: [150, 27, 0, 4.5, 0], shrimp: [85, 20, .2, .5, 0],
  eggs: [143, 12.6, .7, 9.5, 0, .88], milk: [64, 3.3, 4.7, 3.5, 0], sour_cream: [204, 2.5, 3.5, 20, 0], cream: [206, 2.7, 3.8, 20, 0], yogurt: [75, 4.5, 4, 4.5, 0], butter: [744, .7, .7, 82, 0],
  telemea: [272, 17, 1.5, 22, 0], mozzarella: [250, 18, 1.5, 19, 0], cascaval: [345, 24, 1.5, 27, 0], parmesan: [398, 33, 0, 29, 0], cottage: [102, 13, 3.5, 4, 0],
  potatoes: [77, 2, 15.3, .1, 2.1, .85], sweet_potatoes: [86, 1.6, 17.1, .1, 3, .85], onions: [40, 1.1, 7.6, .1, 1.7, .9], green_onions: [32, 1.8, 4.7, .2, 2.6, .9], garlic: [149, 6.4, 31, .5, 2.1, .87],
  carrots: [41, .9, 6.8, .2, 2.8, .87], celeriac: [42, 1.5, 7.4, .3, 1.8, .8], peppers: [27, 1, 3.9, .3, 2.1, .82], tomatoes: [18, .9, 2.7, .2, 1.2], cherry_tomatoes: [18, .9, 2.7, .2, 1.2], cucumber: [15, .7, 3.1, .1, .5, .95],
  eggplant: [25, 1, 2.9, .2, 3, .9], zucchini: [17, 1.2, 2.1, .3, 1, .95], pumpkin: [26, 1, 6, .1, .5, .7], mushrooms: [22, 3.1, 2.3, .3, 1], cabbage: [25, 1.3, 3.3, .1, 2.5, .8], sauerkraut: [19, .9, 1.4, .1, 2.9, .95],
  spinach: [23, 2.9, 1.4, .4, 2.2, .9], leek: [61, 1.5, 12.4, .3, 1.8, .7], broccoli: [34, 2.8, 4, .4, 2.6, .75], cauliflower: [25, 1.9, 3, .3, 2, .6], beetroot: [43, 1.6, 6.8, .2, 2.8, .8], ginger: [80, 1.8, 15.8, .8, 2, .9],
  parsley: [36, 3, 3, .8, 3.3, .7], dill: [43, 3.5, 4.9, 1.1, 2.1, .7], lemon: [25, .4, 5.6, .2, .3, .35], avocado: [160, 2, 1.8, 14.7, 6.7, .7], oranges: [47, .9, 9.4, .1, 2.4, .73], apples: [52, .3, 11.4, .2, 2.4, .9],
  spaghetti: [355, 12.5, 71, 1.5, 3], pasta: [355, 12.5, 71, 1.5, 3], noodles: [375, 14, 68, 4.4, 3.3], rice: [355, 7, 79, .7, 1.3], lentils: [352, 24.6, 52.7, 1.1, 10.7], chickpeas: [130, 7, 16, 2.6, 6.4],
  beans_white: [333, 23.4, 45, .9, 15.2], beans_red: [80, 5.2, 10.5, .6, 4.3], couscous: [355, 12.5, 69, 1.2, 6], cornmeal: [355, 8, 74, 1.8, 4], semolina: [350, 12, 70, 1.1, 3.9], flour: [350, 10.3, 73, 1, 2.7],
  breadcrumbs: [378, 13, 70, 4, 4], bread: [252, 8.5, 49, 1.5, 3], tortillas: [305, 8, 50, 7.5, 2.5], canned_tomatoes: [28, 1.4, 4.4, .2, 1.5], tomato_paste: [92, 4.5, 16, .5, 3.5], coconut_milk: [187, 1.6, 2.5, 19, .5],
  soy_sauce: [57, 8, 4.9, .6, .8], corn: [82, 2.7, 14, 1.3, 2.4], peas: [75, 5.2, 9.2, .4, 4.5], olives: [143, 1, 2, 14, 2.5, .8], pesto: [433, 5, 6, 43, 2], bors: [9, .3, 2, 0, 0],
  phyllo: [290, 7.1, 50.7, 6, 1.9], puff_pastry: [385, 5.5, 36, 24, 1.5], walnuts: [654, 15.2, 7, 65.2, 6.7], jam: [250, .4, 61, .1, 1], pickles: [14, .5, 2, .2, 1], mayo: [680, 1, 2, 74, 0], yeast: [325, 40, 14, 7.6, 27],
  honey: [325, .3, 81, 0, .2], olive_oil: [824, 0, 0, 91.6, 0], oil: [828, 0, 0, 92, 0], sugar: [400, 0, 100, 0, 0], vinegar: [20, 0, .6, 0, 0],
  salt: [0, 0, 0, 0, 0], pepper: [251, 10.4, 38.7, 3.3, 25.3], paprika: [300, 14.1, 19, 12.9, 34.9], cumin: [400, 17.8, 33.7, 22.3, 10.5], curry: [315, 14.3, 2.6, 14, 53.2], oregano: [265, 9, 26.4, 4.3, 42.5],
  thyme: [276, 9.1, 26.9, 7.4, 37], bay: [330, 7.6, 48.7, 8.4, 26.3], chili: [350, 12, 29.4, 17.3, 27.2], cinnamon: [247, 4, 27.5, 1.2, 53.1], turmeric: [312, 9.7, 44.4, 3.3, 22.7], mustard: [66, 3.7, 1.8, 3.3, 4],
};

/** Per person: the totals, and each ingredient's part, as [kcal, protein, carbohydrates, fat, fibre]. */
export function nutrition(r) {
  const parts = r.ing.map(({ id, qty, eaten = qty }) => {
    const [kcal, p, c, f, fib, share = 1] = PER_100[id], ing = INGREDIENTS[id];
    const k = eaten * (ing.unit === 'buc' ? ing.piece : 1) * share / 100 / r.serves;
    return [id, [kcal, p, c, f, fib].map(v => Math.round(v * k * 10) / 10)];
  });
  return { total: [0, 1, 2, 3, 4].map(i => Math.round(parts.reduce((a, [, v]) => a + v[i], 0))), parts };
}
