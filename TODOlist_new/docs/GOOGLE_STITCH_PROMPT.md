# Google Stitch prompt — TO DONE motion source states

Create implementation reference screens and component states for the existing TO DONE responsive web application. Do not redesign it and do not add features, controls, screens, colors, or navigation.

TO DONE uses a tactile physical-object design: warm gallery-white background, receipt-white thermal paper (`#fdf8f7`), ink black (`#2b2622`), brushed silver trays, a metal receipt spindle/needle, subtle paper grain, realistic soft shadows, Courier Prime-style monospaced data, and compact heavy sans-serif brand headers. Manual APPROVED stamps are red. Automatic APPROVED stamps are orange. Shapes are sharp and separators are dotted. Avoid generic SaaS cards, rounded panels, gradients, glassmorphism, colorful badges, and glossy 3D styling.

Use the supplied reference images as the exact visual family. Written specifications override image inconsistencies.

Generate static key states for desktop, smartphone, and iPad. These images will be handed to Codex to implement the animations; do not invent motion-dependent features.

Required states:

1. Today before approval: active receipt directly editable on silver tray.
2. Manual approval impact: red physical APPROVED stamp touching receipt.
3. Automatic approval impact: orange physical APPROVED stamp touching receipt.
4. Receipt lifted above tray with realistic separated shadow.
5. Receipt aligned above the metal needle immediately before piercing.
6. Receipt settled on the spindle stack.
7. Deferred automatic approval bundle with two or three visible offset receipt layers.
8. Archive Month station with dial-like month sheet and selected date aligned in a thin black frame. Show task total, completed count, and receipt presence.
9. One historical receipt removed from spindle and floating centered for read-only inspection; do not place it on the tray.
10. Two historical receipts floating left and right for past-only multi-select.
11. Future receipt raised for direct editing above the chronological tray stack, with Today remaining the highest-priority sheet.
12. Roadmap ledger start, middle, and end page-turn states: desktop two-page spread; smartphone/iPad exactly one page.
13. Profile Personal Registry fixed, with Preferences first peeking from the edge and then overlapping it.
14. Reduced-motion final states using identical composition without camera travel or physical deformation.

Responsive behavior:

- Desktop: fixed camera, visible left sidebar with TODAY, ARCHIVE, ROADMAP, PROFILE, + TASK, APPROVE, and SIGN OUT. Objects move within a large stage.
- Smartphone: collapsible navigation; APPROVE becomes a stamp icon. Today displays only tray and active receipt. Archive uses separate Month, tray, and spindle viewpoints. Roadmap shows one page.
- iPad: same object separation and one-page Roadmap, with calmer, shorter viewpoint changes.

Keep object scale and typography readable. Do not shrink the complete desktop stage onto mobile. Keep every state visually consistent so Codex can interpolate them into motion.

Also provide a compact design-token summary for colors, typography, spacing, paper shadows, tray metal, stamp ink, and object depth. Do not provide new feature proposals.
