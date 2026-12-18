# 浮生一隅 · Phù Sinh Nhất Ngung

An interactive office based on [歸藏’s interactive lakeside garden](https://guizang-isle.op7418.chatgpt.site/). The author credit remains available in the activity menu and the three.js license is in garden.js. The SHA-256 of the original render bundle is 56b3ef5b8e1cacd7dc08005dbb60ea8ae8198ddc15320af4cdf60426a233aabb.

The initial view uses the original spring scene and orbit. The WebGL adapter leaves the camera presets, fish scale, final shader and scene geometry alone until the user opens activities. The garden button suspends the resident simulation, removes the extension mesh and refreshes the reflection. The active and scenic views share one renderer. Use ?activities=1 to open the workspace directly or ?view=thu for autumn.

Serve dist/ as static files. In activities on devices with WebGL 2 the garden renders the articulated character via webgl-person.js. The procedural model and pose code in figure.js and the state machine in resident.js are shared with software.js. The latter draws over panorama.js and uses precalculated depth maps to hide occluded geometry. The web viewer has 48 panoramic views, 3 closeups and a portrait water texture per season. The Vietnamese control guide is in Huong-dan.txt.

camera.js converts the native 18-degree lens and 39-unit camera radius to a capture width for each aspect ratio. The boat uses a common aim and framing calculation for the two renderers. In Canvas mode, adjacent frames use their depth maps to project solid geometry to the requested yaw, and the closest surface wins. Water and reflections are interpolated between the captured views. Missing neighbors, reduced motion and browsers that restrict local pixel reads use discrete captures. Canvas still has limited elevation, close-up angles and foliage animation. The 6.7-second crossfade joins seasons at a matching camera pose.

The Canvas renderer uses shore.js to rebuild the original foreground geometry, wind and camera transforms. It masks the static foliage in the bank images and draws the two live canopies over the scene. The CPU path caps the corner buffer resolution and rounds the 16 blur sample offsets. Pixel softness can differ from WebGL. Reduced motion freezes the wind. The shore test compares vertex attributes, triangle indices and camera poses with the original garden.js and checks animation in both orientations.

wildlife.js animates the pond and the tree birds. climate.js synchronizes the weather, shelter and season controls. office.js stores the project links, checklist and timer locally in the browser. Optional public HTTPS JSON status feeds must allow CORS and return a string status and optionally a numeric progress in [0,100].

music.js uses the official SoundCloud widget for the public ducwebpz profile. The local track lotus.mp3 is an original looping instrumental for offline use and playback failures. Its synthesis source is lotus.py (NumPy and SciPy, generating a stereo WAV to encode as MP3). No external tracks or portrait images are packaged.

Run python3 make-offline.py to rebuild Guizang-Isle.zip after editing the contents of dist/. The standalone archive includes the WebGL 2 scene, local soundtrack and a compact copy of the turntable with 16 panoramic views and 3 closeups per season. Extract it and open index.html.

The `?tour=1` link starts the resident at the fishing pier and queues one lap, while `?boat=1` leaves steering to the user after launch. Both use the same motion integrator. A tour measures signed changes in bearing about the island. Manual steering or selecting a different job cancels it. The portable entry point `Dao-mot-vong.html` opens the tour locally. The panorama code selects every third angle when depth masks are embedded.

Run node test-garden.mjs for the original camera, season, object counts and post-processing checks. The test substitutes the GPU interface and runs the scene and camera code. It does not compare rendered GPU pixels.

Run node check.mjs, node test-music.mjs, node test-boat.mjs, node test-helm.mjs, node test-shore.mjs and node test-motion.mjs to verify the original scene, panorama assets, depth maps, resident behavior, triangle buffers and player logic. The music tests simulate SoundCloud widget callbacks. Check live playback, transitions and the controls in a browser when changing widget integration.

Navigation follows the thirteen measured treads and two paths from the porch. The daybed and pavilion are separate branches. The resident can reverse only on a connected edge and tests cover interruptions and door, desk, rail and daybed clearances. SoundCloud loads only after a playback request. The music control defaults to 15 percent for new listeners and both audio sources are off at startup.
