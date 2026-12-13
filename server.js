const express = require('express'), path = require('path');
const { SITES } = require('./lib/sites'), M = require('./lib/mars');
const app = express(), PORT = process.env.PORT || 3000, KEY = process.env.NASA_API_KEY || 'DEMO_KEY';
app.disable('x-powered-by');
app.use((_, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' }); next(); });
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key); if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await fn(); cache.set(key, { t: Date.now(), v }); return v;
}
const getJson = async (url, ms = 7000) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const num = v => (v === undefined || v === '' ? NaN : +v);

app.get('/api/health', (_, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.get('/api/sites', (_, res) => res.json(SITES));
app.get('/api/clock', (req, res) => {
  const lat = num(req.query.lat), lon = num(req.query.lon);
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return res.status(400).json({ error: 'lat (-90..90) and lon (-180..180 east) required' });
  res.json(M.marsClock(new Date(), lat, lon));
});
app.post('/api/route/analyze', (req, res) => {
  const { points, siteId, startLtst, speedKmh, evaLimitH } = req.body || {};
  const ok = Array.isArray(points) && points.length >= 1 && points.length <= 60 && points.every(p => Array.isArray(p) && p.length === 2 && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180);
  if (!ok) return res.status(400).json({ error: 'points must be 1-60 [lat, lon] pairs' });
  const site = SITES.find(s => s.id === siteId) || { targets: [], hazards: [] };
  const opt = { startLtst: Number.isFinite(+startLtst) ? +startLtst : 9, speedKmh: Math.min(6, Math.max(.5, +speedKmh || 2.5)), evaLimitH: Math.min(12, Math.max(1, +evaLimitH || 8)) };
  res.json(M.analyse(points, site, opt));
});
// NASA proxies (cached, with graceful fallback so the UI never breaks offline)
app.get('/api/photos', async (req, res) => {
  const rover = ['perseverance', 'curiosity'].includes(req.query.rover) ? req.query.rover : 'perseverance';
  try {
    const d = await cached('ph' + rover, 600000, async () => { const j = await getJson(`https://api.nasa.gov/mars-photos/api/v1/rovers/${rover}/latest_photos?api_key=${KEY}`);
      return { source: 'NASA Mars Rover Photos API', photos: (j.latest_photos || []).slice(0, 8).map(p => ({ img: p.img_src, camera: p.camera.full_name, sol: p.sol, earthDate: p.earth_date })) }; });
    res.json(d);
  } catch (e) { res.json({ source: 'unavailable', error: e.message, photos: [] }); }
});
app.get('/api/images', async (req, res) => {
  const q = String(req.query.q || 'mars').slice(0, 80);
  try {
    const d = await cached('im' + q, 3600000, async () => { const j = await getJson('https://images-api.nasa.gov/search?media_type=image&page_size=8&q=' + encodeURIComponent(q));
      return { source: 'NASA Image and Video Library', items: (j.collection.items || []).slice(0, 8).map(i => ({ title: i.data[0].title, img: i.links && i.links[0].href, nasaId: i.data[0].nasa_id })).filter(i => i.img) }; });
    res.json(d);
  } catch (e) { res.json({ source: 'unavailable', error: e.message, items: [] }); }
});
app.get('/api/traverse', async (_, res) => { // Perseverance actual path (NASA MMGIS GeoJSON)
  try { res.json(await cached('trv', 3600000, () => getJson('https://mars.nasa.gov/mmgis-maps/M20/Layers/json/M20_traverse.json', 10000))); }
  catch (e) { res.json({ type: 'FeatureCollection', features: [], error: e.message }); }
});
app.use('/api', (_, res) => res.status(404).json({ error: 'Not found' }));
if (require.main === module) app.listen(PORT, () => console.log(`MarsWalk Atlas running at http://localhost:${PORT}`));
module.exports = app;
