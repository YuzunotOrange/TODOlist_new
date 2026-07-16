# TO DONE - Animation details

This document defines motion precisely enough for visual source states and implementation. Motion never changes the product rules in `IMPLEMENTATION_SPEC.md`.

## 1. Motion principles

- Purpose: communicate a receipt's state and location through physical movement.
- Character: restrained, mechanical, tactile, slightly imperfect; never playful, bouncy, glossy, or futuristic.
- Desktop: camera remains fixed; paper, tray, filed stacks, Month sheet, and ledger pages move.
- Smartphone/iPad: use shorter object-focused transitions; do not add a separate needle station.
- Data transition always completes before its success animation begins.
- While a sequence runs, conflicting page/date/approval controls are locked.
- Back/navigation interrupts immediately and snaps to the committed final state; do not reverse the sequence.
- A refresh or app close never replays an animation that already began after commit.

Recommended base easing vocabulary:

- Object travel: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Mechanical stamp down: `cubic-bezier(0.55, 0, 1, 0.45)`.
- Mechanical release: `cubic-bezier(0, 0.55, 0.45, 1)`.
- Paper settle: critically damped spring feel with no more than one small overshoot.

Durations below are targets and may be tuned 15% without changing sequence or meaning.

## 2. Manual APPROVE sequence

Trigger: user selects `YES, APPROVE`, or approves immediately when there are no unfinished tasks.

Precondition: newest receipt data is saved and approval is committed idempotently.

1. **Lock and acknowledge - 100 ms**
   - Disable conflicting controls.
   - Receipt shadow tightens slightly to show it is selected.
2. **Stamp enters - 220 ms**
   - Red rubber-stamp object or its shadow moves vertically from just above the receipt.
   - Keep rotation under 1 degree.
3. **Stamp impact - 90 ms**
   - Fast downward contact.
   - Receipt compresses vertically by approximately 1-2 px; tray does not bounce.
4. **Ink transfer - 120 ms**
   - Red `APPROVED` mark appears with slightly uneven opacity/edge, not a digital fade-only badge.
   - A subtle dry-ink spread occurs from center to edge.
5. **Stamp release - 240 ms**
   - Stamp rises; paper returns to neutral.
6. **Receipt lift - 320 ms**
   - Receipt lifts 16-28 px from tray, shadow softens and expands.
   - It rotates only 1-2 degrees, consistent with a light paper object.
7. **Slide under tray - 620 ms**
   - Receipt moves downward from the tray plane toward the visible under-tray filed stack.
   - The leading edge remains readable until it begins to pass beneath the tray lip.
8. **Under-tray tuck - 180 ms**
   - Receipt tucks beneath the tray lip with a small shadow compression.
   - No needle, piercing, tearing, or sharp wobble.
9. **Settle - 450 ms**
   - One small sway/rotation, maximum 2 degrees, then rest in the filed stack.
   - Unlock navigation after the correct final state is visible.

Target total: approximately 2.4 seconds.

## 3. Automatic APPROVE sequence

Automatic approval uses the same sequence and physical behavior as manual approval, but the stamp ink is orange.

Data may be approved while the user is elsewhere. Do not force animation from Roadmap, Profile, a modal, or active editing. Queue only the visual event. Play it on the next safe Today visit.

### Multiple pending receipts

- Represent all pending receipts as one compact bundle.
- Show two or three visible offset paper layers even if more records are included.
- Offset each visible layer by approximately 4-8 px and 0.5-1.5 degrees.
- Apply the orange stamp to the top visible receipt; data retains each receipt's automatic provenance.
- Lift, slide, tuck, and settle the bundle once.
- The filed stack ends in the state representing every committed receipt.

## 4. Midnight confirmation behavior

At Profile-timezone midnight, do not immediately animate over editing.

- Show the specified English confirmation.
- `YES, APPROVE`: save, commit, then play automatic orange sequence when safe.
- `NO, IN 30 MINUTES` or no answer: commit at 00:30; play later when Today becomes safe.
- If a task is being dragged, wait until drag end/save before processing animation. Official approval time remains 00:00.

The confirmation itself uses a short 160-220 ms paper-like reveal/fade and no dramatic camera motion.

## 5. Archive spatial transitions

Archive has three stations: Month, tray/work area, and filed archive stack. On desktop they share the stage; on smartphone/iPad the viewpoint visits them.

### Past single selection

1. Selected date aligns inside Month's thin black frame - 180-260 ms.
2. View/object attention moves from Month to filed archive stack - desktop objects emphasize; smartphone camera travels 500-750 ms.
3. Target receipt loosens from the filed archive stack - 160 ms.
4. Receipt lifts forward from the stack - 350-450 ms.
5. Receipt travels forward and becomes a floating inspection sheet - 450-600 ms.
6. It settles centered, almost perpendicular to the viewer, with a soft suspended shadow - 250 ms.

The past receipt never lands on the silver tray.

### Replace a past single selection

1. Current floating receipt tilts slightly away - 100 ms.
2. It travels back to the filed archive stack - 450-600 ms.
3. It aligns with the stack and lowers beneath the top receipt - 300-400 ms.
4. After it seats, the newly selected receipt exits the filed archive stack using the normal extraction sequence.

Do not cross the two receipts through each other.

### Past multi-select

- First receipt floats centered.
- Adding a second shifts the first toward the left while the second exits to the right.
- Maximum two floating receipts.
- Selecting a third returns the earliest-selected receipt to the filed archive stack first; the remaining receipt shifts smoothly into its retained position; the third exits into the open position.
- No more than two full receipts are visible in inspection positions.

### Month change

1. Return all floating past receipts to the filed archive stack in selection order, with 80-120 ms overlap allowed.
2. After they seat, travel focus/view back to Month.
3. Month sheet rotates/scrolls like a paper dial - 450-650 ms.
4. New month stops with selected/default row aligned to the black frame.

### Future date selection

1. Selected date aligns in Month frame.
2. Desktop: future paper enters the tray/work position while camera stays fixed.
3. Smartphone/iPad: viewpoint moves directly Month to tray; do not visit the filed archive stack.
4. Existing receipt rises from the chronological stack; a date without tasks shows no receipt.

### Creating a future receipt

When the first task is entered, create paper visually beneath Today in chronological position:

1. Thin paper edge appears from beneath adjacent sheets - 180 ms.
2. Paper slides into stack - 300-420 ms.
3. Selected future paper lifts to editing position - 280-360 ms.
4. On editing completion/page change, future paper lowers and Today returns to the top - 350-500 ms.

## 6. Past correction motion

- Pressing the correction-request control immediately unlocks direct editing.
- Use a restrained 160 ms border/ink-state change to signal editability; no approval animation occurs yet.
- Task correction reapproval uses the red manual stamp sequence, then returns the receipt to the filed archive stack.
- Approval cancellation removes the existing stamp through a short dry-ink lift/fade (200-280 ms), then moves the receipt to the tray. This represents an explicit state change, not ordinary history viewing.

## 7. Roadmap page turn

Precondition: all current edits save successfully. Failed save means no page movement.

### Desktop two-page spread

1. Page corner/outer edge lifts - 120-180 ms.
2. Page bends around a vertical turning axis - 450-550 ms.
3. Front content becomes hidden at approximately 90 degrees; next-page content appears on reverse/underlying sheet.
4. Page lands with a soft contact shadow - 180-240 ms.
5. Ledger thickness/page-edge stack updates subtly.

Target total: 750-950 ms. Avoid glossy 3D book effects or excessive curl.

### Smartphone/iPad single page

Show only one page. The current page lifts and passes laterally/forward while the next half-page settles into the same reading position. Smartphone target 650-850 ms; iPad 600-750 ms. Never reveal a full desktop spread.

If changing a milestone's date moves it to another year, fade/slide that row out only after save, update the destination page, and do not automatically turn unless the user's navigation requires it.

## 8. Today encouragement and new same-day receipt

After manual approval settles into the filed stack, the tray receives a small receipt-like encouragement paper:

- Paper slides/lifts into the tray over 300-420 ms.
- English encouragement text is already printed; do not type it letter by letter.
- If `+ TASK` is used, the note moves aside/down and a fresh same-date receipt emerges over 350-500 ms.

Only the latest same-day approved receipt is visible under the Today tray. Older same-day approved receipts remain filed in Archive.

## 9. Direct-edit micro-interactions

- Focus: ink cursor and a subtle dotted-line emphasis, 100-140 ms.
- Auto-save pending: no spinner over the paper; expose quiet accessible status outside the writing line.
- Save success: no toast for routine saves.
- Drag reorder: receipt row behaves like paper text, with 2-4 px lift and slightly stronger shadow; no elastic bounce.
- `Enter`: editing finishes with a short cursor fade.
- `Shift+Enter`: normal multiline continuation.
- Empty task at approval disappears before stamping in a compact 140-200 ms collapse.

## 10. Interruption and resume

Persist animation bookkeeping separately from domain state:

- `not_started`: committed but deferred; play at next safe Today visit.
- `started`: visual sequence began. If interrupted, mark presentation complete and show final state next time.
- `completed`: never replay.

Navigation controls are unavailable during active motion. Back/cancel snaps to final committed state. Never roll back approval, correction, receipt creation, or page data because motion was interrupted.

## 11. Reduced motion

With `prefers-reduced-motion: reduce`:

- No viewpoint travel, zoom, sway, flex, simulated page curl, sliding stack motion, or bundle wobble.
- Use 120-200 ms opacity/crossfade and direct layout changes.
- Preserve the ordered semantic feedback: saved to stamped/finalized to archived.
- Focus management and screen-reader status must announce the final state.

## 12. Low-performance / no WebGL

Use CSS transforms and static 2D object layers. Replace any needle or piercing idea with receipt fade/translate into the under-tray filed stack. Replace camera travel with station crossfades. Replace ledger curl with a horizontal crossfade/slide. Do not disable any product operation.

## 13. Assets Google Stitch should produce

Stitch should generate consistent static source states, not implementation logic:

1. Today before approval.
2. Manual red stamp at contact.
3. Automatic orange stamp at contact.
4. Receipt lifted above tray.
5. Receipt sliding under tray.
6. Receipt settled in filed stack.
7. Two/three-layer pending bundle.
8. Archive Month-focused view.
9. Past receipt floating centered.
10. Two past receipts floating left/right.
11. Future receipt editing above tray stack.
12. Roadmap page at start, mid-turn, and end.
13. Profile Personal Registry with Preferences peeking and overlaid.
14. Reduced-motion final states matching the same layouts.

Every state must preserve the existing warm white, black ink, silver metal, receipt paper, typography, scale, and navigation from the supplied references.
