# Abfahrt

Every train running in Germany right now, by timetable. Pick one and ride along in 3D, in real time.

**Not for planning a trip.** Times are planned times of a normal weekday, with no delays, cancellations, weekend or holiday changes. Check DB Navigator before you travel.

## Run it

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. There is no build step: three.js, postprocessing and N8AO load from a CDN at fixed versions.

| File | What it does |
| --- | --- |
| `index.html` | Map, list, clock, ride display, train motion |
| `ride.js` | 3D scene, camera, stations, post-processing |
| `trains.js` | The five train models, built in code |
| `sky.js` | Sun, sky, light and weather |
| `post.js` | Motion blur, lens and film look |
| `sound.js` | Synthesised train sounds |
| `day.json` | Stations, tracks, trains, rivers and towns, one record per line |

## What is real and what is not

- Real: the clock, planned times, station names, track curves, distances, sun position, larger rivers and lakes, built-up areas, and current weather.
- Worked out: times marked `~` (usually within 1 to 2 minutes, more near the end of a line) and speeds.
- Illustration: trains, buildings, trees and platforms.
- The timetable is joined from recorded days in December 2026, mostly Thursday 17, with some hours from the 15th, 16th, 19th and 30th. It covers trains that call at one of 107 large stations.

## Sources

- Timetable: Deutsche Bahn Timetables API, CC BY 4.0, via [deutsche-bahn-data](https://github.com/piebro/deutsche-bahn-data) and [this copy](https://github.com/Statophobia/deutsche-bahn-data)
- Tracks: © OpenStreetMap contributors, ODbL 1.0, and DELFI e.V., CC BY 4.0, prepared by [GerLines](https://github.com/Kacper0199/gerlines-map)
- Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, free for non-commercial use
- Rivers, lakes, towns: Natural Earth, public domain
- State borders: © GeoBasis-DE / BKG (2026), dl-de/by-2-0, simplified
- Station positions: [db-hafas-stations](https://github.com/derhuerst/db-hafas-stations)

`day.json` contains OpenStreetMap data, so the ODbL applies to it. Unofficial, not connected to Deutsche Bahn.
