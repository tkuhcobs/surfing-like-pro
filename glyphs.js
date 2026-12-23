// 技巧圖示，64×64。W 水、B 板、F 人（頭 x,y；其餘為身體線條）、Y 重點。
const GLYPH = (() => {
  const W = d => `<path d="${d}" stroke="#1f7a8c" stroke-width="2.2"/>`, B = d => `<path d="${d}" stroke="#1f7a8c" stroke-width="5"/><path d="${d}" stroke="#f6fafa" stroke-width="1.8"/>`;
  const F = (x, y, d) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#0b3c49" stroke="none"/><path d="${d}" stroke="#0b3c49" stroke-width="3.4"/>`;
  const Y = d => `<path d="${d}" stroke="#0b3c49" stroke-width="4.6"/><path d="${d}" stroke="#f2c14e" stroke-width="2.8"/>`;
  const sea = W('M4 52q7-5 14 0t14 0 14 0 14 0'), face = W('M4 58C28 58 46 44 50 10'), curl = W('M4 58h20c22 0 34-16 30-34C51 10 34 6 26 18');
  const crouch = (x, y) => F(x + 2, y - 27, `M${x} ${y - 21}L${x - 3} ${y - 11}M${x} ${y - 20}l10 3M${x} ${y - 20}l-9 5M${x - 3} ${y - 11}l9 3 2 8M${x - 3} ${y - 11}l-6 4-1 7`);
  const stand = (x, y) => F(x, y - 33, `M${x} ${y - 27}v13M${x} ${y - 25}l9 5M${x} ${y - 25}l-9 5M${x} ${y - 14}l7 7 1 7M${x} ${y - 14}l-6 7-2 7`);
  const lie = (y, r = 0) => `<g transform="rotate(${r} 32 ${y})">${B(`M8 ${y}h44q4 0 6-3`)}${F(46, y - 11, `M42 ${y - 6}L16 ${y - 4}M40 ${y - 6}l8 5`)}</g>`;
  const g = {
    'basics-safety': W('M4 14h14M46 14h14M4 24q5-4 10 0M50 24q5-4 10 0') + Y('M32 58V26M25 34l7-8 7 8') + W('M22 58V38M42 58V38'),
    'basics-etiquette': face + crouch(22, 52) + Y('M46 34l12 12M58 34L46 46'),
    'basics-gear': B('M20 58C10 40 14 16 20 6c6 10 10 34 0 52Z') + F(44, 14, 'M44 20v18M44 23l8 8M44 23l-8 8M44 38l5 18M44 38l-5 18'),
    'basics-reading': W('M4 48q8-12 16 0t16 0 14-2 10 2') + Y('M14 22q18-16 36 0-18 16-36 0Z') + '<circle cx="32" cy="22" r="4.5" fill="#0b3c49" stroke="none"/>',
    'basics-paddling': sea + lie(44) + Y('M48 20h10M54 15l5 5-5 5'),
    'basics-getting-out': W('M4 54q14 0 22-14t18-8q8 6 16 22') + lie(27, -22),
    'basics-whitewater': `<path d="M4 54c-2-8 4-12 8-10 0-8 12-10 14-2 6-2 9 6 6 12" stroke="#1f7a8c" stroke-width="2.2"/>` + B('M26 54h30q4 0 5-3') + F(50, 28, 'M46 33L34 42M46 34l3 16M34 42l8 2-3 8M34 42l-3 10'),
    'basics-stance': sea + B('M10 47h40q5 0 7-4') + crouch(32, 45),
    'shortboard-duck-dive': W('M4 24q8-14 16-6t14 2 12-4 14 6') + `<g transform="translate(0 6)">${lie(42, 20)}</g>` + W('M8 56q6-4 12 0'),
    'shortboard-green-wave': face + `<g transform="rotate(-38 32 38)">${B('M14 46h34q4 0 6-3')}${F(43, 24, 'M40 29L28 34M40 30l2 13M28 34l9 1-3 9M28 34l-5 9')}</g>`,
    'shortboard-trim': W('M4 18h56M4 58h56') + B('M12 46l38-3q4 0 6-4') + crouch(32, 42) + Y('M4 34h10'),
    'shortboard-speed': W('M4 16h56') + Y('M4 34q9 26 18 8t18 2 14-14M46 30h9v9'),
    'shortboard-bottom-turn': W('M4 10h56') + Y('M12 16C10 60 44 62 52 24M45 30l7-8 6 9'),
    'shortboard-top-turn': W('M4 14h56') + Y('M10 56C22 50 22 20 36 20s14 16 16 32M45 47l8 7 5-9'),
    'shortboard-cutback': W('M4 12h56') + Y('M8 42C22 18 54 14 54 32S30 50 20 40M29 36l-10 3 4 10'),
    'shortboard-snap': W('M4 14h56') + Y('M14 58L32 20l8 34M33 49l8 7 5-9') + W('M36 12l6-8M42 14l10-6'),
    'shortboard-floater': W('M4 60C10 44 18 42 60 42') + B('M20 39h30q4 0 6-3') + crouch(38, 37),
    'shortboard-barrel': curl + `<g transform="translate(6 4)">${crouch(28, 48)}${B('M14 50h26q3 0 5-2')}</g>`,
    'shortboard-air': W('M4 58C18 56 24 46 26 36') + `<g transform="rotate(-24 40 24)">${B('M24 38h30q4 0 5-3')}${crouch(40, 36)}</g>`,
    'shortboard-air-rotation': W('M4 58C16 56 20 50 22 44') + `<g transform="rotate(-14 38 34)">${B('M24 46h28q4 0 5-3')}${crouch(38, 44)}</g>` + Y('M16 22C22 4 50 2 58 18M59 8v11H48'),
    'midlength-getting-out': W('M4 54q14 0 22-14t18-8q8 6 16 22') + lie(27, -22),
    'midlength-early-entry': W('M4 56C24 56 46 40 60 34') + lie(36, -24) + Y('M8 20h12M15 15l5 5-5 5'),
    'midlength-trim': W('M4 18h56M4 58h56') + B('M6 46l46-3q4 0 6-4') + stand(30, 43),
    'midlength-bottom-turn': W('M4 10h56') + Y('M6 18C6 58 46 58 58 24M48 27l10-5 3 10'),
    'midlength-carving': W('M4 58q28 0 56-10') + `<g transform="rotate(20 32 48)">${B('M8 48h42q5 0 7-3')}${crouch(32, 46)}</g>` + W('M8 40l-4-8M14 38l-1-10'),
    'midlength-roundhouse': W('M4 10h56') + Y('M6 36C14 14 54 12 54 30S26 52 14 40 26 24 34 34M26 34l9 1 1-9'),
    'midlength-high-low': W('M4 12h56M4 58h56') + Y('M6 24q14-6 26 0t26-2') + W('M6 46q14 6 26 0t26 2') + Y('M32 32v8'),
    'midlength-barrel': curl + `<g transform="translate(4 4)">${crouch(28, 48)}${B('M8 50h36q3 0 5-2')}</g>`,
    'longboard-turtle-roll': W('M4 22q8-14 16-6t14 2 12-4 14 6') + B('M6 32h48q4 0 6 3') + F(46, 48, 'M42 44L18 42M41 44l8-9M26 43l-3-8'),
    'longboard-early-entry': W('M4 56C24 56 46 44 60 40') + lie(38, -18) + Y('M8 20h12M15 15l5 5-5 5'),
    'longboard-angled-takeoff': W('M4 12h56') + Y('M10 20q10 26 46 28M48 41l8 7-8 7') + W('M10 20v32'),
    'longboard-trim': W('M4 16h56M4 58h56') + B('M4 47l50-3q4 0 6-4') + stand(32, 44),
    'longboard-stall': W('M4 58h56') + `<g transform="rotate(-16 20 50)">${B('M6 50h48q4 0 6-3')}${stand(20, 48)}</g>`,
    'longboard-drop-knee': W('M4 58h56') + B('M6 52h48q4 0 6-3') + F(33, 14, 'M32 20l-2 14M32 22l11 4M32 22l-10 6M30 34l12 4v12M30 34l-6 12-9 4'),
    'longboard-cross-step': W('M4 58h56') + B('M4 52h50q4 0 6-3') + F(32, 14, 'M32 20v14M32 22l10 3M32 22l-10 3M32 34l-7 8 3 8M32 34l8 7-1 9') + Y('M46 40h9M51 35l5 5-5 5'),
    'longboard-hang-five': W('M4 60h56') + B('M4 52h48') + F(43, 13, 'M42 19l-2 14M42 21l9 6M42 21l-10 5M40 33l8 7 4 10M40 33l-6 8 1 9') + Y('M52 51l6 2'),
    'longboard-hang-ten': W('M4 60h56') + B('M4 52h48') + F(48, 12, 'M48 18l-1 16M48 20l9-6M48 20l-10-4M47 34l3 8-1 8M47 34l6 8-1 8') + Y('M48 51l10 3'),
    'longboard-hang-heels': W('M4 60h56') + B('M4 52h48') + F(44, 14, 'M44 20l4 15M44 22l-9 5M45 22l9-4M48 35l-2 8 5 7M48 35l5 7 0 8') + Y('M52 51h7'),
  };
  return id => `<svg class="glyph" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${g[id] || ''}</svg>`;
})();
// 「學會了」的圖示
const MASTER = {
  ok: '<circle cx="60" cy="40" r="27"/><path class="c" d="M46 41l10 11 19-23"/>',
  where: '<path class="w" d="M4 10h112"/><path class="t" d="M16 14C16 70 92 74 104 20"/><circle cx="30" cy="51" r="6"/><circle cx="58" cy="62" r="6" class="on"/><circle cx="84" cy="50" r="6"/>',
  speed: '<path class="w" d="M4 10h112"/><path class="y" d="M16 14C16 70 92 74 104 20M92 28l12-10 7 13"/><path class="t" d="M66 34h18M58 44h20"/>',
  smooth: '<path class="w" d="M4 10h112"/><path class="f" d="M16 14C16 70 92 74 104 20"/><path class="y" d="M16 14C16 70 92 74 104 20"/>',
  choose: '<path class="w" d="M4 10h112"/><path class="y" d="M12 14C14 76 58 74 60 18"/><path class="t" d="M12 14C14 70 92 68 112 34"/>',
  both: '<path class="w" d="M4 10h112"/><path class="y" d="M66 14c0 50 34 52 44 8"/><path class="t" d="M54 14c0 50-34 52-44 8"/>',
};
