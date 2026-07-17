import type { Receipt } from "@/lib/domain";
import { ReceiptPaper } from "./ReceiptPaper";

export type ApprovalPhase = "stamp" | "lift" | "slide" | "tuck" | "settle";

export type ApprovalMotion = {
  receipt: Receipt;
  receiptIds: string[];
  kind: "manual" | "automatic";
  phase: ApprovalPhase;
};

export const APPROVAL_SEQUENCE: ApprovalPhase[] = ["stamp", "lift", "slide", "tuck", "settle"];

export const APPROVAL_DURATIONS: Record<ApprovalPhase, number> = {
  stamp: 670,
  lift: 320,
  slide: 620,
  tuck: 180,
  settle: 450,
};

export function ApprovalMotionLayer({ motion }: { motion: ApprovalMotion }) {
  const bundled = motion.receiptIds.length > 1;
  return (
    <div className={`approval-motion phase-${motion.phase}`} aria-live="polite">
      <div className="motion-paper">
        {bundled && <div className="bundle-layer layer-2" aria-hidden="true" />}
        {bundled && <div className="bundle-layer layer-1" aria-hidden="true" />}
        <ReceiptPaper
          receipt={motion.receipt}
          editable={false}
          onTask={() => undefined}
          onDragStart={() => undefined}
          onDropTask={() => undefined}
        />
        <div className={`physical-stamp ${motion.kind}`}>
          APPROVED
          <small>{motion.kind === "automatic" ? "SYSTEM" : "USER"} FINALIZED</small>
        </div>
      </div>
      <span className="motion-status">
        {motion.phase === "stamp" && "STAMPING RECEIPT"}
        {motion.phase === "lift" && "LIFTING RECEIPT"}
        {motion.phase === "slide" && "SLIDING UNDER TRAY"}
        {motion.phase === "tuck" && "TUCKING INTO FILED STACK"}
        {motion.phase === "settle" && "ARCHIVED"}
      </span>
    </div>
  );
}
