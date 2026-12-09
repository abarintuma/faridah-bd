# Implementation brief: Faridah's birthday experience

## Goal

Build a polished, personal birthday experience for Faridah, made by Hamza with a romantic, girlfriend-gift level of care. The current visuals have not met the brief. Do not treat the current
procedural cake, card gallery, decorative particles, or envelope as finished
designs. Inspect the running app, identify what looks artificial or unfinished,
and replace or substantially rework it. Do not just add more decorations to
the current layout.

The result should feel like a carefully art-directed mobile experience, not a
generic template or an AI-generated collection of unrelated effects.

## Personal and visual direction

- Updated direction (9 December 2026): this is an intimate birthday gift from Hamza to Faridah.
  Use warm, tasteful romantic copy and a personal love letter; the user explicitly
  superseded the previous friendship-only constraint. Avoid invented relationship milestones.
- Faridah is Muslim. Reflect this respectfully through considered Islamic
  geometry, architecture, a crescent, and tasteful night-sky details. Do not
  invent Quran quotations, Arabic text, or religious claims.
- Use a moonlit palette: deep aubergine/plum, dusty rose, ivory, and antique gold.
  Build a cohesive Islamic-inspired garden with pointed arches, eight-point geometry,
  pierced brass lanterns, and a crescent. Keep religious references respectful and
  avoid treating decorative geometry as sacred text.
- Compose each screen deliberately. Keep navigation concise and grouped; do
  not add a row of unrelated navigation items.
- Use Faridah's supplied photos in `public/photos/faridah/` selectively. Keep
  them recognizable, small where appropriate, and never stretch or crop them
  carelessly. Do not use a photo on every surface or replace personal photos
  with generic stock imagery.
- Keep text readable, concise, personal, and easy to scan on a phone.

## Realism and Three.js

The user explicitly wants convincing, visibly three-dimensional objects—not
flat images or simple shapes presented as 3D.

- Use appropriate real 3D assets when they materially improve the result. For
  example, use a properly licensed, locally stored GLB/GLTF model or build a
  detailed, proportionally believable model in Blender/Three.js. Verify asset
  licenses; do not hotlink models or textures from third-party servers.
- The cake must read immediately as a real celebratory cake: convincing form,
  layered frosting and decoration, believable candles/flames, dimensional
  materials, and grounded lighting/shadows. Avoid an undecorated cylinder with
  a flat disc as the final result.
- Memory photos should be displayed as physical keepsakes in a coherent scene:
  credible frames with thickness, perspective, and lighting. Do not rely on
  flat planes, arbitrary rotations, or overlapping cards as a substitute for
  3D.
- Make the envelope/note feel like a real crafted object and give opening it a
  clear, satisfying physical animation. Do not approximate an envelope with
  unrelated CSS triangles.
- Falling stars and other celestial effects must be coherent with the scene and
  genuinely rendered in Three.js—not CSS circles or randomly scattered icons.
  Keep the effect graceful and restrained; do not obscure faces, text, or
  controls.
- Use the Three.js APIs/addons appropriate to this Vue project. Do not add
  React-only tools such as React Three Fiber or Drei. Prefer good materials,
  texture detail, scene scale, perspective, lighting, and shadows over
  unnecessary post-processing.
- Load 3D scenes and large assets only when needed. Dispose of geometries,
  materials, textures, controls, and renderers when scenes unmount.

## Cake interaction

- Let Faridah blow out the candles using an optional, explicit microphone
  permission flow, with a large tap-to-blow alternative.
- Do not record, upload, or retain microphone audio.
- Make the candle response immediate and visually clear, followed by one
  celebratory burst. Avoid continuous, repetitive confetti.
- Keep the cake usable with touch; horizontal swipes may orbit it, but vertical
  page scrolling must still work normally.
- Visitors must be able to progress without performing a 3D gesture.

## Mobile-first requirements

Design and verify the phone experience first, at 360–430 CSS pixels. Adapt it
progressively for tablet and desktop; do not shrink a desktop composition.

- Support portrait and landscape, safe areas, and mobile browser viewport
  changes. Use `dvh` and safe-area insets where appropriate.
- No unintended horizontal scrolling or clipped essential content.
- Use readable type, comfortable spacing, and touch targets at least 44×44 CSS
  pixels. Essential actions must not depend on hover.
- Preserve normal vertical scrolling. Scope touch gestures to the 3D canvas and
  avoid blocking page scroll.
- Make scene navigation obvious, quick, and reversible. Keep important
  controls reachable and include a way to skip long animations.
- The personal letter must scroll naturally and remain readable.
- Respect `prefers-reduced-motion`.

## Performance and assets

- Keep the opening screen light: do not download Three.js scenes, large models,
  or gallery photos until they are needed.
- Prefer local, optimized, compressed assets and avoid unnecessary external
  requests. Keep the experience usable on slower mobile connections.
- Cap device pixel ratio, use modest geometry/material counts, and avoid
  multiple active WebGL canvases when one will do.
- Provide useful loading/fallback feedback for large assets and a usable
  experience if WebGL or a photo is unavailable.
- Aim for smooth performance on ordinary mid-range phones. Measure where
  possible; do not claim a frame rate or device/browser compatibility without
  testing it.

## Acceptance checks

Before calling the work complete:

1. Inspect the implementation in the browser and make visual decisions from
   actual screenshots, especially at phone size.
2. Check these viewports: 360×800, 375×812, 390×844, 430×932, 768×1024, and
   1440×900. Confirm there is no horizontal overflow and essential controls
   remain visible/reachable.
3. Verify touch photo selection, horizontal 3D orbit, cake blow-out by tap,
   optional microphone permission/fallback, scene navigation/backtracking, and
   envelope opening.
4. Verify the letter scrolls, text stays readable, reduced motion is honored,
   and browser safe areas do not cover controls.
5. Check browser console/network errors and run the project's lint, tests, and
   production build.
6. Report what was actually tested. Do not claim physical-device, Safari, or
   performance testing unless it was performed.

## Working instructions

- Treat this file as the product brief. Implement the requested experience;
  do not stop after giving a plan or applying cosmetic CSS changes.
- Make cohesive design decisions without asking for more permission. If an
  asset cannot be used legally or a technical constraint blocks a requirement,
  explain the blocker and provide the closest viable alternative.
- Keep copy and design intentional. Do not add decorations, colors, effects,
  dependencies, or navigation stops without a clear purpose.
