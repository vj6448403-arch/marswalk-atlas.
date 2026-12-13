// Mars time, season, daylight (Allison & McEwen 2000 / Mars24 algorithm) and surface geometry.
const R_MARS_KM = 3389.5, D2R = Math.PI/180, TAI_UTC = 37; // leap seconds, unchanged since 2017
const mod = (a, n) => ((a % n) + n) % n;
function jdTT(date) { return date.getTime()/86400000 + 2440587.5 + (TAI_UTC + 32.184)/86400; }
function marsClock(date, latDeg, lonEastDeg) {
  const jd = jdTT(date), dT = jd - 2451545.0;
  const msd = (jd - 2405522.0028779)/1.0274912517;
  const mtc = mod(msd, 1)*24;
  const M = mod(19.3871 + 0.52402073*dT, 360), aFMS = mod(270.3863 + 0.52403840*dT, 360);
  const A = [.0071,.0057,.0039,.0037,.0021,.0020,.0018], T = [2.2353,2.7543,1.1177,15.7866,2.1354,2.4694,32.8493], P = [49.409,168.173,191.837,21.736,15.704,95.528,49.095];
  let pbs = 0; for (let i = 0; i < 7; i++) pbs += A[i]*Math.cos((0.985626*dT/T[i] + P[i])*D2R);
  const m = M*D2R, nuM = (10.691 + 3.0e-7*dT)*Math.sin(m) + .623*Math.sin(2*m) + .050*Math.sin(3*m) + .005*Math.sin(4*m) + .0005*Math.sin(5*m) + pbs;
  const Ls = mod(aFMS + nuM, 360), ls = Ls*D2R;
  const eotDeg = 2.861*Math.sin(2*ls) - .071*Math.sin(4*ls) + .002*Math.sin(6*ls) - nuM;
  const lmst = mod(mtc - (-lonEastDeg)/15, 24), ltst = mod(lmst + eotDeg/15, 24);
  const dec = Math.asin(.42565*Math.sin(ls))/D2R + .25*Math.sin(ls);
  const x = -Math.tan(latDeg*D2R)*Math.tan(dec*D2R);
  let sunrise = null, sunset = null, polar = null;
  if (x >= 1) polar = 'night'; else if (x <= -1) polar = 'day';
  else { const H = Math.acos(x)/D2R/15; sunrise = 12 - H; sunset = 12 + H; }
  const my = Math.floor((msd - 94129 + 0) / 668.5921) ; // approximate Mars Year offset, display only
  const season = Ls < 90 ? 'Northern spring' : Ls < 180 ? 'Northern summer' : Ls < 270 ? 'Northern autumn' : 'Northern winter';
  return { msd: +msd.toFixed(3), ls: +Ls.toFixed(1), season, dustSeason: Ls >= 180 && Ls < 360,
    ltst, ltstText: hm(ltst), sunrise, sunset, sunriseText: sunrise == null ? polar : hm(sunrise), sunsetText: sunset == null ? polar : hm(sunset), declinationDeg: +dec.toFixed(1), utc: date.toISOString() };
}
function hm(h) { const t = mod(h, 24), hh = Math.floor(t), mm = Math.round((t - hh)*60); return String(mm === 60 ? hh+1 : hh).padStart(2, '0') + ':' + String(mm === 60 ? 0 : mm).padStart(2, '0'); }
function distKm(a, b) { // haversine on Mars, points are [lat, lon]
  const dLat = (b[0]-a[0])*D2R, dLon = (b[1]-a[1])*D2R;
  const h = Math.sin(dLat/2)**2 + Math.cos(a[0]*D2R)*Math.cos(b[0]*D2R)*Math.sin(dLon/2)**2;
  return 2*R_MARS_KM*Math.asin(Math.min(1, Math.sqrt(h)));
}
function offsetKm(base, eastKm, northKm) { const lat = base[0] + northKm/R_MARS_KM/D2R; return [lat, base[1] + eastKm/(R_MARS_KM*Math.cos(base[0]*D2R))/D2R]; }
const WALK_KMH = 2.5, STOP_MIN = 20, SURFACE_MSV_DAY = 0.67; // assumptions, see README
function analyse(points, site, opts = {}) {
  const speed = opts.speedKmh || WALK_KMH, limit = opts.evaLimitH || 8, start = opts.startLtst ?? 9;
  let dist = 0; const hazards = new Set();
  for (let i = 1; i < points.length; i++) {
    const L = distKm(points[i-1], points[i]); dist += L;
    const N = Math.max(1, Math.ceil(L/0.05));
    for (let s = 0; s <= N; s++) { const t = s/N, p = [points[i-1][0] + (points[i][0]-points[i-1][0])*t, points[i-1][1] + (points[i][1]-points[i-1][1])*t];
      (site.hazards || []).forEach(h => { if (distKm(p, h.pos) < h.rKm) hazards.add(h.name); }); }
  }
  const walkBack = distKm(points[points.length-1], points[0]);
  const stops = (site.targets || []).filter(t => points.some(p => distKm(p, t.pos) < 0.3));
  const hours = (dist + walkBack)/speed + stops.length*STOP_MIN/60;
  const clock = marsClock(new Date(opts.now || Date.now()), points[0][0], points[0][1]);
  const back = start + hours, margin = clock.sunset == null ? null : clock.sunset - back;
  let status = 'ok', verdict = 'Inside time, daylight and hazard limits.';
  if (points.length < 2) { status = 'empty'; verdict = 'Add at least one waypoint.'; }
  else if (hours > limit) { status = 'bad'; verdict = `Needs ${hours.toFixed(1)} h; the EVA limit is ${limit} h.`; }
  else if (margin !== null && margin < 0) { status = 'bad'; verdict = 'Crew would still be out after sunset.'; }
  else if (hazards.size) { status = 'warn'; verdict = 'Route crosses: ' + [...hazards].join(', ') + '.'; }
  else if (hours > limit*0.75 || (margin !== null && margin < 1)) { status = 'warn'; verdict = 'Feasible but with little margin.'; }
  const r = x => +x.toFixed(2);
  return { distanceKm: r(dist), walkBackKm: r(walkBack), evaHours: r(hours), returnLtst: hm(back), sunsetMarginH: margin === null ? null : r(margin),
    scienceStops: stops.map(s => s.name), hazardsCrossed: [...hazards], doseMSv: r(hours/24*SURFACE_MSV_DAY), status, verdict, clock };
}
module.exports = { marsClock, distKm, offsetKm, analyse, hm, R_MARS_KM };
