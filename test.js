const assert = require('assert'), M = require('./lib/mars'), { SITES } = require('./lib/sites');
// Curiosity landed 2012-08-06 05:17 UTC at Ls ~150.7
const c = M.marsClock(new Date('2012-08-06T05:17:57Z'), -4.59, 137.44); assert(Math.abs(c.ls - 150.7) < 1.5, 'Ls ' + c.ls);
// J2000 epoch Ls ~ 274
assert(Math.abs(M.marsClock(new Date('2000-01-01T12:00:00Z'), 0, 0).ls - 274.4) < 1.5);
// 1 deg of latitude on Mars ~ 59.2 km
assert(Math.abs(M.distKm([0, 0], [1, 0]) - 59.15) < .1);
const j = SITES[0], base = j.pos, a = M.analyse([base, j.targets[2].pos, base], j, { startLtst: 9, now: '2021-02-18T20:00:00Z' });
assert(a.distanceKm > 0 && a.scienceStops.length === 1 && a.status !== 'empty');
assert.strictEqual(M.analyse([base], j).status, 'empty');
console.log('all tests passed', c.ls);
