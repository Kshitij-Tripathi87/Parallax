"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import FeatureThumb, { type FeatureKind } from "./FeatureThumb";
import Icon, { type IconName } from "./Icon";
import { Badge, Button } from "./ui";
import type { ScreenKey } from "./Screens";
import { OverviewScreen, ChangesScreen, IntegrationsScreen, MigrationsScreen, VerificationScreen, CliScreen, RunsScreen, PoliciesScreen, SettingsScreen } from "./Screens";

type NavItem = { key: ScreenKey; title: string; detail: string; kind: FeatureKind; icon: IconName };
const primaryNav: NavItem[] = [
  { key: "overview", title: "Overview", detail: "Workspace health", kind: "overview", icon: "overview" },
  { key: "changes", title: "Changes", detail: "Upstream change feed", kind: "changes", icon: "changes" },
  { key: "integrations", title: "Integrations", detail: "Providers & contracts", kind: "integrations", icon: "integrations" },
  { key: "migrations", title: "Migrations", detail: "Proposals & pull requests", kind: "migrations", icon: "migrations" },
  { key: "verification", title: "Verification", detail: "CI results & evidence", kind: "verification", icon: "verification" },
];
const developerNav: NavItem[] = [
  { key: "cli", title: "CLI", detail: "Local developer workflow", kind: "terminal", icon: "terminal" },
  { key: "runs", title: "Analysis runs", detail: "Scan and report history", kind: "runs", icon: "runs" },
  { key: "policies", title: "Policies", detail: "Guardrails & approvals", kind: "policies", icon: "policies" },
];
const allNav = [...primaryNav, ...developerNav, { key: "settings" as ScreenKey, title: "Settings", detail: "Workspace configuration", kind: "settings" as FeatureKind, icon: "settings" as IconName }];
const titles: Record<ScreenKey, string> = { overview: "Overview", changes: "Changes", integrations: "Integrations", migrations: "Migrations", verification: "Verification", cli: "Parallax CLI", runs: "Analysis runs", policies: "Policies", settings: "Settings" };

export default function ParallaxConsole() {
  const [screen, setScreen] = useState<ScreenKey>("overview");
  const theme = useSyncExternalStore(
    onStoreChange => {
      const observer = new MutationObserver(onStoreChange);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => observer.disconnect();
    },
    () => document.documentElement.dataset.theme === "light" ? "light" : "dark",
    () => "dark",
  );
  const [selectedChange, setSelectedChange] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = (key: ScreenKey) => { setScreen(key); setSelectedChange(null); setSidebarOpen(false); };
  const showToast = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };

  useEffect(() => {
    let stored: string | null = null;
    try { stored = window.localStorage.getItem("parallax-theme"); } catch { /* Storage can be disabled by browser policy. */ }
    const initial = stored === "light" || stored === "dark"
      ? stored
      : (document.documentElement.dataset.theme === "light" ? "light" : "dark");
    document.documentElement.dataset.theme = initial;
    document.documentElement.style.colorScheme = initial;
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { window.localStorage.setItem("parallax-theme", next); } catch { /* Theme still changes for this session. */ }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); }
      if (event.key === "Escape") { setSearchOpen(false); setSelectedChange(null); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => allNav.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(search.toLowerCase())), [search]);

  const runScan = () => showToast("Demo action: local scan request prepared. Connect the Parallax API to execute it.");

  const renderScreen = () => {
    switch (screen) {
      case "overview": return <OverviewScreen onNavigate={navigate} onOpenChange={setSelectedChange} onRunScan={runScan}/>;
      case "changes": return <ChangesScreen onOpenChange={setSelectedChange}/>;
      case "integrations": return <IntegrationsScreen/>;
      case "migrations": return <MigrationsScreen/>;
      case "verification": return <VerificationScreen/>;
      case "cli": return <CliScreen/>;
      case "runs": return <RunsScreen/>;
      case "policies": return <PoliciesScreen/>;
      case "settings": return <SettingsScreen/>;
    }
  };

  const renderNavItem = (item: NavItem) => (
    <button key={item.key} className={`nav-item ${screen === item.key ? "nav-item--active" : ""}`} onClick={() => navigate(item.key)}>
      <FeatureThumb kind={item.kind} compact/>
      <span className="nav-item__copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
      {screen === item.key && <span className="nav-item__active-mark"/>}
    </button>
  );

  return <div className="parallax-shell">
    <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>
      <div className="brand-lockup"><div className="brand-mark" aria-hidden="true"><svg viewBox="0 0 34 34" fill="none"><path d="M17 3.5 28 10v14L17 30.5 6 24V10L17 3.5Z" stroke="currentColor" strokeWidth="1.5"/><path d="M6.5 10.5 17 17l10.5-6.5M17 17v13" stroke="currentColor" strokeWidth="1.5"/><circle cx="17" cy="17" r="3.3" fill="currentColor"/></svg></div><div><strong>parallax</strong><small>DEPENDENCY INTELLIGENCE</small></div><button className="mobile-close icon-button" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><Icon name="x"/></button></div>
      <button className="workspace-picker" onClick={() => showToast("Workspace switcher is a demo control.")}><span className="workspace-avatar">N</span><span><strong>Northstar</strong><small>Demo workspace</small></span><Icon name="chevron" size={15}/></button>
      <nav aria-label="Primary navigation" className="sidebar-scroll"><div className="nav-group"><div className="nav-group__label">WORKSPACE <span>05</span></div>{primaryNav.map(renderNavItem)}</div><div className="nav-group nav-group--developer"><div className="nav-group__label">DEVELOPER TOOLS <span>03</span></div>{developerNav.map(renderNavItem)}</div><div className="nav-group nav-group--settings">{renderNavItem(allNav[allNav.length - 1])}</div></nav>
      <div className="sidebar-bottom"><div className="system-status"><span className="system-status__dot"/><span><strong>Systems operational</strong><small>All Parallax services</small></span><Icon name="external" size={13}/></div><div className="sidebar-user"><span className="user-avatar">AM</span><span><strong>Alex Morgan</strong><small>Workspace admin</small></span><button className="icon-button" onClick={() => navigate("settings")} aria-label="Account settings"><Icon name="more"/></button></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="topbar__left"><button className="mobile-menu icon-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu"/></button><div className="breadcrumbs"><span>Northstar</span><Icon name="chevron" size={13}/><strong>{titles[screen]}</strong></div></div><div className="topbar__actions"><button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-pressed={theme === "light"} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}><svg viewBox="0 0 20 20" aria-hidden="true">{theme === "dark" ? <><circle cx="10" cy="10" r="3.6"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M15.8 4.2l-1.4 1.4M5.6 14.4l-1.4 1.4"/></> : <><path d="M16.8 12.3A7 7 0 0 1 7.7 3.2 7 7 0 1 0 16.8 12.3Z"/><path d="M13.9 3.1v2M12.9 4.1h2"/></>}</svg><span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button><button className="global-search" onClick={() => setSearchOpen(true)}><Icon name="search" size={15}/><span>Search anything...</span><kbd>⌘ K</kbd></button><button className="icon-button topbar-notify" aria-label="Notifications" onClick={() => showToast("You are all caught up.")}><Icon name="bell"/><i/></button><button className="help-button" onClick={() => showToast("Documentation link will be connected in the hosted release.")}>Help & support</button><span className="topbar-divider"/><button className="user-menu" onClick={() => navigate("settings")}><span className="user-avatar user-avatar--small">AM</span><Icon name="chevron" size={13}/></button></div></header>
      <div className="screen-content">{renderScreen()}</div>
      <footer className="app-footer"><span>PARALLAX CONSOLE <i/> DEMO WORKSPACE</span><span>Illustrative data · No live integrations connected</span></footer>
    </main>

    {selectedChange && <><button className="drawer-scrim" onClick={() => setSelectedChange(null)} aria-label="Close change detail"/><div className="drawer-wrap"><ChangeDrawerFallback id={selectedChange} onClose={() => setSelectedChange(null)} onNavigate={navigate}/></div></>}
    {searchOpen && <div className="modal-scrim" onClick={() => setSearchOpen(false)}><div className="command-modal" role="dialog" aria-modal="true" aria-label="Search Parallax" onClick={(event) => event.stopPropagation()}><div className="command-modal__input"><Icon name="search" size={18}/><input autoFocus aria-label="Search Parallax" placeholder="Search Parallax or jump to a feature..." value={search} onChange={(event) => setSearch(event.target.value)}/><kbd>ESC</kbd></div><div className="command-modal__label">NAVIGATION</div><div className="command-results">{searchResults.map((item)=><button key={item.key} onClick={()=>{navigate(item.key);setSearchOpen(false);setSearch("");}}><FeatureThumb kind={item.kind} compact/><span><strong>{item.title}</strong><small>{item.detail}</small></span><Icon name="arrow" size={14}/></button>)}{searchResults.length===0 && <div className="command-empty">No matching Parallax features.</div>}</div><div className="command-modal__footer"><span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span><span><kbd>↵</kbd> to open</span></div></div></div>}
    {toast && <div className="toast"><Icon name="checkCircle" size={15}/>{toast}</div>}
  </div>;
}

function ChangeDrawerFallback({ id, onClose, onNavigate }: { id: string; onClose: () => void; onNavigate: (key: ScreenKey) => void }) {
  const labels: Record<string, { title: string; provider: string; operation: string; field: string }> = {
    "CHG-1042": { title: "Response property removed", provider: "Stripe", operation: "GET /v1/customers/{id}", field: "customer.email" },
    "CHG-1041": { title: "Enum value added", provider: "HubSpot", operation: "GET /crm/v3/objects/contacts", field: "Contact.lifecycleStage" },
    "CHG-1038": { title: "Endpoint deprecated", provider: "Billing API", operation: "POST /v1/invoices", field: "paths./v1/invoices.post" },
    "CHG-1035": { title: "Request field now required", provider: "Identity API", operation: "POST /v2/sessions", field: "SessionRequest.device_id" },
  };
  const item = labels[id] ?? labels["CHG-1042"];
  return <aside className="change-drawer" role="dialog" aria-modal="true" aria-label="Change investigation"><div className="detail-drawer__header"><div><div className="eyebrow">CHANGE INVESTIGATION / {id}</div><h2>{item.title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="x"/></button></div><div className="detail-tags"><span className="provider-mini">{item.provider}</span><Badge tone="bad">High structural risk</Badge><Badge tone="good">Source confirmed</Badge></div><section className="detail-section"><div className="eyebrow">CONTRACT CHANGE</div><div className="field-diff"><div><small>REMOVED / CHANGED FIELD</small><code>{item.field}</code></div><div><small>RELATED OPERATION</small><code>{item.operation}</code></div></div></section><section className="detail-section"><div className="eyebrow">CONTRACT-TO-CODE EVIDENCE</div><div className="drawer-evidence"><div><span className="evidence-node evidence-node--api"><Icon name="file" size={15}/></span><span><strong>API contract</strong><small>OpenAPI snapshot · v1.9</small></span></div><div className="evidence-connector"/><div><span className="evidence-node evidence-node--sdk"><Icon name="terminal" size={15}/></span><span><strong>SDK method</strong><small>customers.retrieve()</small></span></div><div className="evidence-connector"/><div><span className="evidence-node evidence-node--code"><Icon name="file" size={15}/></span><span><strong>Application symbol</strong><small>customerSummary() · line 48</small></span></div><div className="evidence-connector"/><div><span className="evidence-node evidence-node--test"><Icon name="checkCircle" size={15}/></span><span><strong>Test evidence</strong><small>2 related tests discovered</small></span></div></div></section><section className="detail-section"><div className="eyebrow">ASSESSMENT</div><div className="assessment-row"><span>Impact confidence</span><strong>Confirmed</strong></div><div className="assessment-row"><span>Direct source references</span><strong>3</strong></div><div className="assessment-row"><span>Related tests</span><strong>2</strong></div><p className="detail-copy">This is illustrative demo data. A production assessment will include the exact contract hashes, repository commit, adapter version and source spans supporting each relationship.</p></section><div className="drawer-actions"><Button kind="secondary" onClick={onClose}>Close</Button><Button kind="primary" onClick={()=>{onClose();onNavigate("migrations");}}>Review migration path <Icon name="arrow" size={14}/></Button></div></aside>;
}
