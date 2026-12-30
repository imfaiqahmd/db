# Last trains Germany

A night map of Germany's railways. Tracks go dark as each last train passes, and any train opens in a 3D night scene.

**Not for planning a trip.** It shows planned times for a normal Monday to Thursday night, with no delays or cancellations. Check DB Navigator before you travel.

## Run it

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` directly won't work, because the page loads its data from a separate file. There is no build step: three.js, postprocessing and N8AO load from a CDN at fixed versions.

| File | What it does |
| --- | --- |
| `index.html` | Map, list, timeline |
| `ride.js` | 3D scene, camera, light and post-processing |
| `trains.js` | The five train models, built in code |
| `night.json` | Stations, tracks, lines and trains, one record per line |

## About the data

- The evening is Thursday 17 December 2026, the hours after midnight are Tuesday 22 December 2026. The two are joined by train number.
- It covers trains from all operators that call at one of 107 large stations.
- Times at those stations are exact. Times marked `~` are estimated between them: in a test the median error was about 1 minute, and 10 minutes or more was possible near the end of a line.
- The 3D trains are illustrations, one per train type.

## Sources

- Timetable: Deutsche Bahn Timetables API, CC BY 4.0, via [deutsche-bahn-data](https://github.com/piebro/deutsche-bahn-data) and [this copy](https://github.com/Statophobia/deutsche-bahn-data)
- Tracks: © OpenStreetMap contributors, ODbL 1.0, and DELFI e.V., CC BY 4.0, prepared by [GerLines](https://github.com/Kacper0199/gerlines-map)
- State borders: © GeoBasis-DE / BKG (2026), dl-de/by-2-0, simplified
- Station positions: [db-hafas-stations](https://github.com/derhuerst/db-hafas-stations)

`night.json` contains OpenStreetMap data, so the ODbL applies to it. Unofficial, not connected to Deutsche Bahn.
