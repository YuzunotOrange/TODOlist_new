# TO DONE

TO DONE is a tactile receipt-and-ledger task planning application.

The complete implementation handoff begins at [`docs/README.md`](./docs/README.md). It contains finalized behavior, visual rules, motion rules, responsive states, reference images, and Codex kickoff instructions.

## Development

```bash
npm install
npm run dev      # http://localhost:3000
```

## Quality checks

```bash
npm run lint     # ESLint (next/core-web-vitals + next/typescript)
npm test         # Vitest unit tests (domain and date logic)
npm run build    # production build incl. type check
```

CI runs the same three checks on every push and pull request (`.github/workflows/ci.yml`).

State persists in `localStorage` under `to-done-state-v1`; there is no backend in this prototype.
