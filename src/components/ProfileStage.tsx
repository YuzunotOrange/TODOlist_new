"use client";

import { ChangeEvent, useState } from "react";
import type { AppState } from "@/lib/domain";
import { isValidTimeZone, utcOffsetLabel } from "@/lib/date";

const PHOTO_MAX_EDGE = 512;

export function ProfileStage({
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
    // Downscale before persisting: raw camera photos as data URLs blow the
    // localStorage quota and would make every later save fail.
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      onProfile({ photoDataUrl: canvas.toDataURL("image/jpeg", 0.85) });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  }

  return (
    <div className="profile-stage">
      <div className="metal-tray profile-tray">
        <section className="registry-paper">
          <h1>PERSONAL REGISTRY</h1>
          <div className="dash" />
          <div className="registry-grid">
            <div className="photo-box">
              {state.profile.photoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={state.profile.photoDataUrl} alt="" />
              ) : (
                <span>NO PHOTO</span>
              )}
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
  const [lastValue, setLastValue] = useState(value);

  // Adopt external value changes (state adjustment during render, per the
  // React docs pattern) without clobbering in-progress typing on each render.
  if (lastValue !== value) {
    setLastValue(value);
    setDraft(value);
  }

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
