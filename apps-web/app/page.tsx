import ParallaxConsole from "../components/ParallaxConsole";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function HomePage() {
  if (process.env.PARALLAX_API_URL) redirect("/evidence");
  return <ParallaxConsole />;
}
