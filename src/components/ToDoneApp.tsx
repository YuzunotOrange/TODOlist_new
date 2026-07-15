"use client";

import { ChangeEvent, useEffect, useState } from "react";
import {
  AppState,
  Milestone,
  Receipt,
  Screen,
  Task,
  approveReceipt,
  createMilestone,
  createReceipt,
  createTask,
  ensureActiveReceipt,
  getActiveReceipt,
  initialState,
  setReceiptAnimationState,
  visibleFutureReceipts,
} from "@/lib/domain";
import {
  compareDateKeys,
  daysInMonth,
  displayDate,
  keyForMonthDay,
  monthLabel,
  todayKey,
  weekdayForKey,
} from "@/lib/date";
import { loadState, saveState } from "@/lib/storage";
import { PhysicalScene } from "./PhysicalScene";

const SCREENS: Screen[] = ["today", "archive", "roadmap", "profile"];

type ApprovalPhase = "stamp" | "lift" | "travel" | "pierce" | "settle";

type ApprovalMotion = {
  receipt: Receipt;
  kind: "manual" | "automatic";
  phase: ApprovalPhase;
};

export function ToDoneApp() {
  const [state, setState] = useState<AppState>(() => initialState());
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<Screen>("today");
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [passcode, setPasscode] = useState("");
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [approvalMotion, setApprovalMotion] = useState<ApprovalMotion | null>(null);

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const handle = window.setTimeout(() => saveState(state), 500);
    return () => window.clearTimeout(handle);
  }, [hydrated, state]);

  useEffect(() => {
    if (!hydrated) return;
    const saveNow = () => saveState(state);
    window.addEventListener("pagehide", saveNow);
    return () => window.removeEventListener("pagehide", saveNow);
  }, [hydrated, state]);

  const today = todayKey(state.profile.timeZone);
  const activeReceipt = getActiveReceipt(state);
  const approveEnabled =
    screen === "today" && Boolean(activeReceipt?.tasks.some((task) => task.body.trim() !== ""));
  const motionLocked = Boolean(approvalMotion);

  useEffect(() => {
    if (!approvalMotion) return;
    const sequence: ApprovalPhase[] = ["stamp", "lift", "travel", "pierce", "settle"];
    const durations: Record<ApprovalPhase, number> = {
      stamp: 670,
      lift: 320,
      travel: 600,
      pierce: 150,
      settle: 450,
    };
    const currentIndex = sequence.indexOf(approvalMotion.phase);
    const timeout = window.setTimeout(() => {
      const nextPhase = sequence[currentIndex + 1];
      if (nextPhase) {
        setApprovalMotion((current) => current && { ...current, phase: nextPhase });
        return;
      }
      commit((current) => setReceiptAnimationState(current, approvalMotion.receipt.id, "completed"));
      setApprovalMotion(null);
    }, durations[approvalMotion.phase]);
    return () => window.clearTimeout(timeout);
  }, [approvalMotion]);

  function commit(update: (current: AppState) => AppState) {
    setState((current) => {
      const next = update(current);
      saveState(next);
      return next;
    });
  }

  function signIn() {
    if (!loginEmail.trim() || !passcode.trim()) return;
    commit((current) => ({
      ...current,
      profile: { ...current.profile, email: loginEmail.trim(), verified: true },
      session: { signedIn: true, email: loginEmail.trim() },
    }));
  }

  function signOut() {
    commit((current) => ({
      ...current,
      profile: { ...current.profile, pushEnabled: false },
      session: { signedIn: false, email: "" },
    }));
  }

  function addTask() {
    if (motionLocked) return;
    commit((current) => {
      if (screen === "archive" && compareDateKeys(current.selectedArchiveDate, todayKey(current.profile.timeZone)) > 0) {
        const existing = current.receipts.find(
          (receipt) => receipt.dateKey === current.selectedArchiveDate && !receipt.approvedAt,
        );
        const task = createTask();
        if (existing) {
          return {
            ...current,
            receipts: current.receipts.map((receipt) =>
              receipt.id === existing.id ? { ...receipt, tasks: [...receipt.tasks, task] } : receipt,
            ),
          };
        }
        return {
          ...current,
          receipts: [...current.receipts, { ...createReceipt(current.selectedArchiveDate), tasks: [task] }],
        };
      }

      const withReceipt = ensureActiveReceipt(current);
      const active = getActiveReceipt(withReceipt);
      if (!active) return withReceipt;
      return {
        ...withReceipt,
        receipts: withReceipt.receipts.map((receipt) =>
          receipt.id === active.id ? { ...receipt, tasks: [...receipt.tasks, createTask()] } : receipt,
        ),
      };
    });
    setScreen(screen === "archive" ? "archive" : "today");
  }

  function updateTask(receiptId: string, taskId: string, patch: Partial<Task>) {
    if (motionLocked) return;
    commit((current) => ({
      ...current,
      receipts: current.receipts.map((receipt) =>
        receipt.id === receiptId
          ? {
              ...receipt,
              tasks: receipt.tasks.map((task) =>
                task.id === taskId ? { ...task, ...patch, updatedAt: new Date().toISOString() } : task,
              ),
            }
          : receipt,
      ),
    }));
  }

  function reorderTask(receiptId: string, targetTaskId: string) {
    if (motionLocked || !dragTaskId || dragTaskId === targetTaskId) return;
    commit((current) => ({
      ...current,
      receipts: current.receipts.map((receipt) => {
        if (receipt.id !== receiptId) return receipt;
        const moving = receipt.tasks.find((task) => task.id === dragTaskId);
        if (!moving) return receipt;
        const without = receipt.tasks.filter((task) => task.id !== dragTaskId);
        const index = without.findIndex((task) => task.id === targetTaskId);
        return { ...receipt, tasks: [...without.slice(0, index), moving, ...without.slice(index)] };
      }),
    }));
    setDragTaskId(null);
  }

  function requestApprove() {
    if (motionLocked || !approveEnabled || !activeReceipt) return;
    const hasUnfinished = activeReceipt.tasks.some((task) => task.body.trim() && !task.completed);
    if (hasUnfinished) {
      setApprovalOpen(true);
      return;
    }
    confirmApprove();
  }

  function confirmApprove() {
    const currentActive = getActiveReceipt(state);
    if (!currentActive) return;
    const motionReceipt = {
      ...currentActive,
      tasks: currentActive.tasks.filter((task) => task.body.trim() !== ""),
      approvalKind: "manual" as const,
    };
    commit((current) =>
      setReceiptAnimationState(approveReceipt(current, currentActive.id, "manual"), currentActive.id, "started"),
    );
    setApprovalMotion({ receipt: motionReceipt, kind: "manual", phase: "stamp" });
    setApprovalOpen(false);
  }

  if (!hydrated) return <main className="boot">TO DONE</main>;

  if (!state.session.signedIn) {
    return (
      <LoginScreen
        email={loginEmail}
        passcode={passcode}
        onEmail={setLoginEmail}
        onPasscode={setPasscode}
        onSubmit={signIn}
      />
    );
  }

  return (
    <main className={`app-shell screen-${screen} ${motionLocked ? "motion-locked" : ""}`}>
      <Navigation
        screen={screen}
        approveEnabled={approveEnabled && !motionLocked}
        onScreen={(next) => {
          if (!motionLocked) setScreen(next);
        }}
        onAddTask={addTask}
        onApprove={requestApprove}
        onSignOut={signOut}
      />
      <section className="stage" aria-live="polite">
        {screen === "today" && (
          <TodayStage
            state={state}
            receipt={activeReceipt}
            futureReceipts={visibleFutureReceipts(state)}
            onAddTask={addTask}
            onTask={updateTask}
            onApprove={requestApprove}
            onDragStart={setDragTaskId}
            onDropTask={reorderTask}
            approvalMotion={approvalMotion}
          />
        )}
        {screen === "archive" && (
          <ArchiveStage
            state={state}
            today={today}
            onSelectDate={(dateKey) => commit((current) => ({ ...current, selectedArchiveDate: dateKey }))}
            onMonth={(year, month) => {
              const day = Math.min(Number(state.selectedArchiveDate.slice(8, 10)), daysInMonth(year, month));
              commit((current) => ({ ...current, selectedArchiveDate: keyForMonthDay(year, month, day) }));
            }}
            onAddTask={addTask}
            onTask={updateTask}
            onDragStart={setDragTaskId}
            onDropTask={reorderTask}
          />
        )}
        {screen === "roadmap" && (
          <RoadmapStage
            state={state}
            today={today}
            onYear={(year) => commit((current) => ({ ...current, selectedRoadmapYear: year }))}
            onMilestone={(id, patch) =>
              commit((current) => ({
                ...current,
                roadmap: current.roadmap.map((item) =>
                  item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
                ),
              }))
            }
            onAdd={() =>
              commit((current) => ({
                ...current,
                roadmap: [...current.roadmap, createMilestone("", `${current.selectedRoadmapYear}-07-01`)],
              }))
            }
          />
        )}
        {screen === "profile" && (
          <ProfileStage
            state={state}
            onSignOut={signOut}
            onProfile={(patch) => commit((current) => ({ ...current, profile: { ...current.profile, ...patch } }))}
          />
        )}
      </section>
      {approvalOpen && <ApprovalDialog onCancel={() => setApprovalOpen(false)} onConfirm={confirmApprove} />}
    </main>
  );
}

function Navigation({
  screen,
  approveEnabled,
  onScreen,
  onAddTask,
  onApprove,
  onSignOut,
}: {
  screen: Screen;
  approveEnabled: boolean;
  onScreen: (screen: Screen) => void;
  onAddTask: () => void;
  onApprove: () => void;
  onSignOut: () => void;
}) {
  return (
    <>
      <aside className="side-nav">
        <div className="brand">TO DONE</div>
        <nav aria-label="Primary">
          {SCREENS.map((item) => (
            <button key={item} className={screen === item ? "active" : ""} onClick={() => onScreen(item)}>
              <span className="nav-icon" aria-hidden="true">{iconFor(item)}</span>
              {item.toUpperCase()}
            </button>
          ))}
        </nav>
        <div className="nav-actions" aria-label="Desktop actions">
          <button className="nav-action" onClick={onAddTask}>
            + TASK
          </button>
          <button className="nav-action" disabled={!approveEnabled} onClick={onApprove}>
            APPROVE
          </button>
          <button className="nav-action" onClick={onSignOut}>
            SIGN OUT
          </button>
        </div>
      </aside>
      <nav className="mobile-nav" aria-label="Primary">
        {SCREENS.map((item) => (
          <button key={item} className={screen === item ? "active" : ""} onClick={() => onScreen(item)}>
            <span aria-hidden="true">{iconFor(item)}</span>
            {item.toUpperCase()}
          </button>
        ))}
        <button className="stamp-nav" disabled={!approveEnabled} onClick={onApprove} aria-label="Approve active receipt">
          APPROVE
        </button>
      </nav>
    </>
  );
}

function iconFor(screen: Screen) {
  return screen === "today" ? "\u25a4" : screen === "archive" ? "\u25a3" : screen === "roadmap" ? "\u2691" : "\u25cb";
}

function LoginScreen({
  email,
  passcode,
  onEmail,
  onPasscode,
  onSubmit,
}: {
  email: string;
  passcode: string;
  onEmail: (value: string) => void;
  onPasscode: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <main className="login-stage">
      <header className="login-top">
        <strong>TO DONE</strong>
        <span>LOCAL TIME {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      </header>
      <div className="metal-tray login-tray">
        <PhysicalScene mode="login" />
        <form
          className="auth-receipt"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <h1>TO DONE</h1>
          <p>REGISTRY ACCESS</p>
          <label>
            EMAIL
            <input value={email} onChange={(event) => onEmail(event.target.value)} type="email" autoFocus />
          </label>
          <label>
            PASSCODE
            <input value={passcode} onChange={(event) => onPasscode(event.target.value)} type="password" />
          </label>
          <button type="submit" disabled={!email.trim() || !passcode.trim()}>ENTER</button>
          <div className="auth-links">
            <span>CREATE REGISTRY</span>
            <span>FORGOT PASSCODE</span>
          </div>
        </form>
      </div>
    </main>
  );
}

function TodayStage({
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
  const approvedToday = state.receipts.find(
    (item) => item.dateKey === todayKey(state.profile.timeZone) && item.approvedAt,
  );

  return (
    <div className="object-grid today-grid">
      <div className="metal-tray main-tray">
        <PhysicalScene mode="today" approvedCount={state.receipts.filter((item) => item.approvedAt).length} />
        {approvalMotion && <ApprovalMotionLayer motion={approvalMotion} />}
        {receipt ? (
          <ReceiptPaper receipt={receipt} editable onTask={onTask} onDragStart={onDragStart} onDropTask={onDropTask} />
        ) : (
          <div className="encouragement-paper">
            <h1>TO DONE</h1>
            <p>{approvedToday?.encouragement ?? "KEEP BUILDING. CONSISTENCY COMPOUNDS."}</p>
            <span>{approvedToday ? "APPROVED" : "NO ACTIVE RECEIPT"}</span>
          </div>
        )}
        <button className="tray-add" onClick={onAddTask}>+ TASK</button>
      </div>
      <button className="review-button" disabled={!receipt} onClick={onApprove}>APPROVE <span>-&gt;</span></button>
      <Spindle receipts={state.receipts.filter((item) => item.approvedAt)} futureReceipts={futureReceipts} />
    </div>
  );
}

function ApprovalMotionLayer({ motion }: { motion: ApprovalMotion }) {
  return (
    <div className={`approval-motion phase-${motion.phase}`} aria-live="polite">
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
      <span className="motion-status">
        {motion.phase === "stamp" && "STAMPING RECEIPT"}
        {motion.phase === "lift" && "LIFTING RECEIPT"}
        {motion.phase === "travel" && "MOVING TO SPINDLE"}
        {motion.phase === "pierce" && "FILING ON NEEDLE"}
        {motion.phase === "settle" && "ARCHIVED"}
      </span>
    </div>
  );
}

function ArchiveStage({
  state,
  today,
  onSelectDate,
  onMonth,
  onAddTask,
  onTask,
  onDragStart,
  onDropTask,
}: {
  state: AppState;
  today: string;
  onSelectDate: (dateKey: string) => void;
  onMonth: (year: number, month: number) => void;
  onAddTask: () => void;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
}) {
  const selected = state.selectedArchiveDate;
  const year = Number(selected.slice(0, 4));
  const month = Number(selected.slice(5, 7));
  const selectedReceipts = state.receipts.filter((receipt) => receipt.dateKey === selected);
  const editable = compareDateKeys(selected, today) >= 0 && !selectedReceipts.some((receipt) => receipt.approvedAt);
  const activeFuture = selectedReceipts.find((receipt) => !receipt.approvedAt) ?? null;
  const shown = selectedReceipts.find((receipt) => receipt.approvedAt) ?? activeFuture;

  return (
    <div className="object-grid archive-grid">
      <MonthDial
        year={year}
        month={month}
        selected={selected}
        receipts={state.receipts}
        onSelectDate={onSelectDate}
        onMonth={onMonth}
      />
      <div className="metal-tray archive-tray">
        <PhysicalScene mode="archive" approvedCount={state.receipts.filter((item) => item.approvedAt).length} />
        {shown ? (
          <ReceiptPaper
            receipt={shown}
            editable={editable && !shown.approvedAt}
            archive
            onTask={onTask}
            onDragStart={onDragStart}
            onDropTask={onDropTask}
          />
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
      <Spindle receipts={state.receipts.filter((item) => item.approvedAt)} />
    </div>
  );
}

function RoadmapStage({
  state,
  today,
  onYear,
  onMilestone,
  onAdd,
}: {
  state: AppState;
  today: string;
  onYear: (year: number) => void;
  onMilestone: (id: string, patch: Partial<Milestone>) => void;
  onAdd: () => void;
}) {
  const year = state.selectedRoadmapYear;
  const currentItems = state.roadmap
    .filter((item) => Number(item.dateKey.slice(0, 4)) === year)
    .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey));

  return (
    <div className="ledger-stage">
      <section className="ledger spread" aria-label="Career ledger">
        <PhysicalScene mode="roadmap" />
        <div className="book-cover" aria-hidden="true" />
        <div className="page-stack left" aria-hidden="true" />
        <div className="page-stack right" aria-hidden="true" />
        <div className="book-spine" aria-hidden="true" />
        <div className="ledger-page left-page">
          <h1>CAREER LEDGER</h1>
          <p className="ledger-range">{year}-{year + 2}</p>
          <h2>{year} FOUNDATION</h2>
          <div className="dash" />
          <MilestoneList items={currentItems} today={today} onMilestone={onMilestone} />
          <button className="paper-link" onClick={onAdd}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year)}>OPEN YEAR <span>-&gt;</span></button>
        </div>
        <div className="ledger-page second-page">
          <h2>{year + 1} SPECIALIZATION</h2>
          <div className="dash" />
          <MilestoneList
            items={state.roadmap
              .filter((item) => Number(item.dateKey.slice(0, 4)) === year + 1)
              .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey))}
            today={today}
            onMilestone={onMilestone}
          />
          <button className="paper-link" onClick={onAdd}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year + 1)}>OPEN YEAR <span>-&gt;</span></button>
          <h2>{year + 2} CAREER ENTRY</h2>
          <div className="dash" />
          <MilestoneList
            items={state.roadmap
              .filter((item) => Number(item.dateKey.slice(0, 4)) === year + 2)
              .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey))}
            today={today}
            onMilestone={onMilestone}
          />
          <button className="paper-link" onClick={onAdd}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year + 2)}>OPEN YEAR <span>-&gt;</span></button>
        </div>
      </section>
      <div className="page-actions">
        <button onClick={() => onYear(year + 1)}>REVIEW ROADMAP <span>-&gt;</span></button>
      </div>
    </div>
  );
}

function ProfileStage({
  state,
  onSignOut,
  onProfile,
}: {
  state: AppState;
  onSignOut: () => void;
  onProfile: (patch: Partial<AppState["profile"]>) => void;
}) {
  function readPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onProfile({ photoDataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  }

  return (
    <div className="profile-stage">
      <div className="metal-tray profile-tray">
        <PhysicalScene mode="profile" />
        <section className="registry-paper">
          <h1>PERSONAL REGISTRY</h1>
          <div className="dash" />
          <div className="registry-grid">
            <div className="photo-box">
              {state.profile.photoDataUrl ? <img src={state.profile.photoDataUrl} alt="" /> : <span>NO PHOTO</span>}
            </div>
            <div className="registry-data">
              <label className="quiet-edit">
                NAME
                <input value={state.profile.name} onChange={(event) => onProfile({ name: event.target.value })} />
              </label>
              <div className="registry-metrics">
                <div>
                  <span>RECEIPTS FILED</span>
                  <strong>{state.receipts.filter((receipt) => receipt.approvedAt).length + 126}</strong>
                </div>
                <div>
                  <span>TASKS COMPLETED</span>
                  <strong>
                    {state.receipts.reduce(
                      (sum, receipt) => sum + receipt.tasks.filter((task) => task.completed).length,
                      0,
                    ) + 637}
                  </strong>
                </div>
                <div>
                  <span>ACTIVE DAYS</span>
                  <strong>94</strong>
                </div>
                <div>
                  <span>CURRENT FOCUS</span>
                  <strong>{state.profile.focusArea || "DATA SCIENCE"}</strong>
                </div>
              </div>
            </div>
          </div>
          <label className="file-label">
            PHOTO
            <input type="file" accept="image/*" onChange={readPhoto} />
          </label>
          {state.profile.photoDataUrl && (
            <button className="paper-link" onClick={() => onProfile({ photoDataUrl: undefined })}>DELETE PHOTO</button>
          )}
        </section>
      </div>
      <div className="profile-side">
        <section className="preferences-paper">
          <h2>PREFERENCES</h2>
          <div className="dash" />
          <div className="pref-line">
            <span>TIMEZONE</span>
            <input value={state.profile.timeZone} onChange={(event) => onProfile({ timeZone: event.target.value })} />
          </div>
          <div className="dash" />
          <div className="pref-line">
            <span>NOTIFICATIONS</span>
            <label className="check-row">
              <input
                type="checkbox"
                checked={state.profile.pushEnabled}
                onChange={(event) => onProfile({ pushEnabled: event.target.checked })}
              />
              Daily Summary
            </label>
          </div>
          <div className="dash" />
          <div className="pref-line">
            <span>APPEARANCE</span>
            <p>Light / Mono</p>
          </div>
          <div className="dash" />
          <button className="edit-profile">EDIT PROFILE <span>-&gt;</span></button>
        </section>
        <button className="profile-signout" onClick={onSignOut}>SIGN OUT</button>
      </div>
    </div>
  );
}

function ReceiptPaper({
  receipt,
  editable,
  archive = false,
  onTask,
  onDragStart,
  onDropTask,
}: {
  receipt: Receipt;
  editable: boolean;
  archive?: boolean;
  onTask: (receiptId: string, taskId: string, patch: Partial<Task>) => void;
  onDragStart: (id: string) => void;
  onDropTask: (receiptId: string, taskId: string) => void;
}) {
  const complete = receipt.tasks.filter((task) => task.completed && task.body.trim()).length;
  const total = receipt.tasks.filter((task) => task.body.trim()).length;

  return (
    <article className={`receipt-paper ${archive ? "archive-paper" : ""} ${receipt.approvedAt ? "approved" : ""}`}>
      <h1>TO DONE</h1>
      <p>{archive ? "DAILY RECORD" : "TODAY'S RECEIPT"}</p>
      <div className="dash" />
      <dl className="receipt-meta">
        <dt>DATE</dt>
        <dd>{displayDate(receipt.dateKey)}</dd>
        <dt>DAY</dt>
        <dd>{weekdayForKey(receipt.dateKey)}</dd>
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
      {receipt.approvedAt && <div className="stamp">APPROVED</div>}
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
  return (
    <div
      className="task-row"
      draggable={editable}
      onDragStart={() => onDragStart(task.id)}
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
      />
      <input
        type="time"
        value={task.startTime}
        disabled={!editable}
        onChange={(event) => onTask(receiptId, task.id, { startTime: event.target.value })}
      />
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
}: {
  year: number;
  month: number;
  selected: string;
  receipts: Receipt[];
  onSelectDate: (dateKey: string) => void;
  onMonth: (year: number, month: number) => void;
}) {
  const days = Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1);
  const counts = new Map<string, number>();
  receipts.forEach((receipt) => {
    if (!receipt.approvedAt) return;
    counts.set(receipt.dateKey, receipt.tasks.filter((task) => task.completed).length);
  });

  function moveMonth(delta: number) {
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    onMonth(date.getUTCFullYear(), date.getUTCMonth() + 1);
  }

  return (
    <section className="month-paper">
      <h1>{monthLabel(year, month)}</h1>
      <div className="month-head">
        <span>DATE</span>
        <span>DAY</span>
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
      <div className="month-actions">
        <button onClick={() => moveMonth(-1)}>PREV</button>
        <button onClick={() => moveMonth(1)}>NEXT</button>
      </div>
    </section>
  );
}

function Spindle({ receipts, futureReceipts = [] }: { receipts: Receipt[]; futureReceipts?: Receipt[] }) {
  const visible = receipts.slice(-5);
  return (
    <aside className="spindle-zone" aria-label="Approved receipt spindle">
      <div className="spindle">
        <div className="needle" />
        {visible.map((receipt, index) => (
          <div key={receipt.id} className="spindle-sheet" style={{ "--i": index } as React.CSSProperties}>
            <strong>TO DONE</strong>
            <span>{displayDate(receipt.dateKey)}</span>
            <em>APPROVED</em>
          </div>
        ))}
      </div>
      {futureReceipts.length > 0 && (
        <div className="future-stack">
          {futureReceipts.slice(0, 3).map((receipt) => (
            <span key={receipt.id}>{displayDate(receipt.dateKey)}</span>
          ))}
        </div>
      )}
    </aside>
  );
}

function MilestoneList({
  items,
  today,
  onMilestone,
}: {
  items: Milestone[];
  today: string;
  onMilestone: (id: string, patch: Partial<Milestone>) => void;
}) {
  return (
    <div className="milestones">
      {items.map((item) => (
        <div key={item.id} className="milestone-row">
          {compareDateKeys(item.dateKey, today) <= 0 && !item.completed && <span className="now-mark">NOW</span>}
          <input
            type="checkbox"
            checked={item.completed}
            onChange={(event) => onMilestone(item.id, { completed: event.target.checked })}
          />
          <textarea
            value={item.body}
            rows={1}
            onChange={(event) => onMilestone(item.id, { body: event.target.value })}
          />
          <input
            type="month"
            value={item.dateKey.slice(0, 7)}
            onChange={(event) => onMilestone(item.id, { dateKey: `${event.target.value}-01` })}
          />
        </div>
      ))}
    </div>
  );
}

function ApprovalDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="approval-dialog" role="dialog" aria-modal="true" aria-labelledby="approval-title">
        <h2 id="approval-title">Approve today's receipt?</h2>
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

function NoReceipt({ dateKey }: { dateKey: string }) {
  return (
    <div className="no-receipt">
      <h2>NO RECEIPT FILED</h2>
      <p>NO TASKS WERE RECORDED ON THIS DATE.</p>
      <span>{displayDate(dateKey)}</span>
    </div>
  );
}
