import { dia } from "./avance.mjs";

const minute = 60000;
const dayLength = 86400000;
const coastOffset = 18000000;

function episodes(day) {
  const shift = ((day * 13) % 31 + 31) % 31;
  const midnight = day * dayLength + coastOffset;
  return [[7 * 60 + 20 + shift, 16, 1], [14 * 60 + 10 + shift, 9, 2],
    [17 * 60 + 24 + shift, 12, 1]].map(([time, duration, sky]) => ({
    start: midnight + time * minute, end: midnight + (time + duration) * minute, sky,
  }));
}

// Ciclo del juego sincronizado al reloj de Guayaquil. Cada lluvia tiene principio y fin.
export function climaJardin(now) {
  const day = dia(now);
  const today = episodes(day);
  let cloudy = false;
  for (const episode of today) {
    if (now >= episode.start && now < episode.end) return { ...episode, raining: true, next: episode };
    if (now >= episode.start - 6 * minute && now < episode.end + 5 * minute) cloudy = true;
  }
  const next = today.find(episode => episode.start > now) || episodes(day + 1)[0];
  return { sky: cloudy ? 3 : 0, raining: false, next };
}
