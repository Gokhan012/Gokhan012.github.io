/**
 * Where the new site looks different from `legacy/` on purpose. `legacy/` itself is never edited: these changes are
 * made while its files are served to the camera, so the comparison stays as strict as before for everything else.
 * Every entry needs a reason that Gökhan asked for or agreed to. Each text must be found exactly once.
 */
export interface Correction {
  file: string;
  from: string;
  to: string;
}

// Task 4.3, "Fix what is below WCAG AA": texts on the phone and laptop screens, controls in the close views.
export const corrections: readonly Correction[] = [
  { file: "phone.js", from: "a:'#0091ff',b:['#00b9ea','#0072dd']", to: "a:'#0070d6',b:['#007aa8','#0060c4']" },
  { file: "phone.js", from: "a:'#d9540a'", to: "a:'#c24a08'" },
  { file: "phone.js", from: "i?'#66798a':'#0072dd'", to: "i?'#5d7080':'#006bd1'" },
  {
    file: "phone.js",
    from: "tx(c,apps[q.id].n,",
    to: "c.font='600 36px'+sa;const room=c.measureText(apps[q.id].n).width+36;rr(c,q.x+(q.s-room)/2,q.y+q.s+14,room,54,20,'rgba(12,18,40,.42)');tx(c,apps[q.id].n,",
  },
  { file: "scene.js", from: "'600 38px'+sa,p.a)", to: "'600 38px'+sa,p.at||p.a)" },
  { file: "scene.js", from: "a:'#d9541e',", to: "a:'#d9541e',at:'#b8420f'," },
  { file: "scene.js", from: "a:'#ff8a3c',", to: "a:'#ff8a3c',at:'#ff9a55'," },
  { file: "scene.js", from: "a:'#c56d10',", to: "a:'#c56d10',at:'#8a4a06'," },
  { file: "scene.js", from: "128,'#d9541e'", to: "128,'#c94a17'" },
  {
    file: "dene.js",
    from: "'500 32'+MO,'#7f92b0')",
    to: "'500 32'+MO,s.hl.includes(i)?'#aab9d2':'#7f92b0')",
  },
  {
    file: "index.html",
    from: "<body>",
    to: `<style>html .pad button{border-color:#fff}html.face-open header,html.spk-open header{background:var(--bg)}
@media(min-width:960px){.spk-open #pc .say{opacity:0;visibility:hidden}}</style><body>`,
  },
];

/** Applies the corrections to a file of `legacy/`, named relative to that folder. */
export function correct(file: string, text: string): string {
  return corrections.reduce((result, { file: wanted, from, to }) => {
    if (wanted !== file) return result;
    if (result.split(from).length !== 2) throw new Error(`"${from}" must be in legacy/${file} exactly once`);
    return result.replace(from, () => to);
  }, text);
}
