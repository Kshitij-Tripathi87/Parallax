import type { ReactNode, ButtonHTMLAttributes } from "react";
import Icon, { type IconName } from "./Icon";

export function Badge({ children, tone = "neutral", dot = false }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" | "purple"; dot?: boolean }) {
  return <span className={`badge badge--${tone}`}>{dot && <span className="badge__dot" />}{children}</span>;
}

export function Button({ children, kind = "secondary", icon, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "primary" | "secondary" | "quiet" | "danger"; icon?: IconName }) {
  return <button className={`button button--${kind} ${className}`} {...props}>{icon && <Icon name={icon} size={15} />}{children}</button>;
}

export function Panel({ children, className = "", title, action }: { children: ReactNode; className?: string; title?: string; action?: ReactNode }) {
  return <section className={`panel ${className}`}>{(title || action) && <div className="panel__header">{title && <h2>{title}</h2>}{action}</div>}{children}</section>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action && <div className="page-heading__actions">{action}</div>}</div>;
}

export function StatCard({ label, value, delta, note, icon, tone = "neutral" }: { label: string; value: string; delta?: string; note: string; icon: IconName; tone?: "neutral" | "good" | "warn" | "bad" }) {
  return <div className="stat-card"><div className="stat-card__top"><span>{label}</span><span className={`stat-card__icon stat-card__icon--${tone}`}><Icon name={icon} size={16} /></span></div><div className="stat-card__value-row"><strong>{value}</strong>{delta && <span className="stat-card__delta">{delta}</span>}</div><div className="stat-card__note">{note}</div></div>;
}

export function EmptyState({ icon = "file", title, description }: { icon?: IconName; title: string; description: string }) {
  return <div className="empty-state"><span className="empty-state__icon"><Icon name={icon} size={20} /></span><strong>{title}</strong><p>{description}</p></div>;
}
