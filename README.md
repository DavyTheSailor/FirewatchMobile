# Switchback — Pine Ridge, October 1970

First-person Three.js prototype. Run `node E:\codda\serve.mjs` from PowerShell and open http://127.0.0.1:4170/ in a WebGL 2 browser. The pinned Three.js modules load from jsDelivr; internet access is required. Use the included loopback server, not a generic server exposing the project root and .env.

Choose **New game** for the drive (Space skips), or **Begin at the motel** at 6:30 PM. The only objective is **Reach the fire tower**. Follow the 600 m trail between the office and store, across the bridge and up the switchbacks. Twilight fades and a storm develops as you advance. Backtracking does not clear the weather. Settings includes reduced flashes.

Walk behind the sedan, face the lid and press E. Aim at individual items and press E to take them; aim away from the gear toward the lid to close it. Take the pack for Tab access. Both Soviet radios are on shelves in Hiking & Supply. Equipment, power and recording are optional.

- WASD move, mouse or pointer drag look, Left Shift sprint, Left Alt slow, Left Ctrl crouch, hold H to check the watch.
- E interact or retrieve, Tab pack, J or Escape journal, M mute. Return to title → Continue resumes the same session without reloading, including held gear and session clips. New game resets the hike in memory.
- Progress autosaves locally every 15 seconds, on pause and when the page is hidden or left. On a later visit, Continue uses the autosave; Load checkpoint opens your separate manual Journal save. Browser restores pack held gear and stop recording. Download film before closing the tab. Use the same browser profile and address; clearing site data removes saves.
- The local server permits browser caching of assets for seven days. A new tab still initializes the 3D scene. Graphics preset changes take effect on the next launch. If replacing an asset at the same path, bypass the browser cache once.
- 1 flashlight, 2 Sony, 3 CB, 4 R-354, 5 compass, 6 Soviet receiver. Repeat a slot to stow. Wait for the hand transition before operating a device.
- F draws the lamp or toggles it when held. R operates the current device. G sets it down on the floor ahead.
- 2 shoulders the Sony and raises the 4:3 finder. C lowers/raises it, T loads a reel and R starts/stops recording. Choose a particular spare reel in the pack with the Sony held. Step clear of the car before using G to set the running camera down facing your heading. Stowing ends recording; lowering the finder does not. Powered standby drains a quarter of the running rate.
- J → Film plays and downloads silent WebM takes. Pausing ends the current take; resuming with the motor running starts another. Save before restarting or closing the tab. Video is session-only (64 MiB budget, 480 × 360, up to 24 fps). If full or unsupported, reel exposure continues without video. No microphone is used.
- R powers a radio. V transmits with the CB or R-354. The 1967 receiver plays static only.
- Optional power puzzle: enter the office and descend along the west wall. Collect the spare on the cellar bench, then use the panel twice.
- Pre-motel checkpoints resume at the sedan with placed gear repacked to avoid invalid coordinates. Save again to retain your new location.

## Tests

Run `node --test E:\codda\test.mjs`. For manual quick checks use `/?skipIntro=1&spawn=trunk` or `/?skipIntro=1&spawn=basement&equipment=all` at the loopback address, then New game. Use `node E:\codda\download-assets.mjs` to populate missing 2K outdoor materials.

For the automated smoke test, run the local server, launch a dedicated Edge test profile with an about:blank tab and `--remote-debugging-port=9426`, then run `node E:\codda\smoke.mjs`. Set SMOKE_PORT for another port. Do not point the test at your personal browser. See DEVELOPMENT_STATUS.md for scope and limitations.
