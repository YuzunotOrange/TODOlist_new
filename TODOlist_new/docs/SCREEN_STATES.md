# TO DONE — Screen and permission states

| Context | Display | Editable | APPROVE |
|---|---|---:|---:|
| Today, active | Tray + receipt | Yes | Enabled |
| Today, just approved | Encouragement paper | No | Disabled until new sheet |
| Archive, today active | Current receipt | Yes | Disabled |
| Archive, today approved | Historical receipt | No | Disabled |
| Archive, future with tasks | Future receipt | Yes | Disabled |
| Archive, future without tasks | No receipt yet | Adding first task allowed | Disabled |
| Archive, past | Floating receipt | No | Disabled |
| Archive, past correction | Floating/tray receipt | Yes | Disabled in nav |
| Archive, no-task past date | No-receipt message | No | Disabled |
| Roadmap | Ledger | Yes | Disabled |
| Profile/Preferences | Registry papers | Profile fields | Disabled |
| Login | Authentication receipt | Credentials | Hidden |

Important distinctions:

- One date can have multiple receipts after mid-day approval followed by more work.
- Physical placement is transient UI state; approval/archive state is persistent data state.
- Past approval cancellation is the explicit exception returning a past receipt to an editable tray state.
- Pending-animation flags are presentation bookkeeping; approval already committed.

