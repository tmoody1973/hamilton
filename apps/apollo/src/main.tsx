import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App.js";
import "./ui/styles.css";
// The Referee is a separate page at #/referee, loaded only when asked for (it carries the recorded emulator runs).
const Referee = lazy(() => import("./referee/Referee.js"));
const About = lazy(() => import("./about/About.js"));
const Connect = lazy(() => import("./connect/Connect.js"));
const Home = lazy(() => import("./home/Home.js"));
function Root() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  if (hash.startsWith("#/use")) return <Suspense fallback={<p>Loading…</p>}><Connect /></Suspense>;
  if (hash.startsWith("#/about")) return <Suspense fallback={<p>Loading…</p>}><About /></Suspense>;
  if (hash.startsWith("#/referee")) return <Suspense fallback={<p>Loading the recordings…</p>}><Referee /></Suspense>;
  // The game is at #/desk; ?play still goes straight into it. Everything else is the front door.
  if (hash.startsWith("#/desk") || new URLSearchParams(location.search).has("play")) return <App />;
  return <Suspense fallback={<p>Loading…</p>}><Home /></Suspense>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><Root /></StrictMode>);
