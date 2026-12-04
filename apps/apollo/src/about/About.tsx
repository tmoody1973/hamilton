import { Header } from "../ui/Panels.js";
import { Lineage } from "../lineage/LineagePanel.js";
import "./about.css";

// Facts: https://en.wikipedia.org/wiki/Margaret_Hamilton_(software_engineer), read Dec 2-3, 2026.
// Images: Wikimedia Commons, public domain (see credits on each figure).
const WIKI = "https://en.wikipedia.org/wiki/Margaret_Hamilton_(software_engineer)";
const PROMISE = "Whatever the load and wherever the crash, the critical job finishes and saved progress is never lost.";

function Figure({ src, alt, caption, credit, page, wide = false }: { src: string; alt: string; caption: string; credit: string; page: string; wide?: boolean }) {
  return (
    <figure className={`about-fig${wide ? " wide" : ""}`}>
      <img src={src} alt={alt} loading="lazy" />
      <figcaption>
        {caption}
        <span className="credit">{credit} · <a href={page}>Wikimedia Commons</a></span>
      </figcaption>
    </figure>
  );
}

export default function About() {
  return (
    <div className="desk about-page">
      <Header status="ABOUT" />
      <main id="main" tabIndex={-1} className="about">
        <p className="label">ABOUT</p>
        <h2 className="about-title">The problem, the person who solved it in 1969, and the proof</h2>

        <section aria-labelledby="problem">
          <h3 id="problem">The problem, in one minute</h3>
          <p className="about-big">
            It&rsquo;s 2 a.m. You left three AI agents working on your app. A security fix comes in, and every agent is busy. Without a scheduler, the fix waits behind
            thirty routine tasks, and if an agent crashes it starts over. <b>With HAMILTON, the least important task is paused with its progress saved, the fix starts
            at the agent&rsquo;s next check-in, and nothing is lost.</b>
          </p>
          <p>
            In our recorded demo run (scripted agents), the fix arrives with 30 tasks ahead of it. With HAMILTON it is done in 200 seconds; without, it takes 640, and the
            crashed agent repeats 2 finished steps. With a real Kiro Crew agent, whose instructions never mentioned the urgent task, HAMILTON&rsquo;s answer told it to switch,
            it did the fix, and then it picked its old task back up without redoing the step it had saved.
          </p>
          <p>Margaret Hamilton&rsquo;s team solved this exact problem in 1969.</p>
        </section>

        <section aria-labelledby="mh">
          <h3 id="mh">Margaret Hamilton (1936–2026)</h3>
          <Figure
            wide
            src="./about/hamilton-listings.jpg"
            alt="Margaret Hamilton in 1969, standing beside a stack of printed computer listings as tall as she is."
            caption="Margaret Hamilton in 1969, standing next to the printed listings of the software she and her MIT team wrote for the Apollo program."
            credit="Photo: Draper Laboratory, 1969; restored by Adam Cuerden. Public domain."
            page="https://commons.wikimedia.org/wiki/File:Margaret_Hamilton_-_restoration.jpg"
          />
          <p>
            Margaret Hamilton led the team that wrote the software for Apollo&rsquo;s on-board computers. She directed the Software Engineering Division at the MIT
            Instrumentation Laboratory, which built the flight software for NASA&rsquo;s Apollo Guidance Computer.
          </p>
          <p className="about-big">
            She <b>coined the term &ldquo;software engineering.&rdquo;</b> At the time, software was so new that it was not yet a field of its own. She used the name so that
            software would be treated as real engineering, alongside the hardware. In her words, she began to use the term &ldquo;to distinguish it from hardware and other kinds of engineering.&rdquo;
          </p>
          <h4>How her work saved the Apollo 11 landing</h4>
          <p>
            On July 20, 1969, minutes before landing on the Moon, the computer started flashing alarms: 1202, then 1201. It was being asked to do more work than it had time
            for. Because of how Hamilton&rsquo;s team built it, the software did not freeze. It dropped the less important jobs and kept the most important ones running,
            including steering. Her team had also designed the &ldquo;priority displays&rdquo; that showed the astronauts these alarms.
          </p>
          <p>
            In mission control, engineer Jack Garman recognized the alarms and called &ldquo;Go!&rdquo; The crew kept going, and the lander touched down.
          </p>
          <div className="about-row">
            <Figure
              src="./about/hamilton-command-module.jpg"
              alt="Margaret Hamilton seated inside an Apollo command module."
              caption="Hamilton, lead Apollo flight software engineer, in the Apollo command module."
              credit="Photo: NASA. Public domain."
              page="https://commons.wikimedia.org/wiki/File:Margaret_Hamilton_in_action.jpg"
            />
            <Figure
              src="./about/hamilton-medal-of-freedom.jpg"
              alt="President Barack Obama placing the Presidential Medal of Freedom around Margaret Hamilton's neck."
              caption="On November 22, 2016, President Barack Obama awarded her the Presidential Medal of Freedom for her work on Apollo's flight software."
              credit="Photo: The White House. Public domain."
              page="https://commons.wikimedia.org/wiki/File:Hamilton_Medal_of_Freedom_from_Obama.jpg"
            />
          </div>
          <p>
            She was born on August 17, 1936, in Paoli, Indiana, and graduated from Earlham College. She died on September 30, 2026, in Cambridge, Massachusetts, at the age of 90.
          </p>
          <p className="note">
            Apollo&rsquo;s job scheduler (the &ldquo;Executive&rdquo;) was designed by J. Halcombe Laning, and Hamilton&rsquo;s team used it to build the flight software.
            Source for this section: <a href={WIKI}>Wikipedia, &ldquo;Margaret Hamilton (software engineer)&rdquo;</a>. The game&rsquo;s three voice clips are NASA&rsquo;s own
            recordings of the landing (public domain), from the Public Affairs loop, clip courtesy John Stoll at NASA Johnson, via the{" "}
            <a href="https://apollojournals.org/alsj/a11/a11.landing.html">Apollo Lunar Surface Journal</a>.
          </p>
        </section>

        <section aria-labelledby="agc">
          <h3 id="agc">The computer her software ran on</h3>
          <Figure
            src="./about/agc-and-dsky.jpg"
            alt="The Apollo Guidance Computer, a flat metal box, beside its display and keyboard unit, the DSKY."
            caption="The Apollo Guidance Computer (left) and its display and keyboard, the DSKY (right)."
            credit="Photo: Grabert, via German Wikipedia. Public domain."
            page="https://commons.wikimedia.org/wiki/File:Agc_view.jpg"
          />
          <p className="about-big">
            The Apollo Guidance Computer was <b>the first computer based on silicon integrated circuits</b>, the chips inside every computer and phone today. It was about
            one cubic foot in size (28 liters) and held 4,100 chip packages. Its performance was comparable to the first home computers of the 1970s, such as the Apple II,
            the TRS-80 and the Commodore PET.
          </p>
          <p>
            It was designed at the MIT Instrumentation Laboratory and built by Raytheon. It had 2,048 words of memory it could write to, and its programs were stored in
            36,864 words of <b>core rope memory</b>, made by weaving wires through and around tiny magnetic rings. A wire that went through a ring stored a 1, and a wire
            that went around it stored a 0. The program was literally woven in.
          </p>
          <div className="about-row">
            <Figure
              src="./about/agc-core-rope.jpg"
              alt="Close-up of core rope memory: thin wires threaded through rows of small magnetic rings."
              caption="Core rope memory, where Apollo's programs were stored."
              credit="Photo: Grabert, via German Wikipedia. Public domain."
              page="https://commons.wikimedia.org/wiki/File:Agc_rope.jpg"
            />
            <Figure
              src="./about/dsky-diagram.png"
              alt="Labeled diagram of the DSKY: warning lights on the left, green number displays on the right, and a keypad with VERB, NOUN, digits, CLR, PRO, KEY REL, ENTR and RSET."
              caption="How the crew talked to the computer: they keyed a VERB (an action) and a NOUN (what to act on), and read the answer in green digits. VERB 05 NOUN 09 showed the alarm codes."
              credit="Diagram: Oona Räisänen and NASA. Public domain."
              page="https://commons.wikimedia.org/wiki/File:Apollo_DSKY_interface.svg"
            />
          </div>
          <p>
            <b>Our connection:</b> for the Referee we ran the real Apollo 11 lunar module program, the same 36,864 words, in an emulator timed to the
            computer&rsquo;s real 11.72-microsecond memory cycle, overloaded it until it raised a real 1202, and recorded it. The Referee checks HAMILTON&rsquo;s decisions against that recording.{" "}
            <a href="#/referee">See the Referee</a>.
          </p>
          <p className="note">
            Sources for this section: <a href="https://en.wikipedia.org/wiki/Apollo_Guidance_Computer">Wikipedia, &ldquo;Apollo Guidance Computer&rdquo;</a> and <a href="https://en.wikipedia.org/wiki/Core_rope_memory">&ldquo;Core rope memory&rdquo;</a>.
            VERB 05 and NOUN 09 are from the 1969 source (ASSEMBLY_AND_OPERATION_INFORMATION.agc, lines 170 and 295).
          </p>
        </section>

        <section aria-labelledby="what">
          <h3 id="what">What HAMILTON is</h3>
          <p>
            Today, teams of AI agents write code together. Like Apollo&rsquo;s computer, they get overloaded: too many tasks at once, something urgent arrives, an agent
            crashes in the middle of a job. HAMILTON gives them Apollo&rsquo;s moves:
          </p>
          <ul className="about-list">
            <li><b>Urgent work goes first.</b> When every agent is busy, the least important task is paused, with its progress saved.</li>
            <li><b>Nothing is lost in a crash.</b> A new agent asks &ldquo;where was I?&rdquo; and skips every step already done.</li>
            <li><b>Plain-English alarms.</b> Every decision comes with a short note, using codes modeled on the 1969 alarm list, like 1202.</li>
          </ul>
          <blockquote className="about-promise">{PROMISE}</blockquote>
          <p>
            Try it: play the <a href="#/desk">Mission Desk</a>, <a href="#/use">connect your own agents</a>, see the <a href="#/referee">Referee</a> (the real 1969 code checking HAMILTON), or read the code on{" "}
            <a href="https://github.com/tmoody1973/hamilton">GitHub</a>. It installs into Kiro Crew as an app:{" "}
            <a href="https://github.com/tmoody1973/hamilton-crew-app">hamilton-crew-app</a>.
          </p>
          <p className="note">
            HAMILTON is a tribute. It is not affiliated with Margaret Hamilton&rsquo;s family, her company, MIT, Draper or NASA. Built for the Kiroween 2026 hackathon with Kiro.
          </p>
        </section>

        <Lineage headingId="lineage" />
      </main>
      <footer className="legal">PHOTOS: PUBLIC DOMAIN, VIA WIKIMEDIA COMMONS · NOT AFFILIATED WITH NASA</footer>
    </div>
  );
}
