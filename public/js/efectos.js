// Sonidos breves sintetizados en el dispositivo, sin descargas ni micrófono.
let audio;
export function iniciarAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {}
}
const clips = {
  sun: [[600,910,.1],[880,1220,.12]],
  storm: [[146,52,.32],[90,38,.4]],
  cover: [[330,440,.09],[440,660,.12],[660,880,.16]],
  expand: [[200,320,.12],[320,480,.15]],
  plant: [[320,450,.09],[410,560,.12]],
  harvest: [[520,780,.11],[660,990,.1],[780,1170,.13]],
  feliz: [
    [420, 620, 0.12],
    [500, 720, 0.12],
    [555, 380, 0.16],
  ],
  triste: [
    [440, 285, 0.32],
    [365, 240, 0.42],
  ],
  miedo: [
    [510, 900, 0.09],
    [720, 540, 0.18],
  ],
  curiosa: [
    [395, 440, 0.11],
    [550, 790, 0.21],
  ],
  calma: [
    [520, 520, 0.18],
    [660, 660, 0.2],
  ],
  agua: [
    [630, 940, 0.09],
    [820, 1270, 0.13],
  ],
  surco: [[160, 64, 0.12]],
  brote: [[260, 600, 0.14]],
  cosecha: [
    [520, 520, 0.09],
    [655, 655, 0.1],
    [784, 784, 0.22],
  ],
  vender: [
    [990, 990, 0.08],
    [1320, 1320, 0.22],
  ],
  fuente: [
    [390, 750, 0.11],
    [570, 1020, 0.11],
    [685, 1150, 0.14],
  ],
  quitar: [[310, 160, 0.12]],
};
const gardenClips = { agua: "riego", surco: "tierra", plant: "siembra", cosecha: "cosecha", quitar: "tierra" };
const effects = new Map();

export function sonar(tipo, grupo = "jardin") {
  if (
    tipo === "tap" ||
    !audio ||
    audio.state !== "running" ||
    document.hidden ||
    document.documentElement.classList.contains("sin-" + grupo)
  )
    return;
  const volume = Number(document.documentElement.dataset.volumen ?? 100) / 100;
  if (!volume) return;
  const file = grupo === "jardin" && gardenClips[tipo];
  if (file) {
    if (!effects.has(file)) effects.set(file, new Audio(`/assets/huerto-audio/${file}.mp3`));
    const clip = effects.get(file);
    clip.volume = .55 * volume;
    clip.currentTime = 0;
    void clip.play().catch(() => {});
    return;
  }
  let at = audio.currentTime;
  for (const [from, to, duration] of clips[tipo] || clips.brote) {
    const voice = audio.createOscillator(),
      gain = audio.createGain();
    const vocal = ["feliz", "triste", "miedo"].includes(tipo);
    voice.type = vocal ? "sawtooth" : "sine";
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + duration * 0.7);
    if (vocal) {
      voice.frequency.linearRampToValueAtTime(to * 0.77, at + duration);
      const trem = audio.createOscillator(),
        depth = audio.createGain();
      trem.frequency.value = tipo === "triste" ? 9 : 6;
      depth.gain.value = tipo === "triste" ? 24 : 11;
      trem.connect(depth).connect(voice.frequency);
      trem.start(at);
      trem.stop(at + duration);
    }
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.061 * volume, at + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    if (vocal) {
      // Dos resonancias breves dan un timbre de vocal a la risa y al sollozo.
      for (const freq of tipo === "feliz" ? [810, 1350] : [530, 1650]) {
        const formant = audio.createBiquadFilter();
        formant.type = "bandpass";
        formant.frequency.value = freq;
        formant.Q.value = 3;
        voice.connect(formant).connect(gain);
      }
    } else voice.connect(gain);
    gain.connect(audio.destination);
    voice.start(at);
    voice.stop(at + duration + 0.01);
    at += duration + 0.025;
  }
}
