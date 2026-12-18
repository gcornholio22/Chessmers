// CHESSMERS character sprites.
//
// Every character is an original hand-drawn SVG (viewBox 0 0 100 100, feet on y~92).
// To replace any character with your own artwork, drop an image into
// public/assets/custom/ and list it in public/assets/custom/manifest.json, e.g.
//   { "wb": "yellow-bishop.png", "bb": "plant.png", "wn-x": "farmer-x.png" }
// Keys: <color><type> with color w|b and type p r n b q k; white knights also accept
// "wn-x" and "wn-melt" for the individually labelled farmers.

const OL = '#2a1810';
const S = `stroke="${OL}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const S15 = `stroke="${OL}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;

const eye = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${OL}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.38}" fill="#fff"/>`;
const bigEye = (x, y, rx, ry, px = 0, py = 0, pr = 2.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" ${S15}/><circle cx="${x + px}" cy="${y + py}" r="${pr}" fill="${OL}"/><circle cx="${x + px + 0.9}" cy="${y + py - 1}" r="${pr * 0.38}" fill="#fff"/>`;
// limb: outlined thick stroke
const limb = (d, color, w = 6) => `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// union-looking cluster of circles: outline pass then fill pass
const blob = (circles, fill) => circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${S}/>`).join('')
  + circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 0.9}" fill="${fill}"/>`).join('');

// ----------------------------------------------------------------- WHITE
function whitePawn() { // ginger dwarf with handheld-console shield and syringe sword
  return `
  <rect x="36" y="78" width="12" height="14" rx="4" fill="#5a3a20" ${S}/>
  <rect x="52" y="78" width="12" height="14" rx="4" fill="#5a3a20" ${S}/>
  <rect x="30" y="54" width="40" height="30" rx="13" fill="#4f7bd6" ${S}/>
  <rect x="30" y="70" width="40" height="5" fill="#6b4a2b" stroke="${OL}" stroke-width="1.5"/>
  <rect x="46" y="69" width="8" height="7" rx="1.5" fill="#f2c94c" ${S15}/>
  <g class="spr-syringe" transform="rotate(18 73 68)">
    <line x1="73" y1="36" x2="73" y2="14" stroke="#cfd8dc" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="68" y="36" width="10" height="32" rx="2" fill="#eaf6fb" ${S15}/>
    <rect x="69" y="49" width="8" height="18" fill="#ff5a7a"/>
    <path d="M68 42h4M68 48h4M68 54h4" stroke="${OL}" stroke-width="1"/>
    <rect x="72" y="68" width="2.6" height="8" fill="#9aa7ad"/>
    <rect x="66" y="75" width="14" height="3.5" rx="1.7" fill="#cfd8dc" ${S15}/>
    ${limb('M64 62 Q70 62 72 68', '#f6c9a2', 6)}
    <circle cx="73" cy="68" r="4.4" fill="#f6c9a2" ${S15}/>
  </g>
  <g class="spr-shield" transform="rotate(-8 22 68)">
    <rect x="9" y="50" width="25" height="35" rx="4" fill="#c9c9c1" ${S}/>
    <rect x="13" y="54" width="17" height="14" rx="2" fill="#8bac0f" ${S15}/>
    <rect x="15" y="57" width="6" height="2" fill="#306230"/><rect x="15" y="61" width="10" height="2" fill="#306230"/>
    <rect x="15" y="75" width="8" height="2.6" fill="#333"/><rect x="17.7" y="72.3" width="2.6" height="8" fill="#333"/>
    <circle cx="28" cy="75" r="2.2" fill="#a8325c"/><circle cx="24.5" cy="79.5" r="2.2" fill="#a8325c"/>
    ${limb('M33 62 Q36 66 33 71', '#f6c9a2', 6)}
    <circle cx="32" cy="71" r="4" fill="#f6c9a2" ${S15}/>
  </g>
  ${blob([[50, 26, 19], [31, 34, 11], [69, 34, 11], [39, 14, 11], [61, 14, 11], [50, 9, 10], [26, 24, 8], [74, 24, 8]], '#e8772e')}
  <g fill="#f8a85e" opacity=".9"><circle cx="40" cy="12" r="3"/><circle cx="60" cy="10" r="2.6"/><circle cx="28" cy="30" r="2.4"/><circle cx="70" cy="22" r="2.6"/><circle cx="50" cy="20" r="2.4"/></g>
  <g fill="none" stroke="#b9500f" stroke-width="1.6" stroke-linecap="round"><path d="M33 22q3-4 6 0"/><path d="M60 22q3-4 6 0"/><path d="M45 6q3-3 6 0"/><path d="M22 34q3-3 5 1"/><path d="M73 34q3-3 5 1"/></g>
  <ellipse cx="50" cy="47" rx="15" ry="13.5" fill="#f6c9a2" ${S}/>
  <path d="M35 48 Q50 74 65 48 Q50 56 35 48Z" fill="#d9651f" ${S15}/>
  <path d="M36 40 Q50 31 64 40 Q50 34 36 40Z" fill="#e8772e"/>
  ${eye(44, 44)}${eye(56, 44)}
  <path d="M40 39.5q4-3 8-.8M52 38.7q4-2.2 8 .8" fill="none" stroke="#b9500f" stroke-width="2" stroke-linecap="round"/>
  <circle cx="39" cy="50" r="2.6" fill="#f08a8a" opacity=".6"/><circle cx="61" cy="50" r="2.6" fill="#f08a8a" opacity=".6"/>
  <path d="M43 52 Q50 59 57 52Z" fill="#fff" ${S15}/>
  <path d="M49 47l-1.5 3h3z" fill="#e8a57e"/>`;
}

function whiteRook() { // short man, Israeli-flag shirt, Scouse trim
  return `
  <rect x="37" y="72" width="11" height="17" fill="#2f4a7d" ${S}/><rect x="52" y="72" width="11" height="17" fill="#2f4a7d" ${S}/>
  <rect x="34" y="85" width="15" height="8" rx="4" fill="#f4f4f4" ${S}/><rect x="51" y="85" width="15" height="8" rx="4" fill="#f4f4f4" ${S}/>
  ${limb('M33 56 Q26 64 27 72', '#f9ddc6', 7)}${limb('M67 56 Q74 64 73 72', '#f9ddc6', 7)}
  <path d="M30 50 Q50 43 70 50 L74 64 L65 66 L65 78 L35 78 L35 66 L26 64Z" fill="#fff" ${S}/>
  <rect x="36" y="54" width="28" height="3.6" fill="#0038b8"/><rect x="36" y="71" width="28" height="3.6" fill="#0038b8"/>
  <g fill="none" stroke="#0038b8" stroke-width="1.7" stroke-linejoin="round"><path d="M50 58.5l5.6 9.6h-11.2z"/><path d="M50 69.2l-5.6-9.6h11.2z"/></g>
  <circle cx="27" cy="73" r="4.4" fill="#f9ddc6" ${S15}/><circle cx="73" cy="73" r="4.4" fill="#f9ddc6" ${S15}/>
  <rect x="45" y="43" width="10" height="9" fill="#f0c9ae" ${S15}/>
  <circle cx="35.5" cy="34" r="3.4" fill="#f0c9ae" ${S15}/><circle cx="64.5" cy="34" r="3.4" fill="#f0c9ae" ${S15}/>
  <ellipse cx="50" cy="34" rx="14" ry="15" fill="#f9ddc6" ${S}/>
  <path d="M36.5 28 Q35 38 38.5 45 L41 41 Q39 34 41 27Z" fill="#7b5a48" opacity=".55"/>
  <path d="M63.5 28 Q65 38 61.5 45 L59 41 Q61 34 59 27Z" fill="#7b5a48" opacity=".55"/>
  <path d="M35 29 Q33 12 50 11 Q68 11 65 29 Q61 22 50 22 Q40 22 35 29Z" fill="#4a2f1d" ${S}/>
  <path d="M39 20 Q46 3 68 12 Q60 11 57 17 Q50 12 39 20Z" fill="#5d3b25" ${S15}/>
  <path d="M45 13q5-3 11-1" stroke="#8c6040" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  ${eye(44, 34, 2.2)}${eye(56, 34, 2.2)}
  <path d="M40 29.5q4-2.6 8 0M52 29.5q4-2.6 8 0" stroke="${OL}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M50 35l-1.6 5h3.2z" fill="#e5b497"/>
  <path d="M43 44 Q51 50 59 42" fill="none" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`;
}

function whiteBishop() { // original yellow bishop: lemon-skinned, teal vestments, mitre, holds a score card
  return `
  <ellipse cx="40" cy="92" rx="7" ry="3.2" fill="#f29a2e" ${S15}/><ellipse cx="60" cy="92" rx="7" ry="3.2" fill="#f29a2e" ${S15}/>
  <path d="M50 50 C30 54 24 80 31 90 L69 90 C76 80 70 54 50 50Z" fill="#ffd93b" ${S}/>
  <ellipse cx="50" cy="75" rx="11" ry="13" fill="#ffe985" opacity=".8"/>
  <path d="M37 52 L46 51 L45 90 L33 90 Q31 70 37 52Z" fill="#20a99b" ${S}/><path d="M63 52 L54 51 L55 90 L67 90 Q69 70 63 52Z" fill="#20a99b" ${S}/>
  <path d="M40 60h4M40 70h4M40 80h4M56 60h4M56 70h4M56 80h4" stroke="#f6d56a" stroke-width="2" stroke-linecap="round"/>
  ${limb('M33 60 Q31 68 29 76', '#ffd93b', 6)}
  <g class="spr-card"><rect x="3" y="54" width="27" height="19" rx="2.5" fill="#fff" ${S}/><text x="16.5" y="68" font-family="Impact,Arial Black,sans-serif" font-size="11" text-anchor="middle" fill="#d1352b">8/10</text></g>
  <circle cx="29" cy="77" r="4.4" fill="#ffd93b" ${S15}/>
  ${limb('M67 58 Q76 54 80 44', '#ffd93b', 6)}<circle cx="81" cy="42" r="4.6" fill="#ffd93b" ${S15}/>
  <circle cx="50" cy="36" r="17" fill="#ffd93b" ${S}/>
  <path d="M35 22 L43 3 Q50 9 57 3 L65 22Z" fill="#20a99b" ${S}/>
  <rect x="34" y="19" width="32" height="5" rx="2" fill="#f2c94c" ${S15}/>
  <path d="M50 6v8M46.5 9.5h7" stroke="#f2c94c" stroke-width="2.4" stroke-linecap="round"/>
  ${bigEye(43, 36, 4.6, 5.6, 0.8, 0.6, 2.5)}${bigEye(57, 36, 4.6, 5.6, 0.8, 0.6, 2.5)}
  <path d="M38 28q5-3 9-1M53 27q4-2 9 1" fill="none" stroke="${OL}" stroke-width="1.8" stroke-linecap="round"/>
  <circle cx="37" cy="44" r="3" fill="#ff9a62" opacity=".6"/><circle cx="63" cy="44" r="3" fill="#ff9a62" opacity=".6"/>
  <path d="M40 43 Q50 56 60 43Z" fill="#7a2a1a" ${S15}/><path d="M45 50q5-3 10 0 q-5 4-10 0" fill="#ef7a8a"/>`;
}

function whiteKnight(variant) { // blond farmer; 'x' (left knight) or 'melt' (right knight)
  const melt = variant === 'melt';
  const shirt = melt ? '#4a9a4f' : '#c0392b', shirt2 = melt ? '#2f6e34' : '#8e231a';
  const label = melt ? 'MELT' : 'X';
  const lw = melt ? 40 : 24;
  const hair = melt
    ? `<path d="M37 38 Q34 20 50 19 Q67 19 64 36 L63 48 Q62 38 60 31 Q52 26 44 29 Q38 33 38 46Z" fill="#f2d16b" ${S}/><path d="M44 28 Q54 22 62 31" fill="none" stroke="#d1a93b" stroke-width="1.6"/>`
    : `<path d="M36 38 Q33 20 50 19 Q66 19 64 38 L62 48 Q60 36 56 31 Q47 26 40 32 Q38 38 38 48Z" fill="#f2d16b" ${S}/><path d="M46 27 Q38 28 38 38" fill="none" stroke="#d1a93b" stroke-width="1.6"/>`;
  const extra = melt
    ? `<path d="M43 47 Q50 44 57 47" fill="none" stroke="#c79a2e" stroke-width="2.2" stroke-linecap="round"/><g fill="#9a7a30" opacity=".6"><circle cx="42" cy="48" r=".8"/><circle cx="45" cy="50" r=".8"/><circle cx="55" cy="50" r=".8"/><circle cx="58" cy="48" r=".8"/></g>`
    : `<g fill="#c9824f" opacity=".75"><circle cx="43" cy="41" r=".9"/><circle cx="46" cy="42" r=".9"/><circle cx="54" cy="42" r=".9"/><circle cx="57" cy="41" r=".9"/></g>`;
  return `
  <g transform="translate(0,-3)">
  <rect x="37" y="82" width="11" height="9" rx="3" fill="#5a3a20" ${S}/><rect x="52" y="82" width="11" height="9" rx="3" fill="#5a3a20" ${S}/>
  <rect x="37" y="66" width="11" height="18" fill="#3f6fb5" ${S}/><rect x="52" y="66" width="11" height="18" fill="#3f6fb5" ${S}/>
  ${limb('M37 56 Q29 62 28 72', shirt, 8)}${limb('M63 56 Q72 62 74 70', shirt, 8)}
  <path d="M30 70q-2-1 0-2M30 64q-2 0-2-2" stroke="${shirt2}" stroke-width="1.6" fill="none"/>
  <rect x="36" y="52" width="28" height="22" rx="4" fill="${shirt}" ${S}/>
  <path d="M36 60h28M36 68h28M44 52v22M56 52v22" stroke="${shirt2}" stroke-width="1.3" opacity=".7"/>
  <path d="M40 74 V54 Q40 52 42 52 H58 Q60 52 60 54 V74Z" fill="#3f6fb5" ${S15}/>
  <rect x="44" y="60" width="12" height="8" rx="1.5" fill="#355f9f" stroke="${OL}" stroke-width="1.2"/>
  <circle cx="41" cy="55" r="1.7" fill="#f2c94c"/><circle cx="59" cy="55" r="1.7" fill="#f2c94c"/>
  <circle cx="28" cy="73" r="4.4" fill="#f6c9a2" ${S15}/>
  <line x1="75" y1="14" x2="75" y2="92" stroke="#8a5a2b" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M68 24 V12 M75 24 V9 M82 24 V12 M68 24 H82" fill="none" stroke="#aeb7bd" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="75" cy="70" r="4.6" fill="#f6c9a2" ${S15}/>
  <rect x="46" y="42" width="8" height="9" fill="#efbb92" ${S15}/>
  <ellipse cx="50" cy="38" rx="12.5" ry="13" fill="#f6c9a2" ${S}/>
  ${hair}
  ${eye(45, 38, 2.1)}${eye(55, 38, 2.1)}
  <path d="M41 33.5q4-2.3 7-.5M52 33q3.5-1.8 7 .6" fill="none" stroke="#b58a2d" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M50 39l-1.5 4.4h3z" fill="#e0a77f"/>${extra}
  <path d="M44 46.5 Q50 51 56 46.5" fill="none" stroke="${OL}" stroke-width="1.9" stroke-linecap="round"/>
  </g>
  <g class="spr-label"><rect x="${50 - lw / 2}" y="88" width="${lw}" height="11" rx="2.5" fill="#d9a85a" ${S15}/><path d="M${50 - lw / 2 + 3} 90.5h${lw - 6}" stroke="#f0c987" stroke-width="1.2"/><text x="50" y="97" font-family="Impact,Arial Black,sans-serif" font-size="9" text-anchor="middle" fill="#3b2512" letter-spacing=".5">${label}</text></g>`;
}

function whiteKing() { // handsome muscular Czech king in a Santa hat
  return `
  <rect x="35" y="72" width="13" height="19" fill="#2b2f3a" ${S}/><rect x="52" y="72" width="13" height="19" fill="#2b2f3a" ${S}/>
  <rect x="32" y="87" width="17" height="7" rx="3.5" fill="#15151b" ${S}/><rect x="51" y="87" width="17" height="7" rx="3.5" fill="#15151b" ${S}/>
  <path d="M30 70 L70 70 L69 76 L31 76Z" fill="#6b4a2b" stroke="${OL}" stroke-width="1.5"/><rect x="46" y="69" width="8" height="8" rx="1.5" fill="#f2c94c" ${S15}/>
  ${limb('M27 50 Q18 60 28 72', '#f1b98f', 10)}<circle cx="29" cy="73" r="5.4" fill="#f1b98f" ${S15}/>
  ${limb('M73 48 Q86 48 85 36', '#f1b98f', 10)}<circle cx="86" cy="26" r="6" fill="#f1b98f" ${S15}/><path d="M85 34 L86 30" stroke="${OL}" stroke-width="2"/>
  <circle cx="84" cy="42" r="6.5" fill="#f1b98f" opacity=".0"/>
  <polygon points="27,44 50,38 73,44 69.7,58 30.3,58" fill="#ffffff" stroke="none"/>
  <polygon points="30.3,58 69.7,58 66,74 34,74" fill="#d7141a" stroke="none"/>
  <polygon points="27,44 52,58 34,74" fill="#11457e" stroke="none"/>
  <polygon points="27,44 50,38 73,44 66,74 34,74" fill="none" ${S}/>
  <circle cx="27" cy="47" r="8" fill="#f1b98f" ${S}/><circle cx="73" cy="46" r="8" fill="#f1b98f" ${S}/>
  <path d="M42 41 Q50 52 58 41" fill="none" stroke="#f2c94c" stroke-width="1.6"/><circle cx="50" cy="51" r="2.8" fill="#f2c94c" ${S15}/>
  <rect x="44" y="33" width="12" height="8" fill="#e8aa80" ${S15}/>
  <path d="M37 24 Q35 8 50 7 Q65 8 63 24 L68 40 Q60 32 61 22 Q50 13 39 22 Q40 32 32 40Z" fill="#6b3f22" ${S}/>
  <ellipse cx="50" cy="25" rx="11.5" ry="13.5" fill="#f1b98f" ${S}/>
  <path d="M39 28 Q41 38 50 38 Q59 38 61 28 Q58 33 50 33 Q42 33 39 28Z" fill="#7a4a30" opacity=".28"/>
  <path d="M38 19 Q44 12 62 16 Q64 11 56 8 Q46 5 38 12Z" fill="#6b3f22"/>
  <path d="M33 14 Q36 2 55 1 Q70 2 76 18 Q66 8 62 12 L38 13Z" fill="#d0202a" ${S}/>
  <rect x="34" y="10.5" width="31" height="6.5" rx="3.2" fill="#fff" ${S15}/>
  <circle cx="77" cy="18" r="5.2" fill="#fff" ${S15}/>
  <path d="M40 22q5-3.2 8-.4M52 21.6q4-2.8 8 .4" fill="none" stroke="#3b2414" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="44.5" cy="26" rx="2.6" ry="2.2" fill="#fff"/><circle cx="44.8" cy="26" r="1.7" fill="#2a79c9"/><circle cx="44.8" cy="26" r=".8" fill="${OL}"/>
  <ellipse cx="55.5" cy="26" rx="2.6" ry="2.2" fill="#fff"/><circle cx="55.8" cy="26" r="1.7" fill="#2a79c9"/><circle cx="55.8" cy="26" r=".8" fill="${OL}"/>
  <path d="M50 26l-1.6 5h3.2z" fill="#d79a73"/>
  <path d="M43.5 34 Q50 38.5 57 33.4" fill="none" stroke="${OL}" stroke-width="2" stroke-linecap="round"/><path d="M52 35.6l2.6-.9" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
  <g fill="#fff" opacity=".95"><path d="M62 19l1.1 2.3 2.3 1.1-2.3 1.1-1.1 2.3-1.1-2.3-2.3-1.1 2.3-1.1z" transform="translate(6,6) scale(.8)"/></g>`;
}

function whiteQueen() { // heavyset Belgian-flag man, short spiky ginger hair
  return `
  <rect x="33" y="78" width="15" height="12" fill="#35569b" ${S}/><rect x="52" y="78" width="15" height="12" fill="#35569b" ${S}/>
  <rect x="31" y="86" width="19" height="8" rx="4" fill="#1d1d22" ${S}/><rect x="50" y="86" width="19" height="8" rx="4" fill="#1d1d22" ${S}/>
  ${limb('M24 52 Q10 60 14 72', '#f7c9a4', 11)}${limb('M76 52 Q90 60 86 72', '#f7c9a4', 11)}
  <circle cx="14" cy="73" r="6.6" fill="#f7c9a4" ${S15}/><circle cx="86" cy="73" r="6.6" fill="#f7c9a4" ${S15}/>
  <defs><clipPath id="clip-wq"><ellipse cx="50" cy="64" rx="33" ry="26"/></clipPath></defs>
  <g clip-path="url(#clip-wq)"><rect x="16" y="36" width="22" height="60" fill="#161616"/><rect x="38" y="36" width="24" height="60" fill="#fdda24"/><rect x="62" y="36" width="22" height="60" fill="#ef3340"/>
  <ellipse cx="50" cy="86" rx="30" ry="9" fill="#000" opacity=".12"/></g>
  <ellipse cx="50" cy="64" rx="33" ry="26" fill="none" ${S}/>
  <path d="M38 74 Q50 82 62 74" fill="none" stroke="${OL}" stroke-width="1.4" opacity=".5"/>
  <ellipse cx="50" cy="45" rx="14" ry="5.5" fill="#efbb92" ${S}/>
  <circle cx="50" cy="29" r="19" fill="#f7c9a4" ${S}/>
  <path d="M31 25 L29 9 L40 17 L42 2 L50 14 L58 2 L60 17 L71 9 L69 25 Q50 14 31 25Z" fill="#e0702a" ${S}/>
  <path d="M40 18l2-9M50 14v-8M60 18l-2-9" stroke="#f59a55" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="36" cy="35" r="4.4" fill="#f08a7a" opacity=".6"/><circle cx="64" cy="35" r="4.4" fill="#f08a7a" opacity=".6"/>
  ${bigEye(43, 28, 4, 4.4, 0.4, 0.4, 2.3)}${bigEye(57, 28, 4, 4.4, -0.4, 0.4, 2.3)}
  <path d="M37 21l10 3M63 21l-10 3" stroke="#a84d16" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="50" cy="35" rx="3.6" ry="3" fill="#ee9c82" ${S15}/>
  <path d="M41 40 Q50 52 59 40Z" fill="#7a2a1a" ${S15}/><path d="M43 41h14" stroke="#fff" stroke-width="2.6"/>`;
}

// ----------------------------------------------------------------- BLACK
function blackPawn() { // skinny goblin-like man: bowl cut, square glasses, grey shirt, maroon tie
  return `
  <rect x="40" y="72" width="8" height="17" fill="#4a4d52" ${S}/><rect x="52" y="72" width="8" height="17" fill="#4a4d52" ${S}/>
  <ellipse cx="42" cy="91" rx="8" ry="3.6" fill="#17171c" ${S15}/><ellipse cx="58" cy="91" rx="8" ry="3.6" fill="#17171c" ${S15}/>
  ${limb('M37 55 Q30 63 31 73', '#9a9fa5', 5.4)}${limb('M63 55 Q70 63 69 73', '#9a9fa5', 5.4)}
  <circle cx="31" cy="75" r="3.8" fill="#d8e2c4" ${S15}/><circle cx="69" cy="75" r="3.8" fill="#d8e2c4" ${S15}/>
  <rect x="36" y="50" width="28" height="26" rx="3" fill="#9a9fa5" ${S}/>
  <path d="M44 50 L50 58 L56 50Z" fill="#e8eaec" ${S15}/>
  <path d="M48.6 56h2.8l2.6 11-4 6-4-6z" fill="#7a1f2b" ${S15}/>
  <g fill="#e8eaec"><circle cx="50" cy="74" r="1.3"/><circle cx="41" cy="60" r="1.3"/><circle cx="41" cy="68" r="1.3"/></g>
  <rect x="55" y="58" width="6" height="7" rx="1" fill="#8a9096" stroke="${OL}" stroke-width="1.2"/><path d="M57 55v6" stroke="#2c6bd1" stroke-width="1.6"/>
  <path d="M38 33 L19 21 L37 44Z" fill="#d8e2c4" ${S}/><path d="M62 33 L81 21 L63 44Z" fill="#d8e2c4" ${S}/>
  <path d="M35 24l-9-1M65 24l9-1" stroke="#b8c8a0" stroke-width="0"/>
  <ellipse cx="50" cy="35" rx="13.5" ry="14" fill="#d8e2c4" ${S}/>
  <path d="M50 35 L57 46 L48.5 45Z" fill="#cbd8b4" ${S15}/>
  <path d="M35 36 Q32 12 50 12 Q68 12 65 36 L61 36 L61 27 Q50 22 39 27 L39 36Z" fill="#2a1c14" ${S}/>
  <path d="M42 17q8-3 16 0" stroke="#5a4636" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <rect x="39.5" y="30.5" width="9.5" height="8" rx="1.2" fill="#cfeaff" fill-opacity=".45" stroke="${OL}" stroke-width="1.7"/><rect x="51" y="30.5" width="9.5" height="8" rx="1.2" fill="#cfeaff" fill-opacity=".45" stroke="${OL}" stroke-width="1.7"/>
  <path d="M49 33.5h2M39.5 32l-3-.6M60.5 32l3-.6" stroke="${OL}" stroke-width="1.6"/>
  <circle cx="44.3" cy="34.6" r="1.7" fill="${OL}"/><circle cx="55.7" cy="34.6" r="1.7" fill="${OL}"/>
  <path d="M43 50 Q48 46 57 50" fill="none" stroke="${OL}" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="48.6" y="48.2" width="2.6" height="3.4" fill="#fff" stroke="${OL}" stroke-width="1"/>`;
}

function blackRook() { // large Italian man, flag shirt, huge fluffy hair, pear-shaped head
  return `
  <rect x="33" y="78" width="15" height="12" fill="#1f1f26" ${S}/><rect x="52" y="78" width="15" height="12" fill="#1f1f26" ${S}/>
  <rect x="30" y="86" width="20" height="8" rx="4" fill="#3b2a22" ${S}/><rect x="50" y="86" width="20" height="8" rx="4" fill="#3b2a22" ${S}/>
  ${limb('M25 54 Q12 64 16 76', '#e3ae7e', 11)}${limb('M75 54 Q88 46 84 36', '#e3ae7e', 11)}
  <circle cx="16" cy="77" r="6.4" fill="#e3ae7e" ${S15}/><circle cx="84" cy="33" r="6.4" fill="#e3ae7e" ${S15}/>
  <defs><clipPath id="clip-br"><rect x="21" y="48" width="58" height="38" rx="16"/></clipPath></defs>
  <g clip-path="url(#clip-br)"><rect x="21" y="48" width="20" height="40" fill="#009246"/><rect x="41" y="48" width="18" height="40" fill="#f1f2f1"/><rect x="59" y="48" width="20" height="40" fill="#ce2b37"/></g>
  <rect x="21" y="48" width="58" height="38" rx="16" fill="none" ${S}/>
  <path d="M34 80 Q50 88 66 80" fill="none" stroke="${OL}" stroke-width="1.3" opacity=".4"/>
  <path d="M41 14 C35 15 36 28 31 38 C26 49 36 58 50 58 C64 58 74 49 69 38 C64 28 65 15 59 14Z" fill="#e3ae7e" ${S}/>
  ${blob([[40, 14, 9], [50, 9, 11], [60, 14, 9], [32, 22, 8], [68, 22, 8], [43, 5, 7], [57, 5, 7], [27, 31, 6], [73, 31, 6]], '#2a1710')}
  <g fill="#4a3226" opacity=".9"><circle cx="46" cy="7" r="2.4"/><circle cx="58" cy="10" r="2.4"/><circle cx="36" cy="18" r="2"/><circle cx="66" cy="19" r="2"/></g>
  <ellipse cx="48" cy="24" rx="7" ry="2.4" fill="#fff" opacity=".42"/><ellipse cx="52" cy="38" rx="2.6" ry="4" fill="#fff" opacity=".34"/><ellipse cx="38" cy="43" rx="3" ry="1.8" fill="#fff" opacity=".28"/>
  <circle cx="37" cy="40" r="4.6" fill="#e8806a" opacity=".55"/><circle cx="63" cy="40" r="4.6" fill="#e8806a" opacity=".55"/>
  ${bigEye(44, 31, 3.6, 3.8, 0, 0.3, 2.1)}${bigEye(56, 31, 3.6, 3.8, 0, 0.3, 2.1)}
  <path d="M38 24q6-4 11 0M51 24q6-4 11 0" stroke="#1d0f09" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="39" rx="5" ry="4.2" fill="#d9926a" ${S15}/>
  <path d="M38 45 Q44 40 50 43 Q56 40 62 45 Q56 48 50 46 Q44 48 38 45Z" fill="#1d0f09" ${S15}/>
  <path d="M43 49 Q50 57 57 49Z" fill="#7a2a1a" ${S15}/><path d="M44 49.6h12" stroke="#fff" stroke-width="2.4"/>`;
}

function blackBishop() { // original carnivorous pitcher-plant monster in a pot
  return `
  <path d="M50 82 C44 68 58 60 50 48" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="M50 82 C44 68 58 60 50 48" fill="none" stroke="#2d6a3a" stroke-width="7" stroke-linecap="round"/><path d="M52 76 C47 66 58 60 52 52" fill="none" stroke="#5db565" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M47 72 C34 68 22 74 12 62 C26 58 38 60 48 66Z" fill="#3f9448" ${S}/><path d="M18 64l-1-5 5 3M27 67l-1-5 5 3" fill="#e8e0b8" ${S15}/>
  <path d="M53 66 C66 62 78 68 88 56 C74 52 62 54 52 60Z" fill="#3f9448" ${S}/><path d="M82 58l1-5-5 3M73 61l1-5-5 3" fill="#e8e0b8" ${S15}/>
  <path d="M92 74 q-6-10 2-16 q-4 8 3 10" fill="none" stroke="#2d6a3a" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M31 80 L69 80 L65 96 L35 96Z" fill="#b5613a" ${S}/><rect x="28" y="76" width="44" height="7" rx="2.5" fill="#c9764a" ${S}/><path d="M36 86h28" stroke="#8e4624" stroke-width="1.5"/>
  <path d="M26 28 C23 52 40 58 50 58 C60 58 77 52 74 28Z" fill="#3b8644" ${S}/>
  <g fill="#7a1f3d" opacity=".75"><circle cx="34" cy="46" r="3"/><circle cx="62" cy="48" r="3.4"/><circle cx="48" cy="52" r="2.4"/><circle cx="40" cy="37" r="1.8"/><circle cx="66" cy="38" r="2"/></g>
  <path d="M36 36q4 10 10 16M64 36q-4 10-10 16" fill="none" stroke="#7a1f3d" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
  <ellipse cx="50" cy="29" rx="25" ry="9" fill="#4a0b20" ${S}/>
  <path d="M35 33 Q50 42 65 33 Q50 37 35 33Z" fill="#e0607e"/>
  <path d="M28 33 l3.6-8 l3.6 8z M37 36 l3.4-9 l3.4 9z M57 36 l3.4-9 l3.4 9z M66 33 l3.6-8 l3.6 8z" fill="#f3ecd2" ${S15}/>
  <path d="M24 28 C21 4 79 4 76 28 C66 15 34 15 24 28Z" fill="#2f7a3b" ${S}/>
  <path d="M30 22 l3.6 9 l3.6-9z M40 20 l3.4 9.6 l3.4-9.6z M53 20 l3.4 9.6 l3.4-9.6z M63 22 l3.6 9 l3.6-9z" fill="#f3ecd2" ${S15}/>
  <path d="M32 19 Q50 9 68 19" fill="none" stroke="#7a1f3d" stroke-width="1.8" opacity=".6"/><path d="M50 7v9" stroke="#7a1f3d" stroke-width="1.8" opacity=".6"/>
  <ellipse cx="39" cy="15" rx="6" ry="4.2" fill="#ffe14d" ${S15}/><ellipse cx="61" cy="15" rx="6" ry="4.2" fill="#ffe14d" ${S15}/>
  <ellipse cx="39" cy="15" rx="1.5" ry="3.6" fill="${OL}"/><ellipse cx="61" cy="15" rx="1.5" ry="3.6" fill="${OL}"/>
  <path d="M31 9l15 5M69 9l-15 5" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M44 34 q6 12 12 0 q-6 4-12 0" fill="#e0607e" ${S15}/>
  <path d="M69 34 q2 8 0 12" fill="none" stroke="#b5f06a" stroke-width="2.2" stroke-linecap="round"/><circle cx="69" cy="47" r="2" fill="#b5f06a"/>`;
}

function blackKnight() { // modern house key with a face
  return `
  <defs>
    <linearGradient id="g-key" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset=".35" stop-color="#e9c872"/><stop offset=".7" stop-color="#b98a2e"/><stop offset="1" stop-color="#8a6320"/></linearGradient>
    <linearGradient id="g-blade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a7524"/><stop offset=".3" stop-color="#e8cc7e"/><stop offset=".55" stop-color="#c79b3a"/><stop offset="1" stop-color="#8a6320"/></linearGradient>
  </defs>
  <g transform="rotate(-7 50 52)">
    <path d="M42 46 H58 V52 H42Z" fill="#7c5a1e" ${S15}/>
    <path d="M41 50 H59 V78 H56.5 V72 H59 V66 H55 V61 H59 V56 H59 V50 Z" fill="none"/>
    <path d="M41 51 H60 V56 H55 V61 H60 V66 H54 V72 H60 V78 H54 V84 L48 92 H41Z" fill="url(#g-blade)" ${S}/>
    <path d="M45 54 V86 M49 54 V84" stroke="#7c5a1e" stroke-width="1.4" stroke-linecap="round"/><path d="M46.8 54 V86" stroke="#fff3c9" stroke-width=".9" opacity=".8"/>
    <path d="M32 6 H68 A9 9 0 0 1 77 15 V36 A10 10 0 0 1 67 46 H33 A10 10 0 0 1 23 36 V15 A9 9 0 0 1 32 6Z" fill="url(#g-key)" ${S}/>
    <path d="M30 10 H62" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <circle cx="50" cy="13.5" r="4.2" fill="#1b1b24" ${S15}/>
    <ellipse cx="40" cy="28" rx="5.6" ry="6.6" fill="#fff" ${S15}/><ellipse cx="60" cy="28" rx="5.6" ry="6.6" fill="#fff" ${S15}/>
    <circle cx="41" cy="29.4" r="3" fill="${OL}"/><circle cx="61" cy="29.4" r="3" fill="${OL}"/><circle cx="42" cy="28.2" r="1.1" fill="#fff"/><circle cx="62" cy="28.2" r="1.1" fill="#fff"/>
    <path d="M33 19l11 3M67 19l-11 3" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M41 38 Q50 44 59 38" fill="#7a2a1a" ${S15}/>
    ${limb('M25 30 Q15 34 13 44', '#c9d0d6', 4.6)}${limb('M75 30 Q85 34 87 44', '#c9d0d6', 4.6)}
    <circle cx="13" cy="46" r="4" fill="#fff" ${S15}/><circle cx="87" cy="46" r="4" fill="#fff" ${S15}/>
  </g>`;
}

function blackKing() { // monstrous pale ginger orc in swim shorts, sitting on the floor, legs out front
  return `
  ${limb('M20 66 Q8 80 20 88', '#e0dcc4', 12)}
  <path d="M28 62 Q14 78 20 90 L42 92 Q48 82 44 66Z" fill="#e0dcc4" ${S}/>
  <path d="M72 62 Q86 78 80 90 L58 92 Q52 82 56 66Z" fill="#e0dcc4" ${S}/>
  <ellipse cx="29" cy="92.5" rx="10" ry="5" fill="#dcd8bd" ${S}/><ellipse cx="71" cy="92.5" rx="10" ry="5" fill="#dcd8bd" ${S}/>
  <g fill="#cfcaae" ${S15}><circle cx="22" cy="90" r="2.4"/><circle cx="27" cy="88.4" r="2.4"/><circle cx="32" cy="88.4" r="2.4"/><circle cx="37" cy="90" r="2.4"/><circle cx="63" cy="90" r="2.4"/><circle cx="68" cy="88.4" r="2.4"/><circle cx="73" cy="88.4" r="2.4"/><circle cx="78" cy="90" r="2.4"/></g>
  <ellipse cx="50" cy="54" rx="36" ry="28" fill="#e6e0c8" ${S}/>
  <path d="M26 56 Q50 70 74 56" fill="none" stroke="#b9b394" stroke-width="2" stroke-linecap="round"/><path d="M30 64 Q50 76 70 64" fill="none" stroke="#b9b394" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="50" cy="60" r="1.8" fill="#b9b394"/>
  <path d="M33 44 Q41 50 49 44" fill="none" stroke="#b9b394" stroke-width="1.8" stroke-linecap="round"/><path d="M51 44 Q59 50 67 44" fill="none" stroke="#b9b394" stroke-width="1.8" stroke-linecap="round"/>
  <g fill="#c9b9a0" opacity=".7"><circle cx="40" cy="52" r="1"/><circle cx="62" cy="50" r="1"/><circle cx="54" cy="66" r="1"/><circle cx="35" cy="62" r="1"/></g>
  <path d="M22 62 Q50 76 78 62 L82 76 Q66 88 50 84 Q34 88 18 76Z" fill="#1f9bd1" ${S}/>
  <path d="M26 68 Q50 80 74 68M24 74 Q50 86 76 74" fill="none" stroke="#bfe9fa" stroke-width="2.2" opacity=".85"/>
  <path d="M50 66 v18" stroke="#176d94" stroke-width="2"/>
  ${limb('M20 40 Q6 54 12 70', '#e6e0c8', 12)}${limb('M80 40 Q94 54 88 70', '#e6e0c8', 12)}
  <circle cx="12" cy="72" r="6.6" fill="#e6e0c8" ${S15}/><circle cx="88" cy="72" r="6.6" fill="#e6e0c8" ${S15}/>
  ${blob([[28, 40, 5.4], [26, 33, 5], [72, 40, 5.4], [74, 33, 5]], '#d9651f')}
  <path d="M32 24 Q22 36 28 46 L40 38Z" fill="#d9651f" ${S}/><path d="M68 24 Q78 36 72 46 L60 38Z" fill="#d9651f" ${S}/>
  <path d="M34 22 L20 16 L34 34Z" fill="#d9d6b4" ${S}/><path d="M66 22 L80 16 L66 34Z" fill="#d9d6b4" ${S}/>
  <ellipse cx="50" cy="26" rx="17" ry="15" fill="#e0dcc4" ${S}/>
  ${blob([[36, 14, 6.4], [44, 9, 7], [52, 8, 7], [60, 10, 7], [66, 16, 6], [32, 19, 5]], '#d9651f')}
  <g fill="none" stroke="#a84b12" stroke-width="1.3" stroke-linecap="round"><path d="M39 12q2-2 4 0M50 5q2-2 4 0M58 8q2-2 4 0M62 14q2-2 4 0"/></g>
  <path d="M36 22 Q43 18 48 24 M64 22 Q57 18 52 24" fill="none" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M38 26 Q42 24 46 27 L45 29 Q42 30 38 28Z" fill="#fff" ${S15}/><path d="M62 26 Q58 24 54 27 L55 29 Q58 30 62 28Z" fill="#fff" ${S15}/>
  <circle cx="43" cy="27.4" r="1.5" fill="${OL}"/><circle cx="57" cy="27.4" r="1.5" fill="${OL}"/>
  <path d="M37 25.6 Q42 23 47 26.4M63 25.6 Q58 23 53 26.4" fill="#e0dcc4" stroke="${OL}" stroke-width="1.6"/>
  <ellipse cx="50" cy="31" rx="4.6" ry="3.4" fill="#cfcaae" ${S15}/><circle cx="48.2" cy="31.6" r=".9" fill="${OL}"/><circle cx="51.8" cy="31.6" r=".9" fill="${OL}"/>
  <path d="M40 36 Q50 41 60 36" fill="#6b2a1a" ${S15}/>
  <path d="M42.5 36.4 l1.8-6 l2 6.2z M57.5 36.4 l-1.8-6 l-2 6.2z" fill="#fffbe4" ${S15}/>
  <path d="M34 32 q-2 4 0 7" stroke="#a84b12" stroke-width="1.4" fill="none" opacity=".0"/>`;
}

function blackQueen() { // creepy zombie with green goo oozing everywhere
  return `
  <ellipse cx="50" cy="94.5" rx="28" ry="4.2" fill="#9dff3c" opacity=".85" ${S15}/><ellipse cx="42" cy="93.5" rx="7" ry="1.2" fill="#e6ffb4" opacity=".7"/>
  <path d="M35 50 L65 50 L76 88 L69 84 L65 92 L57 86 L50 93 L43 86 L35 92 L31 84 L24 88Z" fill="#4b2a5c" ${S}/>
  <path d="M40 60 l5 4 l-1 6 l-6-3z M58 70 l6 3 l-4 6z" fill="#86b05a" stroke="${OL}" stroke-width="1.3"/>
  <path d="M30 86 Q33 94 36 90M44 87 Q47 95 50 90M60 87 Q64 94 66 89" stroke="#a6ff3c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M33 54 Q18 56 14 74" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M33 54 Q18 56 14 74" fill="none" stroke="#86b05a" stroke-width="6" stroke-linecap="round"/>
  <path d="M67 54 Q82 56 88 70" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M67 54 Q82 56 88 70" fill="none" stroke="#86b05a" stroke-width="6" stroke-linecap="round"/>
  <path d="M10 74 l-2 8 M14 76 l0 8 M18 74 l2 8 M86 70 l-3 7 M90 72 l0 8 M94 70 l3 7" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="14" cy="74" r="4.6" fill="#86b05a" ${S15}/><circle cx="89" cy="70" r="4.6" fill="#86b05a" ${S15}/>
  <path d="M15 78 q-1 8 2 12 M89 74 q0 8 -2 12" stroke="#a6ff3c" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="17" cy="91" r="2.3" fill="#a6ff3c"/><circle cx="87" cy="87" r="2.3" fill="#a6ff3c"/>
  <path d="M25 60 l5-1M80 62 l4 1" stroke="#5f8a3a" stroke-width="2"/>
  <g transform="rotate(8 50 40)">
    <rect x="45" y="40" width="10" height="9" fill="#7aa34f" ${S15}/>
    <path d="M36 28 Q32 8 50 8 Q68 8 64 28 L66 50 Q60 36 62 26 Q50 16 38 26 Q40 38 34 50Z" fill="#1d2418" ${S}/>
    <circle cx="50" cy="29" r="15" fill="#86b05a" ${S}/>
    <path d="M38 34 Q44 40 50 36" fill="#5f8a3a" opacity=".55"/><circle cx="58" cy="21" r="4" fill="#5f8a3a" opacity=".55"/><circle cx="41" cy="22" r="2.6" fill="#a8c978" opacity=".6"/>
    <path d="M37 11 L38 2 L43 8 L47 0 L51 8 L56 1 L58 9 L64 4 L63 12Z" fill="#9a9aa0" ${S15}/><path d="M38 11h26" stroke="#6c6c72" stroke-width="2.4"/>
    <circle cx="43" cy="27" r="5.6" fill="#f4f0d6" ${S15}/><circle cx="44.5" cy="28.5" r="1.9" fill="#b3201f"/><path d="M39 25l2 1.4M47 24l-2 2" stroke="#c0392b" stroke-width=".9"/>
    <circle cx="57" cy="27" r="4.3" fill="#1b2a14" ${S15}/><circle cx="57" cy="27.4" r="1.6" fill="#b6ff4a"/>
    <path d="M37 21 L47 24M63 20 L53 24" stroke="${OL}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M49 29 l-2 6 l3 .6z" fill="#6a9244" ${S15}/>
    <path d="M40 38 Q47 36 52 39 Q58 41 61 37 L60 44 Q50 46 41 43Z" fill="#3a1313" ${S15}/>
    <path d="M42 38.6l1.6 3.4 1.6-3.2M47 38l1.6 4 1.6-3.4M53 39.6l1.5 3.4" fill="#e9e3b8" stroke="${OL}" stroke-width="1"/>
    <path d="M44 37v8M50 37.5v8M56 37v7" stroke="${OL}" stroke-width=".9" opacity=".8"/>
    <path d="M47 44 q0 9 3 9 q3 0 2-8" fill="#a6ff3c" ${S15}/><circle cx="50" cy="55" r="2.1" fill="#a6ff3c"/>
    <path d="M58 40 q3 5 2 10" fill="none" stroke="#a6ff3c" stroke-width="2.6" stroke-linecap="round"/>
  </g>
  <g fill="#e6ffb4" opacity=".85"><ellipse cx="17" cy="82" rx="1" ry="1.8"/><ellipse cx="46" cy="50" rx="1" ry="1.8"/></g>`;
}

// ----------------------------------------------------------------- registry
const DRAW = {
  wp: whitePawn, wr: whiteRook, wb: whiteBishop, wn: whiteKnight, wk: whiteKing, wq: whiteQueen,
  bp: blackPawn, br: blackRook, bb: blackBishop, bn: blackKnight, bk: blackKing, bq: blackQueen,
};

export const CHARACTERS = {
  wp: { name: 'Ginger Dwarf', blurb: 'Afro the size of a small planet, a handheld console for a shield and a syringe for a sword.' },
  wr: { name: 'Scouse-Trim Lad', blurb: 'Short, sharp-faded and wearing the Israeli flag on his chest.' },
  wb: { name: 'Sir Lemon', blurb: 'A mitre-wearing yellow bishop who marks every capture out of ten.' },
  wn: { name: 'The Farmers', blurb: 'Two blond farmers with pitchforks. X guards the queenside, MELT the kingside.' },
  wk: { name: 'The Czech King', blurb: 'Impossibly handsome, extremely muscular, festively hatted.' },
  wq: { name: 'Belgian Brawler', blurb: 'Heavyset, spiky-haired, and looking for a fight.' },
  bp: { name: 'Goblin Clerk', blurb: 'Bowl cut, square glasses, maroon tie and a secret propeller beanie.' },
  br: { name: 'Big Italian', blurb: 'A mountain of hair, a pear-shaped head and a big heart.' },
  bb: { name: 'Pitcher Fiend', blurb: 'A potted carnivorous plant with an enormous appetite.' },
  bn: { name: 'House Key', blurb: 'A thoroughly modern house key with a face and attitude.' },
  bk: { name: 'The Ginger Orc King', blurb: 'Slothful, sprawled on the floor in his swim shorts. Do not disturb.' },
  bq: { name: 'Zombie Queen', blurb: 'Undead, oozing and surprisingly regal.' },
};

// a few tall designs are nudged down so nothing clips at the top edge
const DY = { wp: 3, br: 3, bq: 3 };

let overrides = {};
export async function loadOverrides() {
  try {
    const r = await fetch('/assets/custom/manifest.json', { cache: 'no-cache' });
    if (r.ok) {
      const j = await r.json();
      overrides = Object.fromEntries(Object.entries(j).filter(([k, v]) => typeof v === 'string' && !k.startsWith('_') && /^[\w.\- ]+$/.test(v)));
    }
  } catch { /* no overrides */ }
  return overrides;
}

/** Variant key for a white knight: 'x' (b1 knight) or 'melt' (g1 knight). */
export function spriteHTML(color, type, variant = '') {
  const key = color + type;
  const vkey = variant ? `${key}-${variant}` : key;
  const file = overrides[vkey] || overrides[key];
  if (file) return `<img class="spr spr-img" src="/assets/custom/${file}" alt="" draggable="false">`;
  const draw = DRAW[key];
  let inner = key === 'wn' ? draw(variant === 'melt' ? 'melt' : 'x') : draw();
  if (DY[key]) inner = `<g transform="translate(0,${DY[key]})">${inner}</g>`;
  return `<svg class="spr" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}
