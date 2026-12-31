# Abfahrt

Every train running in Germany right now, by timetable. Pick one and ride along in 3D, in real time.

**Not for planning a trip.** Times are planned times of a normal weekday, with no delays, cancellations, weekend or holiday changes. Check DB Navigator before you travel.

## Run it

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. There is no build step: three.js loads from a CDN at a fixed version, everything else is in this repository.

| File | What it does |
| --- | --- |
| `index.html` | Map, list, clock, ride display, train motion |
| `ride.js` | Camera, frame loop, resolution control |
| `gl.js` | Shared light model (sun, sky, lamps, wet, snow, fog) and file loading |
| `world.js` | Ground, track, plants, houses, bridges, stations |
| `trains.js` | Puts the five prebuilt trains together |
| `sky.js` | Sun, sky photos, rain and snow |
| `air.js` | Glowing lamps and headlights in fog and rain, spray from the wheels |
| `post.js` | Glow, film look, motion blur, rain on the windscreen |
| `signs.js` | Train displays, station signs, departure board, clock, driver's displays |
| `sound.js` | Synthesised train sounds |
| `day.json` | Stations, tracks, trains, rivers and towns, one record per line |
| `assets/` | Prebuilt models with baked soft shadows, plant pictures, textures, skies |
| `tools/` | Python scripts that made `assets/` |

## What is real and what is not

- Real: the clock, planned times, station names, track curves, distances, sun position, larger rivers and lakes, built-up areas, current weather, and the planned trains on the departure board.
- Worked out: times marked `~` (usually within 1 to 2 minutes, more near the end of a line) and speeds.
- Illustration: trains, buildings, trees and stations. Large main stations get a hall, medium ones a roofed platform, small ones a shelter.
- The timetable is joined from recorded days in December 2026, mostly Thursday 17, with some hours from the 15th, 16th, 19th and 30th. It covers trains that call at one of 107 large stations.

## Sources

- Timetable: Deutsche Bahn Timetables API, CC BY 4.0, via [deutsche-bahn-data](https://github.com/piebro/deutsche-bahn-data) and [this copy](https://github.com/Statophobia/deutsche-bahn-data)
- Tracks: © OpenStreetMap contributors, ODbL 1.0, and DELFI e.V., CC BY 4.0, prepared by [GerLines](https://github.com/Kacper0199/gerlines-map)
- Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, free for non-commercial use
- Rivers, lakes, towns: Natural Earth, public domain
- State borders: © GeoBasis-DE / BKG (2026), dl-de/by-2-0, simplified
- Station positions: [db-hafas-stations](https://github.com/derhuerst/db-hafas-stations)
- Surface textures: [ambientCG](https://ambientcg.com/), CC0
- Skies, conifers, shrubs, grasses: [Poly Haven](https://polyhaven.com/), CC0
- Broadleaf trees: made with [ez-tree](https://github.com/dgreenheck/ez-tree), MIT
- Train, station, house and track models: made for this project

## Testing on a phone

Add `#fps` to the address for a frame rate read-out, or `#bench` to measure what costs the most on that device (open a train and wait about 40 seconds). `#rain` and `#snow` force that weather.

`day.json` contains OpenStreetMap data, so the ODbL applies to it. Unofficial, not connected to Deutsche Bahn.
