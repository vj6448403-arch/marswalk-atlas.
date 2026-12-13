// Landing/candidate sites. Coordinates: [lat N, lon E] planetocentric, approximate. Targets/hazards for Jezero are
// illustrative placements near the real delta; replace with mapped features (HiRISE/CRISM) for real planning.
const { offsetKm } = require('./mars');
const jb = [18.4447, 77.4508];
const jt = (e, n) => offsetKm(jb, e, n);
const SITES = [
  { id: 'jezero', name: 'Jezero Crater: delta front', pos: jb, zoom: 9, mission: 'Mars 2020 / Perseverance', why: 'Ancient river delta; top target for biosignature sampling (CRISM clays and carbonates).',
    targets: [{ name: 'Delta scarp outcrop', pos: jt(-2.2, 1.5), note: 'Layered delta mudstone.' }, { name: 'Carbonate margin', pos: jt(-3.6, 4.2), note: 'Carbonate and olivine rocks.' }, { name: 'Clay-rich terrace', pos: jt(1.4, 0.8), note: 'Phyllosilicates trap organics well.' }],
    hazards: [{ name: 'Dune field', pos: jt(5.5, -2.5), rKm: 1.8, note: 'Soft sand and ripples.' }, { name: 'Rock-dense field', pos: jt(-4.5, 2.5), rKm: 0.9, note: 'Dense boulders slow walking.' }, { name: 'Scarp face', pos: jt(-1.6, 1.2), rKm: 0.5, note: 'Steep slopes, fall risk.' }] },
  { id: 'gale', name: 'Gale Crater: Mount Sharp', pos: [-4.5895, 137.4417], zoom: 8, mission: 'MSL / Curiosity', why: 'Layered mountain recording a wet-to-dry climate transition.', targets: [], hazards: [] },
  { id: 'gusev', name: 'Gusev Crater', pos: [-14.5718, 175.4785], zoom: 8, mission: 'MER / Spirit', why: 'Ancient hydrothermal deposits found by Spirit.', targets: [], hazards: [] },
  { id: 'elysium', name: 'Elysium Planitia', pos: [4.502, 135.623], zoom: 8, mission: 'InSight', why: 'Flat, safe terrain; seismic and heat-flow data from the interior.', targets: [], hazards: [] },
  { id: 'oxia', name: 'Oxia Planum', pos: [18.275, -24.36], zoom: 8, mission: 'ExoMars (planned)', why: 'Clay-rich terrain chosen for the Rosalind Franklin rover.', targets: [], hazards: [] },
  { id: 'valles', name: 'Valles Marineris: Melas Chasma', pos: [-10.0, -70.0], zoom: 7, mission: 'MRO / CRISM', why: 'Canyon walls expose a deep stratigraphic record; hydrated sulfates.', targets: [], hazards: [] }
];
module.exports = { SITES };
