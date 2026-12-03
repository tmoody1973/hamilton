import { Header } from "../ui/Panels.js";
import "../about/about.css";

// How to connect real agents to HAMILTON's MCP server. Every command here is in the repo README or was run during the build.
const REPO = "https://github.com/tmoody1973/hamilton";
const CREW_APP = "https://github.com/tmoody1973/hamilton-crew-app";

const MCP_JSON = `{
  "mcpServers": {
    "hamilton": {
      "url": "http://localhost:4141/mcp",
      "autoApprove": ["next_task", "save_progress", "where_was_i", "report_overload", "start_step"]
    }
  }
}`;

function Code({ children, label }: { children: string; label: string }) {
  return (
    <figure className="code-block">
      <figcaption className="label">{label}</figcaption>
      <pre tabIndex={0}><code>{children}</code></pre>
    </figure>
  );
}

export default function Connect() {
  return (
    <div className="desk about-page">
      <Header status="USE IT" />
      <main id="main" tabIndex={-1} className="about">
        <p className="label">USE HAMILTON WITH YOUR AGENTS</p>
        <h2 className="about-title">Connect your AI agents to HAMILTON</h2>
        <p>
          The game and the Referee show the idea. This page is how you use it for real. HAMILTON runs as a small <b>MCP server</b>: a service your AI agents talk to.
          MCP (Model Context Protocol) is the standard way tools plug into AI agents. Kiro supports it, and so do most AI coding tools.
        </p>
        <p className="note">
          <b>Watch a live one:</b> our hosted HAMILTON runs at <code>https://hamilton.moodyco.dev</code>.{" "}
          <a href="./board/?api=https://hamilton.moodyco.dev">Open its live board</a>. Reading it is open to anyone; adding tasks and connecting agents need its write token, so it is for our demos.
        </p>
        <p className="note">
          This website does not run a HAMILTON server. You run one on your own computer in two minutes (step 1), or you install the Kiro Crew app, which starts it for you.
        </p>

        <section aria-labelledby="tools">
          <h3 id="tools">What your agents can ask HAMILTON</h3>
          <table className="about-table">
            <thead><tr><th>Tool</th><th>What the agent is asking</th></tr></thead>
            <tbody>
              <tr><td><code>next_task</code></td><td>&ldquo;What should I work on?&rdquo; HAMILTON hands out the most important waiting task.</td></tr>
              <tr><td><code>save_progress</code></td><td>&ldquo;I finished this step.&rdquo; Saves a checkpoint, optionally with a git commit. Use the step id <code>done</code> when the task is finished.</td></tr>
              <tr><td><code>where_was_i</code></td><td>&ldquo;I just started. Was I in the middle of something?&rdquo; Returns the task and every step already done, so nothing runs twice.</td></tr>
              <tr><td><code>start_step</code></td><td>&ldquo;I&rsquo;m about to do something outside the code: a refund, an email, a deploy.&rdquo; Returns an idempotency key that stays the same if the step is retried, so a service that honors keys (Stripe, for example) ignores a repeat after a crash. If the step was already saved, it says skip it.</td></tr>
              <tr><td><code>report_overload</code></td><td>&ldquo;A service told me <i>too many requests</i>.&rdquo; HAMILTON holds that agent back for at least 30 seconds (alarm 1105).</td></tr>
            </tbody>
          </table>
          <p>
            If an urgent task arrives while every agent is busy, the least important task is paused with its progress saved, and its agent is told
            &ldquo;Save your work and switch to Task N&rdquo; in its next answer from HAMILTON (alarm 1202).
          </p>
        </section>

        <section aria-labelledby="run">
          <h3 id="run">Step 1: start HAMILTON on your computer</h3>
          <p>You need Node 22.5 or newer and pnpm.</p>
          <Code label="Terminal">{`git clone --recurse-submodules ${REPO}.git
cd hamilton
pnpm install
pnpm hamilton serve`}</Code>
          <p>
            It listens at <code>http://localhost:4141/mcp</code>. Open <code>http://localhost:4141/board</code> to see the board, or run the job board page with{" "}
            <code>pnpm --filter dashboard dev</code>. In a second terminal, also in the <code>hamilton</code> folder, add a task and see the board:
          </p>
          <Code label="Terminal">{`pnpm -s hamilton add "Fix the login bug" --priority critical
pnpm -s hamilton status`}</Code>
          <p className="note">
            Priorities are <code>critical</code>, <code>normal</code> and <code>can_wait</code>. Every option, real example output and what each error means are in the{" "}
            <a href={`${REPO}#the-command-line-tool-hamilton-add-hamilton-status`}>README</a>.
          </p>
        </section>

        <section aria-labelledby="pick">
          <h3 id="pick">Step 2: connect your agents (pick one)</h3>

          <h4>Kiro Crew: install the app</h4>
          <p>The app starts HAMILTON for you and brings the check-in skill, three ready agents and a HAMILTON page in your Crew dashboard. You can skip step 1.</p>
          <Code label="Terminal">{`kirocrew app install ${CREW_APP}`}</Code>
          <p>Then enable it in Crew&rsquo;s App Store and say yes when Crew asks you to trust it (the app runs its own backend). Open a chat with <code>hamilton-agent-a</code> and say &ldquo;Check in with HAMILTON&rdquo;.</p>

          <h4>Kiro IDE: add the MCP server</h4>
          <p>Put this in your project&rsquo;s <code>.kiro/settings/mcp.json</code>, or install the HAMILTON Power from <a href={`${REPO}/tree/main/packages/hamilton-power`}>packages/hamilton-power</a>, which bundles it with the check-in instructions.</p>
          <Code label=".kiro/settings/mcp.json">{MCP_JSON}</Code>
          <p>
            Then give the agent the check-in routine. Copy <a href={`${REPO}/blob/main/apps/kiro-agents/sample-app/.kiro/steering/hamilton-checkin.md`}>this steering file</a> into your
            project&rsquo;s <code>.kiro/steering/</code> folder. For the &ldquo;switch to urgent work&rdquo; message to reach a busy Kiro agent, also copy the{" "}
            <a href={`${REPO}/tree/main/apps/kiro-agents/sample-app/.kiro/hooks`}>sample app&rsquo;s hooks</a> and{" "}
            <a href={`${REPO}/tree/main/apps/kiro-agents/sample-app/scripts`}>scripts</a>.
          </p>

          <h4>Kiro CLI (Kiro in a terminal)</h4>
          <p className="note">
            <b>Tested with Kiro CLI 3.8.1:</b> connecting and a full task (check in, do it, save it done). <b>Not tested yet:</b> the <code>!</code> commands and unattended runs below,
            which come from the Kiro CLI docs.
          </p>
          <p>Connect it with one command. It writes the same <code>.kiro/settings/mcp.json</code> the IDE reads, so copy the steering file above too.</p>
          <Code label="Terminal">{`kiro-cli mcp add --name hamilton --url http://localhost:4141/mcp --scope workspace
kiro-cli chat`}</Code>
          <p>
            Inside the chat, a line that starts with <code>!</code> runs a command, so you can add urgent work without leaving it. The <code>hamilton</code> command lives in
            the HAMILTON folder, so point at it with <code>-C</code>:
          </p>
          <Code label="Kiro CLI chat">{`!pnpm -s -C ~/hamilton hamilton add "Fix: login accepts an empty password" --priority critical
!pnpm -s -C ~/hamilton hamilton status`}</Code>
          <p>To run agents with no one at the keyboard, one per agent name, with only HAMILTON&rsquo;s tools pre-approved:</p>
          <Code label="Terminal">{`kiro-cli chat --v3 --no-interactive --trust-tools=@hamilton \\
  "Check in with HAMILTON as Agent A and work on what it gives you."`}</Code>
          <p>
            The &ldquo;switch to urgent work&rdquo; message arrives in HAMILTON&rsquo;s own answer when the agent saves a step, so it needs no hook. Details and a five-minute test are in the{" "}
            <a href={`${REPO}#with-the-kiro-cli-kiro-in-a-terminal`}>README</a>.
          </p>

          <h4>Any other agent that speaks MCP</h4>
          <p>
            Add <code>http://localhost:4141/mcp</code> as a remote (HTTP) MCP server in your tool&rsquo;s settings, and give the agent the routine below.
            We have tested Kiro and Kiro Crew; we have not yet tested other tools, so we don&rsquo;t promise them.
          </p>
        </section>

        <section aria-labelledby="routine">
          <h3 id="routine">The check-in routine your agent follows</h3>
          <ol className="about-list about-ol">
            <li>At the start of every session, call <code>where_was_i</code>. If it returns a task, continue it and skip the steps it lists. Otherwise call <code>next_task</code>.</li>
            <li>Work only on the task HAMILTON gave you.</li>
            <li>After each milestone, commit (if you use git) and call <code>save_progress</code>.</li>
            <li>Before any step that changes the outside world, such as a refund, an email or a deploy, call <code>start_step</code> and pass its key to that service. If HAMILTON says a step &ldquo;was started but never saved&rdquo;, it may already have happened: retry with the same key, or check first.</li>
            <li>On &ldquo;too many requests&rdquo;, call <code>report_overload</code> with the reason <code>rate_limit</code>.</li>
            <li>When any answer says &ldquo;Save your work and switch to Task N&rdquo;, save and call <code>next_task</code>.</li>
            <li>When the task is finished, call <code>save_progress</code> with the step id <code>done</code>, then <code>next_task</code>.</li>
          </ol>
        </section>

        <section aria-labelledby="share">
          <h3 id="share">Running it for a team</h3>
          <p>
            One HAMILTON serves every agent; never start one per agent. To run it on a server, set <code>HAMILTON_WRITE_TOKEN</code> (16 characters or more). Then anything that
            changes the board needs <code>Authorization: Bearer &lt;token&gt;</code>, while reading the board stays open. The repo includes a Dockerfile and a
            step-by-step guide in <a href={`${REPO}/blob/main/docs/deploy-hetzner.md`}>docs/deploy-hetzner.md</a>.
          </p>
          <p>
            Full details: <a href={REPO}>the README on GitHub</a>. How it was built with Kiro: <a href={`${REPO}/blob/main/docs/kiro-writeup.md`}>docs/kiro-writeup.md</a>.
          </p>
        </section>
      </main>
      <footer className="legal">HAMILTON · MIT LICENSE · NOT AFFILIATED WITH NASA</footer>
    </div>
  );
}
