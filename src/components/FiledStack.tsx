import type { Receipt } from "@/lib/domain";
import { displayDate, weekdayForKey } from "@/lib/date";

export function FiledStack({
  receipts,
  variant = "side",
  emptyLabel,
}: {
  receipts: Receipt[];
  variant?: "side" | "under";
  emptyLabel?: string;
}) {
  const visible = [...receipts]
    .sort((a, b) => (a.processedAt ?? a.approvedAt ?? a.id).localeCompare(b.processedAt ?? b.approvedAt ?? b.id))
    .slice(variant === "under" ? -1 : -5);
  return (
    <aside className={`filed-stack-zone ${variant}`} aria-label="Filed approved receipts">
      <div className="filed-stack-label">
        <span>{variant === "under" ? "UNDER-TRAY FILED" : "FILED ARCHIVE"}</span>
        <strong>{visible.length}</strong>
      </div>
      <div className="filed-stack">
        {visible.length > 0 ? (
          visible.map((receipt, index) => (
            <div key={receipt.id} className="filed-sheet" style={{ "--i": index } as React.CSSProperties}>
              <strong>TO DONE</strong>
              <small>DAILY RECORD</small>
              <dl>
                <dt>DATE</dt>
                <dd>{displayDate(receipt.dateKey)}</dd>
                <dt>DAY</dt>
                <dd>{weekdayForKey(receipt.dateKey)}</dd>
                <dt>ITEMS</dt>
                <dd>{receipt.tasks.length}</dd>
              </dl>
              <em
                className={receipt.approvalKind === "automatic" ? "auto" : ""}
                title={receipt.approvalKind === "automatic" ? "System finalized" : "User finalized"}
              >
                APPROVED
              </em>
            </div>
          ))
        ) : (
          <div className="filed-empty">{emptyLabel ?? "NO APPROVED RECEIPTS"}</div>
        )}
      </div>
    </aside>
  );
}
