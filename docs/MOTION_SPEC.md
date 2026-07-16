# TO DONE — Motion specification

Motion communicates state. Never animate before the corresponding data transition succeeds.

## Global

- Disable conflicting navigation and date actions while a sequence runs.
- Back/cancel immediately stops motion and snaps to the data-correct final state; do not reverse.
- Reload, close, or navigation after commit never undoes data.
- Desktop keeps the camera stable and animates objects.
- Smartphone moves the viewpoint between spatial stations.
- iPad uses the same station model with shorter movement.

## Approval

1. Persist newest receipt data.
2. Commit approval idempotently.
3. Stamp: red for manual, orange for automatic.
4. Slide receipt or pending bundle downward from the tray.
5. Tuck it into the visible under-tray filed stack.
6. Settle at final archived state.

On smartphone Today, keep the tray in view and slide the receipt into the under-tray filed stack after approval. Deferred automatic animation runs only on the next safe Today visit. Desktop does not move the camera.

If multiple receipts await animation, represent the full pending set as one compressed bundle with two or three visible paper layers and slide it into the filed stack once.

## Archive

- Past selection: Month → filed stack extraction → floating inspection.
- Future selection: Month → tray.
- Past replacement: current receipt returns, then next exits the filed archive stack.
- Third past selection: earliest of two returns, then third fills its position.
- Month change: all floating receipts return, then Month rotates.

Past receipts float in front and are not placed on the tray.

When a future date gets its first task, paper emerges into the tray stack in chronological position beneath Today. After editing, Today returns to the top.

## Roadmap

Save first, then animate a physical page turn. Desktop turns within a spread; smartphone/iPad transition one visible page. Failed save prevents the turn.

## Reduced motion and fallback

For `prefers-reduced-motion`, remove viewpoint travel, zoom, sway, flex, simulated page turn, and sliding stack motion. Use a short fade to the same final state.

When WebGL/Three.js is unavailable or performance is insufficient, use CSS/2D static objects, transforms, and short fades. Functionality must remain complete.

