// @ts-check
/**
 * Moving pictures, drawn in SVG and animated by CSS (site.css, "Scene motion" and "Live icons").
 *
 *   art(cat, k)   - a 320×180 scene per work category, for project cards and the services page.
 *   liveIcon(id)  - a 48×48 animated tile per service, for service cards.
 *
 * Rules shared with the hero scene: light from the upper left, far shapes paler, colours only from
 * CSS variables (so day and night follow the switch), and only transform / opacity / dash offset move.
 * Every moving group is drawn at a sensible resting place, so the still picture (reduced motion,
 * or paused while off screen) still looks complete.
 */

const cloud = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) =>
  `<ellipse cx="${x}" cy="${y}" rx="${26 * s}" ry="${10 * s}"/><ellipse cx="${x + 19 * s}" cy="${y - 7 * s}" rx="${18 * s}" ry="${13 * s}"/><ellipse cx="${x + 40 * s}" cy="${y}" rx="${23 * s}" ry="${9 * s}"/>`;

/** Side-view car whose wheels sit on `base`; `dir` -1 faces left. */
function car(/** @type {number} */ x, /** @type {number} */ base, /** @type {string} */ fill, dir = 1, len = 24) {
  const cab = dir === 1 ? x + len * 0.2 : x + len * 0.3;
  const lamp = dir === 1 ? x + len - 2 : x;
  return `<ellipse cx="${x + len / 2}" cy="${base + 0.5}" rx="${len / 2 + 2}" ry="1.6" fill="#000" opacity=".2"/><rect x="${x}" y="${base - 9}" width="${len}" height="6.5" rx="2.4" fill="${fill}"/><rect x="${cab}" y="${base - 13.5}" width="${len * 0.5}" height="5" rx="2" fill="${fill}"/><rect x="${cab + 1.4}" y="${base - 12.6}" width="${len * 0.5 - 2.8}" height="3" rx="1" fill="var(--glass-hi2)" opacity=".9"/><rect x="${lamp}" y="${base - 7.5}" width="2" height="2" rx=".6" fill="var(--spark)"/><circle cx="${x + len * 0.24}" cy="${base - 2}" r="2.6" fill="var(--steel)"/><circle cx="${x + len * 0.76}" cy="${base - 2}" r="2.6" fill="var(--steel)"/>`;
}

/** Sky, sun, two clouds, a few stars for night, and a far skyline at `horizon`. */
function backdrop(/** @type {string} */ k, horizon = 116) {
  const h = horizon;
  const city = [
    [8, 26, 18],
    [30, 14, 26],
    [60, 30, 16],
    [214, 20, 22],
    [240, 34, 14],
    [258, 16, 24],
    [286, 28, 30],
  ]
    .map(([x, top, w]) => `<rect x="${x}" y="${h - top}" width="${w}" height="${top + 2}" rx="1"/>`)
    .join('');
  return `<defs>
<linearGradient id="s${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient>
<radialGradient id="h${k}"><stop offset="0" stop-color="var(--sun)" stop-opacity=".5"/><stop offset="1" stop-color="var(--sun)" stop-opacity="0"/></radialGradient>
<linearGradient id="g${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--glass-hi2)"/><stop offset=".5" stop-color="var(--glass)"/><stop offset="1" stop-color="var(--glass-d)"/></linearGradient>
<linearGradient id="w${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--river)"/><stop offset="1" stop-color="var(--river-d)"/></linearGradient>
</defs>
<rect width="320" height="180" fill="url(#s${k})"/>
<g fill="var(--star)"><circle cx="30" cy="20" r="1"/><circle cx="112" cy="14" r="1.2"/><circle cx="190" cy="30" r="1"/><circle cx="228" cy="12" r="1.1"/></g>
<circle cx="270" cy="38" r="44" fill="url(#h${k})"/><circle cx="270" cy="38" r="17" fill="var(--sun)" opacity=".92"/>
<g class="cl a" fill="var(--cloud)">${cloud(36, 34, 0.62)}</g>
<g class="cl b" fill="var(--cloud)">${cloud(150, 20, 0.44)}</g>
<g fill="var(--far)">${city}</g>
<g fill="var(--far-win)">${[14, 36, 44, 220, 264, 292, 300]
    .map((x, i) => `<rect x="${x}" y="${h - 10 - (i % 3) * 5}" width="2.5" height="2.5"/>`)
    .join('')}</g>`;
}

/** @type {Record<string, (k: string) => string>} */
const scenes = {
  /* A frame going up: crane carries a beam and swings it gently, a welder works on the top frame,
     painters ride a cradle down the finished floors. */
  building: (k) => `${backdrop(k)}
<path d="M0 150h320v30H0z" fill="var(--ground)"/>
<path d="M0 150h320" stroke="var(--curb)" stroke-width="2"/>
<rect x="88" y="66" width="92" height="84" fill="var(--wall)"/>
<rect x="180" y="66" width="22" height="84" fill="var(--wall-d)"/>
${[74, 96, 118]
  .flatMap((y) =>
    [98, 122, 146].map(
      (x) => `<rect x="${x}" y="${y}" width="16" height="14" rx="1" fill="url(#g${k})"/><path d="M${x + 8} ${y}v14" stroke="var(--slab)" stroke-width=".8"/>`,
    ),
  )
  .join('')}
<rect x="84" y="62" width="122" height="5" fill="var(--slab)"/>
<path d="M90 62V34M126 62V34M162 62V34M198 62V34M88 34h112M88 48h112" stroke="var(--steel)" stroke-width="3"/>
<path d="M90 48 126 34M126 48 162 34M162 48 198 34" stroke="var(--steel)" stroke-width="1.2" opacity=".7"/>
<g class="sp"><circle cx="162" cy="48" r="3.2" fill="var(--spark)"/><path d="M162 48l-6-4M162 48l5-6M162 48l7 2M162 48l-3 7" stroke="var(--spark)" stroke-width="1.2"/></g>
<rect x="157" y="50" width="6" height="9" rx="2" fill="var(--brick)"/><circle cx="160" cy="48" r="2.6" fill="var(--steel)"/>
<g class="cr"><path d="M104 44v52M132 44v52" stroke="var(--steel)" stroke-width=".8"/><rect x="100" y="96" width="36" height="4" fill="var(--steel)"/><circle cx="110" cy="91" r="2.4" fill="var(--skin)"/><rect x="108" y="93" width="4" height="4" fill="var(--teal)"/><circle cx="126" cy="91" r="2.4" fill="var(--skin)"/><rect x="124" y="93" width="4" height="4" fill="var(--brick)"/></g>
<path d="M246 150V22" stroke="var(--crane)" stroke-width="5"/>
<path d="M246 150V22" stroke="var(--crane)" stroke-width="1" stroke-dasharray="1 6" opacity=".6" transform="translate(4 0)"/>
<path d="M150 26h150" stroke="var(--crane)" stroke-width="4"/>
<path d="M246 22 150 26M246 22l54 4" stroke="var(--crane)" stroke-width="1"/>
<rect x="282" y="26" width="16" height="10" fill="var(--steel)"/>
<rect x="238" y="28" width="16" height="12" rx="1" fill="var(--brick)"/><rect x="241" y="31" width="10" height="5" fill="var(--glass-hi2)"/>
<g class="tr"><rect x="186" y="27" width="12" height="4" fill="var(--steel)"/>
  <g class="sw"><path d="M192 31v20" stroke="var(--steel)" stroke-width="1"/><path d="M188 51h8l-4 4z" fill="var(--steel)"/><rect x="176" y="55" width="32" height="4" fill="var(--brick)"/><rect x="176" y="55" width="32" height="1.4" fill="#fff" opacity=".25"/></g></g>
<path d="M212 150h44v-6h-44z" fill="var(--slab)"/><path d="M218 144h32v-4h-32z" fill="var(--brick)"/>
<path d="M16 150v-14l12-3v17M40 150v-9h16v9" fill="var(--wall-d)"/>`,

  /* One lane is being paved: a roller works the fresh asphalt and steam rises, while cars keep coming
     on the open lane. */
  roads: (k) => `${backdrop(k, 104)}
<path d="M0 104h320v76H0z" fill="var(--ground)"/>
<path d="M0 104h320" stroke="var(--tree)" stroke-width="3" opacity=".7"/>
<path d="M0 180 136 104h48l136 76z" fill="var(--asphalt-hi)"/>
<path d="M0 180 136 104h24v76z" fill="var(--asphalt-new)"/>
<path d="M0 180 136 104M320 180 184 104" stroke="var(--curb)" stroke-width="3"/>
<path class="dash" d="M160 104V180" stroke="#fff" stroke-width="2.4" stroke-dasharray="8 10" opacity=".85"/>
<path d="M60 180 147 104" stroke="#fff" stroke-width=".7" opacity=".08"/>
${[
  [154, 118, 0.6],
  [152, 140, 0.8],
  [149, 166, 1],
]
  .map(
    ([x, y, s]) =>
      `<path d="M${x} ${y}l${4 * s} ${-10 * s}l${4 * s} ${10 * s}z" fill="var(--brick)"/><path d="M${x + 1.3 * s} ${y - 3 * s}h${5.4 * s}" stroke="#fff" stroke-width="${1.2 * s}"/>`,
  )
  .join('')}
<g class="stm" fill="var(--cloud)"><ellipse cx="92" cy="134" rx="6" ry="3"/><ellipse cx="112" cy="122" rx="5" ry="2.5"/></g>
<g class="rol"><g transform="translate(100 140)">
  <ellipse cx="0" cy="13" rx="20" ry="3" fill="#000" opacity=".22"/>
  <rect x="-18" y="2" width="36" height="12" rx="6" fill="var(--steel)"/><rect x="-18" y="4" width="36" height="2" fill="#fff" opacity=".2"/>
  <rect x="-12" y="-14" width="24" height="16" rx="2" fill="var(--brick)"/><rect x="-9" y="-11" width="18" height="8" rx="1" fill="var(--glass-hi2)"/>
  <path d="M-13 -15h26" stroke="var(--steel)" stroke-width="2"/></g></g>
<g class="onc"><g>
  <ellipse cx="0" cy="1" rx="14" ry="2.4" fill="#000" opacity=".25"/>
  <rect x="-13" y="-12" width="26" height="12" rx="3" fill="var(--car2)"/><rect x="-10" y="-19" width="20" height="8" rx="3" fill="var(--car2)"/>
  <rect x="-8" y="-17.5" width="16" height="5" rx="1.5" fill="var(--glass-d)"/>
  <circle cx="-9" cy="-6" r="2" fill="var(--spark)"/><circle cx="9" cy="-6" r="2" fill="var(--spark)"/><rect x="-6" y="-4" width="12" height="2" rx="1" fill="var(--steel)"/>
  <rect x="-13" y="-1" width="5" height="3" rx="1" fill="var(--steel)"/><rect x="8" y="-1" width="5" height="3" rx="1" fill="var(--steel)"/></g></g>
<path d="M296 104v-40M290 66h12" stroke="var(--steel)" stroke-width="2"/><circle cx="302" cy="67" r="2.4" fill="var(--spark)" class="lamp"/>`,

  /* Two-way traffic over an arch bridge, a launch passing under it, light on the water. */
  bridges: (k) => `${backdrop(k, 112)}
<path d="M0 112h320v68H0z" fill="url(#w${k})"/>
<path class="rip" d="M-30 128h380M-30 146h380M-30 166h380" stroke="var(--river-hi)" stroke-width="1.6" stroke-dasharray="14 22" opacity=".45"/>
<g opacity=".22"><path d="M24 104c30 46 106 46 136 0M160 104c30 46 106 46 136 0" transform="translate(0 214) scale(1 -1)" stroke="var(--teal)" stroke-width="5" fill="none"/></g>
<g class="bt"><g class="bob"><ellipse cx="60" cy="160" rx="26" ry="2.4" fill="var(--river-d)" opacity=".6"/><path d="M34 150h52l-6 9H40z" fill="var(--hull)"/><path d="M36 153h48l-1 2H37z" fill="var(--brick)"/><rect x="44" y="141" width="30" height="9" rx="1.5" fill="var(--hull)"/>${[
    47, 54, 61, 68,
  ]
    .map((x) => `<rect x="${x}" y="143" width="5" height="4" rx=".8" fill="var(--glass)"/>`)
    .join('')}</g></g>
<g>
<path d="M-10 104h340v7H-10z" fill="var(--wall)"/><path d="M-10 111h340v3H-10z" fill="var(--wall-d)"/>
<path d="M24 112c30-44 106-44 136 0M160 112c30-44 106-44 136 0" stroke="var(--teal)" stroke-width="5" fill="none"/>
<path d="M24 112c30-44 106-44 136 0M160 112c30-44 106-44 136 0" stroke="var(--teal-hi)" stroke-width="1.4" fill="none" opacity=".7" transform="translate(0 -2)"/>
${[46, 70, 92, 114, 138, 182, 206, 228, 250, 274].map((x) => `<path d="M${x} 104v${x < 160 ? 8 - Math.abs(x - 92) / 9 : 8 - Math.abs(x - 228) / 9}" stroke="var(--teal)" stroke-width="1.2"/>`).join('')}
${[24, 160, 296].map((x) => `<rect x="${x - 5}" y="112" width="10" height="${x === 160 ? 40 : 32}" fill="var(--wall-d)"/><rect x="${x - 5}" y="112" width="3" height="${x === 160 ? 40 : 32}" fill="var(--wall)"/>`).join('')}
<path d="M-10 99h340" stroke="var(--steel)" stroke-width="1.2"/>${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 16} 99v5" stroke="var(--steel)" stroke-width="1"/>`).join('')}
</g>
<g class="bx r">${car(40, 104, 'var(--brick)', 1, 24)}</g>
<g class="bx l">${car(220, 104, 'var(--car2)', -1, 22)}</g>`,

  /* A drain outlet being finished: water runs from the pipe, drips from its lip and rings spread in
     the channel; a header tank stands behind. */
  water: (k) => `${backdrop(k, 110)}
<path d="M0 110h320v70H0z" fill="var(--ground)"/>
<path d="M0 110h320" stroke="var(--tree)" stroke-width="3" opacity=".7"/>
<g><path d="M240 110V60h44v50" fill="var(--wall-d)"/><rect x="236" y="52" width="52" height="10" rx="2" fill="var(--wall)"/><path d="M244 110V64M280 110V64M244 76h36M244 92h36" stroke="var(--steel)" stroke-width="1.4" opacity=".6"/><rect x="256" y="38" width="12" height="14" fill="var(--teal)"/><path d="M262 38v-8" stroke="var(--steel)" stroke-width="1.5"/></g>
<path d="M24 142h272v32H24z" fill="var(--wall-d)"/>
<path d="M30 146h260v24H30z" fill="url(#w${k})"/>
<path d="M24 142h272" stroke="var(--wall)" stroke-width="3"/>
<path class="rip" d="M30 154h260M30 163h260" stroke="var(--river-hi)" stroke-width="1.2" stroke-dasharray="10 16" opacity=".45"/>
<g class="rng"><ellipse cx="112" cy="152" rx="8" ry="2" fill="none" stroke="var(--river-hi)" stroke-width="1.2"/></g>
<g class="rng b"><ellipse cx="112" cy="152" rx="8" ry="2" fill="none" stroke="var(--river-hi)" stroke-width="1.2"/></g>
<path d="M0 118h96v22H0z" fill="var(--slab)"/>
<rect x="80" y="112" width="22" height="34" rx="3" fill="var(--wall)"/><ellipse cx="102" cy="129" rx="6" ry="15" fill="var(--wall-d)"/><ellipse cx="102" cy="129" rx="4" ry="12" fill="var(--steel)"/>
<path class="flow" d="M104 132c4 2 7 7 8 18" stroke="var(--river)" stroke-width="7" stroke-linecap="round" fill="none"/>
<path class="flow hi" d="M104 132c4 2 7 7 8 18" stroke="var(--river-hi)" stroke-width="1.6" stroke-dasharray="4 7" stroke-linecap="round" fill="none" opacity=".8"/>
<path class="drop" d="M100 140c1.6 2.2 2.4 3.6 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1 .8-2.4 2.4-4.6z" fill="var(--river)"/>
<path class="drop b" d="M100 140c1.6 2.2 2.4 3.6 2.4 4.6a2.4 2.4 0 0 1-4.8 0c0-1 .8-2.4 2.4-4.6z" fill="var(--river)"/>
<g><circle cx="182" cy="128" r="3" fill="var(--skin)"/><path d="M178 125a4 4 0 0 1 8 0z" fill="var(--spark)"/><rect x="179" y="131" width="6" height="9" rx="1.5" fill="var(--teal)"/><path d="M185 133l8 4" stroke="var(--teal)" stroke-width="2"/><path d="M193 137v6" stroke="var(--steel)" stroke-width="1.5"/></g>`,

  /* Power line work: current pulses run along the lines, the insulators flicker, a lightning flash
     warns over the transformer, and the street lamp glows. */
  em: (k) => `${backdrop(k, 128)}
<path d="M0 128h320v52H0z" fill="var(--ground)"/>
<path d="M0 128h320" stroke="var(--tree)" stroke-width="3" opacity=".7"/>
${[60, 250]
  .map(
    (x) =>
      `<path d="M${x - 14} 128 ${x - 4} 40h8L${x + 14} 128M${x - 11} 104h22M${x - 9} 80h18M${x - 6} 58h12M${x - 12} 104l18-24M${x + 11} 104l-18-24M${x - 8} 80l12-22M${x + 8} 80l-12-22" stroke="var(--steel)" stroke-width="1.6" fill="none"/><path d="M${x - 22} 52h44M${x - 16} 66h32" stroke="var(--steel)" stroke-width="2.4"/>`,
  )
  .join('')}
${[
  [38, 52, 272],
  [82, 52, 228],
  [44, 66, 266],
]
  .map(([a, y, b]) => `<path d="M${a} ${y + 3}Q155 ${y + 30} ${b} ${y + 3}" stroke="var(--steel)" stroke-width="1" fill="none"/>`)
  .join('')}
<g class="cur">${[
    [38, 52, 272],
    [82, 52, 228],
    [44, 66, 266],
  ]
    .map(
      ([a, y, b]) =>
        `<path d="M${a} ${y + 3}Q155 ${y + 30} ${b} ${y + 3}" stroke="var(--spark)" stroke-width="2.2" stroke-dasharray="5 70" stroke-linecap="round" fill="none"/>`,
    )
    .join('')}</g>
<g class="ins" fill="var(--spark)">${[38, 82, 44, 76, 228, 272, 234, 266].map((x, i) => `<circle cx="${x}" cy="${i % 4 < 2 ? 55 : 69}" r="1.8"/>`).join('')}</g>
<rect x="132" y="112" width="44" height="30" rx="2" fill="var(--wall-d)"/><rect x="132" y="112" width="44" height="4" fill="var(--wall)"/>${[140, 148, 156, 164].map((x) => `<path d="M${x} 120v16" stroke="var(--steel)" stroke-width="1.6" opacity=".6"/>`).join('')}
<g class="flash"><path d="M158 74 146 96h9l-5 16 16-24h-9l6-14z" fill="var(--spark)"/><path d="M158 74 146 96h9l-5 16 16-24h-9l6-14z" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/></g>
<path d="M300 128V84M300 86h-10" stroke="var(--steel)" stroke-width="2.4"/><circle cx="290" cy="88" r="9" fill="var(--spark)" opacity=".25" class="lamp"/><rect x="286" y="86" width="8" height="3" rx="1" fill="var(--spark)"/>
<g><circle cx="200" cy="114" r="3" fill="var(--skin)"/><path d="M196 111a4 4 0 0 1 8 0z" fill="var(--spark)"/><rect x="197" y="117" width="6" height="11" rx="1.5" fill="var(--brick)"/></g>`,

  /* Upkeep: a painter's cradle climbs the façade, fresh colour spreads behind it, a welder's spark
     flickers on the railing. */
  maintenance: (k) => `${backdrop(k)}
<path d="M0 150h320v30H0z" fill="var(--ground)"/>
<path d="M0 150h320" stroke="var(--curb)" stroke-width="2"/>
<rect x="78" y="52" width="150" height="98" fill="var(--wall-d)"/>
<rect class="pnt" x="78" y="52" width="150" height="98" fill="var(--paint)"/>
<rect x="228" y="52" width="26" height="98" fill="var(--wall-dd)"/>
<rect x="72" y="46" width="188" height="7" fill="var(--brick)"/>
${[64, 94, 124]
  .flatMap((y) =>
    [96, 136, 176].map(
      (x) =>
        `<rect x="${x}" y="${y}" width="22" height="18" rx="1" fill="url(#g${k})"/><rect x="${x}" y="${y + 16}" width="22" height="3" fill="var(--wall)"/>`,
    ),
  )
  .join('')}
<g stroke="var(--scaff)" stroke-width="2"><path d="M74 150V40M232 150V40M74 84h158M74 118h158M74 84l40 34M154 84l40 34"/></g>
<g class="cr2"><path d="M110 52v34M196 52v34" stroke="var(--steel)" stroke-width=".8"/><rect x="104" y="86" width="98" height="4" fill="var(--steel)"/><circle cx="130" cy="81" r="2.6" fill="var(--skin)"/><rect x="128" y="83" width="5" height="4" fill="var(--teal)"/><path d="M133 84l6-6" stroke="var(--steel)" stroke-width="1.4"/><rect x="137" y="74" width="7" height="3" rx="1" fill="var(--paint-d)"/><circle cx="176" cy="81" r="2.6" fill="var(--skin)"/><rect x="174" y="83" width="5" height="4" fill="var(--brick)"/></g>
<g class="sp"><circle cx="232" cy="118" r="3" fill="var(--spark)"/><path d="M232 118l6-5M232 118l-5-6M232 118l7 3" stroke="var(--spark)" stroke-width="1.2"/></g>
<rect x="40" y="138" width="12" height="12" rx="1" fill="var(--teal)"/><path d="M40 138h12" stroke="var(--steel)" stroke-width="1.5"/>`,
};

/** Category scene. `k` keeps gradient ids unique on a page. */
export function art(/** @type {string} */ cat, /** @type {string} */ k) {
  const draw = scenes[cat] ?? scenes.building;
  return `<svg class="art art-${scenes[cat] ? cat : 'building'}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${draw(k)}</svg>`;
}

/** @type {Record<string, string>} */
const live = {
  /* A block is lowered onto the top floor; a window lights up. */
  building: `<path d="M8 42h32" stroke="var(--slab)" stroke-width="2" stroke-linecap="round"/><rect x="13" y="20" width="18" height="22" fill="var(--wall)"/><rect x="31" y="20" width="5" height="22" fill="var(--wall-d)"/>${[
    24, 31,
  ]
    .flatMap((y) => [16, 24].map((x) => `<rect x="${x}" y="${y}" width="5" height="5" fill="var(--glass)"/>`))
    .join(
      '',
    )}<rect class="win" x="16" y="31" width="5" height="5" fill="var(--spark)"/><path d="M12 20h25" stroke="var(--steel)" stroke-width="1.6"/><path d="M40 42V6M24 7h18" stroke="var(--crane)" stroke-width="2"/><g class="blk"><path d="M28 7v8" stroke="var(--steel)" stroke-width=".8"/><rect x="23" y="15" width="10" height="4" fill="var(--brick)"/></g>`,
  /* Lane marks run past while a car drives through. */
  roads: `<rect x="0" y="22" width="48" height="20" fill="var(--asphalt)"/><path d="M0 22h48M0 42h48" stroke="var(--curb)" stroke-width="1.6"/><path class="ln" d="M-8 32h64" stroke="#fff" stroke-width="1.6" stroke-dasharray="5 5"/><g class="mv">${car(14, 30, 'var(--brick)', 1, 18)}</g><path d="M6 20l2-6 2 6z" fill="var(--brick)"/>`,
  /* A car crosses the arch while the water moves underneath. */
  bridges: `<rect x="0" y="33" width="48" height="15" fill="var(--river)"/><path class="ln" d="M-8 39h64M-8 44h64" stroke="var(--river-hi)" stroke-width="1" stroke-dasharray="4 6" opacity=".7"/><path d="M6 34c6-11 30-11 36 0" stroke="var(--teal)" stroke-width="2.6" fill="none"/><path d="M12 25v4.5M18 25v2M30 25v2M36 25v4.5" stroke="var(--teal)" stroke-width="1.4"/><rect x="3" y="25" width="5" height="9" fill="var(--wall-d)"/><rect x="40" y="25" width="5" height="9" fill="var(--wall-d)"/><path d="M0 22h48v3H0z" fill="var(--wall)"/><path d="M0 25h48v1H0z" fill="var(--wall-d)"/><g class="mv">${car(16, 22, 'var(--brick)', 1, 15)}</g>`,
  /* Drops fall from a tap and rings spread in the basin. */
  water: `<path d="M8 12h14a4 4 0 0 1 4 4v3h-6v-1a2 2 0 0 0-2-2H8z" fill="var(--steel)"/><rect x="12" y="8" width="5" height="4" rx="1" fill="var(--brick)"/><path class="dp" d="M23 21c2 2.8 3 4.6 3 5.8a3 3 0 0 1-6 0c0-1.2 1-3 3-5.8z" fill="var(--river)"/><path class="dp b" d="M23 21c2 2.8 3 4.6 3 5.8a3 3 0 0 1-6 0c0-1.2 1-3 3-5.8z" fill="var(--river)"/><path d="M6 38c0 4 4 6 18 6s18-2 18-6z" fill="var(--river)"/><path d="M6 38h36" stroke="var(--river-d)" stroke-width="1.4"/><ellipse class="rg" cx="23" cy="39.5" rx="6" ry="1.6" fill="none" stroke="var(--river-hi)" stroke-width="1"/>`,
  /* A lightning bolt strikes in short double flashes; sparks jump. */
  em: `<circle class="glow" cx="24" cy="24" r="17" fill="var(--spark)" opacity=".18"/><path class="bolt" d="M27 6 13 27h9l-3 15 16-22h-9l4-14z" fill="var(--spark)" stroke="var(--brick)" stroke-width="1.2" stroke-linejoin="round"/><g class="zap" stroke="var(--spark)" stroke-width="1.6" stroke-linecap="round"><path d="M8 14l4 2M40 12l-4 3M38 34l-4-2M10 36l3-3"/></g>`,
  /* The wrench turns the nut back and forth. */
  maintenance: `<g class="wr"><path d="M19 19 39 39" stroke="var(--brick)" stroke-width="6" stroke-linecap="round"/><path d="M15.6 10.7A9 9 0 1 1 10.7 15.6L16.5 21.5 21.5 16.5Z" fill="var(--brick)"/></g><path d="M19 13l5.2 3v6L19 25l-5.2-3v-6z" fill="var(--steel)"/><circle cx="19" cy="19" r="2.2" fill="var(--wall)"/><path class="zap" d="M33 8l3-3M38 12l4-1M30 5l1-4" stroke="var(--spark)" stroke-width="1.6" stroke-linecap="round"/>`,
};

/** Animated service tile. */
export function liveIcon(/** @type {string} */ id) {
  return `<svg class="live live-${live[id] ? id : 'building'}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${live[id] ?? live.building}</svg>`;
}
