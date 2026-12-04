---
name: 3d-visual-design
description: Design, implement, or visually refine browser-based 3D scenes, characters, and animated objects. Use for geometry-driven materials, composition, camera selection, lighting, shadows, readable silhouettes, contact motion, and browser-based visual QA across art styles.
---

# 3D Visual Design

Use the project's renderer and style when they meet the brief. Choose Three.js when interactive geometry, occlusion, camera movement, and shared lighting serve the scene.

1. **Block the spatial read.** Give the foreground a scale cue, the middle ground space for the focal action, and the background a quieter mass. Use orthographic projection for stable proportions or perspective when depth convergence matters. Frame the same subject at narrow and wide widths.
2. **Model how surfaces meet.** Put thickness, pivots, gaps, bevels and contact planes into the geometry where they carry the visual read. Set color and roughness for the actual camera distance. Add texture where its surface information remains visible.
3. **Light a coherent space.** Set a clear key direction, recover detail with fill, and let objects cast shadows on their shared support. Fit the shadow camera tightly enough to show important contacts.
4. **Make poses and contact readable.** Inspect character proportions and silhouette from front, profile and three-quarter views. Place pivots at actual joints. Sequence anticipation, contact, response and settle, with secondary motion that supports the focal action.
5. **Verify in a browser.** Watch the full motion and inspect frames at rest, contact and aftermath on desktop and narrow viewports. Compare a specific problem before and after a focused change. Report observations, measured results, and anything untested.

Read [implementation and visual QA](references/implementation.md) for decisions and checks. Run [the standalone Kinetic Study demo](assets/demo/) to inspect geometry-driven materials, perspective composition and contact timing. See the [DICE World reference](references/dice-world-reference.png) for the miniature that informed the general method.
