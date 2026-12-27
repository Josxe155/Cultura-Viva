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
  const nightTravel = (hourAngle - horizon + 2 * Math.PI) % (2 * Math.PI);
  const moonPath = Math.min(1, nightTravel / (2 * (Math.PI - horizon)));
  const clamp = value => Math.max(0, Math.min(1, value));
  return {
    light: altitude > 10 ? "dia" : altitude < -8 ? "noche" : hourAngle < 0 ? "amanecer" : "atardecer",
    daylight: clamp((altitude + 5) / 22),
    twilight: clamp(1 - Math.abs(altitude - 1) / 16),
    dawn: hourAngle < 0,
    sun: altitude >= -.833,
    x: 19 + path * 60,
    y: 22 - Math.max(0, altitude) * .18,
    moon: altitude < -4,
    moonX: 13 + moonPath * 74,
    moonY: 29 - Math.sin(moonPath * Math.PI) * 18,
  };
}

export function cieloMarkup() {
  const drops = Array.from({ length: 64 }, (_, i) => {
    const wave = (i * 67 % 101) / 100;
    const duration = .48 + wave * .48;
    return `<i style="--x:${i * 137.508 % 112}%;--length:${10 + i * 13 % 23}px;--fall:${duration}s;--delay:${-i * .137}s;--strength:${.27 + wave * .53}"></i>`;
  }).join("");
  const birds = [0, 1, 2].map(i => `<svg viewBox="0 0 26 14" style="--bird:${i}" aria-hidden="true"><path d="M2 4Q8 2 13 9Q18 2 24 4"/></svg>`).join("");
  const river = "M515 149C498 160 478 168 508 177C576 195 625 196 569 220C532 235 467 249 460 272H386C415 247 458 228 522 209C570 194 527 192 489 182C447 170 472 158 503 149Z";
  const sails = [0, 90, 180, 270].map(angle => `<g transform="rotate(${angle})">
    <path d="M0 2V-70" stroke="#684430" stroke-width="4"/>
    <path d="M2-67 23-64 14-22H2Z" fill="#fff5dc" stroke="#a67450" stroke-width="2.4"/>
    <path d="m3-55 17 2M3-45l15 2M3-35l13 1" stroke="#c69a73" stroke-width="1.5"/>
  </g>`).join("");
  return `<div class="garden-scene" aria-hidden="true">
    <div class="garden-sky">
      <div class="garden-sky-day"></div><div class="garden-sky-warm"></div><div class="garden-stars"></div>
      <i class="garden-sun"></i><i class="garden-moon"></i><i class="garden-cloud"></i>
    </div>
    <div class="garden-land"></div>
    <svg class="garden-details" viewBox="0 0 900 500" aria-hidden="true">
      <defs>
        <clipPath id="cv-river-bank"><path d="${river}"/></clipPath>
        <linearGradient id="cv-river-water" x2=".28" y2="1">
          <stop stop-color="#88c5b9"/><stop offset=".52" stop-color="#489faa"/><stop offset="1" stop-color="#8cdec6"/>
        </linearGradient>
      </defs>
      <g class="garden-river">
        <path d="${river}" fill="url(#cv-river-water)" stroke="#376f62" stroke-width="2.5"/>
        <g class="garden-current" clip-path="url(#cv-river-bank)">
          <path d="M511 149C484 162 465 170 504 180S607 194 549 216S460 238 417 274"/>
          <path d="M517 152C487 169 491 172 525 180S616 199 559 223S484 243 444 274"/>
          <path d="M502 151C471 165 459 174 497 185S580 194 530 219S459 243 401 273"/>
        </g>
      </g>
      <g class="garden-window-glow" fill="#ffcb75">
        <path transform="translate(-28 0)" d="M698 165h22v23h-22zM765 164h21v23h-21z"/>
        <path d="M258 149h12v19h-12zM293 146h12v20h-12z"/>
      </g>
      <g transform="translate(281 114)">
        <g class="garden-sails">${sails}<circle r="9" fill="#bd854e" stroke="#67402d" stroke-width="3"/><circle r="3.7" fill="#f4d69d"/></g>
      </g>
    </svg>
    <div class="garden-birds">${birds}</div>
  </div><div class="garden-rain" aria-hidden="true">${drops}</div>`;
}
