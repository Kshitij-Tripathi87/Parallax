import ParallaxConsole from "../components/ParallaxConsole";
import { redirect } from "next/navigation";
import { getHomeMode } from "../lib/home-mode";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const mode = getHomeMode(process.env.PARALLAX_API_URL, process.env.PARALLAX_DEMO, process.env.NODE_ENV);
  if (mode === "evidence") redirect("/workspace");
  if (mode === "demo") {
    return (
      <>
        <aside className="demo-mode-banner" aria-label="Demo mode">
          DEMO MODE · ILLUSTRATIVE DATA · NOT LIVE CUSTOMER EVIDENCE
        </aside>
        <ParallaxConsole />
      </>
    );
  }

  return (
    <main className="workspace-unconfigured">
      <section className="workspace-unconfigured__content" aria-labelledby="workspace-heading">
        <p className="workspace-unconfigured__eyebrow">PARALLAX WORKSPACE</p>
        <h1 id="workspace-heading">Connect your workspace</h1>
        <p>
          The Parallax API is not configured for this deployment. Live impact and
          verification data are unavailable, so demo metrics are intentionally hidden.
        </p>
        <p>
          Configure <code>PARALLAX_API_URL</code> to connect the live workspace. For a
          clearly labelled prototype environment only, set <code>PARALLAX_DEMO=enabled</code>.
        </p>
      </section>
    </main>
  );
}
