import { norm } from './util.mjs';

/* id: [ro, en, unit, grams per piece, fallback lei per kg/l/piece, sprite, colour, match, exclude, auchan/lidl section]
   Fallback prices are rough estimates, used only when no chain lists the product. */
const T = {
  // meat and fish
  chicken_breast: ['piept de pui', 'chicken breast', 'g', 250, 33, 'slab', '#F2C6B4', /\bpiept(?: de)? pui\b|\bfile(?: de)? pui\b|piept.*\bpui\b/, /sunca|crispy|snitel|panat|parizer|salam|frigarui|marinat|afumat|pate|nugget|condiment|sos|kaiser|cu piept|curcan|rulada|feliat|conserva|shaorma/, /carne/i],
  chicken_legs: ['pulpe de pui', 'chicken legs', 'g', 250, 17, 'drum', '#E8B08C', /\bpulpe?\b.*\bpui\b|\bpui\b.*\bpulpe\b|\bciocanele\b.*pui/, /marinat|afumat|condiment|crispy|curcan|rata|aripi|sos|panat/, /carne/i],
  chicken_wings: ['aripi de pui', 'chicken wings', 'g', 90, 17, 'drum', '#E3A67E', /\baripi\b/, /marinat|afumat|crispy|curcan|picant|panat|condiment|sos|hot|congelate gata/, /carne/i],
  chicken_liver: ['ficăței de pui', 'chicken livers', 'g', 30, 20, 'slab', '#8E3B3B', /\bficat (?:de )?pui\b|\bficatei\b/, /pate|conserva|pasta/, null],
  pork_neck: ['ceafă de porc', 'pork neck', 'g', 180, 27, 'slab', '#E39A93', /\bceafa\b/, /gatit lent|iberic|afumat|marinat|crud|uscat|vita|oaie|sarat|barbecue/, /carne/i],
  pork_loin: ['cotlet de porc', 'pork loin', 'g', 160, 27, 'slab', '#E8A8A0', /\bcotlet\b.*\bporc\b|\bcotlet porc\b/, /iberic|afumat|marinat|crud|uscat|barbecue/, /carne/i],
  pork_shoulder: ['spată / pulpă de porc', 'pork shoulder', 'g', 200, 24, 'cube', '#D98C86', /\b(?:spata|pulpa)\b.*\bporc\b/, /conserva|gatit lent|iberic|afumat|marinat|crud|uscat|tocat|feliat cu/, /carne/i],
  pork_ribs: ['coaste de porc', 'pork ribs', 'g', 120, 26, 'slab', '#CF7F78', /\bcoaste\b/, /edenia|afumat|vita|costite fierte/, /carne/i],
  minced: ['carne tocată (porc sau amestec)', 'minced pork or mix', 'g', 100, 28, 'grain', '#CC7A70', /\bcarne tocata\b|\btocatura\b/, /conserva|pui|curcan|vegetal|chiftel|vita\b(?!.*porc)|oaie|mici/, /carne/i],
  sausages: ['cârnați', 'sausages', 'g', 100, 28, 'long', '#B4533F', /\bcarnati\b/, /mini|sos|pickstick|cabanos|sticks|crud|uscat|vegan|vegetal|oaie|curcan|pui|babic|ghiudem|conserva|fasole/, /carn|mezel/i],
  bacon: ['kaizer / slănină afumată', 'smoked bacon', 'g', 20, 48, 'slab', '#C9635A', /\bkaizer\b|\bbacon\b|\bslanina\b.*afumat|\bcostita afumata\b|\bpancetta\b/, /aroma|chips|snack|sos|curcan|cascaval|branza|vegan|burger/, /carn|mezel|jambon/i],
  ham: ['șuncă', 'ham', 'g', null, 50, 'slab', '#F2A3A0', /\bsunca\b/, /pui|curcan|conserva|presata|cruda|pizza|croissant|sandv|cu sunca|cu branza|aroma|chips/, null],
  salmon: ['file de somon', 'salmon fillet', 'g', 150, 75, 'slab', '#F08A62', /\bsomon\b/, /fingers|\bpane\b|afumat|salata|pate|crema|hrana|icre|sos|conserva|ulei|sushi|marinat|gravlax|burger/, /peste|fish|pește/i],
  white_fish: ['file de pește alb', 'white fish fillet', 'g', 150, 38, 'slab', '#EFE8DA', /\b(?:cod|merluciu|pangasius|tilapia|alaska|salau)\b/, /\bsos\b|\bpane\b|batonase|afumat|panat|icre|ulei|sticks|salata|crocant|bucati in|surimi|ficat|burger|crusta/, /peste|fish|pește/i],
  tuna: ['ton în conservă', 'canned tuna', 'g', 150, 62, 'can', '#C9A08A', /\bton\b/, /salata|pate|crema|hrana|proaspat|steak|congelat|sos|baton|legume/, null],
  shrimp: ['creveți', 'prawns', 'g', 12, 65, 'shrimp', '#F59A7C', /\bcreveti\b/, /sos|salata|paella|paste|chips|panati|pane|tempura|gyoza|aroma|crema|cocktail/, /peste|fish|pește/i],
  // dairy and eggs
  eggs: ['ouă', 'eggs', 'buc', 55, 1.3, 'egg', '#F4E3CB', /\boua\b|\bou\b/, /farfalle|macaroane|penne|fusilli|paste|taitei|ciocolata|prepelita|maioneza|vopsea|fidea|pasca|figurina|surpriza|lichid|albus|taietei|kinder|noodle/, /oua|lactate|dairy|ouă/i],
  milk: ['lapte', 'milk', 'ml', null, 7, 'liquid', '#FFFFFF', /\blapte\b/, /urda|branza|iaurt|cappuccino|smantana|telemea|kefir|cacao|vanilie|batut|condensat|praf|cocos|ovaz|soia|migdale|orez|ciocolata|caine|aroma|capsuni|acru|formula|crema|paine|cereale|unt|banane|cafea|capra|chifle|cozonac|protein/, null],
  sour_cream: ['smântână', 'sour cream', 'g', null, 20, 'blob', '#FBFBF6', /\bsmantana\b/, /cu smantana|chips|snack|aroma|gatit|lichida|branza|bilute|frisca|sos|vegetal|topita|gust|ceapa|croissant|biscuiti/, null],
  cream: ['smântână de gătit', 'cooking cream', 'ml', null, 26, 'liquid', '#FFF8E8', /smantana.*(?:gatit|lichida)|frisca lichida/, /vegetal|aroma|spray/, null],
  yogurt: ['iaurt grecesc / natur', 'plain yogurt', 'g', null, 14, 'blob', '#FDFDFB', /\biaurt\b/, /fructe|capsuni|vanilie|baut|cereale|caise|piersici|visine|afine|zmeura|protein|copii|stracciatella|ciocolata|biscuit|cirese|banane|mango|ananas|musli|lamaie|cocos|granola|mure|skyr.*cu|ovaz|caramel|cu |mix|dressing|sos/, null],
  butter: ['unt', 'butter', 'g', null, 55, 'cube', '#F8DD7E', /\bunt\b/, /arahide|cacao|corp|aroma|tartinabil|croissant|biscuit|alune|migdale|cu |fursec|shea|caju/, null],
  telemea: ['telemea', 'telemea (salty white cheese)', 'g', null, 38, 'cube', '#FFFFFF', /\btelemea\b|\bfeta\b/, /placinta|sos|salata|pateu|vegan|chips|cu verdeturi/, null],
  mozzarella: ['mozzarella', 'mozzarella', 'g', 125, 38, 'blob', '#FFFDF5', /\bmozzarella\b/, /sticks|pizza|sos|panat|salata|vegan|focaccia|panini|snack/, null],
  cascaval: ['cașcaval', 'cașcaval (melting cheese)', 'g', null, 42, 'cube', '#F4C64F', /\bcascaval\b/, /specialitate|biscuit|chips|afumat|pane|topita|sos|crema|vegetal|vegan|snack|covrig|aroma|pizza|salam|oaie/, null],
  parmesan: ['parmezan / grana', 'parmesan', 'g', null, 95, 'cube', '#F0D27A', /\bparmezan\b|\bparmigiano\b|\bgrana padano\b/, /sos|chips|aroma|paste|pesto|snack|cu parm|crackers/, null],
  cottage: ['brânză de vaci', 'fresh cow cheese', 'g', null, 24, 'blob', '#FFFFFF', /branza(?: \w+)? de vaci\b|branza proaspata de vac/, /placinta|desert|saramura|vanilie|fructe|telemea|topita|pateu/, null],
  // vegetables
  potatoes: ['cartofi', 'potatoes', 'g', 150, 4, 'tuber', '#E2BF76', /\bcartofi\b/, /condimentat|sferturi|rondele|ierburi|dulci|pai|congelat|gratinat|wedges|chips|piure instant|prajit|subtiri|copt cu|fulgi|crocant|rosti|aperitiv|salata|gnocchi|precopt|amidon|ondulat|placinta|crochete/, /legume|f\+v|01a|leg/i],
  sweet_potatoes: ['cartofi dulci', 'sweet potatoes', 'g', 250, 9, 'tuber', '#E07E3C', /\bcartofi? dulci?\b/, /pai|congelat|chips|crocant|cuburi/, null],
  onions: ['ceapă', 'onions', 'g', 110, 4, 'bulb', '#D9A05B', /\bceapa\b/, /legume la|amestec|verde|praf|prajita|cu ceapa|aroma|inele|granulat|murat|otet|chips|sos|deshidratat|pate|crispy|crocant|caramel/, /legume|f\+v|leg/i],
  green_onions: ['ceapă verde', 'spring onions', 'buc', 80, 3.5, 'leaf', '#5D9B4A', /\bceapa verde\b/, /chips|branza|crema/, null],
  garlic: ['usturoi', 'garlic', 'g', 5, 30, 'bulb', '#F5EFE2', /\busturoi\b/, /praf|granul|sos|cu usturoi|aroma|chips|murat|pasta|unt|verde|pudra|focaccia|creveti|bagheta|maioneza|salam|chimen|ulei|condiment|crutoane|baton/, /legume|f\+v|leg/i],
  carrots: ['morcovi', 'carrots', 'g', 100, 4, 'long', '#EE7E2D', /\bmorcovi?\b/, /legume la|amestec|baby|mazare|suc|congelat|rasi|ras|piure|salata|smoothie|baby.*conserv/, /legume|f\+v|leg/i],
  celeriac: ['țelină rădăcină', 'celeriac', 'g', 400, 8, 'tuber', '#E9DDB6', /\btelina\b/, /legume la|amestec|apio|tulpina|praf|salata|congelat|murat|frunze/, /legume|f\+v|leg/i],
  peppers: ['ardei', 'peppers', 'g', 130, 14, 'round', '#D6352B', /\bardei\b/, /iute|murat|umplut|copt|boia|sos|macinat|conserva|otet|congelat|umplutura|chilli|snack|mini|crema|jalapeno|praf|zacusca|cherry/, /legume|f\+v|leg/i],
  tomatoes: ['roșii', 'tomatoes', 'g', 120, 11, 'round', '#E0382A', /\brosii\b/, /portocale|pulpa|linte|cherry|cuburi|suc|pasta|decojite|uscate|sos|conserva|bulion|pasate|ketchup|mere|struguri|cu rosii|sfecla|ceapa|grepfrut|ardei|cartofi|fasole|varza|ridichi|cocktail/, /legume|f\+v|leg/i],
  cherry_tomatoes: ['roșii cherry', 'cherry tomatoes', 'g', 15, 20, 'round', '#E8432F', /\brosii cherry\b|\brosii.*cocktail\b/, /uscate|conserva|sos|decojite|cutie|suc|pasta/, null],
  cucumber: ['castraveți', 'cucumbers', 'g', 250, 10, 'long', '#5FA148', /\bcastravet[ei]\b/, /raureni|360g|murat|otet|cornichon|salata|crema|masca|saramura|dill/, null],
  eggplant: ['vinete', 'aubergines', 'g', 300, 11, 'long', '#5B3266', /\bvinete\b|\bvanata\b/, /coapte|zacusca|salata|tocate|conserva|pasta|sos|congelat|murat|crema/, null],
  zucchini: ['dovlecei', 'courgettes', 'g', 250, 10, 'long', '#7DB057', /\bdovlece[il]\b/, /amestec|congelat|crema|piure|seminte|conserva|supa/, null],
  pumpkin: ['dovleac', 'pumpkin', 'g', 2500, 4, 'round', '#F0922B', /\bdovleac\b/, /semint|sem |miez|placinta (?:cu|rulata)|ulei|mix|supa|crema|copt|bostan/, null],
  mushrooms: ['ciuperci champignon', 'mushrooms', 'g', 15, 16, 'mushroom', '#EFE3D0', /\bciuperci\b|\bchampignon\b/, /pizza|portobello|amestec|trufe|aroma|shiitake|enoki|shimeji|mix|conserva|otet|crema|sos|uscate|placinta|taiate|congelat|pate|supa|saramura|feliate|merdenea|condiment|zacusca|bors|borcan|cutie/, null],
  cabbage: ['varză albă', 'white cabbage', 'g', 1500, 3.5, 'leaf', '#B5D28B', /\bvarza\b/, /murat|acra|rosie|kale|bruxelles|placinta|chinezeasca|sarmale|calita|conserva|salata|ciuperci|creata/, null],
  sauerkraut: ['varză murată', 'pickled cabbage', 'g', 1200, 8, 'leaf', '#DCD98A', /\bvarza (?:murata|acra)\b|\bfoi.*varza\b|\bvarza.*(?:murata|acra)\b/, /salata|supa|carnati|ciolan|calita|ciorba/, null],
  spinach: ['spanac', 'spinach', 'g', null, 14, 'leaf', '#2F7D3A', /\bspanac\b/, /crema|paste|tortellini|placinta|ravioli|lasagna|piure|branza|chifle|foietaj|galuste|pateu|tarta|cu spanac/, null],
  leek: ['praz', 'leeks', 'g', 250, 10, 'long', '#9CC46C', /\bpraz\b/, /supa|crema|congelat|snack|placinta/, null],
  broccoli: ['broccoli', 'broccoli', 'g', 400, 14, 'leaf', '#3F8B45', /\bbroccoli\b/, /legume|crema|supa|piure|mix|amestec|germeni|cu broccoli|gratinat/, null],
  cauliflower: ['conopidă', 'cauliflower', 'g', 800, 11, 'leaf', '#F2EBD7', /\bconopida\b/, /legume|murat|crema|mix|amestec|otet|broccoli|pizza|cu conopida/, null],
  beetroot: ['sfeclă roșie', 'beetroot', 'g', 200, 4, 'round', '#8E1F4B', /\bsfecla\b/, /fiarta|murat|ras|suc|salata|hrean|otet|praf/, null],
  ginger: ['ghimbir', 'ginger', 'g', 60, 28, 'tuber', '#D9B77A', /\bghimbir\b/, /mix|praf|bere|ceai|suc|macinat|turta|biscuit|confiat|murat|shot|bautura|pasta|sirop|miere|otet/, null],
  parsley: ['pătrunjel', 'parsley', 'buc', 60, 3.5, 'leaf', '#3C8C3A', /\bpatrunjel\b/, /radacina|uscat|congelat|cu patrunjel|telina|plic|maruntit/, /legume|verdet|f\+v/i],
  dill: ['mărar', 'dill', 'buc', 50, 3.5, 'leaf', '#4E9A45', /\bmarar\b/, /uscat|congelat|cu marar|seminte|otet|plic|maruntit|sos/, /legume|verdet|f\+v/i],
  lemon: ['lămâi', 'lemons', 'buc', 120, 1.7, 'lemon', '#F6D43B', /\blama[ie]i?\b/, /suc|aroma|detergent|bautura|apa|ceai|iaurt|sirop|cu lamaie|zmeura|iarba|bio.*suc|biscuiti|dropsuri|condiment|sare|clin|iarba|vase|limonada|ulei|dressing|zahar|sos/, null],
  avocado: ['avocado', 'avocado', 'buc', 180, 5, 'bulb', '#6F8F3A', /\bavocado\b/, /ulei|sos|guacamole|crema|sampon|sushi|chips/, null],
  oranges: ['portocale', 'oranges', 'g', 220, 6, 'round', '#F28C1E', /\bportocale\b/, /suc|nectar|aroma|crema|otet|gem|dulceata|ceai|biscuit|sirop|detergent|cu portocale|baton|ulei|bautura|ciocolata/, null],
  apples: ['mere', 'apples', 'g', 180, 5, 'round', '#C9372C', /\bmere\b/, /detergent|penny pur|pur mere|suc|otet|compot|piure|chips|ceai|placinta|uscate|scortisoara|cidru|aroma|gem|smoothie|baton|musli/, /fructe|f\+v/i],
  // dry goods, jars and cans
  spaghetti: ['spaghete', 'spaghetti', 'g', null, 10, 'strand', '#F0CF75', /\bspaghet[a-z]+\b/, /sos|instant|bolognese|carbonara|konjac|congelat|fara gluten|hrisca|proteic|bio|linte|gata/, null],
  pasta: ['paste scurte', 'short pasta', 'g', null, 10, 'tube', '#F0CF75', /\bpenne\b|\bfusilli\b|\brigatoni\b|\bfarfalle\b|\bmacaroane\b|\bpaste scurte\b/, /cu oua?|sos|instant|fara gluten|hrisca|bio|linte|naut|gata|branza|proteic|mazare/, null],
  noodles: ['tăiței cu ou', 'egg noodles', 'g', null, 18, 'strand', '#F3DFA6', /\btaitei\b/, /instant|orez|noodles|supa|gust|galuste|sos/, null],
  rice: ['orez', 'rice', 'g', null, 9, 'grain', '#FFFFFF', /\borez\b/, /express|microunde|10min|la plic|lapte|faina|otet|expandat|rondele|bautura|foi|taitei|instant|gata|desert|crackers|sushi|budinca|ulei|noodles|salbatic|cu |wok|vin/, null],
  lentils: ['linte', 'lentils', 'g', null, 14, 'grain', '#C96B35', /\blinte\b/, /orez|chips|paste|supa|conserva|salata|penne|fusilli|spaghete|tocana|snack|saramura|burger/, null],
  chickpeas: ['năut', 'chickpeas', 'g', null, 16, 'grain', '#E5C37A', /\bnaut\b/, /glazurat|faina|hummus|chips|prajit|snack|curry|paste|falafel|crocant/, null],
  beans_white: ['fasole albă uscată', 'dry white beans', 'g', null, 15, 'grain', '#F5EEDD', /\bfasole\b/, /instant|fulgi|verde|rosie|galbena|sos|conserva|ciolan|carnati|carnaciori|mung|neagra|pastai|costita|tomat|batuta|saramura|afumat|pestrit|mexic|chilli|supa|cu |ml\b/, null],
  beans_red: ['fasole roșie (conservă)', 'canned kidney beans', 'g', null, 14, 'grain', '#8C2F2A', /\bfasole rosie\b|\bfasole kidney\b/, /chili con|salata|tocana/, null],
  couscous: ['cușcuș / bulgur', 'couscous or bulgur', 'g', null, 13, 'grain', '#EBCB7E', /\bcouscous\b|\bcuscus\b|\bbulgur\b/, /salata|instant|cu legume|gata|perlat|aroma/, null],
  cornmeal: ['mălai', 'cornmeal', 'g', null, 5, 'powder', '#F3C53D', /\bmalai\b/, /pufuleti|snack|chips/, null],
  semolina: ['griș', 'semolina', 'g', null, 8, 'powder', '#F1DFA8', /\bgris\b/, /galuste|budinca|lapte|desert|cu /, null],
  flour: ['făină albă', 'white flour', 'g', null, 4, 'powder', '#FFFFFF', /\bfaina\b.*(?:grau|alba|000|650|550)|\bfaina\b$/, /orez|porumb|naut|cocos|migdale|integral|hrisca|ovaz|secara|gluten|clatite|soia|inulina/, null],
  breadcrumbs: ['pesmet', 'breadcrumbs', 'g', null, 9, 'powder', '#D9A860', /\bpesmet\b/, /panko|gluten|copii|condimentat|dulce/, null],
  bread: ['pâine', 'bread', 'g', null, 10, 'slab', '#C98A45', /\bpaine\b/, /toast|pesmet|crocant|gluten|crutoane|usturoi|cuptor|turta|snack|condiment|forma|hot dog|burger/, null],
  tortillas: ['tortilla / lipii', 'tortilla wraps', 'buc', 60, 2, 'flat', '#F0D9A8', /\btortillas?\b|\blipi[ei]\b|\bwraps?\b/, /spanac|chips|sos|snack|nachos|pui|kit|condiment/, null],
  canned_tomatoes: ['roșii în bulion (conservă)', 'canned tomatoes', 'g', null, 11, 'can', '#D5301F', /\brosii\b.*(?:cuburi|decojite|pasate|bulion|tocate|suc propriu)|\bpassata\b|\bpolpa\b/, /uscate|ketchup|usturoi|busuioc.*sos|ton|macrou|sardine|fasole|piure/, null],
  tomato_paste: ['pastă de tomate', 'tomato paste', 'g', null, 20, 'can', '#B92418', /\bpasta (?:de )?tomate\b|\bbulion\b/, /cuburi|legume|pui|vita|decojite|rosii/, null],
  coconut_milk: ['lapte de cocos', 'coconut milk', 'ml', null, 24, 'can', '#FFFFFF', /\blapte(?: \w+)? cocos\b|\bcrema de cocos\b/, /supa|bautura|orez|praf|corp|desert|baton|dus/, null],
  soy_sauce: ['sos de soia', 'soy sauce', 'ml', null, 45, 'liquid', '#4A2A1B', /\bsos (?:de )?soia\b|\bsoy sauce\b/, /teriyaki|dulce|wasabi|sushi kit/, null],
  corn: ['porumb dulce (conservă)', 'canned sweetcorn', 'g', null, 14, 'grain', '#F7CF3A', /\bporumb\b/, /faina|chips|floricele|popcorn|snack|malai|amidon|stiulet|expandat|pufuleti|cu porumb|boabe uscate|tortilla|mazare|sirop|mexic/, null],
  peas: ['mazăre', 'peas', 'g', null, 12, 'grain', '#6FAE3F', /\bmazare\b/, /morcov|snack|chips|galbena|uscata|crema|wasabi|supa|proteina|cu |mix|bauta/, null],
  olives: ['măsline', 'olives', 'g', 4, 30, 'olive', '#3A2A3E', /\bmasline\b/, /branza|ulei|pasta|crema|salata|cu masline|focaccia|crackers|pate|paine/, null],
  pesto: ['pesto', 'pesto', 'g', null, 45, 'blob', '#5D8E32', /\bpesto\b/, /paste cu|rosso|rosu|chips|pizza|snack|ravioli|tortel/, null],
  bors: ['borș', 'borș (sour bran broth)', 'ml', null, 4.5, 'liquid', '#E6D08B', /\bbors\b/, /legume|praf|cu |magic|condiment|plic|deshidratat/, null],
  phyllo: ['foi de plăcintă', 'phyllo sheets', 'g', null, 17, 'flat', '#F6E6BF', /\bfoi\b.*placinta|foi subtiri/, /varza|branza|mere|gata/, null],
  puff_pastry: ['aluat foietaj', 'puff pastry', 'g', null, 17, 'flat', '#F1D9A2', /\b(?:aluat|foietaj|foitaj)\b/, /fraged|pizza|cu |mini|croissant|paine|pateu|umplut|frantuzesc|tarta|aperitiv|placinta/, null],
  walnuts: ['miez de nucă', 'walnuts', 'g', null, 55, 'grain', '#A9743F', /\bmiez(?: de)? nuca\b|\bnuca miez\b/, /mix|cocos|baton|biscuit|crema/, null],
  jam: ['gem / dulceață', 'jam', 'g', null, 25, 'can', '#9C1F3C', /\bgem\b|\bdulceata\b/, /salata|biscuit|croissant|gogoas|cu (?:gem|dulceata)|umplut|briose|napolit|rulada|iaurt|ceapa|ardei/, null],
  pickles: ['castraveți murați', 'pickled cucumbers', 'g', null, 16, 'long', '#7E9A3C', /\bcastravet[ei]\b.*(?:murat|otet|saramura)|\bcornichon/, /salata|sos|chips|asortat|gogosar/, null],
  mayo: ['maioneză', 'mayonnaise', 'g', null, 24, 'blob', '#FBF1C9', /\bmaioneza\b/, /salata|usturoi|chips|picant|cu maioneza|trufe|sriracha|burger|ketchup/, null],
  yeast: ['drojdie', 'dried yeast', 'g', null, 110, 'powder', '#D8C08F', /\bdrojdie\b/, /fulgi|inactiva|bere|fara|supliment|pate|crackers/, null],
  honey: ['miere', 'honey', 'g', null, 38, 'liquid', '#E7A21C', /\bmiere\b/, /cu miere|sos|baton|cereale|crema|biscuit|bere|mustar|alune|arahide|corn/, null],
  olive_oil: ['ulei de măsline', 'olive oil', 'ml', null, 55, 'liquid', '#A9A52E', /\bulei\b.*masline\b/, /turte|trufe|ton|spray|dressing|corp|sapun|amestec|ansoa|sardine|macrou|lamaie|busuioc|chilli/, null],
  // staples assumed to be in the cupboard
  oil: ['ulei', 'sunflower oil', 'ml', null, 9, 'liquid', '#F2CF4A', /\bulei\b.*(?:floarea|floarea-soarelui|soarelui)|\bulei\b$/, /sprot|macrou|diavena|ton|masline|sardine|spray|corp/, null],
  sugar: ['zahăr', 'sugar', 'g', null, 5, 'powder', '#FFFFFF', /\bzahar\b/, /baghete|scortisoara|cane|vanil|pudra|brun|cubic|fara|cu zahar|trestie|cocos|plic|presarat/, null],
  vinegar: ['oțet', 'vinegar', 'ml', null, 5, 'liquid', '#EFE6C4', /\botet\b/, /balsamic|curat|orez|castravet|ardei|mere bio|in otet|gogosar/, null],
};
const SPICES = {
  salt: ['sare', 'salt', '#FFFFFF'], pepper: ['piper', 'black pepper', '#3B3532'], paprika: ['boia', 'paprika', '#C8361E'],
  cumin: ['chimion', 'cumin', '#A8763E'], curry: ['curry', 'curry powder', '#E0A021'], oregano: ['oregano', 'oregano', '#6B7F3E'],
  thyme: ['cimbru', 'thyme', '#718A4C'], bay: ['foi de dafin', 'bay leaves', '#66804A'], chili: ['chili', 'chilli flakes', '#C5281C'],
  cinnamon: ['scorțișoară', 'cinnamon', '#9B5A2E'], turmeric: ['turmeric', 'turmeric', '#E3A008'], mustard: ['muștar', 'mustard', '#D9A514'],
};

export const INGREDIENTS = {};
for (const [id, [ro, en, unit, piece, fallback, sprite, color]] of Object.entries(T))
  INGREDIENTS[id] = { id, ro, en, unit, piece, fallback, sprite, color, staple: ['oil', 'sugar', 'vinegar', 'flour', 'olive_oil'].includes(id) };
for (const [id, [ro, en, color]] of Object.entries(SPICES))
  INGREDIENTS[id] = { id, ro, en, unit: 'g', piece: null, fallback: 120, sprite: 'powder', color, staple: true };

/** Which ingredient (if any) a shelf product can stand in for. */
export function matches(id, o, n = norm(o.name)) {
  const [, , , , , , , yes, no, section] = T[id] || [];
  if (!yes) return false;
  if (!yes.test(n) || (no && no.test(n))) return false;
  if (section && o.chain === 'auchan' && !section.test(norm(o.detail))) return false;
  return true;
}

/** Need `qty` of the ingredient from this product: how many packs and what it costs at the till. */
export function amountInPack(ing, pack) {
  if (!pack) return ing.unit === 'buc' ? 1 : null;
  if (ing.unit === 'buc') return pack.unit === 'buc' ? pack.qty : ing.piece ? pack.qty / ing.piece : null;
  if (pack.unit === 'buc') return ing.piece ? pack.qty * ing.piece : null;
  return pack.qty; // g and ml are treated as equal, which is close enough for cooking
}

export function buildCatalogue(offers) {
  const cat = {}, names = offers.map(o => norm(o.name)); // once per offer, not once per ingredient
  for (const id of Object.keys(T)) {
    const ing = INGREDIENTS[id], rows = [];
    for (const [i, o] of offers.entries()) {
      if (!matches(id, o, names[i])) continue;
      const amount = amountInPack(ing, o.pack);
      if (!amount) continue;
      const per = o.price / amount * (ing.unit === 'buc' ? 1 : 1000);
      // A unit price wildly off the usual one means the pack size was misread: leave it out.
      if (per < ing.fallback * 0.22 || per > ing.fallback * 6) continue;
      rows.push({ ...o, amount, per: Math.round(per * 100) / 100, deal: !!(o.discount || (o.from && o.to)) });
    }
    // Deals first come all, regular prices only the cheapest handful per chain.
    const out = [];
    for (const chain of new Set(rows.map(r => r.chain))) {
      const l = rows.filter(r => r.chain === chain);
      const small = [...l].sort((a, b) => a.price - b.price).slice(0, 4);
      const cheap = [...l].sort((a, b) => a.per - b.per).slice(0, 5);
      out.push(...new Set([...l.filter(r => r.deal).sort((a, b) => a.per - b.per).slice(0, 8), ...small, ...cheap]));
    }
    cat[id] = out;
  }
  return cat;
}
