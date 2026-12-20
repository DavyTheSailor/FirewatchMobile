# Switchback — December 20, 2026 development snapshot

Pine Ridge is set in October 1970. New game begins the skippable drive. Begin at the motel goes straight to 6:30 PM. Reach the fire tower is the only objective. The menu is a live view of the lookout without advancing the game clock.

## Implemented

- Browser-local checkpoint layout 3 stores progress, wetness, location, time, inventory, batteries, placed gear, reel counters, trunk and power. Held gear returns to the pack. Layouts 1 and 2 migrate on load; old wilderness placements are repacked. Save film separately before leaving.
- Shoulder Sony and hip recorder derived from the original scan. A simulated cord replaces the rigid one. Both finder and recorder use the same 4:3 lens and film canvas; status text and battery are display-only. Film is silent and session-only. Exposure continues if capture is unavailable. The 64 MiB budget is not four hours of video. A take exceeding the budget is discarded rather than published incomplete.
- Autumn ground, forest, cloud layers, distant mountain silhouettes, falling leaves, winding river, variable trail width, bridge deck collision, tower beacon, utility poles, porch and campsite props. The playable footprint is still about 1 km².
- Imported lookout, roadside poles, 1955 sedan and cellar panel. Startup waits for these and the equipment. Trunk gear is individually targeted. The R-354 and 1967 receiver are separate store pickups.
- Graded asphalt approach, parking court, motel office with cellar, eight rooms (last open), hiking store, trail signs and switchbacks to 54 m. Autumn canopy uses crossed cutouts baked from Poly Haven geometry and solid trunks. Old checkpoints resume behind the sedan with placed gear packed.
- Graphics setting persists. Balanced reduces outdoor texture resolution and uses 1024 directional shadows; High loads selected 2K maps and 2048 shadows. Reload after changing the setting. Only active materials are uploaded, not the entire 36-map cache.

## Verification

December 20, storm revision: 16 Node tests, 20 modules parsed, 61 Balanced Edge checks with zero logged browser errors in the final run. Evidence: `E:\codda-next-verify\checked`. Tested all 15 trunk pickups by aiming at model bounds, courtesy light shutoff, finder, saved equipment, clip playback, cellar, scene collision sampling, both store radios, receiver placement and summit checkpoint restoration. The browser route checks use developer positioning, not a continuous 600 m walk. An earlier repeated-load run exhausted system resources. Serialized embedded model decoding, removed redundant full-size image copies, added page-discard cleanup and restarted the dedicated Edge profile before the successful run. This does not establish long-session stability.

Storm revision, December 20: source backup `E:\codda-before-storm-20261220032256`. The reference route extends from the lot centre at z=32 to the tower centre at z=-430 (599.96 m sampled every 10 cm along the 3D floor). Completion is within 12 m of the tower, outside its solid footprint. Distance is the farthest route station reached by z, not a pedometer. Storm intensity also depends on elapsed play time. The watch no longer loops through sunrise.

The sky, terrain wetness, mist, wind, rain, flash and sound share a weather state. Seven world-space ellipsoids approximate valley fog, with three or four nearest active per quality preset. This is not full volumetric light transport. Dense canopy is still cutouts on solid trunks; close ground plants, logs and rocks are instanced geometry. Shadowed parking light, directional light and torch are selective. Shelter is approximated with roof bounds. Ground and road wetness are material changes, not a water simulation. Startup progress counts work stages, not downloaded bytes. GPU warmup is not a guarantee against later driver compilation.

December 20, lodge revision: syntax checks, 13 Node tests and the expanded Edge suite passed with zero logged browser errors. The suite caught a reception counter blocking movement in the basement; its collision is now restricted to the upper floor. The final run restored power, reloaded the checkpoint and sampled the trail centerline against scene colliders through the 54 m check-in area. Evidence: `E:\codda-lodge-final`. Pre-edit source backup: `E:\codda-before-lodge-20261220025443`.

December 20: removed both flat ridgeline planes and the duplicate composer, and restored audio initialization before equipment. The three existing mountain layers remain. Syntax checks, 11 Node tests and 34 dedicated headless Edge checks passed on Balanced with zero logged browser errors. Logs and screenshots: `E:\codda-verify-20261220`.

Checkpoint loading now validates v1 fields before offering Continue. Node tests cover malformed saves. Edge compared equipment, transforms, batteries, partial exposure, open trunk and one seeded report before and after Continue. The held lamp returned to the pack and the placed Sony stopped recording. The report was seeded, not collected by walking the trail.

Screenshot review: unobstructed menu tower and mountains, visible finder battery and recording indicators, forward beams when held and placed. The night shots were too dark to confirm the cable routing or detailed parked sedan orientation. Daylight inspection of those details, the bridge and riverbanks remains open.

December 19: all 8 Node tests and 28 headless Edge checks passed on Balanced with zero logged browser errors. The smoke run included playback of a 480 × 360 WebM, placement while rolling, cellar descent and return, power restoration and checkpoint reload. JavaScript syntax checks passed. The loopback server returned 404 for `.env`. Logs: `E:\codda-checkpoint-20261219161055\smoke3.txt` and `E:\codda-checkpoint-20261219161055\errors3.txt`.

## Remaining limits

Separate High spot check passed: menu startup, 8,980 passability samples to 54 m, bridge rain and tower completion at full storm with office power off. `E:\codda-next-verify\checked\high.log`, `E:\codda-next-verify\high-bridge.jpg` and `E:\codda-next-verify\high-storm.jpg`. Not the full regression suite or a sustained frame-rate benchmark.

- Tower completion is by ground-level proximity, not climbing. Wires are decorative; the fuse puzzle powers the office and room windows. Apart from radios, merchandise is decorative. Local cricket and rain recordings supplement synthesized audio. No recorded dialogue.
- Cable collision and hip placement are approximate. Placed camera uses the lens pose, but precipitation and lighting regions still track the player. The camera records only in supported WebM browsers.
- Full five-minute drive, peak GPU memory, mobile, long recordings, off-trail exploration and High graphics stability need separate testing. An earlier repeated-load visual test lost the headless Edge GPU process; use Balanced first.
- For reproducible checks use the dedicated Edge profile instructions in README. The smoke suite creates a test checkpoint in that profile, never use a personal browser. The basement test advances real walking substeps from the porch. The trail test samples passability; it does not walk the route in real time or collect every report.