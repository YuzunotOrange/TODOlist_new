import type { Screen } from "@/lib/domain";
import { NavIcon } from "./icons";

const SCREENS: Screen[] = ["today", "archive", "roadmap", "profile"];

export function Navigation({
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
