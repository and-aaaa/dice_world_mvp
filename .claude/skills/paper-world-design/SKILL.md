---
name: paper-world-design
description: Implement or recreate the DICE World style of interactive Three.js paper miniatures, layered cardboard dioramas, and paper pop-up animation. Use for cut-sheet geometry, folded buildings and plants, oversized paper characters, restrained ivory palettes, and hinged reveals.
---

# Paper World Design

Build the scene like a physical miniature made from scored card, folded planes, layered board, and light hinges.

1. **Set the view and base.** Establish a three-quarter orthographic view. Layer an irregular cardboard base, put taller architecture and trees behind the open action area, and use small foreground props for scale.
2. **Model the paper edges.** Reuse the sheet and platform helpers for shape extrusion and thickness. Use a narrow one-segment bevel. Build roofs from separate sloped cards and trees from crossed, creased cards. Use matte paper shades and reserve near-black for faces, marks and openings.
3. **Rig figures and folds.** Use a large bevelled head, compact body, short limbs and simple eye marks. Place the rotation origin on the fold line. Sequence approach, anticipation and opening so the actor's gesture explains the reveal.
4. **Light and inspect.** Use one clear key and a cool or neutral fill, with the base casting on shared ground. Compare desktop and mobile browser frames for readable layers, grounded figures, faces and hinge action.

Read [implementation notes](references/implementation.md) for tested values, code entry points and visual checks. Run [the standalone paper village](assets/demo/) for the extracted models and a replayable reveal. Compare it with the [DICE World reference](references/dice-world-reference.png) and [demo capture](references/demo-preview.png).
