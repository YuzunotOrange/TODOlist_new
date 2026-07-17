"use client";

import { useEffect, useState } from "react";

export function LoginScreen({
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
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const handle = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(handle);
  }, []);

  return (
    <main className="login-stage">
      <header className="login-top">
        <strong>TO DONE</strong>
        <span>
          LOCAL TIME{" "}
          {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZoneName: "short" })}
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
