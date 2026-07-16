import { addDays, compareDateKeys, todayKey } from "./date";

export type Screen = "today" | "archive" | "roadmap" | "profile";
export type ApprovalKind = "manual" | "automatic";

export type Task = {
  id: string;
  body: string;
  startTime: string;
  completed: boolean;
  rolloverCount: number;
  updatedAt: string;
  editStartedAt?: string;
};

export type Receipt = {
  id: string;
  dateKey: string;
  focus: string;
  tasks: Task[];
  approvedAt?: string;
  processedAt?: string;
  approvalKind?: ApprovalKind;
  pendingAnimation?: boolean;
  animationState?: "not_started" | "started" | "completed";
  encouragement?: string;
  // Past-correction session: keeps the receipt editable despite its date and
  // shields it from automatic stale approval until it is reapproved.
  correctionMode?: boolean;
};

export type Milestone = {
  id: string;
  body: string;
  dateKey: string;
  completed: boolean;
  updatedAt: string;
};

export type Profile = {
  name: string;
  email: string;
  timeZone: string;
  focusArea: string;
  rhythm: string;
  verified: boolean;
  photoDataUrl?: string;
  pushEnabled: boolean;
};

export type Session = {
  signedIn: boolean;
  email: string;
};

export type AppState = {
  version: 1;
  profile: Profile;
  session: Session;
  receipts: Receipt[];
  roadmap: Milestone[];
  selectedArchiveDate: string;
  selectedRoadmapYear: number;
};

export function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createTask(body = ""): Task {
  const now = new Date().toISOString();
  return {
    id: createId("task"),
    body,
    startTime: "",
    completed: false,
    rolloverCount: 0,
    updatedAt: now,
    editStartedAt: now,
  };
}

export function createMilestone(body = "", dateKey: string): Milestone {
  return {
    id: createId("milestone"),
    body,
    dateKey,
    completed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function createReceipt(dateKey: string): Receipt {
  return {
    id: createId("receipt"),
    dateKey,
    focus: "Career Deep Work",
    tasks: [],
  };
}

export function initialState(): AppState {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo";
  const today = todayKey(timeZone);
  const year = Number(today.slice(0, 4));

  return {
    version: 1,
    profile: {
      name: "YUZU MATSUMOTO",
      email: "",
      timeZone,
      focusArea: "Career Deep Work",
      rhythm: "Weekday Builder",
      verified: false,
      pushEnabled: false,
    },
    session: {
      signedIn: false,
      email: "",
    },
    receipts: [
      {
        ...createReceipt(today),
        tasks: [
          { ...createTask("Research target roles and required skills"), completed: true, startTime: "09:15" },
          { ...createTask("Update portfolio case study (1)"), completed: true, startTime: "10:40" },
          { ...createTask("Reach out to 2 potential mentors"), startTime: "14:30" },
          { ...createTask("Study advanced SQL (30 min)"), startTime: "16:00" },
          { ...createTask("Write tomorrow's plan"), startTime: "17:30" },
        ],
      },
      {
        ...createReceipt(addDays(today, -1)),
        tasks: [
          { ...createTask("Review application pipeline"), completed: true, startTime: "09:30" },
          { ...createTask("Draft interview notes"), completed: true, startTime: "11:00" },
          { ...createTask("Plan tomorrow"), completed: true, startTime: "17:20" },
        ],
        approvedAt: `${addDays(today, -1)}T00:00:00.000Z`,
        processedAt: new Date().toISOString(),
        approvalKind: "manual",
      },
    ],
    roadmap: [
      { ...createMilestone("Research industry & roles", `${year}-02-01`), completed: true },
      { ...createMilestone("Build core technical skills", `${year}-03-01`), completed: true },
      { ...createMilestone("Create portfolio case study (1)", `${year}-04-01`), completed: true },
      { ...createMilestone("Create portfolio case study (2)", `${year}-05-01`), completed: true },
      createMilestone("Apply for internships", `${year}-07-01`),
      createMilestone("Complete internship", `${year}-08-01`),
      createMilestone("Reflection & feedback", `${year}-09-01`),
    ],
    selectedArchiveDate: today,
    selectedRoadmapYear: year,
  };
}

export function getActiveReceipt(state: AppState) {
  const today = todayKey(state.profile.timeZone);
  const todaysReceipts = state.receipts
    .filter((receipt) => receipt.dateKey === today)
    .sort((a, b) => a.id.localeCompare(b.id));
  return todaysReceipts.find((receipt) => !receipt.approvedAt) ?? null;
}

export function ensureActiveReceipt(state: AppState) {
  const active = getActiveReceipt(state);
  if (active) return state;
  const receipt = createReceipt(todayKey(state.profile.timeZone));
  return { ...state, receipts: [...state.receipts, receipt] };
}

export function findReceipt(state: AppState, receiptId: string) {
  return state.receipts.find((receipt) => receipt.id === receiptId) ?? null;
}

export function visibleFutureReceipts(state: AppState) {
  const today = todayKey(state.profile.timeZone);
  return state.receipts
    .filter(
      (receipt) =>
        compareDateKeys(receipt.dateKey, today) > 0 &&
        receipt.tasks.some((task) => task.body.trim() !== ""),
    )
    .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey))
    .slice(0, 10);
}

// Spec ("Future receipts and tray"): removing all tasks removes the receipt.
// Runs on navigation so a receipt is not destroyed mid-edit; today's receipt
// keeps its empty rows ("Empty rows remain editable during the day").
export function pruneEmptyFutureReceipts(state: AppState): AppState {
  const today = todayKey(state.profile.timeZone);
  const isEmptyFuture = (receipt: Receipt) =>
    !receipt.approvedAt &&
    compareDateKeys(receipt.dateKey, today) > 0 &&
    receipt.tasks.every((task) => task.body.trim() === "");
  if (!state.receipts.some(isEmptyFuture)) return state;
  return { ...state, receipts: state.receipts.filter((receipt) => !isEmptyFuture(receipt)) };
}

export function approveReceipt(state: AppState, receiptId: string, kind: ApprovalKind): AppState {
  const now = new Date().toISOString();
  let rolloverTasks: Task[] = [];
  let approvedDateKey = "";
  const receipts = state.receipts.flatMap((receipt) => {
    if (receipt.id !== receiptId || receipt.approvedAt) return [receipt];
    approvedDateKey = receipt.dateKey;
    const filedTasks = receipt.tasks.filter((task) => task.body.trim() !== "");
    if (filedTasks.length === 0) return [];
    rolloverTasks = filedTasks
      .filter((task) => !task.completed)
      .map((task) => ({
        ...task,
        startTime: "",
        rolloverCount: task.rolloverCount + 1,
        updatedAt: now,
      }));
    return [
      {
        ...receipt,
        tasks: filedTasks,
        approvedAt: `${receipt.dateKey}T00:00:00.000Z`,
        processedAt: now,
        approvalKind: kind,
        pendingAnimation: true,
        animationState: "not_started" as const,
        encouragement: kind === "manual" ? "KEEP BUILDING. CONSISTENCY COMPOUNDS." : undefined,
      },
    ];
  });

  if (rolloverTasks.length === 0) return { ...state, receipts };

  // Roll over to the day after the approved receipt, but never into the past —
  // stale receipts approved after midnight carry their tasks into today.
  const today = todayKey(state.profile.timeZone);
  const nextDay = addDays(approvedDateKey, 1);
  const target = compareDateKeys(nextDay, today) < 0 ? today : nextDay;
  const existingTarget = receipts.find((receipt) => receipt.dateKey === target && !receipt.approvedAt);
  if (existingTarget) {
    return {
      ...state,
      receipts: receipts.map((receipt) => {
        if (receipt.id !== existingTarget.id) return receipt;
        const existingIds = new Set(receipt.tasks.map((task) => task.id));
        return {
          ...receipt,
          tasks: [...rolloverTasks.filter((task) => !existingIds.has(task.id)), ...receipt.tasks],
        };
      }),
    };
  }

  return {
    ...state,
    receipts: [{ ...createReceipt(target), tasks: rolloverTasks }, ...receipts],
  };
}

export function staleReceipts(state: AppState) {
  const today = todayKey(state.profile.timeZone);
  return state.receipts.filter(
    (receipt) =>
      !receipt.approvedAt &&
      !receipt.correctionMode &&
      compareDateKeys(receipt.dateKey, today) < 0,
  );
}

export function approveStaleReceipts(state: AppState): AppState {
  return staleReceipts(state).reduce(
    (current, receipt) => approveReceipt(current, receipt.id, "automatic"),
    state,
  );
}

// Past correction (spec "Past correction"): the correction request unlocks
// direct editing immediately; no correction history is retained.
export function requestCorrection(state: AppState, receiptId: string): AppState {
  return {
    ...state,
    receipts: state.receipts.map((receipt) =>
      receipt.id === receiptId ? { ...receipt, correctionMode: true } : receipt,
    ),
  };
}

// Mistaken approval: cancel the approval and return the receipt to an
// editable tray state despite its past date.
export function cancelApproval(state: AppState, receiptId: string): AppState {
  return {
    ...state,
    receipts: state.receipts.map((receipt) => {
      if (receipt.id !== receiptId || !receipt.approvedAt) return receipt;
      return {
        ...receipt,
        correctionMode: true,
        approvedAt: undefined,
        processedAt: undefined,
        approvalKind: undefined,
        pendingAnimation: undefined,
        animationState: undefined,
        encouragement: undefined,
      };
    }),
  };
}

// Task correction reapproval: red manual stamp, approval time set to the
// reapproval time, then the receipt becomes read-only again. No rollover —
// this finalizes a past record, not the current day.
export function reapproveReceipt(state: AppState, receiptId: string): AppState {
  const now = new Date().toISOString();
  return {
    ...state,
    receipts: state.receipts.flatMap((receipt) => {
      if (receipt.id !== receiptId) return [receipt];
      const filedTasks = receipt.tasks.filter((task) => task.body.trim() !== "");
      if (filedTasks.length === 0) return [];
      return [
        {
          ...receipt,
          tasks: filedTasks,
          correctionMode: undefined,
          approvedAt: now,
          processedAt: now,
          approvalKind: "manual" as const,
          pendingAnimation: false,
          animationState: "completed" as const,
        },
      ];
    }),
  };
}

// MOTION spec §10: a sequence that already began ("started") is never replayed
// after an interruption — the next visit shows the final state.
export function completeInterruptedAnimations(state: AppState): AppState {
  if (!state.receipts.some((receipt) => receipt.animationState === "started")) return state;
  return {
    ...state,
    receipts: state.receipts.map((receipt) =>
      receipt.animationState === "started"
        ? { ...receipt, animationState: "completed" as const, pendingAnimation: false }
        : receipt,
    ),
  };
}

export function setReceiptAnimationState(
  state: AppState,
  receiptId: string,
  animationState: Receipt["animationState"],
): AppState {
  return {
    ...state,
    receipts: state.receipts.map((receipt) =>
      receipt.id === receiptId
        ? {
            ...receipt,
            animationState,
            pendingAnimation: animationState !== "completed",
          }
        : receipt,
    ),
  };
}
