import type { ReactNode } from "react";

export type FeatureKind = "overview" | "changes" | "graph" | "integrations" | "migrations" | "verification" | "terminal" | "runs" | "policies" | "settings";

const art: Record<FeatureKind, ReactNode> = {
  overview: <><path d="M9 13 18 7M9 15l9 5"/><circle cx="7" cy="14" r="3"/><circle cx="20" cy="6" r="2.2"/><circle cx="20" cy="20" r="2.2"/><path d="M28 10h16M28 17h12"/></>,
  changes: <><path d="M7 9h15M7 15h10"/><path d="m34 8 5 0M34 13l9 0M34 18h6"/><rect x="6" y="5" width="18" height="17" rx="3"/><path d="m38 22 4-4"/></>,
  graph: <><path d="M12 23 24 9l17 15"/><path d="M24 9 42 7"/><circle cx="12" cy="23" r="4"/><circle cx="24" cy="9" r="4"/><circle cx="41" cy="7" r="4"/><circle cx="41" cy="24" r="4"/></>,
  integrations: <><rect x="5" y="7" width="12" height="12" rx="3"/><rect x="35" y="7" width="12" height="12" rx="3"/><path d="M17 13h18M23 9l4 4-4 4"/><path d="M11 11h0M41 11h0"/></>,
  migrations: <><path d="M7 7h20v17H7zM11 12h12M11 17h8"/><path d="M34 10h10M40 6l4 4-4 4"/><path d="M34 22h10"/></>,
  verification: <><path d="M11 4 23 8v7c0 6-4.5 10-12 13-7.5-3-12-7-12-13V8z" transform="translate(8 -1) scale(.9)"/><path d="m15 16 4 4 8-9"/></>,
  terminal: <><rect x="5" y="6" width="42" height="29" rx="4"/><path d="m12 16 6 5-6 5M23 26h10"/><circle cx="12" cy="11" r="1" fill="currentColor"/></>,
  runs: <><circle cx="18" cy="17" r="10"/><path d="M18 11v6l4 2M34 7h11M34 14h8M34 21h10"/></>,
  policies: <><path d="M8 8h36M8 17h36M8 26h36"/><circle cx="20" cy="8" r="3"/><circle cx="35" cy="17" r="3"/><circle cx="15" cy="26" r="3"/></>,
  settings: <><circle cx="22" cy="17" r="7"/><path d="M22 4v5M22 25v5M9 17H4M40 17h-5M12.5 7.5 16 11M28 23l3.5 3.5M31.5 7.5 28 11M16 23l-3.5 3.5"/></>,
};

export default function FeatureThumb({ kind, compact = false }: { kind: FeatureKind; compact?: boolean }) {
  return (
    <span className={`feature-thumb feature-thumb--${kind}${compact ? " feature-thumb--compact" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 54 38" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {art[kind]}
      </svg>
    </span>
  );
}
