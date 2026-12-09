# Faridah — a moonlit rose garden

The updated brief is an intimate, romantic birthday gift from Hamza to Faridah.
The design should feel personal, carefully made, and respectful of her Muslim identity.

## Visual system

| Element     | Direction                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------- |
| Foundation  | Aubergine night, `#21151f`                                                                     |
| Type        | Ivory `#f6ecdf`; Baskerville/Palatino/Georgia headings and readable system sans-serif controls |
| Accent      | Antique gold `#d7b67d`, dusty rose `#db9cae`                                                   |
| Geometry    | Repeating eight-point girih-inspired tile, layered pointed arches, a crescent                  |
| Surfaces    | Brass, warm glass, rose frosting, ivory paper, embossed wax                                    |
| Composition | Centered invitation and chapters, quiet margins, four grouped navigation stops                 |
| Motion      | Lantern sway, touch orbit, a hinged envelope and sliding note; no required gesture             |

Use the motifs as considered decorative architecture. Do not invent Arabic,
Quran quotations, sacred inscriptions, or religious claims. Personal duas are
written in plain English. Romantic copy is warm and non-explicit, without
invented anniversaries or relationship milestones.

## Handcrafted 3D scenes

- Cake: textured frosting, curled sugar petals, gold leaves, geometric relief,
  three candles with dimensional flames, and a pedestal.
- Lantern garden: four brass lanterns with hexagonal glass panels, latticework,
  turned caps, hanging rings, chains, candles and warm lights. Tap a lantern or
  its labeled button to reveal a personal note.
- Memories: beveled frame rails, substantial backing, physical feet, rear
  supports, lighting and shadows, placed beneath a three-dimensional arch.
  Photos are fitted to their original proportions.
- Letter: thick paper panels, a physical flap hinge, a gold trim and geometric
  wax-seal emblem, with a printed note that slides out during opening.

The welcome arch and repeating pattern are lightweight local vector ornaments;
they are not represented as 3D models. Three.js loads only after entering a
chapter containing a 3D scene. No new external model, texture or font requests
are needed.

## Phone behavior

Keep normal vertical scrolling, 44px touch targets, explicit optional microphone
permission and a tap alternative. Keep the letter scrollable and the envelope
skippable. Retain equivalent labeled buttons when WebGL or photos fail.
Respect reduced motion at startup and when the preference changes.

The design is implemented in `src/style.css`, `src/App.vue`, and the individual
scene components. Personal letter, photo captions, lantern notes and wishes are
in `src/content/birthday.ts`. The current product brief is `AGENTS.md`.

## Phone previews

Captured from the production build at 360 CSS pixels wide, with software WebGL.
These are interface screenshots, not physical-device performance evidence.

| Invitation                                           | Brass lantern garden                                 | Sealed letter                                         |
| ---------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| ![Moonlit invitation](previews/phone-invitation.png) | ![Brass lantern garden](previews/phone-lanterns.png) | ![Gold-trimmed envelope](previews/phone-envelope.png) |
