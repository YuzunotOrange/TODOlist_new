import type { AppState, Milestone } from "@/lib/domain";
import { compareDateKeys } from "@/lib/date";

export function RoadmapStage({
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
  const itemsFor = (target: number) =>
    state.roadmap
      .filter((item) => Number(item.dateKey.slice(0, 4)) === target)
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
          <MilestoneList items={itemsFor(year)} today={today} onMilestone={onMilestone} />
          <button className="paper-link" onClick={() => onAdd(year)}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year)}>OPEN YEAR <span>-&gt;</span></button>
        </div>
        <div className="ledger-page second-page" key={`right-${year}`}>
          <h2>{year + 1} SPECIALIZATION</h2>
          <div className="dash" />
          <MilestoneList items={itemsFor(year + 1)} today={today} onMilestone={onMilestone} />
          <button className="paper-link" onClick={() => onAdd(year + 1)}>+ ADD MILESTONE</button>
          <button className="paper-link open-year" onClick={() => onYear(year + 1)}>OPEN YEAR <span>-&gt;</span></button>
          <h2>{year + 2} CAREER ENTRY</h2>
          <div className="dash" />
          <MilestoneList items={itemsFor(year + 2)} today={today} onMilestone={onMilestone} />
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
