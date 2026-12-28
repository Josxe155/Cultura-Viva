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
  const river = "M512 124C475 144 474 156 513 172C551 188 590 190 576 208C564 225 498 231 460 252C440 264 449 280 492 291L471 315C406 298 397 271 425 251C458 228 534 213 542 202C550 191 511 183 492 175C459 160 460 140 500 124Z";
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
        <linearGradient id="cv-river-distance" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".08" stop-color="black"/><stop offset=".31" stop-color="white"/>
          <stop offset=".77" stop-color="white"/><stop offset="1" stop-color="black"/>
        </linearGradient>
        <mask id="cv-river-fade"><path d="${river}" fill="url(#cv-river-distance)"/></mask>
        <linearGradient id="cv-river-water" x2=".28" y2="1">
          <stop stop-color="#a7d2c4"/><stop offset=".46" stop-color="#4a9eb1"/><stop offset=".73" stop-color="#438fa4"/><stop offset="1" stop-color="#83cbb9"/>
        </linearGradient>
      </defs>
      <g class="garden-river" mask="url(#cv-river-fade)">
        <path d="${river}" fill="none" stroke="#536d4b" stroke-opacity=".56" stroke-width="8"/>
        <path d="${river}" fill="url(#cv-river-water)" stroke="#387e79" stroke-width="2"/>
        <path d="M499 148c-8 15 14 22 48 33 25 8 35 16 25 26-15 14-48 17-77 28m-42 27c-9 10 2 20 20 27"
          fill="none" stroke="#b6ede0" stroke-opacity=".52" stroke-width="2" stroke-linecap="round"/>
        <g class="garden-current" clip-path="url(#cv-river-bank)">
          <path d="M504 132C467 151 475 164 518 179S593 198 552 218S405 250 435 277Q448 293 479 303"/>
          <path d="M499 143C473 157 498 169 529 181S574 203 544 215S439 245 444 269Q444 283 484 299"/>
          <path d="M498 152C477 170 515 180 540 190S563 205 522 218S411 257 426 277Q432 294 471 308"/>
        </g>
      </g>
      <path class="garden-river-bank" fill="#70a957" d="M444 141q19-12 52-13 35-1 60 14-41-2-65 11-24-7-47-12z"/>
      <g class="garden-river-bank">
        <path fill="#82bf52" d="M361 319c46-10 56-34 97-37 41-4 49 20 99 27-33 9-65 6-94 10-49 6-72 10-102 0Z"/>
        <path d="M386 314q24-8 36-18c18-12 45-16 69-5" fill="none" stroke="#add575" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M430 305q16-5 31-4m14 8q17-2 30 1" fill="none" stroke="#659b4b" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
        <path d="M439 299l-4-6m8 5v-8m5 8 4-6m43 10 1-7m5 8 4-5" fill="none" stroke="#508c47" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="garden-window-glow" fill="#ffcb75">
        <path transform="translate(-28 0)" d="M698 165h22v23h-22zM765 164h21v23h-21z"/>
        <path d="M258 149h12v19h-12zM293 146h12v20h-12z"/>
      </g>
      <g transform="translate(281 114)">
        <g class="garden-sails">${sails}<circle r="9" fill="#bd854e" stroke="#67402d" stroke-width="3"/><circle r="3.7" fill="#f4d69d"/></g>
      </g>
    </svg>
    <div class="garden-birds"></div>
  </div><div class="garden-rain" aria-hidden="true">${drops}</div>`;
}

export function flockMarkup(count, duration, reverse, height) {
  const birds = Array.from({length: count}, (_, index) => {
    const slot = index % 2 ? -(index + 1) / 2 : index / 2;
    return `<svg viewBox="0 0 28 16" style="--bird-x:${-index * 3.5}%;--bird-y:${slot * 2.8}%;--wing-delay:${-.13 * index}s">
      <path d="M2 6q6-5 12 4 6-9 12-4M14 10l1.5 3"/>
    </svg>`;
  }).join("");
  return `<div class="garden-flock${reverse ? " returning" : ""}" style="--flight:${duration}s;--flight-top:${height}%">${birds}</div>`;
}
