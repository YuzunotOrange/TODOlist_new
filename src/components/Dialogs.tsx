export function DateChangeDialog({ onDefer, onConfirm }: { onDefer: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-anchor" role="presentation">
      <section className="approval-dialog" role="dialog" aria-labelledby="date-change-title">
        <h2 id="date-change-title">The date has changed.</h2>
        <p>Approve and archive this receipt now?</p>
        <p>Unfinished tasks will be moved to today.</p>
        <div>
          <button autoFocus onClick={onDefer}>NO, IN 30 MINUTES</button>
          <button onClick={onConfirm}>YES, APPROVE</button>
        </div>
      </section>
    </div>
  );
}

export function ApprovalDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-anchor" role="presentation">
      <section className="approval-dialog" role="dialog" aria-labelledby="approval-title">
        <h2 id="approval-title">Approve today&apos;s receipt?</h2>
        <p>Once approved, it will be archived and can no longer be edited.</p>
        <p>Unfinished tasks will be moved to tomorrow.</p>
        <div>
          <button autoFocus onClick={onCancel}>NO, GO BACK</button>
          <button onClick={onConfirm}>YES, APPROVE</button>
        </div>
      </section>
    </div>
  );
}
