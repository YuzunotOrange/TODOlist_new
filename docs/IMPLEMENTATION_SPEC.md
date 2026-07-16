# TO DONE — Finalized implementation specification

## Product and navigation

TO DONE contains Login, Today, Archive, Roadmap, and Profile/Preferences. There is no Career or Company screen.

Desktop left navigation contains TODAY, ARCHIVE, ROADMAP, PROFILE, `+ TASK`, APPROVE, and SIGN OUT. APPROVE and SIGN OUT appear together. APPROVE is enabled only when Today has an active receipt; elsewhere it stays visible but disabled.

Smartphone/iPad navigation is collapsible. Collapsed APPROVE is a stamp icon. `+ TASK` creates one empty directly editable row; it never opens an input screen.

## Today and direct editing

Today shows the active receipt on a silver tray. Approved same-day receipts are filed under the tray, with only the latest approved receipt visibly peeking out. Older same-day approved receipts remain available in Archive.

The silver tray must be rendered from `public/tray.png` as an image-backed surface. Use CSS masking to fade the left/right/bottom edges, `background-size: 100%` for responsive scaling, and `drop-shadow` for lift. Do not recreate the tray's metal texture with CSS gradients alone. The dark printer/slot detail is a separate CSS layer above the tray surface.

- Directly edit task body, start time, checkbox, and order.
- `Enter` finishes editing; `Shift+Enter` adds a newline.
- Only `+ TASK` adds another task.
- Empty rows remain editable during the day.
- Text auto-saves 500 ms after last input.
- Checkbox, time change, drag end, blur, and navigation save immediately.
- Save in-progress text on page close.
- APPROVE saves latest content first.
- At approval, omit empty tasks from count, archive, and rollover.
- If automatic approval becomes due during drag, wait for drag end/save; record approval at midnight.
- Concurrent edits: the edit session with the later start time wins; older overlapping saves cannot overwrite it.

## Approval

APPROVE targets only the active Today receipt. Future Archive receipts cannot be approved. Approval means a daily record is finalized, not necessarily user-reviewed.

- Manual stamp: red.
- Automatic stamp: orange.
- Commit data before animation; stamp before the receipt slides into the visible under-tray filed stack.
- A zero-task day creates/stores/approves no receipt. Archive shows `NO RECEIPT FILED` and `NO TASKS WERE RECORDED ON THIS DATE.`

If unfinished tasks exist, manual approval asks:

> Approve today’s receipt?  
> Once approved, it will be archived and can no longer be edited.  
> Unfinished tasks will be moved to tomorrow.

Use `YES, APPROVE` and `NO, GO BACK`; initial keyboard focus is NO. Editing remains possible while open. On YES, retrieve/save the newest state, including another device's changes, then approve. With no unfinished tasks, approve immediately without confirmation.

After mid-day manual approval, show an English encouragement note on the tray. The approved stamp remains permanently on the filed receipt. Adding another task that day creates a new same-date active receipt that can be independently approved. If multiple receipts are approved on the same day, Today shows only the latest filed receipt under the tray; the rest are available in Archive.

## Date boundary and automatic approval

Use midnight in the Profile timezone. A timezone change changes the date basis.

At midnight while open/editing or while approval confirmation is visible, ask:

> The date has changed.  
> Approve and archive this receipt now?  
> Unfinished tasks will be moved to today.

Use `YES, APPROVE` and `NO, IN 30 MINUTES`.

- YES approves now.
- NO or no response automatically approves at 00:30.
- Manual approval wins races; approval is idempotent and exactly once.
- Official approval timestamp is 00:00; store actual processing time separately.
- Approval data commits regardless of current screen.
- On Roadmap/Profile/modal/editing, defer visual animation to the next safe Today visit.
- If closed, play deferred animation on next Today visit.
- Multiple pending receipts become one compressed bundle with two or three visible layers and slide into the filed stack together.
- Interrupted animation is not replayed; next visit shows final state.

## Unfinished rollover

Approve first, then roll over. The archived receipt keeps unchecked tasks.

- Add carried tasks to the top; original order need not remain.
- Remove scheduled time; date-only tasks also carry.
- Preserve task ID.
- Same task already registered tomorrow is the same task, not a duplicate.
- Carried task is highest priority without a time.
- Notify at 09:00, 12:00, and 14:00 until completed/deleted.

At seven rollovers, ask whether to delete. YES deletes current/future active instances. NO continues and starts another seven-rollover cycle. No answer by 24:00 that day auto-deletes. Past approved records remain. Deletion cancels future notifications and rollover.

## Future receipts and tray

Select a future Archive date and edit directly. Selection alone creates nothing; first task creates the receipt. Removing all tasks removes the receipt.

Tray order is Today, tomorrow, then later dates chronologically. Today returns to top after future editing and whenever Today opens.

Physically display Today plus at most ten future receipts. The visual layer order is Today active list, future lists, then approved filed receipts under the tray. More future receipts may exist in data and be edited but stay off-tray. Nearest dates have priority; an off-tray receipt appears as its preceding day arrives or visible count drops below ten. On n→n+1, n archives and n+1 becomes top.

## Archive

Archive has Month selector, silver-tray work area, and filed archive stack. Month scrolls/rotates like a dial; selected date aligns to a thin black frame. Each date shows total tasks, completed count, and receipt presence.

- Today: view/edit same live data as Today. Approved same-date sheet is read-only; newer active sheet is editable.
- Past: receipt leaves the filed archive stack and floats in front, read-only.
- Future: Month to tray, editable.
- No-task past date: show the no-receipt message.

Normal selection swaps one receipt. Multi-select exists only for past receipts and maxes at two: one centered, two left/right. Selecting a third returns the earliest selected to the filed archive stack and replaces it. Changing month returns all viewed receipts and clears selection. In single mode, return current receipt before extracting next. Closing while viewing resets presentation state; next open starts with all receipts in the filed archive stack.

Past receipt details, attachments, and external links are viewable; editing is blocked except correction.

### Past correction

Select from the filed archive stack and press the correction-request button; editing starts immediately without another confirmation.

- Task correction: edit, manually reapprove red, set approval time to reapproval time, return to the filed archive stack.
- Mistaken approval: cancel approval, return to tray, allow editing despite past date.
- Retain no correction history; only current content/approval remains.
- Reapproved receipt becomes read-only.

## Roadmap

Archival ledger for goals/milestones, with no approval, stamp, or filed receipt stack. Directly edit year, section, milestone, and date.

- Auto-save text after 500 ms.
- All past/current/future pages remain editable.
- No change history; store current content only.
- Default range: current year through three years ahead, four years total.
- Older years remain reachable backward.
- Desktop: two-page spread. Smartphone/iPad: one page.
- Changing a milestone date to another year moves it automatically and sorts by date.
- Page navigation saves immediately and turns only after success; failed save prevents turn.

## Profile and authentication

Personal Registry stays fixed. Preferences peeks from an edge and overlays Personal Registry when tapped. Profile timezone drives date boundaries.

Allow profile photo upload, replacement, deletion, square crop, and monochrome/dithered display; use a placeholder when absent.

Login keeps the silver-tray authentication-receipt design. Accept Gmail and non-Gmail addresses, but require email verification. Sign out disables push only on that device.

## Browser push notifications

No task email and no Gmail API. Use browser Web Push only.

- Timed task: exactly 30 and 10 minutes before start; none at start.
- Date-only task: no regular notification.
- Carried priority task: 09:00, 12:00, 14:00.
- Before send, suppress if completed, deleted, rescheduled, or no longer active.
- Cancel stale notifications on rollover/approval.
- Manual rollover schedules next-day priority notifications immediately.
- Suppress old-date notifications around/after automatic approval.
- Target PC and iPhone, not iPad.
- PC may work without PWA install where supported.
- iPhone requires Home Screen PWA for Web Push.
- Send to all permitted logged-in PC/iPhone subscriptions.
- Logout invalidates only that device subscription.

On notification tap, follow persistent task ID. If carried into Today, open Today and highlight it. If only in an approved receipt, open that Archive date read-only. If completed/deleted, do not open stale editing UI.
