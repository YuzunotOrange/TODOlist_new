import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AppState,
  Receipt,
  Task,
  approveReceipt,
  approveStaleReceipts,
  cancelApproval,
  completeInterruptedAnimations,
  createReceipt,
  createTask,
  ensureActiveReceipt,
  getActiveReceipt,
  initialState,
  pruneEmptyFutureReceipts,
  reapproveReceipt,
  requestCorrection,
  setReceiptAnimationState,
  staleReceipts,
  visibleFutureReceipts,
} from "./domain";

const NOW = new Date("2026-07-16T12:00:00Z");
const TODAY = "2026-07-16";
const YESTERDAY = "2026-07-15";
const TOMORROW = "2026-07-17";
const TWO_DAYS_AGO = "2026-07-14";

function makeTask(overrides: Partial<Task> = {}): Task {
  return { ...createTask("Task body"), ...overrides };
}

function makeReceipt(dateKey: string, overrides: Partial<Receipt> = {}): Receipt {
  return { ...createReceipt(dateKey), tasks: [makeTask()], ...overrides };
}

function approvedReceipt(dateKey: string, overrides: Partial<Receipt> = {}): Receipt {
  return makeReceipt(dateKey, {
    approvedAt: `${dateKey}T00:00:00.000Z`,
    processedAt: NOW.toISOString(),
    approvalKind: "manual",
    ...overrides,
  });
}

function makeState(receipts: Receipt[]): AppState {
  const base = initialState();
  return {
    ...base,
    profile: { ...base.profile, timeZone: "UTC" },
    receipts,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("approveReceipt", () => {
  it("stamps the official time at the receipt's midnight and keeps the processing time separately", () => {
    const receipt = makeReceipt(TODAY, { tasks: [makeTask({ completed: true })] });
    const next = approveReceipt(makeState([receipt]), receipt.id, "manual");
    const approved = next.receipts.find((item) => item.id === receipt.id)!;
    expect(approved.approvedAt).toBe(`${TODAY}T00:00:00.000Z`);
    expect(approved.processedAt).toBe(NOW.toISOString());
    expect(approved.approvalKind).toBe("manual");
    expect(approved.animationState).toBe("not_started");
  });

  it("is idempotent: an already approved receipt is untouched", () => {
    const receipt = approvedReceipt(TODAY);
    const state = makeState([receipt]);
    const next = approveReceipt(state, receipt.id, "manual");
    expect(next.receipts).toEqual(state.receipts);
  });

  it("drops empty-bodied tasks from the filed receipt", () => {
    const kept = makeTask({ completed: true });
    const receipt = makeReceipt(TODAY, { tasks: [kept, makeTask({ body: "   " })] });
    const next = approveReceipt(makeState([receipt]), receipt.id, "manual");
    const approved = next.receipts.find((item) => item.id === receipt.id)!;
    expect(approved.tasks).toHaveLength(1);
    expect(approved.tasks[0].id).toBe(kept.id);
  });

  it("removes the receipt entirely when no task has content (zero-task day stores no receipt)", () => {
    const receipt = makeReceipt(TODAY, { tasks: [makeTask({ body: "" }), makeTask({ body: "  " })] });
    const next = approveReceipt(makeState([receipt]), receipt.id, "manual");
    expect(next.receipts).toHaveLength(0);
  });

  it("rolls unfinished tasks to the next day with cleared start time and incremented rollover count", () => {
    const unfinished = makeTask({ completed: false, startTime: "14:30", rolloverCount: 1 });
    const done = makeTask({ completed: true });
    const receipt = makeReceipt(TODAY, { tasks: [done, unfinished] });
    const next = approveReceipt(makeState([receipt]), receipt.id, "manual");

    const tomorrow = next.receipts.find((item) => item.dateKey === TOMORROW)!;
    expect(tomorrow).toBeDefined();
    expect(tomorrow.approvedAt).toBeUndefined();
    expect(tomorrow.tasks).toHaveLength(1);
    expect(tomorrow.tasks[0].id).toBe(unfinished.id);
    expect(tomorrow.tasks[0].startTime).toBe("");
    expect(tomorrow.tasks[0].rolloverCount).toBe(2);
  });

  it("does not create a rollover receipt when everything is completed", () => {
    const receipt = makeReceipt(TODAY, { tasks: [makeTask({ completed: true })] });
    const next = approveReceipt(makeState([receipt]), receipt.id, "manual");
    expect(next.receipts.find((item) => item.dateKey === TOMORROW)).toBeUndefined();
  });

  it("merges rollover tasks into an existing unapproved target receipt without duplicates", () => {
    const unfinished = makeTask({ completed: false });
    const source = makeReceipt(TODAY, { tasks: [unfinished] });
    const existingTask = makeTask();
    const target = makeReceipt(TOMORROW, { tasks: [existingTask] });
    const next = approveReceipt(makeState([source, target]), source.id, "manual");

    const merged = next.receipts.find((item) => item.id === target.id)!;
    expect(merged.tasks.map((task) => task.id)).toEqual([unfinished.id, existingTask.id]);
    expect(next.receipts.filter((item) => item.dateKey === TOMORROW)).toHaveLength(1);
  });

  it("clamps stale rollovers into today, never into the past", () => {
    const unfinished = makeTask({ completed: false });
    const stale = makeReceipt(TWO_DAYS_AGO, { tasks: [unfinished] });
    const next = approveReceipt(makeState([stale]), stale.id, "automatic");
    const carried = next.receipts.find((item) => item.dateKey === TODAY)!;
    expect(carried).toBeDefined();
    expect(carried.tasks[0].id).toBe(unfinished.id);
  });

  it("rolls yesterday's receipt into today (yesterday + 1)", () => {
    const stale = makeReceipt(YESTERDAY, { tasks: [makeTask({ completed: false })] });
    const next = approveReceipt(makeState([stale]), stale.id, "automatic");
    expect(next.receipts.some((item) => item.dateKey === TODAY && !item.approvedAt)).toBe(true);
  });

  it("sets encouragement only for manual approval", () => {
    const manual = makeReceipt(TODAY, { tasks: [makeTask({ completed: true })] });
    const auto = makeReceipt(YESTERDAY, { tasks: [makeTask({ completed: true })] });
    const state = makeState([manual, auto]);
    const next = approveReceipt(approveReceipt(state, manual.id, "manual"), auto.id, "automatic");
    expect(next.receipts.find((item) => item.id === manual.id)!.encouragement).toBeTruthy();
    expect(next.receipts.find((item) => item.id === auto.id)!.encouragement).toBeUndefined();
  });
});

describe("staleReceipts / approveStaleReceipts", () => {
  it("selects only unapproved past receipts outside correction sessions", () => {
    const stale = makeReceipt(YESTERDAY);
    const correcting = makeReceipt(TWO_DAYS_AGO, { correctionMode: true });
    const todayActive = makeReceipt(TODAY);
    const future = makeReceipt(TOMORROW);
    const approved = approvedReceipt(YESTERDAY);
    const state = makeState([stale, correcting, todayActive, future, approved]);
    expect(staleReceipts(state).map((receipt) => receipt.id)).toEqual([stale.id]);
  });

  it("approves every stale receipt as automatic", () => {
    const staleA = makeReceipt(TWO_DAYS_AGO, { tasks: [makeTask({ completed: true })] });
    const staleB = makeReceipt(YESTERDAY, { tasks: [makeTask({ completed: true })] });
    const next = approveStaleReceipts(makeState([staleA, staleB]));
    expect(staleReceipts(next)).toHaveLength(0);
    for (const id of [staleA.id, staleB.id]) {
      const receipt = next.receipts.find((item) => item.id === id)!;
      expect(receipt.approvedAt).toBeDefined();
      expect(receipt.approvalKind).toBe("automatic");
    }
  });

  it("merges rollovers from multiple stale receipts into one today receipt", () => {
    const staleA = makeReceipt(TWO_DAYS_AGO, { tasks: [makeTask({ completed: false })] });
    const staleB = makeReceipt(YESTERDAY, { tasks: [makeTask({ completed: false })] });
    const next = approveStaleReceipts(makeState([staleA, staleB]));
    const todayReceipts = next.receipts.filter(
      (receipt) => receipt.dateKey === TODAY && !receipt.approvedAt,
    );
    expect(todayReceipts).toHaveLength(1);
    expect(todayReceipts[0].tasks).toHaveLength(2);
  });
});

describe("pruneEmptyFutureReceipts", () => {
  it("removes future receipts whose tasks are all empty", () => {
    const empty = makeReceipt(TOMORROW, { tasks: [makeTask({ body: "" })] });
    const next = pruneEmptyFutureReceipts(makeState([empty]));
    expect(next.receipts).toHaveLength(0);
  });

  it("keeps today's empty rows and non-empty future receipts", () => {
    const todayEmpty = makeReceipt(TODAY, { tasks: [makeTask({ body: "" })] });
    const futureFilled = makeReceipt(TOMORROW);
    const next = pruneEmptyFutureReceipts(makeState([todayEmpty, futureFilled]));
    expect(next.receipts).toHaveLength(2);
  });

  it("returns the same state object when nothing needs pruning", () => {
    const state = makeState([makeReceipt(TODAY)]);
    expect(pruneEmptyFutureReceipts(state)).toBe(state);
  });
});

describe("past correction", () => {
  it("requestCorrection flags the receipt for editing", () => {
    const receipt = approvedReceipt(YESTERDAY);
    const next = requestCorrection(makeState([receipt]), receipt.id);
    expect(next.receipts[0].correctionMode).toBe(true);
    expect(next.receipts[0].approvedAt).toBeDefined();
  });

  it("cancelApproval removes the approval but keeps the correction session", () => {
    const receipt = approvedReceipt(YESTERDAY);
    const next = cancelApproval(makeState([receipt]), receipt.id);
    const cancelled = next.receipts[0];
    expect(cancelled.approvedAt).toBeUndefined();
    expect(cancelled.processedAt).toBeUndefined();
    expect(cancelled.approvalKind).toBeUndefined();
    expect(cancelled.correctionMode).toBe(true);
  });

  it("a cancelled past receipt is shielded from automatic stale approval", () => {
    const receipt = approvedReceipt(YESTERDAY);
    const cancelled = cancelApproval(makeState([receipt]), receipt.id);
    expect(staleReceipts(cancelled)).toHaveLength(0);
    const afterAutoPass = approveStaleReceipts(cancelled);
    expect(afterAutoPass.receipts[0].approvedAt).toBeUndefined();
  });

  it("cancelApproval is a no-op on unapproved receipts", () => {
    const receipt = makeReceipt(YESTERDAY);
    const next = cancelApproval(makeState([receipt]), receipt.id);
    expect(next.receipts[0].correctionMode).toBeUndefined();
  });

  it("reapproveReceipt stamps the reapproval time, clears the session, and files manually", () => {
    const receipt = approvedReceipt(YESTERDAY, { correctionMode: true, approvalKind: "automatic" });
    const next = reapproveReceipt(makeState([receipt]), receipt.id);
    const reapproved = next.receipts[0];
    expect(reapproved.approvedAt).toBe(NOW.toISOString());
    expect(reapproved.processedAt).toBe(NOW.toISOString());
    expect(reapproved.approvalKind).toBe("manual");
    expect(reapproved.correctionMode).toBeUndefined();
    expect(reapproved.animationState).toBe("completed");
  });

  it("reapproveReceipt drops empty tasks and removes an all-empty receipt", () => {
    const receipt = makeReceipt(YESTERDAY, {
      correctionMode: true,
      tasks: [makeTask({ body: "" })],
    });
    const next = reapproveReceipt(makeState([receipt]), receipt.id);
    expect(next.receipts).toHaveLength(0);
  });
});

describe("animation bookkeeping", () => {
  it("completeInterruptedAnimations finalizes only started sequences", () => {
    const started = approvedReceipt(YESTERDAY, { pendingAnimation: true, animationState: "started" });
    const queued = approvedReceipt(TWO_DAYS_AGO, { pendingAnimation: true, animationState: "not_started" });
    const next = completeInterruptedAnimations(makeState([started, queued]));
    expect(next.receipts.find((item) => item.id === started.id)!.animationState).toBe("completed");
    expect(next.receipts.find((item) => item.id === started.id)!.pendingAnimation).toBe(false);
    expect(next.receipts.find((item) => item.id === queued.id)!.animationState).toBe("not_started");
  });

  it("completeInterruptedAnimations returns the same state when nothing was started", () => {
    const state = makeState([approvedReceipt(YESTERDAY, { animationState: "completed" })]);
    expect(completeInterruptedAnimations(state)).toBe(state);
  });

  it("setReceiptAnimationState keeps pendingAnimation until completed", () => {
    const receipt = approvedReceipt(YESTERDAY, { pendingAnimation: true, animationState: "not_started" });
    const started = setReceiptAnimationState(makeState([receipt]), receipt.id, "started");
    expect(started.receipts[0].pendingAnimation).toBe(true);
    const completed = setReceiptAnimationState(started, receipt.id, "completed");
    expect(completed.receipts[0].pendingAnimation).toBe(false);
  });
});

describe("active and future receipts", () => {
  it("getActiveReceipt returns today's unapproved receipt only", () => {
    const approved = approvedReceipt(TODAY);
    const active = makeReceipt(TODAY);
    const state = makeState([approved, active]);
    expect(getActiveReceipt(state)?.id).toBe(active.id);
  });

  it("ensureActiveReceipt creates a receipt for today when none is active", () => {
    const state = makeState([approvedReceipt(TODAY)]);
    const next = ensureActiveReceipt(state);
    expect(getActiveReceipt(next)).not.toBeNull();
    expect(getActiveReceipt(next)!.dateKey).toBe(TODAY);
  });

  it("visibleFutureReceipts sorts by date, skips whitespace-only receipts, and caps at ten", () => {
    const receipts: Receipt[] = [];
    for (let offset = 12; offset >= 1; offset -= 1) {
      const dateKey = `2026-07-${String(16 + offset).padStart(2, "0")}`;
      receipts.push(makeReceipt(dateKey));
    }
    receipts.push(makeReceipt(TOMORROW, { tasks: [makeTask({ body: "   " })] }));
    const visible = visibleFutureReceipts(makeState(receipts));
    expect(visible).toHaveLength(10);
    expect(visible[0].dateKey).toBe("2026-07-17");
    expect(visible.map((receipt) => receipt.dateKey)).toEqual(
      [...visible.map((receipt) => receipt.dateKey)].sort(),
    );
  });
});
