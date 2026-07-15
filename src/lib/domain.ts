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
    .filter((receipt) => compareDateKeys(receipt.dateKey, today) > 0 && receipt.tasks.length > 0)
    .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey))
    .slice(0, 10);
}

export function approveReceipt(state: AppState, receiptId: string, kind: ApprovalKind): AppState {
  const now = new Date().toISOString();
  let rolloverTasks: Task[] = [];
  const receipts = state.receipts.flatMap((receipt) => {
    if (receipt.id !== receiptId || receipt.approvedAt) return [receipt];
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

  const tomorrow = addDays(todayKey(state.profile.timeZone), 1);
  const existingTomorrow = receipts.find((receipt) => receipt.dateKey === tomorrow && !receipt.approvedAt);
  if (existingTomorrow) {
    return {
      ...state,
      receipts: receipts.map((receipt) => {
        if (receipt.id !== existingTomorrow.id) return receipt;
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
    receipts: [{ ...createReceipt(tomorrow), tasks: rolloverTasks }, ...receipts],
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
