/** Bespoke vector illustrations for the Laravel editorial series.
 * Local canvas: 480 × 490. Keep essential artwork above the social-brand pill.
 * Each scene has its own composition, not a relabeled version of one template.
 */
const C = { red: '#f53003', purple: '#9161d8', blue: '#2864ed', ink: '#272a31', muted: '#79808d', green: '#258063' }
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const text = (x, y, s, size = 15, color = C.ink, weight = 600) => `<text x="${x}" y="${y}" font-family="Inter" font-size="${size}" font-weight="${weight}" fill="${color}">${escape(s)}</text>`
const path = (d, color = C.red, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x, y, color = C.red) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${color}" stroke-width="2"/>`
const check = (x, y, color = C.green) => path(`M${x} ${y}l6 6 12 -14`, color, 2.5)
const arrow = (x, y, color = C.red) => path(`M${x - 7} ${y - 5}l7 5 -7 5`, color)
const caption = (x, y, n, s) => text(x, y, n, 11, C.red, 700) + text(x + 27, y, s, 11, C.muted, 500)
const base = (x, y, w, h, color = '#f6f6fa') => `<path d="M${x} ${y}l${w} -${w * .38} ${h} ${h * .55} -${w} ${w * .38}Z" fill="${color}" stroke="#dbdde4"/><path d="M${x} ${y}v9l${h} ${h * .55} ${w} -${w * .38}v-9M${x + h} ${y + h * .55}v9" fill="#eceef4" stroke="#dbdde4"/>`
// A shallow extruded instrument/document face, not a common scene silhouette.
const panel = (x, y, w, h, body, accent = C.red) => `<g transform="translate(${x} ${y}) skewY(-12)">
  <path d="M0 0l12 -8h${w}v${h}l-12 8Z" fill="#eceef5" stroke="#b9bec9"/>
  <rect width="${w}" height="${h}" rx="5" fill="url(#scene-paper)" stroke="#555c69" stroke-width="1"/>
  <path d="M1 5v25h${w - 2}V5Z" fill="${accent}"/>
  <circle cx="12" cy="15" r="2.5" fill="#fff" opacity=".9"/><circle cx="22" cy="15" r="2.5" fill="#fff" opacity=".5"/>
  ${body}</g>`
const database = (x, y, w = 130, label = 'Shared database') => `<g transform="translate(${x} ${y})">
  <ellipse cx="${w / 2}" cy="88" rx="${w / 2 + 10}" ry="17" fill="#e1e5ef" opacity=".5"/>
  <path d="M0 0v66c0 27 ${w} 27 ${w} 0V0" fill="url(#scene-db)" stroke="#345eb6"/>
  ${[23, 45, 66].map((yy) => path(`M0 ${yy}c0 27 ${w} 27 ${w} 0`, '#7499ea', 1)).join('')}
  <ellipse cx="${w / 2}" cy="0" rx="${w / 2}" ry="20" fill="#f5f8ff" stroke="#345eb6"/>
  <ellipse cx="${w / 2}" cy="0" rx="${w / 2 - 12}" ry="13" fill="#e7eeff"/>
  ${text(14, 49, label, 12, '#fff')}
  </g>`
const robot = (x, y, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})">
  <path d="M0 -24v-14" stroke="${C.purple}" stroke-width="2"/><circle cy="-41" r="4" fill="${C.purple}"/>
  <path d="M-36 -23l13 -9h60v51l-13 9Z" fill="#e6ddf9" stroke="${C.purple}"/>
  <rect x="-36" y="-23" width="60" height="51" rx="9" fill="#fff" stroke="${C.purple}" stroke-width="1.5"/>
  <rect x="-24" y="-10" width="36" height="21" rx="6" fill="${C.purple}"/>
  <circle cx="-14" cy="0" r="2.5" fill="#fff"/><circle cx="2" cy="0" r="2.5" fill="#fff"/>
  ${path('M-15 19H2', C.purple)}
  </g>`
const shield = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M0 -65L55 -41V8Q53 49 0 78Q-53 49 -55 8V-41Z" fill="#f5300314" stroke="${C.red}" stroke-width="1.5"/>
  <path d="M0 -49L41 -31V8Q39 37 0 60Q-39 37 -41 8V-31Z" fill="#fff" stroke="${C.red}"/>
  ${path('M-20 3L-5 18L23 -14', C.red, 4)}
  </g>`

const scenes = {
  tenancy() {
    const tenant = (x, y, name, color) => `<g transform="translate(${x} ${y})">
      <path d="M0 24L44 0L93 25L49 51Z" fill="#fff" stroke="${color}"/>
      <path d="M0 24v77l49 27V51Z" fill="${color}" fill-opacity=".1" stroke="${color}"/>
      <path d="M49 51l44 -26v77l-44 26Z" fill="${color}" fill-opacity=".22" stroke="${color}"/>
      <path d="M15 51v18l18 10V61ZM15 80v18l18 10V90Z" fill="#fff" stroke="${color}"/>
      <path d="M62 61v18l17 -10V51ZM62 90v18l17 -10V80Z" fill="#fff" stroke="${color}"/>
      ${text(1, 154, name, 13, color)}
      </g>`
    return base(20, 333, 295, 124) +
      path('M88 248V270L224 345M234 193V345M381 234V275L260 345', C.blue) +
      tenant(35, 86, 'Tenant A', C.red) + tenant(188, 31, 'Tenant B', C.purple) + tenant(334, 72, 'Tenant C', C.blue) +
      `<path d="M138 237L275 159M285 245L423 166" stroke="#bdc2ce" stroke-dasharray="4 6"/>` +
      panel(132, 275, 206, 59, text(37, 20, 'TENANT SCOPE', 10, '#fff') + text(18, 51, 'tenant_id = current tenant', 12, C.ink), C.ink) +
      database(175, 365, 145, 'One database') + caption(28, 479, '01', 'ISOLATED TENANTS · SHARED STORAGE')
  },

  guard() {
    return base(24, 338, 295, 133) +
      `<path d="M80 206C48 85 352 55 405 169C468 302 160 426 83 308" fill="none" stroke="#e5e0ed" stroke-width="27"/>
       <path d="M80 206C48 85 352 55 405 169" fill="none" stroke="${C.purple}" stroke-width="3" stroke-dasharray="7 7"/>
       <path d="M405 169C468 302 160 426 83 308" fill="none" stroke="${C.red}" stroke-width="3"/>
       ${arrow(385, 145, C.purple)}${dot(292, 338)}${dot(128, 337)}` +
      robot(139, 126, 1.3) + text(100, 188, 'Agent run', 14, C.purple) +
      shield(258, 248, 1.17) +
      `<g transform="translate(372 216) skewY(-14)">
        <path d="M-12 0h24v95h-24Z" fill="#e0e3ea" stroke="#9098a8"/>
        <rect x="-45" y="-9" width="90" height="48" rx="4" fill="${C.red}" stroke="#c52a0a"/>
        ${text(-28, 21, 'STOP', 20, '#fff', 700)}
        <path d="M-25 95h50l13 8h-76Z" fill="#b9bfcc"/>
       </g>` +
      text(170, 377, 'Repeated tool call', 15) +
      text(170, 401, 'halted before execution', 12, C.muted, 500) +
      caption(28, 479, '02', 'LOOP DETECTED · RUN INTERRUPTED')
  },

  controls() {
    return base(20, 346, 294, 134) +
      panel(57, 102, 330, 280,
        text(17, 20, 'AGENT GUARD / CONTROLS', 11, '#fff') +
        text(24, 65, 'Tenant budget', 18) + text(24, 88, 'Enforce a spending ceiling', 12, C.muted, 500) +
        `<rect x="24" y="106" width="279" height="8" rx="4" fill="#e8eaf0"/>
         <rect x="24" y="106" width="190" height="8" rx="4" fill="${C.red}"/>
         <circle cx="214" cy="110" r="9" fill="#fff" stroke="${C.red}" stroke-width="2"/>` +
        path('M24 142H304', '#e0e3e9', 1) +
        text(24, 174, 'Loop detection', 17) +
        `<rect x="246" y="155" width="54" height="26" rx="13" fill="${C.purple}"/><circle cx="287" cy="168" r="9" fill="#fff"/>` +
        text(24, 198, 'Stop repeated tool calls', 12, C.muted, 500) +
        path('M24 216H304', '#e0e3e9', 1) +
        text(24, 246, 'Observe → enforce', 14, C.ink) + check(277, 242), C.ink) +
      `<g transform="translate(328 377)">
        <ellipse cy="27" rx="66" ry="29" fill="#dfe2e9" stroke="#9ba3b2"/>
        <path d="M-49 -3V15C-49 48 49 48 49 15V-3Z" fill="#c72a0b" stroke="#a9260a"/>
        <ellipse rx="49" ry="24" fill="${C.red}" stroke="#bb2b10"/>
        ${text(-25, 6, 'HALT', 17, '#fff', 700)}
       </g>` + text(77, 413, 'Kill switch', 17) + path('M170 407H253', C.red) +
      caption(28, 479, '03', 'CONFIGURE · OBSERVE · ENFORCE')
  },

  review() {
    const diff = (y, sign, color, widths) => `<rect x="17" y="${y - 15}" width="236" height="29" rx="3" fill="${color}" fill-opacity=".07"/>` + text(25, y + 4, sign, 16, color) + widths.map((w, i) => `<rect x="${47 + i * 10}" y="${y - 4 + i * 5}" width="${w}" height="3" rx="1.5" fill="${color}" opacity="${i ? .25 : .6}"/>`).join('')
    return base(20, 341, 303, 121) +
      panel(38, 114, 274, 299,
        text(37, 20, 'REVIEW / PULL REQUEST', 11, '#fff') +
        text(20, 62, 'OrdersController.php', 15) +
        diff(93, '−', C.red, [147, 102]) + diff(127, '+', C.green, [169, 121]) + diff(161, '+', C.green, [130, 92]) +
        path('M21 191H252', '#e1e3e9', 1) +
        [0, 1, 2].map(i => `<rect x="23" y="${211 + i * 18}" width="${[194, 153, 176][i]}" height="5" rx="2" fill="#c6cbd5"/>`).join('') +
        text(21, 282, 'Review the failure paths.', 12, C.muted, 500), C.ink) +
      panel(297, 135, 139, 70, text(14, 20, '01 / ACCESS', 10, '#fff') + check(14, 51) + text(42, 55, 'Tenant scope', 11), C.purple) +
      panel(321, 242, 124, 70, text(14, 20, '02 / DATA', 10, '#fff') + check(14, 51) + text(42, 55, 'Validation', 11), C.blue) +
      panel(299, 350, 140, 70, text(14, 20, '03 / FAILURES', 10, '#fff') + check(14, 51) + text(42, 55, 'Queue tests', 11), C.green) +
      caption(28, 479, '04', 'SMALL DIFF · HIGH-RISK CHECKPOINTS')
  },

  workflow() {
    return base(12, 340, 300, 140) +
      path('M137 177V217H311V242', C.red, 2.5) +
      path('M313 307V340H128V367', C.blue, 2.5) +
      path('M370 258H426V94H351', C.purple, 2) +
      panel(37, 83, 188, 113, text(18, 20, '01 / ORCHESTRATE', 10, '#fff') + text(20, 67, 'Laravel', 26, C.red, 500) + text(20, 94, 'Runs · tools · audit trail', 11, C.muted, 500)) +
      panel(250, 222, 172, 107, text(15, 20, '02 / EXECUTE', 10, '#fff') + text(16, 60, 'Python', 25, C.purple, 500) + text(16, 85, 'Controlled agent worker', 10, C.muted, 500), C.purple) +
      robot(331, 140, .85) +
      database(47, 361, 157, 'Redis · durable queue') +
      panel(263, 388, 155, 59, text(13, 20, '03 / VERIFY', 10, '#fff') + check(13, 46) + text(40, 49, 'Logs + evaluation', 10), C.ink) +
      dot(137, 217) + dot(313, 340, C.blue) +
      caption(28, 479, '05', 'ORCHESTRATOR · WORKER · DURABLE QUEUE')
  },

  streaming() {
    return base(18, 341, 301, 125) +
      path('M137 234H211V111H277', C.red, 2.5) +
      path('M211 234V342H275', C.blue, 2.5) + dot(211, 234) +
      arrow(273, 111) + arrow(271, 342, C.blue) +
      panel(20, 191, 148, 109, text(13, 20, 'REQUEST', 10, '#fff') + text(17, 64, 'Laravel', 25, C.red, 500) + text(17, 90, 'Dispatch, then return.', 10, C.muted, 500)) +
      panel(280, 55, 161, 160, text(12, 20, 'LIVE RESPONSE', 10, '#fff') +
        `<rect x="14" y="45" width="132" height="92" rx="5" fill="#f5f2fc" stroke="#ded7ed"/>` +
        [82, 107, 63].map((w, i) => `<rect x="25" y="${64 + i * 18}" width="${w}" height="5" rx="2.5" fill="${C.purple}" opacity="${.75 - i * .2}"/>`).join('') +
        `<rect x="92" y="96" width="3" height="13" fill="${C.purple}"/>` + text(15, 152, 'Stream token by token', 10, C.muted, 500), C.purple) +
      text(225, 250, 'or', 13, C.muted, 500) +
      [2, 1, 0].map(i => `<g transform="translate(${279 + i * 17} ${303 - i * 15})"><rect width="105" height="69" rx="4" fill="${i ? '#e8efff' : '#fff'}" stroke="${C.blue}"/>${i ? '' : text(15, 29, 'Queued job', 12, C.blue) + path('M16 44H84M16 53H62', '#98b1ed', 3)}</g>`).join('') +
      path('M331 374V410H389', C.blue) +
      panel(335, 411, 110, 49, text(13, 20, 'WORKER', 10, '#fff') + text(13, 40, 'Retry safely', 10), C.blue) +
      caption(28, 479, '06', 'LIVE STREAM · BACKGROUND WORK')
  },
}

export const LARAVEL_SCENES = Object.freeze(Object.keys(scenes))
export function laravelScene(name = 'workflow') {
  const draw = scenes[name] ?? scenes.workflow
  return `<g data-scene="${escape(LARAVEL_SCENES.includes(name) ? name : 'workflow')}" transform="translate(706 50)">
    <defs>
      <linearGradient id="scene-paper" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f8f9fc"/></linearGradient>
      <linearGradient id="scene-db"><stop stop-color="#376dde"/><stop offset=".5" stop-color="#5685e9"/><stop offset="1" stop-color="#2855ba"/></linearGradient>
    </defs>
    ${draw()}
  </g>`
}
