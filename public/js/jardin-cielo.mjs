// Coordenadas de Guayaquil. La longitud y la ecuación del tiempo ajustan el mediodía solar.
const rad = Math.PI / 180;
const latitude = -2.19 * rad;
const longitude = -79.89;
const offset = 5 * 60;

export function cieloGuayaquil(timestamp) {
  const local = new Date(timestamp - offset * 60000);
  const year = local.getUTCFullYear();
  const elapsed = (timestamp - offset * 60000 - Date.UTC(year, 0, 1)) / 86400000;
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const angle = (2 * Math.PI / days) * (elapsed - .5);
  const equation = 229.18 * (.000075 + .001868 * Math.cos(angle) - .032077 * Math.sin(angle)
    - .014615 * Math.cos(2 * angle) - .040849 * Math.sin(2 * angle));
  const declination = .006918 - .399912 * Math.cos(angle) + .070257 * Math.sin(angle)
    - .006758 * Math.cos(2 * angle) + .000907 * Math.sin(2 * angle)
    - .002697 * Math.cos(3 * angle) + .00148 * Math.sin(3 * angle);
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes() + local.getUTCSeconds() / 60;
  const hourAngle = (minutes + equation + 4 * longitude + offset - 720) / 4 * rad;
  const base = Math.sin(latitude) * Math.sin(declination);
  const span = Math.cos(latitude) * Math.cos(declination);
  const altitude = Math.asin(base + span * Math.cos(hourAngle)) / rad;
  const horizon = Math.acos((Math.sin(-.833 * rad) - base) / span);
  const path = Math.max(0, Math.min(1, (hourAngle / horizon + 1) / 2));
  const light = altitude > 9 ? "dia" : altitude < -7 ? "noche" : hourAngle < 0 ? "amanecer" : "atardecer";
  return {
    light,
    sun: altitude >= -.833,
    x: 7 + path * 86,
    y: 44 - Math.max(0, altitude) * .42,
  };
}

export function cieloMarkup() {
  const drops = Array.from({ length: 64 }, (_, i) => {
    const wave = (i * 67 % 101) / 100;
    const duration = .48 + wave * .48;
    return `<i style="--x:${i * 137.508 % 112}%;--length:${10 + i * 13 % 23}px;--fall:${duration}s;--delay:${-i * .137}s;--strength:${.27 + wave * .53}"></i>`;
  }).join("");
  const birds = [0, 1, 2].map(i => `<svg viewBox="0 0 26 14" style="--bird:${i}" aria-hidden="true"><path d="M2 4Q8 2 13 9Q18 2 24 4"/></svg>`).join("");
  return `<div class="garden-scene" aria-hidden="true">
    <div class="garden-sky"><i class="garden-sun"></i><i class="garden-moon"></i><i class="garden-cloud"></i></div>
    <div class="garden-land"></div>
    <svg class="garden-current" viewBox="0 0 900 500" aria-hidden="true">
      <path d="M524 171Q370 181 523 195Q568 207 454 219"/>
      <path d="M506 173Q407 183 523 192Q589 205 474 220"/>
    </svg>
    <div class="garden-birds">${birds}</div>
  </div><div class="garden-rain" aria-hidden="true">${drops}</div>`;
}
