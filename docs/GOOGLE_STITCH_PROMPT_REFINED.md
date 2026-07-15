# Google Stitch prompt - TO DONE visual source states

Create static UI reference images and motion key states for the existing responsive web app **TO DONE**.

Do not redesign the product. Do not add screens, controls, features, colors, icons, dashboard widgets, illustrations, or decorative elements that are not present in the supplied references or written specification.

Use the uploaded reference images as the visual source of truth. Use the written requirements only to resolve behavior, state, and motion meaning. If an uploaded image and written behavior disagree, preserve the visual family from the image but follow the written behavior.

## Product Identity

TO DONE is a tactile receipt-and-ledger task planning application. The interface must feel like physical objects staged on a warm gallery-white surface:

- thermal receipt paper
- brushed silver trays
- a steel spindle / needle for archived receipts
- red and orange physical ink stamps
- a heavy archival ledger
- monochrome registry papers
- sharp paper corners
- dotted separators
- realistic contact shadows
- subtle paper grain
- restrained mechanical motion states

Avoid:

- SaaS dashboards
- rounded app cards
- colorful badges
- glassmorphism
- glossy futuristic 3D
- decorative gradients
- playful bounce
- extra explanatory UI

## Visual Tokens

- Ink black: `#2b2622`
- Receipt white: `#fdf8f7`
- Background: warm gallery white, not blue-white
- Metal: neutral brushed silver with realistic restrained highlights
- Manual APPROVED stamp: red ink
- Automatic APPROVED stamp: orange ink
- Typography:
  - Receipt/data text: Courier Prime-style monospaced type
  - Brand headers: compact heavy sans serif with generous tracking

## Uploaded Images To Use

Use all uploaded images as references. Treat individual screen references as more authoritative than overview boards.

Expected image roles:

1. `desktop-primary.png` - desktop Today staging, tray, receipt, sidebar
2. `desktop-archive.png` - Archive month sheet, tray, spindle, floating receipt behavior
3. `desktop-roadmap.png` - desktop open ledger, metal base, two-page spread
4. `desktop-profile.png` - Personal Registry, Preferences paper, sign out placement
5. `desktop-overview.png` - desktop consistency only
6. `mobile-today.png` - smartphone Today: tray and active receipt only
7. `mobile-roadmap.png` - smartphone one-page Roadmap
8. `mobile-overview.png` - mobile consistency only
9. `login.png` - authentication receipt and tray
10. inspiration images - mood and object metaphor only, not exact layout

## Responsive Rules

Desktop:

- Fixed camera.
- Left sidebar is visible.
- Sidebar contains: TODAY, ARCHIVE, ROADMAP, PROFILE, `+ TASK`, APPROVE, SIGN OUT.
- Objects move within the stage.
- Do not move the camera for desktop approval or archive transitions.

Smartphone:

- Use collapsible / compact navigation.
- APPROVE becomes a stamp icon.
- Today shows only the tray and active receipt, not the spindle.
- Archive moves viewpoint between Month, tray, and spindle stations.
- Roadmap shows exactly one ledger page.
- Do not shrink the full desktop composition into the phone viewport.

iPad:

- Same station logic as smartphone.
- One-page Roadmap.
- Viewpoint travel is shorter and calmer than smartphone.

## Generate These Static Key States

Generate these as implementation source states for Codex. They are not new product screens. They are keyframes for animation implementation.

### Login

1. Login default state:
   - silver tray centered
   - authentication receipt on tray
   - fields: EMAIL, PASSCODE
   - black ENTER button
   - CREATE REGISTRY and FORGOT PASSCODE links
   - top-left TO DONE brand
   - top-right local time

### Today / Approval

2. Today before approval:
   - active editable receipt on silver tray
   - task rows with checkbox, task body, optional time
   - black `+ TASK` button
   - desktop sidebar visible
   - APPROVE available only for active Today receipt

3. Manual approval stamp impact:
   - red physical APPROVED stamp in contact with the receipt
   - stamp object or stamp shadow visible
   - receipt compressed very slightly
   - no bounce, no playful motion

4. Automatic approval stamp impact:
   - same as manual stamp impact, but orange ink

5. Receipt lifted above tray:
   - receipt raised 16-28 px equivalent
   - separated realistic shadow
   - only 1-2 degrees rotation

6. Receipt aligned above spindle:
   - receipt traveling from tray toward steel needle
   - leading edge aligned near upper center
   - no unrealistic folding

7. Receipt settled on spindle:
   - receipt pierced onto needle
   - stack visibly updated
   - settled with restrained physical rest

8. Deferred automatic approval bundle:
   - two or three visible offset receipt layers
   - orange stamp on top visible receipt
   - represents multiple pending automatic approvals as one compact bundle

9. Today after manual approval:
   - approved receipt is gone to spindle
   - tray contains small encouragement paper
   - text already printed, not typing
   - `+ TASK` can create a fresh same-date active receipt

### Archive

10. Archive Month-focused view:
   - Month sheet/dial visible
   - selected date aligned in thin black frame
   - row shows task total, completed count, and receipt presence
   - tray and spindle are staged consistently with desktop archive reference

11. Past receipt floating centered:
   - historical receipt removed from spindle
   - read-only inspection position
   - floating in front with suspended shadow
   - never placed on silver tray

12. Two past receipts floating:
   - max two visible inspection receipts
   - left/right arrangement
   - no third receipt visible in inspection position

13. Future receipt editing:
   - future receipt raised for direct editing above chronological tray stack
   - Today remains highest-priority sheet
   - selecting a future date alone does not create a receipt

14. No-receipt past date:
   - show no receipt filed state
   - exact wording:
     - `NO RECEIPT FILED`
     - `NO TASKS WERE RECORDED ON THIS DATE.`

### Roadmap

15. Desktop Roadmap default:
   - open heavy ledger on metal base
   - two-page spread
   - left page: CAREER LEDGER, current year foundation
   - right page: next year specialization and following year career entry
   - black book cover/edge visible
   - page thickness visible
   - `REVIEW ROADMAP ->` button outside ledger

16. Roadmap page turn start:
   - page corner or outer edge begins lifting
   - physical page, not digital card

17. Roadmap page turn midpoint:
   - page bending around vertical turning axis
   - front content hidden around 90 degrees
   - avoid glossy fantasy book effects

18. Roadmap page turn end:
   - next ledger page settled
   - page stack thickness updated subtly

19. Smartphone/iPad Roadmap:
   - exactly one page
   - no desktop spread
   - maintain readable object scale

### Profile

20. Desktop Profile:
   - Personal Registry fixed on silver tray
   - Preferences paper to the right
   - red outlined SIGN OUT button lower right
   - monochrome/dithered square profile image
   - metrics such as receipts filed, tasks completed, active days, current focus

21. Preferences peeking state:
   - Preferences paper peeks from edge before overlay
   - no new controls

22. Preferences overlay state:
   - Preferences overlaps Personal Registry
   - same paper language and shadows

### Reduced Motion / Fallback

23. Reduced-motion final states:
   - identical layout and meaning
   - no viewpoint travel, sway, flex, piercing physics, or page curl
   - use direct final composition suitable for short fade/crossfade

24. Low-performance / no-WebGL fallback states:
   - static 2D object layers
   - same product operations preserved
   - no feature removal

## Motion Character For Keyframes

When generating motion key states, make them suitable for these sequences:

- manual APPROVE total around 2.3 seconds
- stamp down is mechanical and restrained
- paper lift is subtle
- spindle travel follows a shallow arc
- needle piercing has a tiny resistance pause
- settle has one small sway at most
- Roadmap page turn is 750-850 ms
- Archive extraction returns current receipt before extracting the next

Do not include motion blur. Codex will interpolate these states.

## Output Requirements

Provide consistent static screens/keyframes. Keep:

- same object scale
- same sidebar language
- same paper dimensions
- same typography family
- same warm lighting
- same physical materials
- same navigation

Also provide a compact design-token summary:

- colors
- typography
- paper shadow
- tray metal
- stamp ink
- object depth/layering
- responsive composition notes

Do not provide product strategy, feature ideas, implementation code, or alternate designs.
