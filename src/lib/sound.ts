/** Sintetizador WebAudio: sin archivos, funciona 100% sin conexión. */

let ctx: AudioContext | null = null;
let enabled = true;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function tone(freq: number, start: number, dur: number, gain = 0.18, type: OscillatorType = "triangle") {
  const c = audio();
  if (!c || !enabled) return;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  amp.gain.setValueAtTime(0.0001, c.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(amp).connect(c.destination);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.05);
}

export const sfx = {
  /** Pitido de arranque de serie. */
  start() {
    tone(880, 0, 0.12, 0.16, "square");
    tone(1320, 0.1, 0.16, 0.14, "square");
  },
  /** Serie completada. */
  rep() {
    tone(660, 0, 0.1, 0.14);
    tone(990, 0.09, 0.14, 0.13);
  },
  /** Entrando en descanso. */
  rest() {
    tone(520, 0, 0.14, 0.12, "sine");
    tone(420, 0.12, 0.2, 0.1, "sine");
  },
  /** Últimos 3 segundos del descanso. */
  tick() {
    tone(1180, 0, 0.07, 0.1, "square");
  },
  /** Sesión completa: fanfarria. */
  complete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => tone(n, i * 0.14, 0.42, 0.18, "triangle"));
    tone(1567.98, 0.6, 0.6, 0.14, "sine");
  },
  /** Aviso / error suave. */
  soft() {
    tone(392, 0, 0.16, 0.1, "sine");
  },
};

if (typeof window !== "undefined") {
  const stored = window.localStorage.getItem("atlas_sound");
  if (stored !== null) enabled = stored === "1";
}
