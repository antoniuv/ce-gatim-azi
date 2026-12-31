import { CHAINS, suggest, rank, plan, nearestStores, addDays, holidayKey } from './engine.js';
import { scene, icon } from './scenes.js';
import { TEXT } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lei = n => n.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const web = u => /^https:\/\//.test(u || '') ? esc(u) : '';

const CITIES = { 'București': [44.4268, 26.1025], 'Cluj-Napoca': [46.7712, 23.6236], 'Timișoara': [45.7489, 21.2087], 'Iași': [47.1585, 27.6014], 'Constanța': [44.1767, 28.6518], 'Brașov': [45.6480, 25.6062], 'Craiova': [44.3190, 23.7965], 'Galați': [45.4353, 28.0080], 'Ploiești': [44.9414, 26.0225], 'Oradea': [47.0597, 21.9189], 'Sibiu': [45.7936, 24.1435], 'Arad': [46.1770, 21.3190], 'Pitești': [44.8565, 24.8692], 'Bacău': [46.5712, 26.9096], 'Suceava': [47.6514, 26.2556], 'Târgu Mureș': [46.5425, 24.5575], 'Baia Mare': [47.6573, 23.5680], 'Buzău': [45.1500, 26.8200] };

// ---------- state, remembered between visits ----------
const KEY = 'ce-gatim-azi';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const S = {
  mood: 'cheap', when: 'today', people: 4, cuisine: 'any', stops: 2, radius: 5, place: 'București', pin: null,
  chains: Object.keys(CHAINS).filter(c => !CHAINS[c].manual), cards: true, diet: 'any', maxTime: 0,
  liked: [], hidden: [], pantry: null, custom: [], lang: navigator.language?.toLowerCase().startsWith('ro') ? 'ro' : 'en', ...saved,
};

// ---------- language ----------
let T = TEXT[S.lang] || TEXT.en;
const ro = () => S.lang === 'ro';
const ingName = i => ro() ? i.ro : i.en;
const cuisineName = c => D.cuisines[S.lang][c];
const rt = r => ro() ? r.ro : { title: r.en, blurb: r.blurb, tools: r.tools, steps: r.steps.map(s => s.text) };
// OpenStreetMap writes opening days as Mo, Tu, We…
const DAYS = { Mo: 'Lu', Tu: 'Ma', We: 'Mi', Th: 'Jo', Fr: 'Vi', Sa: 'Sâ', Su: 'Du', PH: 'sărbători', off: 'închis' };
const hours = h => ro() ? h.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off)\b/g, d => DAYS[d]) : h;
const dec = (n, d = 1) => n.toLocaleString(T.locale, { minimumFractionDigits: d, maximumFractionDigits: d });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } };

let D = null, STORES = [], plans = [], open = null, exact = null, optStops = null, step = 0, player = null, timer = null, done = new Set();
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest' }).format(new Date());
const dayName = (d, long) => d === today() ? T.today : d === addDays(today(), 1) ? T.tomorrow : new Date(d + 'T12:00:00Z').toLocaleDateString(T.locale, { weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', timeZone: 'UTC' });
const origin = () => { const [lat, lon] = S.pin || CITIES[S.place] || CITIES['București']; return { lat, lon }; };

function days() {
  const t = today();
  if (S.when === 'today') return [t];
  if (S.when === 'soon') return Array.from({ length: 6 }, (_, i) => addDays(t, i)).filter(d => !['01-01', '12-25', 'easter'].includes(holidayKey(d)));
  return [S.when < t ? t : S.when];
}

function context(over = {}) {
  const catalogue = { ...D.catalogue };
  for (const c of S.custom) catalogue[c.ing] = [...(catalogue[c.ing] || []), { ...c, name: D.ingredients[c.ing].ro, pack: { qty: c.amount }, deal: true, custom: true, from: null }];
  return {
    ingredients: D.ingredients, catalogue, pantry: new Set(S.pantry), cards: S.cards, people: S.people, maxStops: S.stops,
    origin: origin(), near: nearestStores(origin(), STORES, S.radius, new Set(S.chains)), days: days(), ...over,
  };
}
// "De post" in the sentence means the cheapest among fasting dishes.
const prefs = (over = {}) => ({ mood: S.mood === 'fasting' ? 'cheap' : S.mood, cuisine: S.cuisine, diet: S.mood === 'fasting' ? 'fasting' : S.diet, maxTime: S.maxTime, liked: new Set(S.liked), hidden: new Set(S.hidden), ...over });

// ---------- small pieces ----------
const opts = o => Object.entries(o).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
const tag = (n, label, big) => { const [a, b] = n.toFixed(2).split('.'); return `<span class="tag${big ? ' big' : ''}"><b>${a}</b><span>${b}<em>${label}</em></span></span>`; };
const art = (r, kind = 'serve') => { const s = r.steps.filter(x => x.scene === kind).at(-1) || r.steps.at(-1); return scene(kind, s.use.map(i => D.ingredients[i]), esc(rt(r).title)); };
const shopDots = p => `<span class="dots">${p.stops.map(s => `<span class="dot" style="--c:${CHAINS[s.store.chain].color}">${CHAINS[s.store.chain].name}</span>`).join('')}</span>`;
const mins = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 : ''}`;
const amount = (ing, q) => ing.unit === 'buc' ? `${Math.ceil(q)}` : q >= 1000 ? `${(q / 1000).toLocaleString(T.locale, { maximumFractionDigits: 2 })} ${ing.unit === 'g' ? 'kg' : 'l'}` : `${Math.round(q)} ${ing.unit}`;

function why(p) {
  const deals = p.stops.flatMap(s => s.items).filter(i => i.deal && i.product).sort((a, b) => (b.product.discount || 0) - (a.product.discount || 0));
  const top = deals[0], bits = [];
  if (top) bits.push(`<b>${esc(ingName(D.ingredients[top.id]))}${top.product.discount ? ` −${top.product.discount}%` : T.onOffer}</b> ${T.at(CHAINS[top.product.chain].name)}`);
  if (deals.length > 1) bits.push(T.dealCount(deals.length));
  if (S.when === 'soon' && p.day !== today()) bits.push(T.buyOn(dayName(p.day, true)));
  return bits.join(', ') || T.noDeals;
}

// ---------- list of suggestions ----------
function compute() { plans = suggest(D.recipes, context(), prefs()); }

function renderList() {
  document.body.classList.remove('recipe-open');
  const near = context().near;
  if (!Object.keys(near).length) {
    $('#list').innerHTML = `<div class="empty"><h2>${T.noShops}</h2><p>${T.noShopsText(S.radius)}</p></div>`;
    return drawMap();
  }
  if (!plans.length) {
    $('#list').innerHTML = `<div class="empty"><h2>${T.noMatch}</h2><p>${T.noMatchText}</p></div>`;
    return drawMap();
  }
  const [first, ...rest] = plans, second = ['cheap', 'fasting'].includes(S.mood) ? 'interesting' : 'cheap';
  const other = rank(plans, second, new Set(S.liked)).find(p => p.recipe.id !== first.recipe.id);
  const byCuisine = {};
  for (const p of S.cuisine === 'any' ? rank(plans, 'cheap', new Set(S.liked)) : suggest(D.recipes, context(), prefs({ cuisine: 'any', mood: 'cheap' }))) (byCuisine[p.recipe.cuisine] ||= p);
  const heads = T.heads;
  const pick = (p, title) => `<div class="sub"><h2>${title}</h2></div>
    <button class="pick" data-open="${p.recipe.id}"><span class="art">${art(p.recipe, p.recipe.steps.filter(s => s.use.length > 1 && s.scene !== 'serve').sort((a, b) => b.min - a.min)[0]?.scene)}</span>
    <span class="txt"><h2>${esc(p.recipe.name)}</h2><span class="meta">${esc(rt(p.recipe).title)}. ${cuisineName(p.recipe.cuisine)}, ${mins(p.recipe.time)}${kcal(p.recipe)}</span><span>${esc(rt(p.recipe).blurb)}</span>${tag(p.perPerson, T.each)}<span class="why">${why(p)}</span>${shopDots(p)}</span></button>`;
  $('#list').innerHTML = `
    ${pick(first, heads[S.mood])}
    ${other ? pick(other, heads[second]) : ''}
    <div class="sub"><h2>${T.byCuisine}</h2><span class="note">${T.cheapestEach}</span></div>
    <div class="cuisines">${Object.entries(byCuisine).sort((a, b) => a[1].perPerson - b[1].perPerson).map(([c, p]) => `<button data-cuisine="${c}"><b>${cuisineName(c)}</b><small>${T.from(lei(p.perPerson), esc(p.recipe.name))}</small></button>`).join('')}</div>
    <div class="sub"><h2>${T.more}</h2><span class="note">${T.count(plans.length)}</span></div>
    <div class="cards">${rest.filter(p => p.recipe.id !== other?.recipe.id).map(p => `
      <button class="card" data-open="${p.recipe.id}" data-hover="${p.recipe.id}"><span class="art">${art(p.recipe)}</span><span class="txt"><h3>${esc(p.recipe.name)}</h3>
      <span class="meta">${esc(rt(p.recipe).title)}, ${mins(p.recipe.time)}${kcal(p.recipe)}</span><span class="why">${why(p)}</span><span class="foot">${tag(p.perPerson, T.each)}${shopDots(p)}</span></span></button>`).join('')}</div>`;
  drawMap();
}

// ---------- nutritional values ----------
const kcal = r => r.nutrition ? `, ${r.nutrition.total[0]} kcal` : ''; // an older copy of the data may not have them yet
const DAY = [2000, 50, 260, 70, 25]; // EU reference intakes, and EFSA's 25 g of fibre
function nutritionPanel(r) {
  if (!r.nutrition) return '';
  const N = T.nutrition, { total, parts } = r.nutrition, unit = i => i ? 'g' : 'kcal', whole = n => Math.round(n).toLocaleString(T.locale);
  const cell = (n, i) => `<td>${n && n < .5 ? '&lt;1' : whole(n)}${i ? ' g' : ''}</td>`;
  return `<section class="panel" id="nutrition"><h2>${N.title}, ${N.each}</h2>
    <dl class="facts">${total.map((n, i) => { const share = Math.round(n / DAY[i] * 100); return `<div><dt>${N.names[i]}</dt><dd><b>${whole(n)}</b> ${unit(i)}<small>${share}% ${N.day}</small></dd><i style="--w:${Math.min(share, 100)}%"></i></div>`; }).join('')}</dl>
    <details><summary>${N.by}</summary><table><thead><tr><th scope="col">${N.ingredient}</th>${N.short.slice(0, 4).map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead>
      <tbody>${[...parts].sort((a, b) => b[1][0] - a[1][0]).map(([id, v]) => `<tr><th scope="row">${esc(ingName(D.ingredients[id]))}</th>${v.slice(0, 4).map(cell).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">${N.total}</th>${total.slice(0, 4).map(cell).join('')}</tr></tfoot></table></details>
    <p class="note">${N.note}</p></section>`;
}

// ---------- one recipe ----------
function bestPlan(r, over) {
  const ctx = context(over); let best = null;
  for (const day of ctx.days) { const p = plan(r, { ...ctx, day }); if (p && (!best || p.score < best.score - 0.5)) best = p; }
  return best;
}
let current = null;

function renderRecipe() {
  const r = D.recipes.find(x => x.id === open);
  if (!r) { location.hash = ''; return; }
  document.body.classList.add('recipe-open');
  const near = context().near, chains = Object.keys(near);
  const p = current = exact?.length ? bestPlan(r, { exact }) : bestPlan(r, { maxStops: optStops || S.stops });
  if (!p) { $('#list').innerHTML = `<button class="back" data-back>${T.back}</button><div class="empty"><h2>${T.noShops}</h2><p>${T.noShopsRecipe}</p></div>`; return drawMap(); }
  const f = S.people / r.serves;
  const options = [1, 2, 3].map(n => ({ n, p: bestPlan(r, { maxStops: n }) })).filter((o, i, a) => o.p && (i === 0 || o.p.stops.length === o.n) && !a.slice(0, i).some(x => x.p?.stops.length === o.p.stops.length));
  const anyCard = p.stops.some(s => s.items.some(i => i.product?.card)), hol = T.holidays[holidayKey(p.day)];
  $('#list').innerHTML = `<article class="recipe">
    <button class="back" data-back>${T.back}</button>
    <header><div><h1>${esc(r.name)}</h1><p>${esc(rt(r).title)}. ${esc(rt(r).blurb)}</p><p class="meta">${cuisineName(r.cuisine)}, ${mins(r.time)}, ${T.level[r.level]}${r.nutrition ? `, ${T.nutrition.kcal(r.nutrition.total[0])} ${T.nutrition.each}` : ''}</p></div>${tag(p.perPerson, T.each, true)}</header>

    <section class="panel"><h2>${T.shopping(dayName(p.day, true))}</h2>
      ${hol ? `<p class="warn">${T.holiday(dayName(p.day, true), hol)}</p>` : ''}
      <div class="options" role="group" aria-label="${T.aria.howMany}">
        ${options.map(o => `<button class="opt" data-stops="${o.n}" aria-pressed="${!exact && p.stops.length === o.p.stops.length}"><b>${lei(o.p.total)} lei</b><small>${o.p.stops.map(s => CHAINS[s.store.chain].name).join(' + ')}, ${dec(o.p.km)} km</small></button>`).join('')}
      </div>
      <div class="chips" role="group" aria-label="${T.aria.choose}">${chains.map(c => `<button class="chip" style="--c:${CHAINS[c].color}" data-exact="${c}" aria-pressed="${p.stops.some(s => s.store.chain === c)}"><i></i>${CHAINS[c].name}</button>`).join('')}</div>
      ${p.stops.map((s, i) => { const ch = CHAINS[s.store.chain]; return `<div class="stop" style="--c:${ch.color}"><header><span class="n">${i + 1}</span><div><h3>${esc(s.store.brand)}</h3><span class="note">${esc(s.store.addr) || T.noAddr}${s.store.hours ? `. ${esc(hours(s.store.hours))}` : ''}</span></div><strong>${lei(s.items.reduce((a, x) => a + x.cost, 0))} lei</strong></header>
        ${s.items.length ? s.items.map(x => itemRow(r, x)).join('') : `<p class="note">${T.nothingHere}</p>`}</div>`; }).join('')}
      ${p.home.length ? `<div class="stop"><h3>${T.home}</h3><div class="home">${p.home.map(i => `<span>${icon(D.ingredients[i])}${esc(ingName(D.ingredients[i]))}, ${amount(D.ingredients[i], r.ing.find(x => x.id === i).qty * f)}</span>`).join('')}</div></div>` : ''}
      <p class="note" style="margin-top:16px">${T.pay(lei(p.total), lei(p.used))}${p.saved ? T.save(lei(p.saved)) : ''}${p.estimated ? T.est(lei(p.estimated)) : ''}${anyCard ? T.cardNote : ''}</p>
    </section>

    <section class="panel" id="cook"><h2>${T.cook}</h2><p class="tools"><b>${T.use}</b> ${rt(r).tools.map(esc).join(', ')}</p><div id="cooking"></div></section>
    ${nutritionPanel(r)}</article>`;
  renderStep(r);
  drawMap();
}

function itemRow(r, x) {
  const ing = D.ingredients[x.id], o = x.product, key = `${r.id}:${x.id}`;
  const until = o?.to && x.deal ? T.until(dayName(o.to)) : '';
  const detail = o ? `${esc(o.name)}${x.packs > 1 ? ` × ${x.packs}` : ''}${x.packs === null ? T.about(amount(ing, x.amount)) : ''}${until}${o.card ? T.card : ''}${o.custom ? T.yours : ''}` : T.regular;
  const old = o?.oldPrice && x.deal && o.oldPrice > x.price ? x.cost * o.oldPrice / x.price : 0;
  return `<label class="item"><input type="checkbox" data-done="${key}" ${done.has(key) ? 'checked' : ''}><span class="pic">${o && web(o.image) ? `<img src="${web(o.image)}" alt="" data-ing="${x.id}" referrerpolicy="no-referrer">` : icon(ing)}</span>
    <span><b>${esc(ing.ro)}</b> <span class="note">${ro() || ing.en === ing.ro ? '' : esc(ing.en) + ', '}${amount(ing, x.need)}</span><small>${detail}</small></span>
    <span class="p">${old ? `<s>${lei(old)}</s>` : ''}${x.est ? '≈ ' : ''}${lei(x.cost)}${o?.discount && x.deal ? ` <span class="off">−${o.discount}%</span>` : ''}</span></label>`;
}

function renderStep(r = D.recipes.find(x => x.id === open)) {
  const s = r.steps[step], f = S.people / r.serves, box = $('#cooking');
  if (!box) return;
  box.innerHTML = `<div class="stage">${scene(s.scene, s.use.map(i => D.ingredients[i]), T.animation[s.scene])}</div>
    <div class="now"><p>${esc(rt(r).steps[step])}</p>
    <div class="uses">${s.use.map(i => `<span>${icon(D.ingredients[i])}${esc(ingName(D.ingredients[i]))}, ${amount(D.ingredients[i], r.ing.find(x => x.id === i).qty * f)}</span>`).join('')}</div>
    <div class="ctrl"><button class="btn quiet" data-step="${step - 1}" ${step ? '' : 'disabled'}>${T.prev}</button><button class="btn" data-step="${step + 1}" ${step < r.steps.length - 1 ? '' : 'disabled'}>${T.next}</button>
    <button class="btn quiet" data-play>${player ? T.stop : T.play}</button>${s.min ? `<button class="btn quiet" data-timer="${s.min}">${T.timer(mins(s.min))}</button>` : ''}<span class="timer" id="timer" role="timer"></span></div></div>
    <ol class="steps">${r.steps.map((x, i) => `<li><button data-step="${i}" ${i === step ? 'aria-current="step"' : ''}><b>${i + 1}</b><span>${esc(rt(r).steps[i])}</span><span class="note">${x.min ? mins(x.min) : ''}</span></button></li>`).join('')}</ol>`;
  showTimer();
}
function stopPlayer() { clearInterval(player); player = null; }
function showTimer() {
  if (!timer) return; // keeps counting, and beeps, on every page
  const left = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
  const el = $('#timer') || (left ? null : $('#fresh'));
  if (el) el.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : T.timeUp;
  if (!left) { clearInterval(timer.id); timer = null; try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g).connect(a.destination); g.gain.value = .15; o.frequency.value = 880; o.start(); o.stop(a.currentTime + .6); } catch { /* no sound is fine */ } }
}

// ---------- map ----------
let map = null, layer = null, roadKey = null;
function initMap() {
  if (!window.L) { $('#map').innerHTML = `<p style="padding:20px">${T.noMap}</p>`; return; }
  map = L.map('map', { scrollWheelZoom: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  layer = L.layerGroup().addTo(map);
}
const pin = (html, color, cls = '') => L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="pin ${cls}" style="--c:${color}">${html}</div>` });
const gmaps = (s, o) => `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lon}&destination=${s.lat},${s.lon}`;

function drawMap(focus) {
  const o = origin(), bar = $('#mapbar'), p = focus || (open ? current : null);
  if (map) {
    layer.clearLayers();
    L.marker([o.lat, o.lon], { icon: pin(T.start, '#1b2447', 'me'), draggable: true, zIndexOffset: 500, title: T.drag }).addTo(layer)
      .on('dragend', e => { const l = e.target.getLatLng(); S.pin = [+l.lat.toFixed(5), +l.lng.toFixed(5)]; S.place = 'pin'; fillPlaces(); update(); });
  }
  const pts = [[o.lat, o.lon]]; let popup = null;
  if (p) {
    p.stops.forEach((s, i) => {
      pts.push([s.store.lat, s.store.lon]);
      if (!map) return;
      const ch = CHAINS[s.store.chain];
      const m = L.marker([s.store.lat, s.store.lon], { icon: pin(`${i + 1}. ${ch.name}`, ch.color), zIndexOffset: 400 }).addTo(layer)
        .bindPopup(`<b>${esc(s.store.brand)}</b><br>${esc(s.store.addr)}<ul>${s.items.map(x => `<li>${esc(D.ingredients[x.id].ro)}, ${x.est ? '≈ ' : ''}${lei(x.cost)} lei</li>`).join('')}</ul><a href="${gmaps(s.store, i ? p.stops[i - 1].store : o)}" target="_blank" rel="noopener">${T.gmaps}</a>`, { maxHeight: 240 });
      if (!focus && i === 0 && innerWidth > 940) popup = m;
    });
    if (map) L.polyline([...pts, pts[0]], { color: '#2743A6', weight: 4, dashArray: '2 9', lineCap: 'round' }).addTo(layer);
    bar.innerHTML = `<b>${T.trip(dec(p.km))}</b><span>${p.stops.map((s, i) => `${i + 1}. ${CHAINS[s.store.chain].name}`).join(', ')}</span>${focus ? '' : `<button class="btn quiet" id="road">${T.road}</button>`}<span class="note">${focus ? '' : T.roadNote}</span>`;
  } else {
    const near = context().near;
    for (const s of Object.values(near)) {
      pts.push([s.lat, s.lon]);
      if (map) L.marker([s.lat, s.lon], { icon: pin(CHAINS[s.chain].name, CHAINS[s.chain].color) }).addTo(layer)
        .bindPopup(`<b>${esc(s.brand)}</b><br>${esc(s.addr)}<br>${T.away(dec(s.dist))}${s.hours ? `<br>${esc(hours(s.hours))}` : ''}<br><a href="${CHAINS[s.chain].site}" target="_blank" rel="noopener">${T.allOffers(CHAINS[s.chain].name)}</a>`);
    }
    bar.innerHTML = `<b>${T.near(Object.keys(near).length)}</b><span class="note">${T.nearNote}</span>`;
  }
  if (map && !focus) { const b = L.latLngBounds(pts); pts.length > 1 ? map.fitBounds(b, { padding: [60, 60], maxZoom: 15, animate: false }) : map.setView(pts[0], 13); popup?.openPopup(); }
}

async function road() {
  const p = current, o = origin(), btn = $('#road'); if (!p || !map) return;
  btn.disabled = true; btn.textContent = T.finding;
  try {
    const pts = [o, ...p.stops.map(s => s.store), o].map(x => `${x.lon},${x.lat}`).join(';');
    const j = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${pts}?overview=full&geometries=geojson`)).json();
    if (p !== current) return;
    const way = j.routes[0];
    layer.eachLayer(l => { if (l instanceof L.Polyline) layer.removeLayer(l); });
    L.geoJSON(way.geometry, { style: { color: '#2743A6', weight: 5 } }).addTo(layer);
    $('#mapbar').innerHTML = `<b>${T.byRoad(dec(way.distance / 1000))}</b><span>${T.drive(Math.max(1, Math.round(way.duration / 60)))}</span>`;
  } catch { btn.disabled = false; btn.textContent = T.roadFail; }
}

// ---------- controls ----------
const showChosen = () => document.querySelectorAll('.slot select').forEach(s => { s.previousSibling.textContent = s.selectedOptions[0]?.text; });
function fillPlaces() {
  $('#place').innerHTML = `<option value="me">${T.myPlace}</option>${S.pin ? `<option value="pin">${T.myPin}</option>` : ''}${Object.keys(CITIES).map(c => `<option>${c}</option>`).join('')}`;
  $('#place').value = S.pin && S.place === 'pin' ? 'pin' : S.place;
  showChosen();
}
function fillControls() {
  const t = today();
  if (!['today', 'soon'].includes(S.when) && S.when < t) S.when = 'today';
  document.documentElement.lang = S.lang;
  $('#sentence').innerHTML = T.sentence.replace(/\{(\w+)\}(,?)/g, (_, k, comma) => `<span class="slot"><span aria-hidden="true"></span><select id="${k}" aria-label="${T.aria[k]}"></select>${comma}</span>`);
  $('#mood').innerHTML = opts(T.mood); $('#stops').innerHTML = opts(T.stops);
  $('#radius').innerHTML = [2, 5, 10, 25].map(n => `<option value="${n}">${n} km</option>`).join('');
  $('#when').innerHTML = `<option value="today">${T.today}</option><option value="soon">${T.soon}</option>${[1, 2, 3, 4, 5, 6].map(n => { const d = addDays(t, n); return `<option value="${d}">${n === 1 ? T.tomorrow : T.onDay(dayName(d, true))}</option>`; }).join('')}`;
  $('#people').innerHTML = [1, 2, 3, 4, 5, 6, 8].map(n => `<option value="${n}">${T.people(n)}</option>`).join('');
  $('#cuisine').innerHTML = `<option value="any">${T.anyCuisine}</option>${Object.entries(D.cuisines[S.lang]).map(([k, v]) => `<option value="${k}">${T.cuisineOpt(v)}</option>`).join('')}`;
  renderShell();
  for (const k of ['mood', 'when', 'people', 'cuisine', 'stops', 'radius']) $('#' + k).value = S[k];
  fillPlaces(); renderChains(); renderPrefs(); renderFresh();
}
function renderShell() {
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
  $('#lang').setAttribute('aria-label', T.aria.lang); $('#chains').setAttribute('aria-label', T.aria.chains); $('#map').setAttribute('aria-label', T.aria.map);
  if (!$('#refresh').disabled) $('#refresh').textContent = T.update;
  $('#prefsBtn').textContent = T.prefsBtn;
}
function renderChains() {
  const n = {}, live = new Map(Object.values(D.catalogue).flat().filter(o => o.deal && !(o.to < today())).map(o => [o.id, o.chain]));
  for (const c of live.values()) n[c] = (n[c] || 0) + 1;
  for (const c of S.custom) n[c.chain] = (n[c.chain] || 0) + 1;
  $('#chains').innerHTML = Object.entries(CHAINS).map(([k, c]) => `<button class="chip" style="--c:${c.color}" data-chain="${k}" aria-pressed="${S.chains.includes(k)}"><i></i>${c.name}<small>${n[k] ? T.offers(n[k]) : c.manual ? T.byHand : D.status[k]?.ok ? (['auchan', 'carrefour'].includes(k) ? T.shelfOnly : T.nothing) : T.notRead}</small></button>`).join('');
}
function renderFresh() {
  const when = new Date(D.updated).toLocaleString(T.locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const bad = Object.entries(D.status).filter(([, s]) => !s.ok).map(([c]) => CHAINS[c].name);
  $('#fresh').textContent = `${T.read(when)}${bad.length ? T.bad(bad.join(T.and)) : ''}${D.refreshing ? T.now : ''}`;
}
function renderPrefs() {
  const ings = Object.values(D.ingredients).sort((a, b) => ingName(a).localeCompare(ingName(b), S.lang));
  const leaflet = c => `<a href="${CHAINS[c].site}" target="_blank" rel="noopener">${CHAINS[c].name}</a>`;
  $('#prefs').innerHTML = `
    <div><h3>${T.eat}</h3><label>${T.diet} <select data-set="diet">${opts(T.diets)}</select></label>
      <label>${T.time} <select data-set="maxTime">${opts(T.times)}</select></label>
      <label><input type="checkbox" data-set="cards" ${S.cards ? 'checked' : ''}> ${T.cards}</label></div>
    <div><h3>${T.cuisines}</h3>${Object.entries(D.cuisines[S.lang]).map(([k, v]) => `<div class="taste"><span>${v}</span><span><button class="mini" data-like="${k}" aria-pressed="${S.liked.includes(k)}">${T.love}</button><button class="mini no" data-hide="${k}" aria-pressed="${S.hidden.includes(k)}">${T.hide}</button></span></div>`).join('')}</div>
    <div><h3>${T.home}</h3><p>${T.pantryNote}</p><div class="pantry">${ings.map(i => `<button class="mini" data-pantry="${i.id}" aria-pressed="${S.pantry.includes(i.id)}">${esc(ingName(i))}</button>`).join('')}</div></div>
    <form id="addOffer"><h3>${T.add}</h3><p>${T.addNote(leaflet('mega'), leaflet('profi'))}</p>
      <div class="form2"><label>${T.fShop}<select name="chain">${Object.entries(CHAINS).sort((a, b) => !!b[1].manual - !!a[1].manual).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select></label>
      <label>${T.fUntil}<input type="date" name="to" value="${addDays(today(), 6)}" required></label>
      <label class="wide">${T.fIng}<select name="ing">${ings.filter(i => D.catalogue[i.id]).map(i => `<option value="${i.id}">${esc(ro() ? i.ro : `${i.en} (${i.ro})`)}, ${T.inUnit(i.unit === 'buc' ? T.pieces : i.unit)}</option>`).join('')}</select></label>
      <label>${T.fPrice}<input name="price" type="number" min="0.1" step="0.01" required></label><label>${T.fSize}<input name="amount" type="number" min="1" step="1" required></label>
      <button class="btn wide">${T.addBtn}</button></div>
      ${S.custom.map((c, i) => `<div class="saved"><span>${T.saved(CHAINS[c.chain].name, esc(ingName(D.ingredients[c.ing])), lei(c.price), dayName(c.to))}</span><button type="button" class="mini" data-drop="${i}">${T.remove}</button></div>`).join('')}</form>`;
  $('[data-set=diet]').value = S.diet; $('[data-set=maxTime]').value = S.maxTime;
}

function update() { save(); showChosen(); compute(); open ? renderRecipe() : renderList(); }
const toggle = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];

function route() {
  stopPlayer(); open = decodeURIComponent(location.hash.slice(1)) || null; exact = null; optStops = null; step = 0;
  open ? renderRecipe() : renderList();
  if (open && scrollY > $('.work').offsetTop) scrollTo({ top: $('.work').offsetTop - 8 });
}

document.addEventListener('change', e => {
  const t = e.target;
  if (['mood', 'when', 'cuisine'].includes(t.id)) { S[t.id] = t.value; if (open) location.hash = ''; update(); }
  else if (['people', 'stops', 'radius'].includes(t.id)) { S[t.id] = +t.value; optStops = null; exact = null; update(); }
  else if (t.id === 'place') {
    if (t.value !== 'me') { S.place = t.value; if (t.value !== 'pin') S.pin = null; fillPlaces(); return update(); }
    showChosen(); navigator.geolocation?.getCurrentPosition(
      p => { S.pin = [+p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5)]; S.place = 'pin'; fillPlaces(); update(); },
      () => { fillPlaces(); $('#fresh').textContent = T.noGeo; }, { timeout: 10000 });
  }
  else if (t.dataset.set) { S[t.dataset.set] = t.type === 'checkbox' ? t.checked : t.dataset.set === 'maxTime' ? +t.value : t.value; update(); }
  else if (t.dataset.done) t.checked ? done.add(t.dataset.done) : done.delete(t.dataset.done);
});

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lang) { S.lang = d.lang; T = TEXT[S.lang]; save(); if (!D) return renderShell(); fillControls(); open ? renderRecipe() : renderList(); }
  else if (d.open) location.hash = d.open;
  else if ('back' in d) location.hash = '';
  else if (d.cuisine) { S.cuisine = d.cuisine; $('#cuisine').value = d.cuisine; update(); }
  else if (d.chain) { S.chains = toggle(S.chains, d.chain); exact = null; renderChains(); update(); }
  else if (d.stops) { exact = null; optStops = +d.stops; renderRecipe(); }
  else if (d.exact) { const now = current.stops.map(s => s.store.chain), next = toggle(now, d.exact); if (next.length) { exact = next.slice(-4); renderRecipe(); } }
  else if (d.step !== undefined) { stopPlayer(); step = +d.step; renderStep(); }
  else if ('play' in d) {
    if (player) { stopPlayer(); return renderStep(); }
    const n = D.recipes.find(r => r.id === open).steps.length; step = step === n - 1 ? 0 : step;
    player = setInterval(() => { if (step >= n - 1) stopPlayer(); else step++; renderStep(); }, 6000); renderStep();
  }
  else if (d.timer) { if (timer) clearInterval(timer.id); timer = { end: Date.now() + d.timer * 60e3 }; timer.id = setInterval(showTimer, 500); showTimer(); }
  else if (d.like) { S.liked = toggle(S.liked, d.like); S.hidden = S.hidden.filter(x => x !== d.like); renderPrefs(); update(); }
  else if (d.hide) { S.hidden = toggle(S.hidden, d.hide); S.liked = S.liked.filter(x => x !== d.hide); renderPrefs(); update(); }
  else if (d.pantry) { S.pantry = toggle(S.pantry, d.pantry); b.setAttribute('aria-pressed', S.pantry.includes(d.pantry)); update(); }
  else if (d.drop) { S.custom.splice(+d.drop, 1); renderPrefs(); renderChains(); update(); }
  else if (b.id === 'prefsBtn') { const p = $('#prefs'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); }
  else if (b.id === 'road') road();
  else if (b.id === 'refresh') {
    b.disabled = true; b.textContent = D.static ? T.checking : T.updating;
    try {
      if (D.static) { if (!await newest()) { renderFresh(); $('#fresh').textContent += T.upToDate; } }
      else { const r = await fetch('api/refresh', { method: 'POST' }); if (!r.ok) throw 0; D = await r.json(); renderChains(); renderFresh(); update(); }
    }
    catch { $('#fresh').textContent = T.updateFail; }
    b.disabled = false; b.textContent = T.update;
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'addOffer') return; e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  S.custom.push({ id: 'me:' + Date.now(), chain: f.chain, ing: f.ing, price: +f.price, amount: +f.amount, to: f.to });
  if (!S.chains.includes(f.chain)) S.chains.push(f.chain);
  renderPrefs(); renderChains(); update();
});
// A product photo that will not load is replaced by the drawn ingredient.
document.addEventListener('error', e => { const i = e.target.dataset?.ing; if (i) e.target.outerHTML = icon(D.ingredients[i]); }, true);
let hover = null;
for (const [ev, on] of [['mouseover', 1], ['focusin', 1], ['mouseout', 0]]) $('#list').addEventListener(ev, e => {
  if (open) return; const id = on ? e.target.closest('[data-open]')?.dataset.open || null : e.relatedTarget?.closest?.('[data-open]')?.dataset.open || null;
  if (id === hover) return; hover = id; const p = plans.find(x => x.recipe.id === id); p ? drawMap(p) : drawMap();
});
addEventListener('hashchange', route);

// ---------- the published copy: the host reads the shops twice a day, the phone fetches the newest reading ----------
let checked = Date.now();
async function newest() {
  const r = await fetch('api/data.json', { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
  const d = await r.json(), newer = d.updated !== D.updated;
  checked = Date.now();
  if (newer) { D = d; renderChains(); renderFresh(); update(); }
  return newer;
}
function online() {
  navigator.serviceWorker?.register('sw.js').catch(() => {}); // without it the app works, only not offline
  // an installed app can stay open for days
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 3 * 3600e3) newest().catch(() => {}); });
}

// ---------- start ----------
(async () => {
  renderShell();
  $('#list').innerHTML = `<div class="empty"><h2>${T.loading}</h2><p>${T.loadingText}</p></div>`;
  try {
    const [a, b] = await Promise.all([fetch('api/data.json'), fetch('api/stores.json')]);
    if (!a.ok || !b.ok) throw new Error((await (a.ok ? b : a).json()).error);
    D = await a.json(); STORES = await b.json();
  } catch (e) { $('#list').innerHTML = `<div class="empty"><h2>${T.fail}</h2><p>${T.failText(esc(e.message))}</p></div>`; return; }
  S.pantry ||= Object.values(D.ingredients).filter(i => i.staple).map(i => i.id);
  S.custom = S.custom.filter(c => D.ingredients[c.ing] && c.to >= today());
  initMap(); fillControls(); compute(); route();
  if (D.refreshing) $('#refresh').click(); // joins the update already running, and shows its result
  if (D.static) online();
})();
