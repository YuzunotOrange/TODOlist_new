import type { Screen } from "@/lib/domain";

export function NavIcon({ screen }: { screen: Screen }) {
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

export function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}
