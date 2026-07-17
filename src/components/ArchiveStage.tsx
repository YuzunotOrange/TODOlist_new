"use client";

import { useState } from "react";
import type { AppState, Receipt, Task } from "@/lib/domain";
import {
  compareDateKeys,
  daysInMonth,
  displayDate,
  keyForMonthDay,
  monthLabel,
  weekdayForKey,
} from "@/lib/date";
import { EyeIcon } from "./icons";
import { FiledStack } from "./FiledStack";
import { ReceiptPaper } from "./ReceiptPaper";

export function ArchiveStage({
  state,
  today,
  onSelectDate,
  onMonth,
  onAddTask,
  onTask,
  onDragStart,
  onDropTask,
  onCorrection,
}: {
  state: AppState;
  today: string;
  onSelectDate: (dateKey: string) => void;
  onMonth: (year: number, month: number) => void;
  onAddTask: () => void;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
  onCorrection: (action: "request" | "cancel" | "reapprove", receiptId: string) => void;
}) {
  const [viewNonce, setViewNonce] = useState(0);
  const [sheetIndex, setSheetIndex] = useState(-1);
  const [lastSelected, setLastSelected] = useState(state.selectedArchiveDate);
  const selected = state.selectedArchiveDate;
  const year = Number(selected.slice(0, 4));
  const month = Number(selected.slice(5, 7));
  const selectedReceipts = state.receipts.filter((receipt) => receipt.dateKey === selected);
  const isPastDate = compareDateKeys(selected, today) < 0;

  // Changing the selected date resets the pager (state adjustment during
  // render, per the React docs pattern).
  if (lastSelected !== selected) {
    setLastSelected(selected);
    setSheetIndex(-1);
  }

  // All same-date sheets stay reachable: approved ones in filing order, the
  // live active sheet (if any) last, browsable through the sheet pager.
  const ordered = [...selectedReceipts].sort((a, b) => {
    if (!a.approvedAt && b.approvedAt) return 1;
    if (a.approvedAt && !b.approvedAt) return -1;
    return (a.processedAt ?? a.approvedAt ?? a.id).localeCompare(b.processedAt ?? b.approvedAt ?? b.id);
  });
  const active = ordered.find((receipt) => !receipt.approvedAt) ?? null;
  const approved = ordered.find((receipt) => receipt.approvedAt) ?? null;
  // Today/future: the live active sheet takes priority and stays editable;
  // an approved same-date sheet is read-only. Past dates are read-only
  // unless a correction session is running.
  const defaultShown = isPastDate ? approved ?? active : active ?? approved;
  const defaultIndex = defaultShown ? ordered.findIndex((receipt) => receipt.id === defaultShown.id) : -1;
  const index = sheetIndex >= 0 && sheetIndex < ordered.length ? sheetIndex : defaultIndex;
  const shown = index >= 0 ? ordered[index] : null;
  const correcting = Boolean(shown?.correctionMode);
  const editable = Boolean(shown) && (correcting || (!isPastDate && !shown?.approvedAt));

  return (
    <div className="object-grid archive-grid">
      <MonthDial
        year={year}
        month={month}
        selected={selected}
        receipts={state.receipts}
        onSelectDate={onSelectDate}
        onMonth={onMonth}
        onViewReceipt={() => setViewNonce((value) => value + 1)}
      />
      <div className="metal-tray archive-tray">
        {shown ? (
          <div className="archive-sheet-area">
            <ReceiptPaper
              key={`${shown.id}-${viewNonce}`}
              receipt={shown}
              editable={editable}
              correcting={correcting}
              archive
              onTask={onTask}
              onDragStart={onDragStart}
              onDropTask={onDropTask}
            />
            {ordered.length > 1 && (
              <div className="sheet-pager" aria-label="Same-date receipts">
                <button
                  disabled={index <= 0}
                  onClick={() => setSheetIndex(index - 1)}
                  aria-label="Earlier receipt"
                >
                  &#8592;
                </button>
                <span>SHEET {index + 1} / {ordered.length}</span>
                <button
                  disabled={index >= ordered.length - 1}
                  onClick={() => setSheetIndex(index + 1)}
                  aria-label="Later receipt"
                >
                  &#8594;
                </button>
              </div>
            )}
            {isPastDate && shown.approvedAt && !correcting && (
              <div className="correction-actions">
                <button className="paper-link" onClick={() => onCorrection("request", shown.id)}>
                  REQUEST CORRECTION <span>-&gt;</span>
                </button>
              </div>
            )}
            {correcting && (
              <div className="correction-actions">
                <button className="reapprove-button" onClick={() => onCorrection("reapprove", shown.id)}>
                  REAPPROVE
                </button>
                {shown.approvedAt && (
                  <button className="paper-link" onClick={() => onCorrection("cancel", shown.id)}>
                    CANCEL APPROVAL
                  </button>
                )}
              </div>
            )}
          </div>
        ) : compareDateKeys(selected, today) < 0 ? (
          <NoReceipt dateKey={selected} />
        ) : (
          <div className="empty-future">
            <h2>NO RECEIPT YET</h2>
            <p>First task creates the future receipt.</p>
            <button onClick={onAddTask}>+ TASK</button>
          </div>
        )}
      </div>
      <FiledStack receipts={state.receipts.filter((item) => item.approvedAt)} />
    </div>
  );
}

function MonthDial({
  year,
  month,
  selected,
  receipts,
  onSelectDate,
  onMonth,
  onViewReceipt,
}: {
  year: number;
  month: number;
  selected: string;
  receipts: Receipt[];
  onSelectDate: (dateKey: string) => void;
  onMonth: (year: number, month: number) => void;
  onViewReceipt: () => void;
}) {
  const days = Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1);
  const counts = new Map<string, number>();
  receipts.forEach((receipt) => {
    if (!receipt.approvedAt) return;
    const completed = receipt.tasks.filter((task) => task.completed).length;
    counts.set(receipt.dateKey, (counts.get(receipt.dateKey) ?? 0) + completed);
  });

  function moveMonth(delta: number) {
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    onMonth(date.getUTCFullYear(), date.getUTCMonth() + 1);
  }

  return (
    <div className="month-zone">
      <section className="month-paper" key={`${year}-${month}`}>
        <h1>{monthLabel(year, month)}</h1>
        <div className="month-head">
          <span>DATE</span>
          <span aria-hidden="true" />
          <span>COMPLETED</span>
        </div>
        {days.map((day) => {
          const key = keyForMonthDay(year, month, day);
          return (
            <button key={key} className={selected === key ? "selected" : ""} onClick={() => onSelectDate(key)}>
              <span>{String(day).padStart(2, "0")}</span>
              <span>{weekdayForKey(key)}</span>
              <span>{counts.get(key) ?? "-"}</span>
            </button>
          );
        })}
      </section>
      <div className="month-actions">
        <button className="month-nav" onClick={() => moveMonth(-1)}>
          <span aria-hidden="true">&#8592;</span> PREV
        </button>
        <button className="view-receipt" onClick={onViewReceipt}>
          VIEW RECEIPT <EyeIcon />
        </button>
        <button className="month-nav" onClick={() => moveMonth(1)}>
          NEXT <span aria-hidden="true">&#8594;</span>
        </button>
      </div>
    </div>
  );
}

function NoReceipt({ dateKey }: { dateKey: string }) {
  return (
    <div className="no-receipt">
      <h2>NO RECEIPT FILED</h2>
      <p>NO TASKS WERE RECORDED ON THIS DATE.</p>
      <span>{displayDate(dateKey)}</span>
    </div>
  );
}
