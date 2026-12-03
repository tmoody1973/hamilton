import { CLIP_CREDIT, CLIPS, playClip, type Clip } from "./clips.js";

/** A real Apollo 11 recording: the transcript is always on screen; the button plays it. */
export function ClipCaption({ id, label = "Hear the real recording" }: { id: Clip["id"]; label?: string }) {
  const c = CLIPS[id];
  return (
    <figure className="clip">
      <blockquote>
        {c.lines.map((l, i) => (
          <p key={i}><span className="clip-who">{l.who}:</span> &ldquo;{l.said}&rdquo;</p>
        ))}
      </blockquote>
      <figcaption>
        <button type="button" className="key clip-play" onClick={() => playClip(id)}>▶ {label}</button>
        <span className="note">Apollo 11, July 20, 1969, mission time {c.get}. {CLIP_CREDIT}</span>
      </figcaption>
    </figure>
  );
}
