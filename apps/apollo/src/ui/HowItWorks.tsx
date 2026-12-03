import { useEffect, useRef, useState } from "react";
import { ClipCaption } from "./ClipCaption.js";

// Four short cards: how Apollo's computer handled overload, and what the player decides.
// Facts: 8 job slots ("core sets") from EXECUTIVE.agc (the search covers eight sets; see docs/apollo-facts.md);
// 1202 at EXECUTIVE.agc:207-208; dropping lower-priority work and restarting is the 1969 restart design.

function Slots({ filled, extra = false, labels = [] }: { filled: number; extra?: boolean; labels?: string[] }) {
  return (
    <svg viewBox="0 0 360 120" className="hiw-pic" role="img" aria-label={`${filled} of 8 job slots in use${extra ? ", and one more job waiting with nowhere to go" : ""}`}>
      {Array.from({ length: 8 }, (_, i) => {
        const x = 12 + (i % 4) * 66, y = 10 + Math.floor(i / 4) * 52, on = i < filled;
        return (
          <g key={i}>
            <rect x={x} y={y} width="58" height="42" rx="7" fill={on ? "#2f5d43" : "#f9f4e6"} stroke="#5d6a5f" strokeWidth="2" />
            <text x={x + 29} y={y + 26} textAnchor="middle" fontSize="11" fill={on ? "#fff" : "#5d6a5f"} fontFamily="ui-monospace, monospace">{on ? labels[i] ?? "job" : "free"}</text>
          </g>
        );
      })}
      {extra && (
        <g>
          <rect x="286" y="36" width="64" height="42" rx="7" fill="#c4421a" />
          <text x="318" y="54" textAnchor="middle" fontSize="11" fill="#fff" fontFamily="ui-monospace, monospace">one</text>
          <text x="318" y="68" textAnchor="middle" fontSize="11" fill="#fff" fontFamily="ui-monospace, monospace">more!</text>
        </g>
      )}
    </svg>
  );
}

const CARDS = [
  {
    title: "Apollo's computer juggled jobs",
    pic: <Slots filled={3} labels={["steer", "radar", "display"]} />,
    text: [
      "In July 1969, a small computer flew the Apollo 11 lander down to the Moon.",
      "It did many jobs at once: steering, reading the radar, updating the display. It had 8 job slots, like 8 hands, and every job needs a hand.",
    ],
  },
  {
    title: "Some jobs matter more",
    pic: <Slots filled={5} labels={["steer ★", "radar", "display", "check", "log"]} />,
    text: [
      "Every job has an importance number.",
      "Steering the lander is the most important job of all. Updating the display can wait.",
    ],
  },
  {
    title: "Overload: alarm 1202",
    pic: <Slots filled={8} extra labels={["steer ★", "radar", "display", "check", "log", "keys", "keys", "keys"]} />,
    text: [
      "When every slot is full and one more job asks for a hand, the computer raises alarm 1202: \"I'm overloaded.\"",
      "It drops the least important jobs, restarts in a split second, and keeps steering. Margaret Hamilton's team built it to do exactly that.",
    ],
    clip: "alarm1202" as const,
  },
  {
    title: "Your job: GO or ABORT",
    pic: (
      <svg viewBox="0 0 360 120" className="hiw-pic" role="img" aria-label="Two buttons: GO and ABORT">
        <rect x="40" y="30" width="120" height="60" rx="10" fill="#2f5d43" />
        <text x="100" y="68" textAnchor="middle" fontSize="24" fill="#fff" fontFamily="ui-monospace, monospace">GO</text>
        <rect x="200" y="30" width="120" height="60" rx="10" fill="#f9f4e6" stroke="#5d6a5f" strokeWidth="2" />
        <text x="260" y="68" textAnchor="middle" fontSize="24" fill="#26302a" fontFamily="ui-monospace, monospace">ABORT</text>
      </svg>
    ),
    text: [
      "You are a flight controller. Each time an alarm comes in, you decide.",
      "GO means the landing is safe to keep going. ABORT means stop and fly back to safety. In 1969, mission control called GO on the 1202 alarms, and the lander touched down.",
    ],
  },
];

export function HowItWorks({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const [i, setI] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    heading.current?.focus();
  }, [i]);
  const card = CARDS[i]!;
  const last = i === CARDS.length - 1;
  return (
    <section className="card hiw" aria-labelledby="hiw-title">
      <p className="label">HOW APOLLO'S COMPUTER WORKS · {i + 1} OF {CARDS.length}</p>
      <h2 id="hiw-title" ref={heading} tabIndex={-1}>{card.title}</h2>
      {card.pic}
      {card.text.map((t) => <p key={t}>{t}</p>)}
      {"clip" in card && card.clip && <ClipCaption id={card.clip} label="Hear the real 1202 call from the landing" />}
      <div className="hiw-nav">
        <button type="button" className="key" onClick={() => setI(i - 1)} disabled={i === 0}>← BACK</button>
        <p className="hiw-dots" aria-hidden="true">{CARDS.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</p>
        {last ? (
          <button type="button" className="sign-btn start" onClick={onDone} autoFocus>TRY A PRACTICE ALARM →</button>
        ) : (
          <button type="button" className="key key-next" onClick={() => setI(i + 1)} autoFocus={i === 0}>NEXT →</button>
        )}
      </div>
      <p className="note">
        Already know how it works? <button type="button" className="linkish" onClick={onSkip}>Skip to the real shift</button>
      </p>
    </section>
  );
}
