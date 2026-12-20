# Switchback — October 1970 · asset credits

## Local Sketchfab GLBs

- [Caméra Sony Portapak Video Rover II AV-3400](https://skfb.ly/o6LrN) by TECHNÈS — [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Runtime placement and scaling. The 35mm treatment is fictional, not a historical hardware claim.
- [Old flashlight](https://sketchfab.com/3d-models/old-flashlight-a24209587f42466199b6f40757d21c18) by Marek Picheta — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Film Reel](https://sketchfab.com/3d-models/film-reel-ed2f560e03394c61acac3f097db6e8a6) by fisherfx.pro — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Soviet Radio Station | R-354 (Game-ready)](https://sketchfab.com/3d-models/soviet-radio-station-r-354-game-ready-01ab414d998341bcb19d3065ed560ce9) by Webster3D — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Fire Tower](https://sketchfab.com/3d-models/fire-tower-ce78ac1cf4df4246bace6900c3999840) by AspectStudios, CC BY 4.0. Scaled and retextured.
- [Old electric pole](https://sketchfab.com/3d-models/old-electric-pole-b2723007b4314f1ea3dd17628a700827) by Ansh_Singla, CC BY 4.0. Scaled, cloned and connected by generated wire spans.
- [1955 American Sedan](https://sketchfab.com/3d-models/1955-american-sedan-packard-based-free-28d583f8d4bd4ce39dac2869fb77a197) by Libau Media, CC BY 4.0. Scaled, glass adjusted.
- [Vintage Fuse Box](https://sketchfab.com/3d-models/freebie-game-art-vintage-fuse-box-4109ae3e180d4ed8b3427fe6a97d58b6) by Alex Filip, CC BY 4.0. Scaled and paired with interactive controls.

Original GLBs are unchanged. Runtime adjustments include orientation, normalization, texture resizing for textured models, flashlight glass emission and eight instances of the same reel. `sony_runtime.glb` is a reduced vertex-colour derivative of the TECHNÈS scan above, with the static cord removed, distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Rebuild with `node E:\codda\prepare-sony.mjs`.

## Scenery and audio

The ridge update includes original runtime motel, hiking store, sign, furniture, guardrail and parking fixtures. The Libau Media sedan uses the model's own hinged trunk and driver's door. Source GLBs are unchanged.

- [Asphalt Wet Flat](https://sketchfab.com/3d-models/asphalt-wet-flat-pbr-seamless-9d95f96c46a44854a1cbc0e5a0b10543) and [Ground Liquid (Leaves & Twigs)](https://sketchfab.com/3d-models/ground-liquid-leaves-twigs-pbr-seamless-b17c3653480542a587121ebf04229697) by -Arthur-, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Embedded maps converted to reduced 1536px JPEGs in `assets/ridge`.
- Poly Haven [Tree Small 02](https://polyhaven.com/a/tree_small_02) and [Fir Tree 01](https://polyhaven.com/a/fir_tree_01), CC0. Two orthographic cutouts per tree baked from glTF geometry with original autumn shading. `bake-trees.mjs` accepts a source folder containing each `<id>.bin` and `<id>.json` with the glTF manifest in `j`. Source binaries are not required to play.

Poly Haven [CC0](https://polyhaven.com/license), 1K diffuse, OpenGL normal and roughness maps:

- [Snow 01](https://polyhaven.com/a/snow_01) — retained for winter, unused at arrival
- [Gravelly Sand](https://polyhaven.com/a/gravelly_sand) — rural road and trail
- [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) — cellar floor

Poly Haven: brown_mud_leaves_01, old_planks_02, fir_sapling, rock_moss_set_01 and tree_stump_01. See assets/polyhaven/README.md for source records. The previous credits also list Quixel Megascans via Fab; verify provenance and redistribution rights for any other bundled assets before release.

Poly Haven 2K CC0 outdoor cache (source page: `https://polyhaven.com/a/<id>`): forest_floor, leaves_forest_ground, rock_path, rock_face_03, ganges_river_pebbles, pine_bark, knotted_pine_bark, bark_brown_01, weathered_planks, brown_mud_leaves_01, gravelly_sand, old_planks_02. Only a subset is loaded at runtime. The Autumn Field Pure Sky HDR is stored separately.

## Storm revision

- [Radio from the USSR 1967](https://sketchfab.com/3d-models/radio-from-the-ussr-1967-9435f5d7891640c2845d691d78f8ad84) by Whostea, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original GLB, scaled and texture-resized at runtime.
- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04), Poly Haven CC0, 1K diffuse map.
- [Field cricket unedited](https://commons.wikimedia.org/wiki/File:Field_cricket_unedited.ogg), Thatcher, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Original Ogg, loop and gain applied in playback.
- [Rain and thunder](https://commons.wikimedia.org/wiki/File:Rain_and_thunder.ogg), Caesar, public domain. Original Ogg. Other wind, thunder, radio and equipment effects are synthesized via Web Audio.
