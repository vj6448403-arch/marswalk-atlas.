# MarsWalk Atlas

**NASA Space Apps challenge: Interplanetary Survival Guide, Martian Map.**
A layered, integrated view of a Martian site that lets a future crew plan a Marswalk: real NASA maps, a live Mars clock,
a route checker (distance, time, daylight, hazards, dose) and rover imagery, all in one screen.

## Run
    npm install
    npm start        # http://localhost:3000   (needs internet for NASA tiles and APIs)
    npm test
    # optional: NASA_API_KEY=yourkey npm start     (free key: api.nasa.gov)
    # optional: docker build -t marswalk . && docker run -p 3000:3000 marswalk

## What is integrated
| Layer / feature | NASA source | Status |
|---|---|---|
| Elevation colour relief | MGS MOLA via Mars Trek WMTS | real tiles |
| Colour mosaic | Viking MDIM 2.1 via Mars Trek WMTS | real tiles |
| Perseverance traverse | Mars 2020 MMGIS GeoJSON (proxied) | real, shown if the feed responds |
| Imagery | Mars Rover Photos API, NASA Image and Video Library | real |
| Mars time, season, sunrise/sunset | Mars24 algorithm (Allison and McEwen 2000) | computed; unit-tested against Curiosity landing (Ls 150.7) |
| Science targets, hazards | CRISM-informed, hand-placed near the Jezero delta | illustrative |
| Walk speed 2.5 km/h, 20 min stops, 8 h EVA, 0.67 mSv/day | assumptions | editable in the UI (speed, limit) |

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/sites | candidate sites, targets and hazards |
| GET | /api/clock?lat=&lon= | local solar time, Ls, season, sunrise/sunset, dust-season flag |
| POST | /api/route/analyze | `{points:[[lat,lon]..], siteId, startLtst, speedKmh, evaLimitH}` returns distance, EVA time, return time, sunset margin, hazards, dose, verdict |
| GET | /api/photos?rover= | latest Perseverance or Curiosity photos (cached) |
| GET | /api/images?q= | NASA Image Library search (cached) |
| GET | /api/traverse | Perseverance traverse GeoJSON (cached) |

## Architecture
    Browser (Leaflet, EPSG:4326)  <->  Express API (server.js)  <->  lib/mars.js (time, geodesy, analysis)
                  |                                                lib/sites.js (sites, targets, hazards)
                  +-- NASA Mars Trek tiles                         NASA APIs via cached, fail-safe proxies

## Known limits (say these in your pitch, judges respect it)
- Global Trek tiles are about 460 m per pixel, so walking-scale detail is blurry. Next step: swap in HiRISE/CTX tiles
  and a HiRISE DTM for true slope analysis along the route. The route checker currently ignores slope.
- Targets and hazards are placed near real features but are illustrative, not surveyed.
- Not verified here: live NASA feeds (they need internet), so check the layers and the traverse on your own machine first.
- Dose ignores suit shielding and solar events. Not for real mission planning.

## 3-minute demo script
1. Open Jezero. Say: "A crew needs more than a pretty map." Toggle MOLA and Viking layers, then Perseverance's real traverse.
2. Show the Mars clock: local time, sunset, season, dust-storm flag.
3. Press Suggested route. Show time, return time, sunset margin, dose. Drag the start time to 16:00 and watch the verdict fail.
4. Extend the route into the dune hazard and show the warning.
5. Switch site to Gale and show the same clock and imagery on another landing site.
6. Close: roadmap = HiRISE slope, live MEDA weather, multi-day sol plans, offline mode.

## Extension ideas that win points
Slope and rock-abundance cost map with auto-routing, live MEDA temperature and dust, communication line-of-sight to a relay orbiter,
oxygen and battery consumption model, shareable route links, offline tile cache.
