// @ts-check
/**
 * Hero scene: a city building site by a river. Moving parts (CSS animations in site.css, "Hero scene"):
 *   clouds and birds drift, a launch sails under the bridge, cars cross the bridge
 *  , the crane trolley carries a steel beam and lowers it, a welder's spark flickers on the top frame
 *  , painters on a cradle repaint the building, one road lane is being rolled, the other carries traffic.
 * Every moving group is drawn at a sensible resting place, so the still scene (reduced motion or paused)
 * looks complete. Colours come from CSS variables, so the scene follows day and night mode.
 */
const range = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ step) => {
  const out = [];
  for (let i = a; i <= b; i += step) out.push(i);
  return out;
};

const skyline = [
  [0, 262, 44],
  [40, 236, 36],
  [80, 274, 50],
  [134, 220, 30],
  [168, 256, 44],
  [216, 246, 40],
  [262, 230, 34],
  [470, 250, 40],
  [512, 214, 36],
  [552, 262, 48],
]
  .map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${340 - y}" rx="2"/>`)
  .join('');

const windows = [288, 332, 376]
  .flatMap((y) =>
    [304, 361, 418].map(
      (x) =>
        `<rect x="${x}" y="${y + 12}" width="22" height="20" rx="2" fill="url(#ha-glass)"/><rect x="${x}" y="${y + 12}" width="22" height="20" rx="2" fill="none" stroke="var(--slab)" stroke-width="1.2"/><path d="M${x + 11} ${y + 12}v20" stroke="var(--slab)" stroke-width="1"/>`,
    ),
  )
  .join('');

const mastZig = range(96, 404, 28)
  .map((y) => `M540 ${y}L556 ${y + 14}L540 ${y + 28}`)
  .join('');
const jibZig = range(370, 586, 24)
  .map((x) => `M${x} 88L${x + 12} 76L${x + 24} 88`)
  .join('');

const cloud = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) =>
  `<ellipse cx="${x}" cy="${y}" rx="${26 * s}" ry="${11 * s}"/><ellipse cx="${x + 20 * s}" cy="${y - 8 * s}" rx="${19 * s}" ry="${14 * s}"/><ellipse cx="${x + 42 * s}" cy="${y}" rx="${24 * s}" ry="${10 * s}"/>`;

/** Small side-view car: body, cabin, two wheels. `dir` 1 faces right, -1 faces left. */
function car(/** @type {number} */ x, /** @type {number} */ base, /** @type {string} */ fill, dir = 1, len = 22) {
  const cab = dir === 1 ? x + len * 0.22 : x + len * 0.28;
  return `<ellipse cx="${x + len / 2}" cy="${base}" rx="${len / 2 + 2}" ry="1.6" fill="#000" opacity=".22"/><rect x="${x}" y="${base - 10}" width="${len}" height="7" rx="2.5" fill="${fill}"/><rect x="${cab}" y="${base - 14}" width="${len * 0.5}" height="5" rx="2" fill="${fill}"/><rect x="${cab + 1.5}" y="${base - 13}" width="${len * 0.5 - 3}" height="3" rx="1" fill="var(--glass-hi)"/><circle cx="${x + 5}" cy="${base - 2.5}" r="2.5" fill="var(--steel)"/><circle cx="${x + len - 5}" cy="${base - 2.5}" r="2.5" fill="var(--steel)"/>`;
}

export const heroArt = `<svg class="hero-art" viewBox="0 0 600 480" role="img" aria-labelledby="ha-t">
<title id="ha-t">A city building site by a river: a launch sails under a bridge with traffic, a crane lowers a steel beam, painters repaint a building, and a road lane is being rolled while cars pass</title>
<defs>
  <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset=".7" stop-color="var(--sky2)"/><stop offset="1" stop-color="var(--sky3)"/></linearGradient>
  <radialGradient id="ha-halo"><stop offset="0" stop-color="var(--sun)" stop-opacity=".55"/><stop offset="1" stop-color="var(--sun)" stop-opacity="0"/></radialGradient>
  <linearGradient id="ha-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky2)" stop-opacity="0"/><stop offset="1" stop-color="var(--sky2)" stop-opacity=".75"/></linearGradient>
  <linearGradient id="ha-side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--wall-d)"/><stop offset="1" stop-color="var(--wall-dd)"/></linearGradient>
  <linearGradient id="ha-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--glass-hi2)"/><stop offset=".45" stop-color="var(--glass)"/><stop offset="1" stop-color="var(--glass-d)"/></linearGradient>
  <linearGradient id="ha-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--asphalt-hi)"/><stop offset="1" stop-color="var(--asphalt)"/></linearGradient>
  <linearGradient id="ha-arch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--teal-hi)"/><stop offset="1" stop-color="var(--teal)"/></linearGradient>
  <pattern id="ha-bricks" width="14" height="8" patternUnits="userSpaceOnUse"><path d="M0 .5h14M0 4.5h14M7 .5v4M0 4.5v4M14 4.5v4" stroke="var(--wall-line)" stroke-width=".8" fill="none"/></pattern>
  <pattern id="ha-lights" width="9" height="10" patternUnits="userSpaceOnUse"><rect x="2" y="3" width="3" height="3" fill="var(--far-win)"/></pattern>
  <linearGradient id="ha-river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--river)"/><stop offset="1" stop-color="var(--river-d)"/></linearGradient>
  <clipPath id="ha-clip"><rect width="600" height="480" rx="28"/></clipPath>
  <clipPath id="ha-deck"><rect x="-10" y="280" width="282" height="40"/></clipPath>
  <clipPath id="ha-wall"><rect x="286" y="198" width="184" height="222"/></clipPath>
  <clipPath id="ha-water"><path d="M0 340h302l-22 80H0z"/></clipPath>
</defs>
<g clip-path="url(#ha-clip)">
  <rect width="600" height="480" fill="url(#ha-sky)"/>
  <g class="stars" fill="var(--star)">${[
    [40, 40],
    [120, 26],
    [210, 58],
    [300, 30],
    [360, 70],
    [520, 40],
    [80, 110],
    [250, 120],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`)
    .join('')}</g>
  <circle cx="452" cy="132" r="120" fill="url(#ha-halo)"/>
  <circle cx="452" cy="132" r="52" fill="var(--sun)" opacity=".92"/>
  <g class="cloud c1" fill="var(--cloud)">${cloud(120, 74, 1)}</g>
  <g class="cloud c2" fill="var(--cloud)">${cloud(300, 112, 0.7)}</g>
  <g class="birds" fill="none" stroke="var(--steel)" stroke-width="1.6" stroke-linecap="round"><path d="M200 150q5-5 10 0q5-5 10 0M226 140q4-4 8 0q4-4 8 0"/></g>
  <g fill="var(--far)">${skyline}</g>
  <g fill="url(#ha-lights)" opacity=".7">${skyline}</g>
  <rect x="0" y="200" width="600" height="142" fill="url(#ha-haze)"/>
  <path d="M0 340h600v140H0z" fill="var(--far2)"/>
  <g fill="var(--tree)">${[318, 344, 498, 522, 586]
    .map((x, i) => `<ellipse cx="${x}" cy="${334 - (i % 2) * 4}" rx="${12 + (i % 3) * 3}" ry="${11 + (i % 2) * 3}"/>`)
    .join('')}</g>

  <!-- River, ripples and the launch -->
  <path d="M0 352h300l-20 68H0z" fill="url(#ha-river)"/>
  <g clip-path="url(#ha-water)" opacity=".22"><g transform="translate(0 652) scale(1 -1)"><path d="M12 316C60 244 214 244 262 316" fill="none" stroke="var(--teal)" stroke-width="7"/><path d="M-10 316h290v10H-10z" fill="var(--wall-d)"/></g></g>
  <g clip-path="url(#ha-water)"><path class="ripple" d="M-40 364h340M-40 384h330M-40 404h320" stroke="var(--river-hi)" stroke-width="2" stroke-dasharray="18 26" opacity=".55"/></g>
  <g class="boat"><g class="bob">
    <ellipse cx="100" cy="406" rx="40" ry="3" fill="var(--river-d)" opacity=".6"/>
    <path d="M58 391h86l-9 14H67z" fill="var(--hull)"/>
    <path d="M60 396h82l-2 3H62z" fill="var(--brick)"/>
    <rect x="74" y="378" width="52" height="13" rx="2" fill="var(--hull)"/>
    ${[78, 89, 100, 111].map((x) => `<rect x="${x}" y="381" width="8" height="6" rx="1" fill="var(--glass)"/>`).join('')}
    <rect x="72" y="375" width="56" height="3" rx="1" fill="var(--steel)"/>
    <path d="M118 375v-11" stroke="var(--steel)" stroke-width="1.5"/><path d="M118 364l9 3-9 3z" fill="var(--brick)"/>
  </g></g>

  <!-- Bridge with two-way traffic -->
  <g clip-path="url(#ha-deck)">
    <g class="car far">${car(190, 316, 'var(--car2)', -1, 18)}</g>
  </g>
  <path d="M-10 316h290v10H-10z" fill="var(--wall)"/>
  <path d="M-10 326h290v4H-10z" fill="var(--wall-d)"/>
  <path d="M-10 330h290v5H-10z" fill="#000" opacity=".12"/>
  <path d="M12 316C60 244 214 244 262 316" fill="none" stroke="url(#ha-arch)" stroke-width="7"/>
  <path d="M14 313C62 243 212 243 260 313" fill="none" stroke="#fff" stroke-width="1.2" opacity=".35"/>
  <path d="M52 288v28M92 268v48M137 262v54M182 268v48M222 288v28" stroke="var(--teal)" stroke-width="3"/>
  <g clip-path="url(#ha-deck)">
    <g class="car near">${car(30, 316, 'var(--brick)', 1, 24)}</g>
  </g>
  <path d="M70 330h18v40H70zM196 330h18v40h-18z" fill="var(--wall-d)"/>

  <!-- Ground and the two-lane road -->
  <path d="M0 420h600v60H0z" fill="var(--ground)"/>
  <rect x="0" y="426" width="600" height="4" fill="var(--curb)"/>
  <rect x="0" y="430" width="600" height="44" fill="url(#ha-road)"/>
  <path d="M0 431.5h600M0 472.5h600" stroke="var(--river-hi)" stroke-width="1" opacity=".5"/>
  <path d="M0 452h600" stroke="#fff" stroke-width="2.5" stroke-dasharray="16 14" opacity=".85"/>
  <rect x="336" y="433" width="264" height="17" fill="var(--asphalt-new)"/>
  <path d="M326 446l5-12 5 12z M584 446l5-12 5 12z" fill="var(--brick)"/>
  <path d="M327.5 441h7M585.5 441h7" stroke="#fff" stroke-width="1.5"/>
  <g class="roller">
    <circle cx="470" cy="442" r="8" fill="var(--steel)"/><circle cx="470" cy="442" r="3" fill="var(--wall)"/>
    <path d="M476 432h28v12h-28z" fill="var(--brick)"/>
    <path d="M482 432v-10h14v10" fill="none" stroke="var(--steel)" stroke-width="2"/>
    <rect x="482" y="420" width="15" height="3" fill="var(--steel)"/>
    <circle cx="500" cy="445" r="5" fill="var(--steel)"/>
  </g>
  <g class="car bus"><ellipse cx="137" cy="474" rx="29" ry="1.8" fill="#000" opacity=".22"/><rect x="110" y="455" width="54" height="15" rx="3" fill="var(--teal)"/>${[
    114, 125, 136, 147,
  ]
    .map((x) => `<rect x="${x}" y="458" width="8" height="5" rx="1" fill="var(--glass-hi)"/>`)
    .join(
      '',
    )}<rect x="158" y="458" width="5" height="6" rx="1" fill="var(--glass-hi)"/><circle cx="120" cy="471" r="3" fill="var(--steel)"/><circle cx="154" cy="471" r="3" fill="var(--steel)"/></g>
  <g class="car lane">${car(380, 474, 'var(--car2)', 1, 24)}</g>

  <!-- Building: side wall, fresh paint rolling down, windows, painters' cradle -->
  <path d="M490 420l44 0-14-8-30-0z" fill="#000" opacity=".16"/>
  <path d="M460 288l30-12v144l-30 0z" fill="url(#ha-side)"/>
  <path d="M290 288h170v132H290z" fill="var(--wall)"/>
  <rect x="290" y="288" width="170" height="132" fill="url(#ha-bricks)"/>
  <rect class="paint" x="290" y="288" width="170" height="132" fill="var(--paint)"/>
  ${windows}
  <path d="M290 288h170v4H290zM290 332h170v4H290zM290 376h170v4H290z" fill="var(--slab)"/>
  <rect x="352" y="390" width="44" height="30" rx="2" fill="var(--brick)"/>
  <g clip-path="url(#ha-wall)"><g class="cradle">
    <path d="M300 120v178M352 120v178" stroke="var(--steel)" stroke-width="1"/>
    <rect x="294" y="298" width="64" height="5" rx="1" fill="var(--steel)"/>
    <path d="M296 298v-7h60v7" fill="none" stroke="var(--steel)" stroke-width="1.2"/>
    <circle cx="316" cy="283" r="3.2" fill="var(--skin)"/><rect x="313" y="286.5" width="6" height="9" rx="2" fill="var(--brick)"/>
    <path d="M319 289l8-6" stroke="var(--steel)" stroke-width="1.4"/><rect x="325" y="279" width="7" height="4" rx="1" fill="var(--paint-d)"/>
    <circle cx="340" cy="283" r="3.2" fill="var(--skin)"/><rect x="337" y="286.5" width="6" height="9" rx="2" fill="var(--teal)"/>
  </g></g>

  <!-- Top floors: steel frame and a welder at work -->
  <g fill="var(--steel)">
    <rect x="286" y="242" width="182" height="7"/><rect x="286" y="198" width="182" height="7"/><rect x="286" y="286" width="182" height="5"/>
    ${[290, 347, 404, 452].map((x) => `<rect x="${x}" y="200" width="8" height="88"/>`).join('')}
  </g>
  <path d="M460 200l30-12v100l-30 12" fill="none" stroke="var(--steel)" stroke-width="5"/>
  <circle cx="390" cy="228" r="3.2" fill="var(--skin)"/><path d="M386 242v-8a4 4 0 0 1 8 0v8z" fill="var(--teal)"/><rect x="385.5" y="226" width="9" height="3" rx="1" fill="var(--steel)"/>
  <g class="spark"><circle cx="402" cy="236" r="7" fill="var(--spark)" opacity=".35"/><path d="M402 230l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="var(--spark)"/></g>
  <g stroke="var(--scaff)" stroke-width="2.5">
    <path d="M272 196v224M282 196v224"/>
    ${range(204, 412, 26)
      .map((y) => `<path d="M272 ${y}h10M272 ${y}l10 26"/>`)
      .join('')}
  </g>

  <!-- Tower crane: the trolley carries a steel beam and lowers it onto the frame -->
  <g stroke="var(--crane)" stroke-width="3" fill="none">
    <path d="M540 70v350M556 70v350"/>
    <path d="${mastZig}"/>
    <path d="M360 76h244M360 88h244"/>
    <path d="${jibZig}"/>
    <path d="M548 30L372 76M548 30L600 76M548 30v40"/>
  </g>
  <rect x="530" y="56" width="36" height="30" rx="4" fill="var(--brick)"/>
  <rect x="536" y="62" width="14" height="10" rx="2" fill="var(--glass)"/>
  <rect x="582" y="90" width="22" height="22" fill="var(--steel)"/>
  <path d="M532 420h32v-8h-32z" fill="var(--steel)"/>
  <g class="trolley">
    <rect x="402" y="88" width="16" height="8" fill="var(--steel)"/>
    <rect class="cable" x="409.3" y="96" width="1.4" height="80" fill="var(--steel)"/>
    <g class="hoist">
      <path d="M404 176h12l-6 8z" fill="var(--steel)"/>
      <path d="M410 184l-34 2M410 184l34 2" stroke="var(--steel)" stroke-width="1.2"/>
      <rect x="372" y="186" width="76" height="8" fill="var(--brick)"/>
      <path d="M372 190h76" stroke="var(--brick-d)" stroke-width="1"/>
    </g>
  </g>
</g>
</svg>`;
