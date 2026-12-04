# 3D scene implementation and visual QA

| Decision | Practical implementation | Inspect in the browser |
| --- | --- | --- |
| Shape and surface | Build a simple envelope. Add real edges, recesses, thickness and join lines that survive the target camera distance. Use a bevel when it needs to catch light. | Recognizable silhouette and visible edge width at the intended pixel size. |
| Depth groups | Put a foreground cue on the same support plane as the focal object. Leave space around the middle-ground action. Place taller or quieter masses behind it. | Pause at the busiest beat. The point of contact should remain visible as pieces overlap. |
| Camera | Use world-space bounds for orthographic framing. With perspective, adjust camera distance and target for narrow aspects before increasing FOV. | Compare 1440×900 and approximately 390×844. Preserve the subject, its support and relevant negative space. |
| Light and color | Use a directional key with broad fill, casting onto support geometry. Fit the shadow frustum around the action and share material instances where many meshes share a finish. | Contact shadows, clipping, noise, detached feet and visible side planes. |
| Character | Check a small flat silhouette before adding details. Put joint origins where a limb actually rotates. Communicate intent through overall pose, head angle, and asymmetric timing. | The pose remains recognizable without facial features. Check limb overlap and foot placement. |
| Timing | Treat anticipation, contact and recovery as separate beats, with one shared time and position at contact. Align the point before applying ease or overshoot. | The visible reaction starts after contact. Verify the settled pose as well as the dramatic frame. |

## Runnable example

Run npm ci and npm start inside [assets/demo](../assets/demo/). Open http://127.0.0.1:4173/ in a WebGL 2 browser and choose **Replay motion**. Use npm start -- 4180 to change the port.

- [scene.js](../assets/demo/scene.js) uses modeled joints, thickness and procedural mesh materials for porcelain, enamel, brass and stone. The finishes vary in roughness and metalness, and the same key lights them.
- The link function orients each limb along its endpoints with setFromUnitVectors. The contact knob has radius 0.16 and a contact center at y = 0.512, matching the disc top near y = 0.352. Both press and disc response share the 1.14 s contact time.
- The demo deliberately sizes the rods to fit animated endpoints. For a rigid mechanism, use fixed joint lengths with a two-bone solve or joint-angle trajectory.
- Its perspective camera holds FOV constant and changes distance in portrait. The ground plane receives the pedestal's shadow, and renderer DPR is capped at 1.65.

## Evidence and next improvements

**Validated implementation.** The original DICE World scene uses geometric thickness, a grounded island, strong silhouettes and staged movement. See the [original reference](dice-world-reference.png), [Kinetic Study desktop capture](demo-preview.png), and [mobile capture](demo-mobile.png). The desktop and narrow browser checks cover canvas rendering and repeatable controls.

**Optional improvements.** Add IK when fixed limb lengths matter, instancing for dense repeated geometry, or frame-time measurement for a specified device budget. Try surface textures, AO and depth of field against the captured baseline where they would serve a specific visual cue.

## Review sequence

1. Check a wide and narrow frame for clipping, immersion-breaking overlaps, a tiny subject, or detached contact shadows.
2. Watch the whole action in the browser and compare the approach, contact and recovery. A screenshot verifies one visible state; playback verifies its timing.
3. Compare the same camera, viewport and animation phase when changing one lighting, scale, or motion decision. Record device performance only if it was measured.
