/** Founder editorial covers. Original SVG art, inspired by the user's reference
 * board's typographic scale and varied compositions. No copied brands/assets.
 * See docs/FOUNDER_COVERS.md for content provenance and maintenance. */
const INK = '#17201d'
const PAPER = '#f7f6f0'
const ORANGE = '#f2693b'
const BLUE = '#2449d8'
const GREEN = '#145b45'
const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const FOUNDER_BRIEFS = Object.freeze({
  pricing: { slug: 'school-software-pricing-per-student-or-per-branch', lines: ['Per student?', 'Per branch?'], size: 88, y: 236, sub: 'School software pricing in Pakistan', alt: 'A balance compares student counters with a school building.' },
  boundaries: { slug: 'projects-i-turned-down-and-what-each-one-taught-me', lines: ['Know when', 'to say no.'], size: 100, y: 242, sub: 'Scope, deadlines and workable terms', alt: 'A folded project brief stops at a red boundary. Fictional scenarios.' },
  simplicity: { slug: 'simple-wins-designing-for-the-least-technical-user-in-the-room', lines: ['Make the next', 'click obvious.'], size: 88, y: 236, sub: 'Design for the person doing the work', alt: 'One clear print action stands out among quiet interface outlines.' },
  calls: { slug: 'distribution-beats-features-notes-from-cold-calling-schools', lines: ['The next lesson', 'is a phone call.'], size: 86, y: 244, sub: 'Notes from cold-calling schools for Oxygen LMS', alt: 'An oversized telephone handset and coiled cord cross an orange field.' },
  twenty: { slug: 'code-is-not-a-business-what-20-paying-customers-taught-me', lines: ['Paying shops.', 'A missed requirement.'], size: 51, x: 646, y: 272, sub: 'Validate the problem before the first migration', alt: 'Oversized ~20 type meets an interrupted connection, recalling stalled POS usage.' },
  community: { slug: 'communities-as-research-trust-and-distribution-channels', lines: ['Earn your place in', 'the conversation.'], size: 77, y: 216, sub: 'Contribute useful work before you ask', alt: 'Original line-drawn conversation circles connect around a shared table.' },
  content: { slug: 'using-content-as-a-founder-led-distribution-channel', lines: ['Start with a', 'customer', 'question.'], size: 83, y: 208, sub: 'Turn customer conversations into useful content', alt: 'A question on a blue note becomes a clearly structured article sheet.' },
  scope: { slug: 'how-i-scope-an-mvp-in-one-call-my-question-list', lines: ['One user.', 'One workflow.'], size: 100, y: 230, sub: 'A first-call outline, not a fixed-price promise', alt: 'One continuous path joins a user, a task and a completed outcome.' },
  offline: { slug: 'the-inclinepos-failure-what-ignoring-offline-requirements-taught-me', lines: ['The internet stops.', 'The shop can’t.'], size: 86, y: 418, sub: 'InclinePOS and the offline requirement I missed', alt: 'A bright receipt continues below a visibly broken network connection.' },
  outbound: { slug: 'outbound-outreach-for-technical-founders-who-hate-cold-selling', lines: ['50 accounts.', 'A focused test.'], size: 87, y: 235, sub: 'A proposed outreach test, not a conversion result', alt: 'Fifty account tiles are grouped into 10 high-fit, 20 probable and 20 experimental.' },
  sales: { slug: 'founder-led-sales-before-you-are-ready-to-hire-salespeople', lines: ['Understand sales', 'before you hire.'], size: 81, y: 224, sub: 'Learn how a conversation becomes a commitment', alt: 'Three stepped blocks trace discovery, a focused demo and a paid pilot.' },
  discovery: { slug: 'customer-discovery-that-produces-evidence-not-compliments', lines: ['Ask what happened', 'last time.'], size: 91, y: 242, sub: 'Customer discovery grounded in recent behaviour', alt: 'A winding timeline leads back to an actual event, rather than a prediction.' },
  profile: { slug: 'how-to-build-an-ideal-customer-profile-before-you-have-customers', lines: ['A customer profile', 'is a hypothesis.'], size: 74, y: 240, sub: 'Choose accounts. Gather evidence. Revise the profile.', alt: 'A movable selection frame narrows a varied field of account shapes.' },
  beachhead: { slug: 'how-to-choose-a-beachhead-market-for-your-product', lines: ['Start with', 'one market.'], size: 106, y: 228, sub: 'Find a commercially meaningful place to begin', alt: 'Closely spaced contour lines converge on one small highlighted market.' },
  learning: { slug: 'distribution-before-product-market-fit-is-a-learning-system', lines: ['Every conversation', 'should teach you.'], size: 72, y: 232, sub: 'Early distribution is a market-learning process', alt: 'A circular feedback path links a question, evidence and a revised hypothesis.' },
  avoidance: { slug: 'why-technical-founders-struggle-with-distribution', lines: ['Another feature.', 'Or a customer call?'], size: 88, y: 223, sub: 'The market questions your code cannot answer', alt: 'A split composition puts a code bracket beside an open conversation.' },
  vouchers: { slug: 'fee-vouchers-not-dashboards-what-schools-pay-for', lines: ['Print the', 'fee voucher.'], size: 105, y: 239, sub: 'What schools asked for first', alt: 'An original triplicate fee-voucher illustration shows bank, school and parent copies.' },
})
export const FOUNDER_SCENES = Object.freeze(Object.keys(FOUNDER_BRIEFS))
export const FOUNDER_PALETTES = Object.freeze({
  pricing: [INK, PAPER], boundaries: [INK, '#f4e7e2'], simplicity: [INK, PAPER], calls: ['#21170f', ORANGE],
  twenty: [PAPER, '#101a25'], community: [INK, '#eef2e5'], content: [PAPER, BLUE], scope: ['#d8f7cb', '#142c25'],
  offline: [PAPER, '#081523'], outbound: [INK, PAPER], sales: [INK, '#f5ecd9'], discovery: [INK, '#f6e44c'],
  profile: [INK, '#eaf0fc'], beachhead: [PAPER, '#0b0b0b'], learning: [INK, '#f6e9e0'], avoidance: [INK, PAPER], vouchers: [INK, '#edf1e7'],
})
const T = (x, y, text, size = 24, fill = INK, weight = 500, ls = 0) => `<text x="${x}" y="${y}" font-family="Inter" font-weight="${weight}" font-size="${size}" letter-spacing="${ls}">${xml(text)}</text>`.replace('font-family=', `fill="${fill}" font-family=`)
const R = (x,y,w,h,fill,rx=0,stroke='none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
const P = (d, stroke=INK, sw=3, fill='none', extra='') => `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const C = (x,y,r,fill,stroke='none',sw=2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const person = (x,y,s=1,color=INK) => `<g transform="translate(${x} ${y}) scale(${s})">${C(0,-20,12,'none',color)}${P('M-22 30v-12a22 22 0 0 1 44 0v12m-33 0V15m22 15V15',color,3)}</g>`
const article = (x,y,w,h,color=PAPER) => R(x,y,w,h,color,6) + [0,1,2,3].map(i=>R(x+24,y+60+i*25,w-48-(i%2*35),6,'#c4cec6',3)).join('')
const ARTS = {
  pricing: () => `<g data-art="pricing-balance">${P('M680 345h422M891 210v260m-86 0h172', INK,5)}${C(891,244,8,ORANGE)}${P('M748 270l-45 83h90Zm287 0-55 83h110Z',INK,3,'#e4e9dd')}${person(748,297,.75)}${P('M1010 325v-39l26-18 26 18v39m-35 0v-18h18v18',INK,3)}${T(680,410,'Per student',23)}${T(975,410,'Per branch',23)}${T(764,512,'Count setup and support, too.',20,'#46534b')}</g>`,
  boundaries: () => `<g data-art="decline-brief" transform="rotate(9 914 335)">${R(772,151,288,358,'#d4bab1',8)}${article(754,135,288,358)}${T(780,177,'Project brief',23)}${P('M780 340h230m-230 34h150','#b69f94',3)}${P('M731 425h350','#b1392c',14)}${T(780,470,'Fictional project scenarios',17,'#6a4c42')}</g>`,
  simplicity: () => `<g data-art="single-print-action">${R(688,156,450,336,'#e3e7e0',20)}${R(704,171,418,305,'#fff',14)}${[0,1,2].map(i=>R(730+i*123,198,101,62,'#edf0e9',6)).join('')}${R(731,284,360,22,'#edf0e9',5)}${R(731,324,280,16,'#edf0e9',5)}${R(733,381,356,70,GREEN,10)}${P('M762 399h27v26h-27Zm-5 10h37v12m-29 6v8h22v-8','#fff',2)}${T(813,426,'Print fee voucher',24,'#fff',600)}${P('M1050 438l16 57 9-20 22-9Z','#fff',3,INK)}</g>`,
  calls: () => `<g data-art="telephone-cord">${P('M1000 148c-94-7-171 70-179 165l57 35 45-63-34-31c15-26 34-45 61-60l30 35 64-45Z',INK,4,PAPER)}${P('M870 348c-43 35 35 70 0 94s-72-8-52-26 64 20 34 47-68-7-45-28 58 25 25 49-57-1-44-19 43 13 14 40-96 27-136 4',INK,5)}${C(1004,168,8,ORANGE)}</g>`,
  twenty: () => `<g data-art="twenty-shops">${T(51,436,'~20',259,'#f4f6ec',900,-19)}${P('M75 489h345m26 0h42m25 0h65','#6da8d8',3)}${P('M424 472l-8 17 21 0-8 18','#f2693b',4)}${T(67,531,'InclinePOS / usage stalled',21,'#c2d0dc')}</g>`,
  community: () => `<g data-art="shared-table">${P('M590 384c65-95 346-90 418 0s-59 156-199 153-279-58-219-153Z',INK,3,'#dde8ce')}${[ [600,380,-15],[763,350,0],[961,385,15],[709,500,-8],[926,510,12] ].map(([x,y,r])=>`<g transform="rotate(${r} ${x} ${y})">${C(x,y-37,19,PAPER,INK)}${P(`M${x-30} ${y+27}v-17q30-29 60 0v17`,INK,3,PAPER)}</g>`).join('')}${P('M750 403q15-28 41 0t45 0m-25 40q13-22 35-2',GREEN,4)}${C(870,382,8,ORANGE)}${C(732,453,8,BLUE)}</g>`,
  content: () => `<g data-art="question-to-article">${P('M773 265C946 194 946 415 1066 353','#a5bafa',3)}<g transform="rotate(-13 789 276)">${R(682,154,224,250,'#d2f472',8)}${T(738,324,'?',150,INK,800,-6)}</g><g transform="rotate(8 1000 360)">${article(889,263,222,250)}${T(911,306,'Customer question',17,INK,600)}${R(912,442,117,5,ORANGE,2)}</g></g>`,
  scope: () => `<g data-art="one-complete-path">${P('M742 232h274q60 0 60 60v90q0 60-60 60H806q-63 0-63-58v-31','#789f83',3)}${C(742,231,38,'#d8f7cb')}${person(742,238,.75)}${R(859,196,110,70,'#356651',12)}${T(878,240,'Task',25,'#fff',600)}${C(1076,351,35,'#d8f7cb')}${P('M1063 352l9 10 18-23',GREEN,5)}${P('M733 358l10-12 10 12','#d8f7cb',4)}${T(842,498,'One complete outcome',23,'#d8f7cb')}</g>`,
  offline: () => `<g data-art="offline-receipt">${P('M665 178h110m43 0h61','#47718f',5)}${P('M782 158l-10 20h30l-10 20',ORANGE,4)}${P('M900 96h189v210l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8-12-8-9 8Z','none',0,'#e6f3e9')}${T(923,135,'Local sale',22,INK,600)}${[0,1,2].map(i=>P(`M922 ${163+i*27}h143`,'#91a99b',3)).join('')}${P('M922 259h143',INK,3)}${T(54,167,'Offline is a requirement.',24,'#b9d2e7')}</g>`,
  outbound: () => `<g data-art="fifty-account-test">${Array.from({length:50},(_,i)=>{const x=716+i%10*40,y=162+Math.floor(i/10)*55;return R(x,y,29,40,i<10?GREEN:i<30?'#7ba997':'#e1b059',5) + C(x+14.5,y+12,4,i<10?'#e7f1e8':'#17201d')+P(`M${x+8} ${y+27}q7-10 14 0`,i<10?'#e7f1e8':INK,1.5)}).join('')}${T(716,471,'10 high-fit',20,GREEN,600)}${T(716,505,'20 probable / 20 experimental',20)}${T(716,542,'Account selection, not campaign results',16,'#48584e')}</g>`,
  sales: () => `<g data-art="commercial-commitment">${P('M670 505h478','#cbbd9e',2)}${R(692,396,136,109,'#cfdbc7')}${R(839,306,136,199,'#a1be9d')}${R(986,212,136,293,GREEN)}${T(709,435,'Discovery',19)}${T(866,349,'Demo',22)}${T(1006,256,'Paid pilot',20,'#fff',600)}${P('M737 359l143-85 137-94',INK,3)}${P('M998 180h19v21',INK,3)}${T(692,546,'Customer actions show commitment.',19,'#4b5949')}</g>`,
  discovery: () => `<g data-art="recent-behaviour-timeline">${P('M74 473h750q80 0 80-79v-41',INK,4)}${P('M886 372l18-20 18 20',INK,4)}${[134,346,559,771].map((x,i)=>C(x,473,i===0?16:8,i===0?INK:'#f6e44c',INK,3)).join('')}${T(73,536,'A recent event',22)}${T(561,536,'The actual workaround',22)}${T(914,369,'What did you do?',22,INK,600)}${P('M1026 193q-55-44-70-3 2 39 53 33l-16 35q76-26 70-61-3-20-37-4Z',INK,3,PAPER)}</g>`,
  profile: () => `<g data-art="account-selection">${Array.from({length:12},(_,i)=>{const x=744+i%4*96,y=176+Math.floor(i/4)*104;return i%3===0?R(x-22,y-22,44,44,i===5?GREEN:'#b5c4e5',7):C(x,y,23,i===5?GREEN:i%2?'#b5c4e5':'#dae2f4')}).join('')}${P('M794 236v-20h143v20m0 91v20H794v-20',BLUE,5)}${C(840,280,24,GREEN)}${T(728,502,'A testable starting point',23,BLUE,600)}${P('M727 519h331',BLUE,2)}</g>`,
  beachhead: () => `<g data-art="focused-market-contours">${Array.from({length:13},(_,i)=>{const y=133+i*29,b=22+i*5;return P(`M690 ${y}h85c50 0 58-${b} 96-${b}h${18+i*8}c50 0 29 ${b} 91 ${b}h125`,i===6?'#e5f18a':`rgb(${65+i*9},${65+i*9},${65+i*9})`,i===6?4:2)}).join('')}${C(926,268,10,'#e5f18a')}${T(744,559,'Concentrate before expanding.',20,'#c5c5c5')}</g>`,
  learning: () => `<g data-art="market-learning-loop">${P('M1021 191c127 68 128 244-22 305M824 495C661 445 665 241 809 185',INK,3)}${P('M797 170l18 15-24 10m220 284-19 19 26 2',INK,3)}${C(918,179,54,ORANGE)}${T(899,202,'?',63,INK,700)}${R(1036,305,88,93,'#c8d7c2',8)}${[0,1,2].map(i=>P(`M1055 ${330+i*19}h48`,GREEN,3)).join('')}${R(834,453,152,70,INK,10)}${T(852,495,'Revise',27,PAPER,600)}${C(732,344,12,BLUE)}</g>`,
  avoidance: () => `<g data-art="code-or-conversation">${R(64,373,506,157,'#e7ece4',18)}${R(590,373,546,157,BLUE,18)}${T(101,479,'</>',83,GREEN,600,-6)}${P('M867 408h142v70H944l-31 24v-24h-46Z','#fff',3)}${[0,1,2].map(i=>C(905+i*26,443,5,'#fff')).join('')}${P('M319 409v84','#c2cdbd',2)}${T(349,462,'Build',30)}${T(632,462,'Talk',30,'#fff',600)}</g>`,
  vouchers: () => `<g data-art="triplicate-voucher" transform="rotate(-8 921 325)">${R(738,159,365,345,'#ced7c5',6)}${R(717,143,365,345,'#e5e9df',6)}${R(696,127,365,345,'#fff',6)}${T(719,165,'Fee voucher',27,INK,700)}${P('M719 184h316','#b5c5b3',2)}${['Bank','School','Parent'].map((s,i)=>T(721+i*108,212,s,16,GREEN,600)).join('')}${[0,1,2].map(i=>{const x=719+i*108;return [0,1,2,3,4].map(j=>P(`M${x} ${242+j*27}h83`,'#b5c5b3',2)).join('')}).join('')}${P('M816 197v234m108-234v234','#9eaf9c',1,'none','stroke-dasharray="4 6"')}${R(720,405,313,30,GREEN,4)}${T(733,427,'Bank / school / parent copies',17,'#fff')}</g>`,
}
export function founderSvg(c, p = {}) {
  const b = FOUNDER_BRIEFS[c.scene]
  if (!b) throw new Error(`Unknown founder cover scene: ${c.scene}`)
  if (!Array.isArray(c.hookLines) || c.hookLines.length !== b.lines.length || c.hookLines.some(l=>typeof l!=='string'||!l.trim())) throw new Error('Founder cover requires non-empty headline lines matching its composition')
  const [ink,bg] = FOUNDER_PALETTES[c.scene]
  const x=b.x??64, y=b.y, size=b.size
  const subY = c.scene==='offline'?566:c.scene==='twenty'?382:c.scene==='community'?349:c.scene==='discovery'?370:c.scene==='avoidance'?354:Math.max(424,y+(c.hookLines.length-1)*size*1.04+76)
  // No opaque footer: keep the subject expansive, and share the brand in a quiet safe margin.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" data-founder-scene="${c.scene}">
    ${R(0,0,1200,630,bg)}
    ${T(64,72,'Gul’s Notebook',26,ink,700,-.8)}${T(1136,71,'Founder',20,ink,500).replace('letter-spacing="0"','text-anchor="end" letter-spacing="0"')}
    ${ARTS[c.scene]()}
    ${c.hookLines.map((l,i)=>T(x,y+i*size*1.04,l,size,ink,700,-3.8)).join('')}
    ${T(x,subY,b.sub,c.scene==='twenty'?19:22,ink,500,-.4)}
    ${T(64,597,'Muhammad Gulzaib',17,ink)}${T(1136,597,'gulzaib.vercel.app',17,ink).replace('letter-spacing="0"','text-anchor="end" letter-spacing="0"')}
  </svg>`
}
