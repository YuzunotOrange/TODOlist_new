"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  AppState,
  Milestone,
  Receipt,
  Screen,
  Task,
  approveReceipt,
  approveStaleReceipts,
  cancelApproval,
  completeInterruptedAnimations,
  createMilestone,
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
} from "@/lib/domain";
import {
  compareDateKeys,
  daysInMonth,
  displayDate,
  isValidTimeZone,
  keyForMonthDay,
  monthLabel,
  todayKey,
  utcOffsetLabel,
  weekdayForKey,
} from "@/lib/date";
import { loadState, saveState } from "@/lib/storage";

const SCREENS: Screen[] = ["today", "archive", "roadmap", "profile"];

type ApprovalPhase = "stamp" | "lift" | "slide" | "tuck" | "settle";

type ApprovalMotion = {
  receipt: Receipt;
  receiptIds: string[];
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
  const [dateChangeOpen, setDateChangeOpen] = useState(false);
  const [clock, setClock] = useState(0);
  const autoApproveAtRef = useRef<number | null>(null);

  useEffect(() => {
    // Receipts left unapproved while the app was closed are finalized on load
    // (automatic approval). Sequences interrupted mid-play are marked done and
    // never replayed; not-yet-started ones stay queued for the next Today visit.
    setState(completeInterruptedAnimations(approveStaleReceipts(loadState())));
    setHydrated(true);
  }, []);

  useEffect(() => {
    const handle = window.setInterval(() => setClock((value) => value + 1), 30_000);
    return () => window.clearInterval(handle);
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
  const staleCount = hydrated && state.session.signedIn ? staleReceipts(state).length : 0;

  useEffect(() => {
    // Midnight crossed while the app is open: ask first, auto-approve 30
    // minutes later if the user defers or does not answer.
    if (staleCount === 0) {
      setDateChangeOpen(false);
      autoApproveAtRef.current = null;
      return;
    }
    if (autoApproveAtRef.current !== null) {
      if (Date.now() >= autoApproveAtRef.current) {
        autoApproveAtRef.current = null;
        setDateChangeOpen(false);
        commit(approveStaleReceipts);
      }
      return;
    }
    setDateChangeOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staleCount, clock]);

  useEffect(() => {
    // ANIMATION_DETAILS §3/§10: automatic approvals queue their visual event and
    // play it on the next safe Today visit. Multiple pending receipts slide down
    // together as one compressed bundle.
    if (!hydrated || screen !== "today" || approvalMotion || approvalOpen || dateChangeOpen) return;
    const pending = state.receipts.filter(
      (receipt) => receipt.approvedAt && receipt.pendingAnimation && receipt.animationState === "not_started",
    );
    if (pending.length === 0) return;
    const ids = pending.map((receipt) => receipt.id);
    const top = pending[pending.length - 1];
    commit((current) => ids.reduce((acc, id) => setReceiptAnimationState(acc, id, "started"), current));
    setApprovalMotion({
      receipt: top,
      receiptIds: ids,
      kind: top.approvalKind ?? "automatic",
      phase: "stamp",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, screen, approvalMotion, approvalOpen, dateChangeOpen, state.receipts]);

  useEffect(() => {
    if (!approvalMotion) return;
    const sequence: ApprovalPhase[] = ["stamp", "lift", "slide", "tuck", "settle"];
    const durations: Record<ApprovalPhase, number> = {
      stamp: 670,
      lift: 320,
      slide: 620,
      tuck: 180,
      settle: 450,
    };
    const currentIndex = sequence.indexOf(approvalMotion.phase);
    const timeout = window.setTimeout(() => {
      const nextPhase = sequence[currentIndex + 1];
      if (nextPhase) {
        setApprovalMotion((current) => current && { ...current, phase: nextPhase });
        return;
      }
      commit((current) =>
        approvalMotion.receiptIds.reduce(
          (acc, id) => setReceiptAnimationState(acc, id, "completed"),
          current,
        ),
      );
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
    setApprovalMotion({ receipt: motionReceipt, receiptIds: [currentActive.id], kind: "manual", phase: "stamp" });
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
          if (motionLocked) return;
          commit(pruneEmptyFutureReceipts);
          setScreen(next);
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
            onSelectDate={(dateKey) =>
              commit((current) => pruneEmptyFutureReceipts({ ...current, selectedArchiveDate: dateKey }))
            }
            onMonth={(year, month) => {
              const day = Math.min(Number(state.selectedArchiveDate.slice(8, 10)), daysInMonth(year, month));
              commit((current) =>
                pruneEmptyFutureReceipts({ ...current, selectedArchiveDate: keyForMonthDay(year, month, day) }),
              );
            }}
            onAddTask={addTask}
            onTask={updateTask}
            onDragStart={setDragTaskId}
            onDropTask={reorderTask}
            onCorrection={(action, receiptId) => {
              if (motionLocked) return;
              if (action === "request") commit((current) => requestCorrection(current, receiptId));
              if (action === "cancel") commit((current) => cancelApproval(current, receiptId));
              if (action === "reapprove") commit((current) => reapproveReceipt(current, receiptId));
            }}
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
            onAdd={(year) =>
              commit((current) => ({
                ...current,
                roadmap: [...current.roadmap, createMilestone("", `${year}-07-01`)],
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
      {dateChangeOpen && (
        <DateChangeDialog
          onDefer={() => {
            autoApproveAtRef.current = Date.now() + 30 * 60 * 1000;
            setDateChangeOpen(false);
          }}
          onConfirm={() => {
            autoApproveAtRef.current = null;
            setDateChangeOpen(false);
            commit(approveStaleReceipts);
          }}
        />
      )}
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
              <span className="nav-icon" aria-hidden="true"><NavIcon screen={item} /></span>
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
          <button className="nav-action signout-action" onClick={onSignOut}>
            <span aria-hidden="true">&#8592;</span> SIGN OUT
          </button>
        </div>
      </aside>
      <nav className="mobile-nav" aria-label="Primary">
        {SCREENS.map((item) => (
          <button key={item} className={screen === item ? "active" : ""} onClick={() => onScreen(item)}>
            <span aria-hidden="true"><NavIcon screen={item} /></span>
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

function NavIcon({ screen }: { screen: Screen }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "square" as const,
  };
  if (screen === "today") {
    return (
      <svg {...common}>
        <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5L10 21l-2-1.5L6 21Z" />
        <path d="M9 8h6M9 12h6" />
      </svg>
    );
  }
  if (screen === "archive") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="16" height="5" />
        <path d="M6 9v11h12V9" />
        <path d="M10 13.5h4" />
      </svg>
    );
  }
  if (screen === "roadmap") {
    return (
      <svg {...common}>
        <path d="M6 21V4" />
        <path d="M6 4h11l-2.5 3.5L17 11H6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5.5 20c1.2-3.4 3.6-5 6.5-5s5.3 1.6 6.5 5" />
    </svg>
  );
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
        <span>
          LOCAL TIME{" "}
          {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZoneName: "short" })}
        </span>
      </header>
      <div className="metal-tray login-tray">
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
  const todaysApproved = state.receipts
    .filter((item) => item.dateKey === todayKey(state.profile.timeZone) && item.approvedAt)
    .sort((a, b) => (a.processedAt ?? a.approvedAt ?? a.id).localeCompare(b.processedAt ?? b.approvedAt ?? b.id));
  const latestApprovedToday = todaysApproved.at(-1) ?? null;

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
        <strong>{state.receipts.filter((item) => item.approvedAt).length}</strong>
        <small>filed records</small>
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

function FiledStack({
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

function ApprovalMotionLayer({ motion }: { motion: ApprovalMotion }) {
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

function ArchiveStage({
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
  const selected = state.selectedArchiveDate;
  const year = Number(selected.slice(0, 4));
  const month = Number(selected.slice(5, 7));
  const selectedReceipts = state.receipts.filter((receipt) => receipt.dateKey === selected);
  const isPastDate = compareDateKeys(selected, today) < 0;

  useEffect(() => setSheetIndex(-1), [selected]);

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
  onAdd: (year: number) => void;
}) {
  const year = state.selectedRoadmapYear;
  const currentItems = state.roadmap
    .filter((item) => Number(item.dateKey.slice(0, 4)) === year)
    .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey));

  return (
    <div className="ledger-stage">
      <section className="ledger spread" aria-label="Career ledger">
        <div className="book-cover" aria-hidden="true" />
        <div className="page-stack left" aria-hidden="true" />
        <div className="page-stack right" aria-hidden="true" />
        <div className="book-spine" aria-hidden="true" />
        <div className="ledger-page left-page" key={`left-${year}`}>
          <h1>CAREER LEDGER</h1>
          <p className="ledger-range">{year}-{year + 2}</p>
          <h2>{year} FOUNDATION</h2>
          <div className="dash" />
          <MilestoneList items={currentItems} today={today} onMilestone={onMilestone} />
          <button className="paper-link" onClick={() => onAdd(year)}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year)}>OPEN YEAR <span>-&gt;</span></button>
        </div>
        <div className="ledger-page second-page" key={`right-${year}`}>
          <h2>{year + 1} SPECIALIZATION</h2>
          <div className="dash" />
          <MilestoneList
            items={state.roadmap
              .filter((item) => Number(item.dateKey.slice(0, 4)) === year + 1)
              .sort((a, b) => compareDateKeys(a.dateKey, b.dateKey))}
            today={today}
            onMilestone={onMilestone}
          />
          <button className="paper-link" onClick={() => onAdd(year + 1)}>+ ADD MILESTONE</button>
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
          <button className="paper-link" onClick={() => onAdd(year + 2)}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year + 2)}>OPEN YEAR <span>-&gt;</span></button>
        </div>
      </section>
      <div className="page-actions">
        <button onClick={() => onYear(year - 1)}><span>&#8592;</span> PREVIOUS YEAR</button>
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
                  <strong>{state.receipts.filter((receipt) => receipt.approvedAt).length}</strong>
                </div>
                <div>
                  <span>TASKS COMPLETED</span>
                  <strong>
                    {state.receipts.reduce(
                      (sum, receipt) => sum + receipt.tasks.filter((task) => task.completed).length,
                      0,
                    )}
                  </strong>
                </div>
                <div>
                  <span>ACTIVE DAYS</span>
                  <strong>
                    {new Set(
                      state.receipts
                        .filter((receipt) => receipt.approvedAt)
                        .map((receipt) => receipt.dateKey),
                    ).size}
                  </strong>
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
            <div className="tz-row">
              <TimezoneField value={state.profile.timeZone} onCommit={(timeZone) => onProfile({ timeZone })} />
              <small className="tz-offset">{utcOffsetLabel(state.profile.timeZone)}</small>
            </div>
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

function TimezoneField({ value, onCommit }: { value: string; onCommit: (timeZone: string) => void }) {
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <input
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        // Only valid IANA names reach app state — partial input while typing
        // (e.g. "Asia/") must never feed the date logic.
        if (isValidTimeZone(next)) onCommit(next);
      }}
      onBlur={() => setDraft(value)}
    />
  );
}

function ReceiptPaper({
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

function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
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
      {items.map((item) => {
        const isNow = compareDateKeys(item.dateKey, today) <= 0 && !item.completed;
        return (
        <div key={item.id} className={`milestone-row ${isNow ? "now" : ""}`}>
          {isNow && <span className="now-mark">NOW</span>}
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
        );
      })}
    </div>
  );
}

function DateChangeDialog({ onDefer, onConfirm }: { onDefer: () => void; onConfirm: () => void }) {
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

function ApprovalDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="dialog-anchor" role="presentation">
      <section className="approval-dialog" role="dialog" aria-labelledby="approval-title">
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
