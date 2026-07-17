"use client";

import { useEffect, useRef, useState } from "react";
import {
  AppState,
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
import { compareDateKeys, daysInMonth, keyForMonthDay, todayKey } from "@/lib/date";
import { STORAGE_KEY, loadState, saveState } from "@/lib/storage";
import {
  APPROVAL_DURATIONS,
  APPROVAL_SEQUENCE,
  type ApprovalMotion,
} from "./ApprovalMotionLayer";
import { ArchiveStage } from "./ArchiveStage";
import { ApprovalDialog, DateChangeDialog } from "./Dialogs";
import { LoginScreen } from "./LoginScreen";
import { Navigation } from "./Navigation";
import { ProfileStage } from "./ProfileStage";
import { RoadmapStage } from "./RoadmapStage";
import { TodayStage } from "./TodayStage";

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
    // localStorage is an external system, so this one-time hydration read is a
    // legitimate effect-driven state seed.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  useEffect(() => {
    // Another tab committed a change: adopt it instead of clobbering it with
    // this tab's stale copy on the next save.
    if (!hydrated) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      setState(loadState());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [hydrated]);

  const today = todayKey(state.profile.timeZone);
  const activeReceipt = getActiveReceipt(state);
  const approveEnabled =
    screen === "today" && Boolean(activeReceipt?.tasks.some((task) => task.body.trim() !== ""));
  const motionLocked = Boolean(approvalMotion);
  const staleCount = hydrated && state.session.signedIn ? staleReceipts(state).length : 0;

  useEffect(() => {
    // Midnight crossed while the app is open: ask first, auto-approve 30
    // minutes later if the user defers or does not answer.
    // The wall clock is an external system; this effect synchronizes dialog
    // visibility and the deferred auto-approval with it.
    if (staleCount === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
    // Kicking off the queued presentation is a one-shot transition, not a
    // derived-state computation.
    commit((current) => ids.reduce((acc, id) => setReceiptAnimationState(acc, id, "started"), current));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApprovalMotion({
      receipt: top,
      receiptIds: ids,
      kind: top.approvalKind ?? "automatic",
      phase: "stamp",
    });
  }, [hydrated, screen, approvalMotion, approvalOpen, dateChangeOpen, state.receipts]);

  useEffect(() => {
    if (!approvalMotion) return;
    const currentIndex = APPROVAL_SEQUENCE.indexOf(approvalMotion.phase);
    const timeout = window.setTimeout(() => {
      const nextPhase = APPROVAL_SEQUENCE[currentIndex + 1];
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
    }, APPROVAL_DURATIONS[approvalMotion.phase]);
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
