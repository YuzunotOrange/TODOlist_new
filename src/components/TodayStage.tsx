import type { AppState, Receipt, Task } from "@/lib/domain";
import { displayDate, todayKey } from "@/lib/date";
import { ApprovalMotion, ApprovalMotionLayer } from "./ApprovalMotionLayer";
import { FiledStack } from "./FiledStack";
import { ReceiptPaper } from "./ReceiptPaper";

export function TodayStage({
  state,
  receipt,
  futureReceipts,
  onAddTask,
  onTask,
  onApprove,
  onDragStart,
  onDropTask,
  approvalMotion,
}: {
  state: AppState;
  receipt: Receipt | null;
  futureReceipts: Receipt[];
  onAddTask: () => void;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onApprove: () => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
  approvalMotion: ApprovalMotion | null;
}) {
  const todaysApproved = state.receipts
    .filter((item) => item.dateKey === todayKey(state.profile.timeZone) && item.approvedAt)
    .sort((a, b) => (a.processedAt ?? a.approvedAt ?? a.id).localeCompare(b.processedAt ?? b.approvedAt ?? b.id));
  const latestApprovedToday = todaysApproved.at(-1) ?? null;
  const filedCount = state.receipts.filter((item) => item.approvedAt).length;

  return (
    <div className="object-grid today-grid">
      <div className="tray-column">
        <div className="metal-tray main-tray">
          {approvalMotion && <ApprovalMotionLayer motion={approvalMotion} />}
          {receipt ? (
            <ReceiptPaper receipt={receipt} editable onTask={onTask} onDragStart={onDragStart} onDropTask={onDropTask} />
          ) : (
            <div className="encouragement-paper">
              <h1>TO DONE</h1>
              <p>{latestApprovedToday?.encouragement ?? "KEEP BUILDING. CONSISTENCY COMPOUNDS."}</p>
              <span>{latestApprovedToday ? "APPROVED" : "NO ACTIVE RECEIPT"}</span>
            </div>
          )}
          <button className="tray-add" onClick={onAddTask}>+ TASK</button>
        </div>
        <FutureReceiptStack receipts={futureReceipts} />
        <FiledStack receipts={latestApprovedToday ? [latestApprovedToday] : []} variant="under" emptyLabel="NO FILED RECEIPT YET" />
      </div>
      <button className="review-button" disabled={!receipt} onClick={onApprove}>REVIEW DAY <span>-&gt;</span></button>
      <div className="archive-summary" aria-label="Archived receipts">
        <span>ARCHIVE HOLDS</span>
        <strong>{filedCount}</strong>
        <small>{filedCount === 1 ? "filed record" : "filed records"}</small>
      </div>
    </div>
  );
}

function FutureReceiptStack({ receipts }: { receipts: Receipt[] }) {
  if (receipts.length === 0) return null;
  return (
    <div className="future-stack-zone" aria-label="Future receipt stack">
      <span>FUTURE LISTS</span>
      <div className="future-stack">
        {receipts.slice(0, 3).map((receipt) => (
          <span key={receipt.id}>{displayDate(receipt.dateKey)}</span>
        ))}
      </div>
    </div>
  );
}
