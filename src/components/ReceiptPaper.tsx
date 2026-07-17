"use client";

import { useState } from "react";
import type { Receipt, Task } from "@/lib/domain";
import { displayDate, weekdayForKey } from "@/lib/date";

export function ReceiptPaper({
  receipt,
  editable,
  archive = false,
  correcting = false,
  onTask,
  onDragStart,
  onDropTask,
}: {
  receipt: Receipt;
  editable: boolean;
  archive?: boolean;
  correcting?: boolean;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
}) {
  const complete = receipt.tasks.filter((task) => task.completed && task.body.trim()).length;
  const total = receipt.tasks.filter((task) => task.body.trim()).length;

  return (
    <article
      className={`receipt-paper ${archive ? "archive-paper" : ""} ${receipt.approvedAt ? "approved" : ""} ${
        correcting ? "correcting" : ""
      }`}
    >
      <h1>TO DONE</h1>
      <p>{archive ? "DAILY RECORD" : "TODAY'S RECEIPT"}</p>
      <div className="dash" />
      <dl className="receipt-meta">
        <dt>DATE</dt>
        <dd>{displayDate(receipt.dateKey)}</dd>
        <dt>DAY</dt>
        <dd>{weekdayForKey(receipt.dateKey)}</dd>
        {archive && (
          <>
            <dt>ITEMS</dt>
            <dd>{total}</dd>
          </>
        )}
        <dt>FOCUS</dt>
        <dd>{receipt.focus}</dd>
      </dl>
      <div className="dash" />
      <div className="task-list">
        {receipt.tasks.map((task) => (
          <TaskRow
            key={task.id}
            receiptId={receipt.id}
            task={task}
            editable={editable}
            onTask={onTask}
            onDragStart={onDragStart}
            onDropTask={onDropTask}
          />
        ))}
      </div>
      <div className="dash" />
      <div className="progress-row">
        <span>PROGRESS</span>
        <span>{complete}/{total}</span>
      </div>
      <p className="thanks">THANK YOU FOR YOUR FOCUS</p>
      <div className="barcode" aria-hidden="true" />
      {receipt.approvedAt && (
        <div className={`stamp ${receipt.approvalKind === "automatic" ? "auto" : ""}`}>
          APPROVED
          <small>{receipt.approvalKind === "automatic" ? "SYSTEM" : "USER"} FINALIZED</small>
        </div>
      )}
    </article>
  );
}

function TaskRow({
  receiptId,
  task,
  editable,
  onTask,
  onDragStart,
  onDropTask,
}: {
  receiptId: string;
  task: Task;
  editable: boolean;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
}) {
  // ANIMATION_DETAILS §9: a dragged row behaves like paper — a 2–4 px lift
  // with a slightly stronger shadow, no elastic bounce.
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className={`task-row ${dragging ? "dragging" : ""}`}
      draggable={editable}
      onDragStart={() => {
        setDragging(true);
        onDragStart(task.id);
      }}
      onDragEnd={() => setDragging(false)}
      onDragOver={(event) => editable && event.preventDefault()}
      onDrop={() => editable && onDropTask(receiptId, task.id)}
    >
      <input
        type="checkbox"
        checked={task.completed}
        disabled={!editable}
        onChange={(event) => onTask(receiptId, task.id, { completed: event.target.checked })}
      />
      <textarea
        value={task.body}
        rows={1}
        disabled={!editable}
        placeholder="Task"
        onChange={(event) => onTask(receiptId, task.id, { body: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
      />
      <span
        className="rollover-mark"
        aria-label={task.rolloverCount > 0 ? `Carried over ${task.rolloverCount} day(s)` : undefined}
      >
        {task.rolloverCount > 0 ? "→" : ""}
      </span>
      <input
        type="time"
        value={task.startTime}
        disabled={!editable}
        onChange={(event) => onTask(receiptId, task.id, { startTime: event.target.value })}
      />
    </div>
  );
}
