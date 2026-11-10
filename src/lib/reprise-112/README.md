# Reprise of #112 — kept, not mounted

Library brought back from the old map PR so a later rebuild can use it. Do not delete these modules because a dead-code pass cannot see a caller. Nothing here places a paid call.

| Piece | File | Wired today? |
| --- | --- | --- |
| Key still (Klein, cast then place, four pictures, quote hypothesis 4–6) | `keyframe.ts` | No. Tests only. |
| Mapillary coverage tiles: `mapillaryTileUrl`, `tilesAround`, `nearestImageIds` | `mapillary-coverage.ts` | No. They choose ids and addresses. They do not download a tile. |
| Coverage credits | `src/lib/repere/couverture.ts` | Yes. The 3D scout prints the credit line. The tile URLs in that file are still not fetched. |
| Mapillary photo client | `src/lib/repere/mapillary.ts` | Yes. Optional street photos when a token is set. |
| Camera distance line | `src/lib/prise/camera-travel.ts` | Yes. Appended to the `[caméra]` line in `prompt.ts`. |

Detail and the qualification still owed to JD: `docs/implementation/reprise-112.md`.
