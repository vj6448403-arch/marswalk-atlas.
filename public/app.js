const $ = id => document.getElementById(id), api = (u, o) => fetch(u, o).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const TREK = 'https://trek.nasa.gov/tiles/Mars/EQ/';
const mk = (name, nz) => L.tileLayer(`${TREK}${name}/1.0.0/default/default028mm/{z}/{y}/{x}.jpg`, { maxNativeZoom: nz, maxZoom: 11, attribution: 'NASA/JPL Mars Trek' });
const mola = mk('Mars_MGS_MOLA_ClrShade_merge_global_463m', 6), viking = mk('Viking_MDIM21_ClrMosaic_global_232m', 7);
const map = L.map('map', { crs: L.CRS.EPSG4326, minZoom: 0, maxZoom: 11, layers: [mola], worldCopyJump: true }).setView([18.44, 77.45], 8);
const siteLayer = L.layerGroup().addTo(map), routeLayer = L.layerGroup().addTo(map), traverse = L.layerGroup();
L.control.layers({ 'MOLA elevation (colour relief)': mola, 'Viking colour mosaic': viking }, { 'Perseverance traverse (NASA)': traverse, 'Science targets and hazards': siteLayer }, { collapsed: false }).addTo(map);
let sites = [], site, pts = [], timer, clockTimer;
const fmt = (l, v, c = '') => `<div class="row"><span>${l}</span><span class="v ${c}">${v}</span></div>`;
const EARTH_FIX = 6371 / 3389.5;   // Leaflet's circle radius assumes Earth; rescale so km are Mars km

function loadSite(s) {
  site = s; pts = []; map.setView(s.pos, s.zoom); siteLayer.clearLayers(); routeLayer.clearLayers();
  L.marker(s.pos).addTo(siteLayer).bindTooltip(`Base: ${s.name}`);
  (s.targets || []).forEach(t => L.circleMarker(t.pos, { radius: 7, color: '#2a1a14', weight: 1.5, fillColor: '#ffd23f', fillOpacity: 1 }).addTo(siteLayer).bindTooltip(`${t.name}: ${t.note}`));
  (s.hazards || []).forEach(h => L.circle(h.pos, { radius: h.rKm * 1000 * EARTH_FIX, color: '#ff6b5c', dashArray: '5 4', weight: 1.5, fillOpacity: .2 }).addTo(siteLayer).bindTooltip(`${h.name}: ${h.note}`));
  $('siteWhy').textContent = `${s.mission}. ${s.why}` + ((s.targets || []).length ? '' : ' Targets and hazards are mapped for Jezero only in this prototype.');
  pts = [s.pos]; draw(); analyse(); clock(); photos();
}
function draw() {
  routeLayer.clearLayers();
  if (pts.length > 1) L.polyline(pts, { color: '#fff', weight: 6 }).addTo(routeLayer), L.polyline(pts, { color: '#1b6ef3', weight: 3 }).addTo(routeLayer);
  pts.slice(1).forEach((p, i) => L.circleMarker(p, { radius: 5, color: '#fff', weight: 2, fillColor: '#1b6ef3', fillOpacity: 1 }).addTo(routeLayer).bindTooltip('Waypoint ' + (i + 1)));
}
function analyse() {
  clearTimeout(timer); timer = setTimeout(async () => {
    try {
      const a = await api('/api/route/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ points: pts, siteId: site.id, startLtst: +$('start').value, speedKmh: +$('speed').value, evaLimitH: +$('limit').value }) });
      const hc = a.evaHours <= +$('limit').value * .75 ? 'ok' : a.evaHours <= +$('limit').value ? 'warn' : 'bad', sc = a.sunsetMarginH == null ? '' : a.sunsetMarginH >= 1 ? 'ok' : a.sunsetMarginH >= 0 ? 'warn' : 'bad';
      $('stats').innerHTML = fmt('Route length', a.distanceKm + ' km') + fmt('Walk-back from end', a.walkBackKm + ' km') + fmt('Science stops', `${a.scienceStops.length} of ${(site.targets || []).length}`) +
        fmt('Total EVA time', a.evaHours + ' h', hc) + fmt('Back at base (local solar)', a.returnLtst) + fmt('Margin before sunset', a.sunsetMarginH == null ? 'n/a' : a.sunsetMarginH + ' h', sc) + fmt('Radiation dose', a.doseMSv + ' mSv');
      $('verdict').className = 'verdict ' + (a.status === 'empty' ? '' : a.status);
      $('verdict').textContent = a.status === 'empty' ? 'Click the map to add waypoints, or load the suggested route.' : a.verdict;
      $('msg').textContent = '';
    } catch (e) { $('msg').textContent = 'Route check failed: ' + e.message; }
  }, 120);
}
async function clock() {
  clearTimeout(clockTimer);
  try {
    const c = await api(`/api/clock?lat=${site.pos[0]}&lon=${site.pos[1]}`);
    $('clockSite').textContent = site.name.split(':')[0];
    $('clock').innerHTML = fmt('Local solar time', c.ltstText) + fmt('Sunrise / sunset', `${c.sunriseText} / ${c.sunsetText}`) + fmt('Season (Ls ' + c.ls + '°)', c.season) +
      fmt('Dust storm season', c.dustSeason ? 'Yes: watch dust opacity' : 'No', c.dustSeason ? 'warn' : 'ok') + fmt('Mars Sol Date', c.msd);
  } catch (e) { $('clock').textContent = 'Clock unavailable'; }
  clockTimer = setTimeout(clock, 15000);
}
async function photos() {
  const src = $('imgsrc').value; $('photos').textContent = 'Loading…'; $('photoNote').textContent = '';
  try {
    if (src === 'site') { const d = await api('/api/images?q=' + encodeURIComponent(site.name.split(':')[0] + ' Mars')); render(d.items.map(i => ({ img: i.img, cap: i.title })), d); }
    else { const d = await api('/api/photos?rover=' + src); render(d.photos.map(p => ({ img: p.img, cap: `Sol ${p.sol}, ${p.camera}` })), d); }
  } catch (e) { $('photos').textContent = 'Imagery unavailable'; }
  function render(list, d) {
    $('photos').innerHTML = list.length ? list.slice(0, 6).map(x => `<figure><img loading="lazy" src="${x.img}" alt=""><figcaption>${String(x.cap).replace(/</g, '&lt;').slice(0, 60)}</figcaption></figure>`).join('') : 'No images right now.';
    $('photoNote').textContent = d.error ? 'NASA API unreachable: ' + d.error : 'Source: ' + d.source;
  }
}
map.on('click', e => { pts.push([e.latlng.lat, e.latlng.lng]); draw(); analyse(); });
$('undo').onclick = () => { if (pts.length > 1) pts.pop(); draw(); analyse(); };
$('clr').onclick = () => { pts = [site.pos]; draw(); analyse(); };
$('demo').onclick = () => { const t = site.targets || []; if (!t.length) { $('msg').textContent = 'Suggested route is available for Jezero.'; return; } pts = [site.pos, t[2].pos, t[0].pos, site.pos]; draw(); analyse(); };
['start', 'speed', 'limit'].forEach(i => $(i).onchange = analyse);
$('imgsrc').onchange = photos;
$('site').onchange = () => loadSite(sites.find(s => s.id === $('site').value));
traverse.on('add', async () => { if (traverse.getLayers().length) return; try { const g = await api('/api/traverse'); if (g.features && g.features.length) traverse.addLayer(L.geoJSON(g, { style: { color: '#ffd23f', weight: 3 } })); else $('msg').textContent = 'Traverse data unavailable' + (g.error ? ': ' + g.error : ''); } catch (e) { $('msg').textContent = 'Traverse data unavailable'; } });
(async () => { try { sites = await api('/api/sites'); $('site').innerHTML = sites.map(s => `<option value="${s.id}">${s.name}</option>`).join(''); loadSite(sites[0]); } catch (e) { $('msg').textContent = 'Failed to load sites: ' + e.message; } })();
