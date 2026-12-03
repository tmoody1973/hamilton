// Three real NASA recordings from the Apollo 11 landing (public domain: works of the US government).
// Source: NASA Public Affairs loop from 102:31:14 GET, clip courtesy John Stoll, ACR Senior Technician at NASA Johnson,
// published by the Apollo Lunar Surface Journal (a11a1023114-4746.mp3). Cut and level-matched for this game.
// Captions are NASA's corrected transcript, from the same journal page. They are always shown, sound or no sound.
export interface Clip {
  id: "alarm1202" | "alarm1201" | "goOnThatAlarm" | "eagleHasLanded";
  src: string;
  /** Mission time (ground elapsed time) of the first line. */
  get: string;
  lines: { who: string; said: string }[];
}

export const CLIPS: Record<Clip["id"], Clip> = {
  alarm1202: {
    id: "alarm1202",
    src: "./audio/apollo11-1202.mp3",
    get: "102:38:26",
    lines: [
      { who: "Armstrong", said: "Program alarm." },
      { who: "Houston (Charlie Duke)", said: "It's looking good to us. Over." },
      { who: "Armstrong", said: "It's a 1202." },
    ],
  },
  alarm1201: {
    id: "alarm1201",
    src: "./audio/apollo11-1201.mp3",
    get: "102:42:19",
    lines: [
      { who: "Aldrin", said: "Program alarm… 1201." },
      { who: "Armstrong", said: "1201." },
      { who: "Houston (Charlie Duke)", said: "Roger. 1201 alarm. We're Go. Same type. We're Go." },
    ],
  },
  goOnThatAlarm: {
    id: "goOnThatAlarm",
    src: "./audio/apollo11-go-on-that-alarm.mp3",
    get: "102:38:53",
    lines: [{ who: "Houston (Charlie Duke)", said: "Roger. We got you… We're Go on that alarm." }],
  },
  eagleHasLanded: {
    id: "eagleHasLanded",
    src: "./audio/apollo11-eagle-has-landed.mp3",
    get: "102:45:58",
    lines: [{ who: "Armstrong", said: "…Tranquility Base here. The Eagle has landed." }],
  },
};

/** The alarms that really sounded during the Apollo 11 landing, and their real recording. Other codes have none. */
export function realClipFor(code: number): Clip["id"] | null {
  return code === 1202 ? "alarm1202" : code === 1201 ? "alarm1201" : null;
}

export const CLIP_CREDIT =
  "Audio: NASA, Apollo 11 Public Affairs loop, public domain. Clip courtesy John Stoll (NASA Johnson), via the Apollo Lunar Surface Journal.";

let current: HTMLAudioElement | null = null;

/** Plays a clip. Never throws: the game works without audio. */
export function playClip(id: Clip["id"]): void {
  try {
    current?.pause();
    current = new Audio(CLIPS[id].src);
    current.volume = 0.9;
    void current.play().catch(() => {});
  } catch {
    // No audio available.
  }
}

const KEY = "hamilton-sound";
/** The sound switch is remembered for this visit only. Off unless the player turns it on. */
export function soundPref(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}
export function setSoundPref(on: boolean): void {
  try {
    sessionStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage blocked. The switch still works for this page.
  }
}
