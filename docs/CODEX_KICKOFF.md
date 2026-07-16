# Codex implementation instructions

Implement TO DONE from this repository. First read every file under `docs/` and inspect every image under `docs/reference-images/`. Use `ANIMATION_DETAILS.md` for exact motion sequencing. If Google Stitch source states are later added, treat them as keyframe references rather than new product requirements.

Constraints:

- Do not add features, screens, actions, or UI not specified.
- Preserve the tactile physical-object design; do not turn it into a component-library dashboard.
- Use Next.js App Router, TypeScript, and Tailwind CSS.
- Build desktop, iPad, and smartphone deliberately.
- Separate persisted domain state from transient motion state.
- Make approval and rollover idempotent and timezone-aware.
- Build reduced-motion and non-WebGL fallbacks from the start.
- Keep direct editing and autosave semantics exact.
- Stop and record a genuine ambiguity rather than inventing behavior.

Implementation order:

1. Project foundation, tokens, data model, timezone/date utilities, responsive shell.
2. Today editing, autosave, `+ TASK`, approval states.
3. Archive Month, past/future/current behavior, correction, multi-select.
4. Roadmap editing, year movement, save-gated page turns.
5. Profile/auth, timezone, profile photo, verification, sessions.
6. Approval/rollover backend workflows and notifications.
7. Stamp, under-tray filed stack, Archive transitions, ledger page motion.
8. Web Push/PWA and end-to-end verification.
