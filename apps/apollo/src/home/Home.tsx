import { Header } from "../ui/Panels.js";
import { DEFAULT_REPLAY_URL } from "../ui/End.js";
import "../about/about.css";
import "./home.css";

// The front door: what HAMILTON is in one sentence, and three ways in.
const PROMISE = "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.";
const LIVE_BOARD = "./board/?api=https://hamilton.moodyco.dev";

export default function Home() {
  return (
    <div className="desk about-page">
      <Header status="HOME" />
      <main id="main" tabIndex={-1} className="about home">
        <p className="label">HAMILTON · A SCHEDULER FOR AI AGENT TEAMS</p>
        <h2 className="about-title">Urgent work goes first. Saved progress is never lost.</h2>
        <p className="home-lede">
          HAMILTON is a scheduler your AI agents check in with. It runs the most important work first, pauses less important work without losing its progress, and
          explains every alarm in plain English.
        </p>

        <p className="about-big">
          You&rsquo;re running three Kiro agents overnight. One is halfway through a routine refactor when a security fix comes in, and every agent is busy. Without a
          scheduler, the fix waits in line, and an agent that crashes starts over. <b>With HAMILTON, the refactor is paused with its progress saved, the fix starts at
          the agent&rsquo;s next check-in, and the refactor resumes from its last saved step.</b>
        </p>

        <nav className="home-doors" aria-label="Ways in">
          <a className="door" href={DEFAULT_REPLAY_URL}>
            <span className="door-title">Watch it work</span>
            <span className="door-text">The job board, replaying three agents through a flood of work, an urgent fix and a crash. With and without HAMILTON.</span>
          </a>
          <a className="door" href="#/use">
            <span className="door-title">Use it</span>
            <span className="door-text">Connect your own AI agents in about two minutes. Kiro IDE, Kiro Crew, or any agent that speaks MCP.</span>
          </a>
          <a className="door" href="#/desk">
            <span className="door-title">Play Mission Desk</span>
            <span className="door-text">Learn the idea the Apollo way: call GO or ABORT on the alarms of the Apollo 11 landing. It teaches itself in a few minutes.</span>
          </a>
        </nav>
        <p className="note">
          Or watch <a href={LIVE_BOARD}>our live HAMILTON</a> as it runs. It may be empty if nobody has used it in the last hour.
        </p>

        <section aria-labelledby="how">
          <h3 id="how">How to use it, in three steps</h3>
          <ol className="about-list about-ol">
            <li>
              <b>Run HAMILTON.</b> On your computer, from the HAMILTON folder: <code>pnpm hamilton serve</code>. Or install the Kiro Crew app, which runs it for you.
            </li>
            <li>
              <b>Connect your agents.</b> Add <code>http://localhost:4141/mcp</code> to their MCP settings. MCP is the standard way AI agents use tools. Your agents
              then check in: they ask what to work on and save each step as they finish it. With the Kiro Crew app, skip this step: its agents are
              already connected.
            </li>
            <li>
              <b>Add work and watch.</b> Your agents add tasks, or you do from a terminal: <code>pnpm -s hamilton add &quot;Fix the login bug&quot; --priority
              critical</code>. Open the job board to see who is doing what. <code>pnpm -s hamilton status</code> shows the same in the terminal. With the Kiro Crew app, the{" "}
              <a href="https://github.com/tmoody1973/hamilton-crew-app#readme">app&rsquo;s README</a> shows how to add a task.
            </li>
          </ol>
          <p>Step-by-step instructions, with every command, are on the <a href="#/use">Use it</a> page.</p>
        </section>

        <section aria-labelledby="promise">
          <h3 id="promise">The promise</h3>
          <p className="about-promise">&ldquo;{PROMISE}&rdquo;</p>
          <p>
            Agents have to check in for this to work, and HAMILTON switches work only at a check-in, never in the middle of a step. The full list of what it does not do
            is in the <a href="https://github.com/tmoody1973/hamilton#limits">README</a>.
          </p>
        </section>

        <section aria-labelledby="where">
          <h3 id="where">Where the idea comes from</h3>
          <p>
            On July 20, 1969, Apollo 11&rsquo;s computer was overloaded during the landing and raised alarm 1202. It kept the most important jobs running, dropped the
            rest and recovered, and the landing went on. HAMILTON gives AI agent teams the same moves. It is named after Margaret Hamilton, who led the team that wrote
            that software.
          </p>
          <ul className="about-list">
            <li><a href="#/referee">The Referee</a>: the real 1969 code, run in an emulator, checks HAMILTON&rsquo;s decisions.</li>
            <li><a href="#/about">About</a>: the story, Margaret Hamilton, and which line of the 1969 code each HAMILTON rule comes from.</li>
          </ul>
        </section>
      </main>
      <footer className="legal">NOT AFFILIATED WITH NASA · APOLLO 11 SOURCE IS PUBLIC DOMAIN</footer>
    </div>
  );
}
