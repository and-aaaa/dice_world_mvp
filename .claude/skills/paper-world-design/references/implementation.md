# Paper World geometry and rendering

## Reproduction values

These are starting values at the example's scene scale. Preserve the geometry ratios when resizing the models.

| System | DICE World values retained by the example |
| --- | --- |
| Camera | Orthographic, position (9, 13.13, 15.8), target (0, .43, 0), near/far .1/100. With aspect a, vertical span max(10.5, 13/a), horizontal span a × span. |
| Renderer | Three.js 0.180.0, antialiasing enabled, DPR capped at 1.65. Ground and backdrop #d7dad9, ground height −.78. |
| Lighting | Hemisphere sky #f9fafd, ground #797d76, intensity 2.1. Directional key #fffcf4, intensity 1.85, position (−7, 12, 5). |
| Shadows | VSM, 2048² map, radius 3.6, blur samples 8, bias −.00032, normal bias .025. Key shadow bounds x ±9 and y ±8. |
| Materials | Cached matte standard material, roughness .94. White #f7f5ed, ivory #e9e8de, cut edge #c7c7bc, pale board #d8d9cf, ink #353b38. |

## Model recipes

Use [paper-models.js](../assets/demo/paper-models.js) as the reusable source. Shapes draw in local XY and extrude along local Z. Pick their local origin with the hinge or joint in mind.

- **Sheet and platform.** The sheet function closes a polygon and extrudes it with one bevel segment, casting and receiving shadows. The platform helper converts the XZ footprint to XY, extrudes, then rotates −π/2 around X. Six exposed .092 layers spaced .088 apart support the .14 top.
- **Buildings.** The house builder extrudes a five-point gable profile. Two roof groups rotate to the slope and have a .085 board, a .019 highlight layer, and narrow raised ribs. Window frames, crossbars and projecting sills provide openings that read from a distance.
- **Flora.** The tree builder crosses three fins at π/3 offsets. Each fin has two .028-thick faces tilted at about ±.17 rad and narrow vein strips. Animate a shared crown pivot. The reed builder rotates three short blades around separate axes.
- **Resident.** The builder returns the root, body rig, head, eyes, mouth, hips and shoulders. The head has an eight-point profile, .29 extrusion and .057 bevel. Its width is about .62 and it occupies about half the figure's height. The body is a compressed dodecahedron. The eye marks are flattened small spheres, and the demo scales their height for blinks.
- **Pop-up.** The petal builder creates a two-sided crease with contrasting matte card. [scene.js](../assets/demo/scene.js) places pivots at ground level in YXZ order and rotates the panels about X from −π/2 to .19 radians. Panels open .13 s apart. The resident approaches, gestures, and settles as the panels rise.

## Run and validate

In [assets/demo](../assets/demo/), run npm ci and npm start. Open http://127.0.0.1:4174/ in a WebGL 2 browser. Choose **Unfold the garden**, then replay the motion. Use npm start -- 4181 for another port.

1. Compare the outer cut layers, roof ribs, sides of the folded tree, and the island shadow with the [DICE World reference](dice-world-reference.png).
2. Inspect the same phase at [desktop](demo-preview.png) and [narrow](demo-mobile.png) widths. Check that the island fits and figure faces and folds remain separable.
3. Watch approach, anticipation, opening, and the settled pose. Check that hinge roots remain at ground level. If a hand must track the fold as it opens, inspect the contact plane and use a named pose or IK target.
4. When depth is hard to read, inspect the angle, visible edge thickness and contact shadows first. When a fold is hard to read, enlarge its silhouette and retest from the final camera.

## Evidence and provenance

**Validated implementation.** The geometry builders were selected from DICE World's paper.js and exported for reuse. The demo retains its orthographic framing, palette and lighting and adds an independent reveal timeline. Its desktop and narrow browser checks do not depend on the original app's state or services.

**Reference influence.** The external Paper pop-up sample stacks SVG cards in CSS 3D, rotates them about the lower edge, and uses brightness and shadows to articulate folds. It informed composition and hinge placement. The model code here comes from DICE World's Three.js implementation. [animation-styles Paper pop-up](https://raw.githubusercontent.com/deenukhan/animation-styles/main/src/styles/toon-and-paper/paper.tsx)

**Optional improvements.** Use two-bone IK for precise hand contact, tune shadow resolution to a measured device budget, or test subtle grain when a close-up needs more surface variation. Compare these changes to the [baseline demo capture](demo-preview.png).
