import { LINEAGE, LINEAGE_CAVEAT, githubLink } from "./lineage.js";
import "./lineage.css";

/** The real 1969 lines next to the HAMILTON rule each one became. */
export function Lineage({ headingId = "lineage" }: { headingId?: string }) {
  return (
    <section className="lineage" aria-labelledby={headingId}>
      <h3 id={headingId}>Where each rule comes from: the 1969 code, line by line</h3>
      <p>
        These are real lines from the software that flew Apollo 11 (Luminary 099), copied exactly. A test checks every quote against the file, so if a quote and the
        source ever disagree, the tests fail.
      </p>
      <ol className="lineage-list">
        {LINEAGE.map((r) => (
          <li key={r.id} className="lineage-row">
            <h4>{r.rule}</h4>
            <figure className="lineage-src">
              <figcaption>
                <a href={githubLink(r)}>
                  {r.file}, line{r.lines.length > 1 ? "s" : ""} {r.lines[0]!.n}
                  {r.lines.length > 1 ? `–${r.lines[r.lines.length - 1]!.n}` : ""}
                </a>
              </figcaption>
              <pre tabIndex={0}>
                <code>{r.lines.map((l) => `${String(l.n).padStart(4)}  ${l.text}`).join("\n")}</code>
              </pre>
            </figure>
            <div className="lineage-pair">
              <p><span className="label">1969</span> {r.then}</p>
              <p><span className="label">HAMILTON</span> {r.now} <span className="lineage-where">({r.where})</span></p>
            </div>
          </li>
        ))}
      </ol>
      <p className="note"><b>What HAMILTON does not copy.</b> {LINEAGE_CAVEAT}</p>
    </section>
  );
}
