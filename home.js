// The home page: one working copy of the Synapse window, moved by a "camera" while you scroll.
const $ = (id) => document.getElementById(id);
const all = (s, e = document) => [...e.querySelectorAll(s)];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const icon = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', `images/icons.svg#${name}`); s.append(u); return s; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const still = document.documentElement.classList.contains('still');

// To add an interface: { name, about, state, link, image }
const INTERFACES = [
  { name: 'Synapse', about: 'The editor, SynapseAI and an in-game menu.', state: 'Out now', link: 'getting-started.html', image: 'media/window.webp' },
  { name: 'Next interface', about: 'Follow along on Discord to see it first.', state: 'Coming soon', link: 'https://discord.gg/ecuZyF854x' },
];

// ---- The logo video as 60 pictures in one file (10 in a row), so scrolling can play it backwards ----
const LAST = 59, reel = new Image(), logos = [$('logo'), $('logo2')], want = [LAST, 0];
let built = still ? LAST : 0;   // how far it has put itself together since the page opened
function paint(c, f) {
  if (!reel.complete || !reel.naturalWidth || c.dataset.frame === String(f)) return;
  c.dataset.frame = f;
  const g = c.getContext('2d'); g.clearRect(0, 0, 400, 400); g.drawImage(reel, f % 10 * 400, Math.floor(f / 10) * 400, 400, 400, 0, 0, 400, 400);
}
function logo(n, frame) { want[n] = frame; paint(logos[n], Math.round(n ? frame : Math.min(frame, built))); }
// "Coming soon": builds itself, waits, comes apart, and again, for as long as it's on the screen
function loop(c) {
  let on = false, start = 0;
  const step = (now) => { if (!on) return; const s = (now - start) / 1000 % 6.5; paint(c, still ? LAST : Math.round(clamp(Math.min(s / 2, (6 - s) / 2)) * LAST)); requestAnimationFrame(step); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; start = performance.now(); requestAnimationFrame(step); } else if (!e.isIntersecting) on = false; }).observe(c);
}
reel.onload = () => { const start = performance.now(); const step = (now) => { if (!still) built = clamp((now - start) / 2000) * LAST; logo(0, want[0]); logo(1, want[1]); if (built < LAST) requestAnimationFrame(step); }; requestAnimationFrame(step); };
reel.src = 'media/logo.webp';

// ---- Real pictures of Synapse, with places to click ----
const THEMES = ['Kyoto', 'Cool Kid', 'Elysian Fields', 'Freeman', 'Hollywood Dark', 'Hollywood Light', 'Hollywood Novo', 'Neon', 'Seven', 'Unikoi'];
const NAV = [['Editor', 508, 16, 26, 28, 'window'], ['Settings', 536, 16, 26, 28, 'settings'], ['Themes', 564, 16, 26, 28, 'themes']];
//            what you can click on each picture: name, middle x, middle y, width, height, picture it opens
const SPOTS = {
  window: [...NAV, ['Chat with SynapseAI', 145, 57, 272, 32, 'chat'], ['SynapseAI options', 18, 617, 32, 36, 'provider']],
  settings: NAV, themes: NAV,
  chat: [...NAV, ['Return to menu', 150, 48, 290, 30, 'window'], ['SynapseAI options', 18, 617, 32, 36, 'provider']],
  provider: [...NAV, ['Close options', 18, 617, 32, 36, 'window'], ['Chat with SynapseAI', 145, 57, 272, 32, 'chat']],
};
function show(name) {
  const picture = `media/${name}.webp`;
  if (!$('screen').src.endsWith(picture)) $('screen').src = picture;
  $('spots').replaceChildren(...(SPOTS[name] ?? SPOTS.window).map(([title, x, y, w, h, to]) => { const b = make('button'); b.title = title; b.setAttribute('aria-label', title); b.style.cssText = `left:${(x - w / 2) / 11}%;top:${(y - h / 2) / 6.4}%;width:${w / 11}%;height:${h / 6.4}%`; b.onclick = () => show(to); return b; }));
  const theme = SPOTS[name] ? 'kyoto' : name;
  all('#themes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.theme === theme));
}
$('themes').append(...THEMES.map((n) => { const b = make('button', 'button', n); b.dataset.theme = n.toLowerCase().replace(/ /g, '-'); b.onclick = () => show(b.dataset.theme === 'kyoto' ? 'window' : b.dataset.theme); b.onpointerenter = () => { new Image().src = `media/${b.dataset.theme}.webp`; }; return b; }));
show('window');
const clips = all('video[data-clip]');
function play(name) {
  for (const v of clips) {
    const on = v.dataset.clip === name;
    if (on === v.classList.contains('on')) continue;
    v.classList.toggle('on', on);
    if (on) { v.currentTime = 0; v.play().catch(() => { /* the picture stays */ }); } else v.pause();
  }
}

// ---- The camera ----
const W = 1100, H = 640;
//        look at x, y, w, h of the window
const heroEnd = () => { const e = [...$('hero').children].filter((c) => c.offsetHeight).at(-1); return e.offsetTop + e.offsetHeight; };   // on phones the picture starts below the last button
const SHOTS = { full: [0, 0, W, H], editor: phone => phone ? [300, 0, 600, 420] : [0, 0, 830, 560], marks: [330, 30, 770, 400], ai: [0, 0, 440, 640] };
const small_ = () => innerWidth < 860;
function shot(name, where) {
  const vw = document.documentElement.clientWidth, vh = $('stage').firstElementChild.clientHeight, phone = small_();
  let [x, y, w, h] = typeof SHOTS[name] === 'function' ? SHOTS[name](phone) : SHOTS[name];
  if (phone && where === 'play') [x, y, w, h] = [0, 0, W, H];
  const room = where === 'side' ? (phone ? [16, vh * .4, vw - 32, vh * .54] : [vw * .42, vh * .14, vw * .54, vh * .76])
    : where === 'left' ? (phone ? [16, vh * .4, vw - 32, vh * .54] : [vw * .04, vh * .16, vw * .52, vh * .72])
    : where === 'low' ? [vw * .08, phone ? Math.max(vh * .7, heroEnd() + 24) : vh * .63, vw * .84, vh * .9] : phone ? [10, vh * .3, vw - 20, vh * .5] : [vw * .06, vh * .28, vw * .88, vh * .68];
  let s = Math.min(room[2] / w, room[3] / h);
  if (where !== 'side' && where !== 'left') s = Math.min(s, 1.25);
  return { s, x: room[0] + (room[2] - w * s) / 2 - x * s, y: room[1] + (where === 'low' ? 0 : (room[3] - h * s) / 2) - y * s };
}
//             scroll position (in screens), what to show, tilt
const PATH = [[0, 'full', 'low', 34], [.9, 'full', 'play', 0], [1.15, 'full', 'play', 0], [1.7, 'editor', 'side', 0], [2.6, 'editor', 'side', 0], [3.1, 'marks', 'left', 0], [4, 'marks', 'left', 0], [4.5, 'ai', 'side', 0], [5.4, 'ai', 'side', 0], [6, 'full', 'play', 0]];
const END = 6.35, TEXT = [[1.45, 2.85], [2.85, 4.25], [4.25, 5.7]];
function film(p) {
  if (still) {   // no camera: everything is below each other
    const w = W, s = Math.min(1, (document.documentElement.clientWidth - 32) / w);
    Object.assign($('window').style, { width: `${w}px`, transform: `scale(${s})`, marginLeft: `${(document.documentElement.clientWidth - w * s) / 2}px`, marginBottom: `${-(1 - s) * H + 60}px` });
    logo(0, LAST);
    return;
  }
  let i = PATH.findIndex(([at]) => at > p); if (i < 0) i = PATH.length - 1; i = Math.max(1, i);
  const a = PATH[i - 1], b = PATH[i], t = ease(clamp((p - a[0]) / (b[0] - a[0]))), from = shot(a[1], a[2]), to = shot(b[1], b[2]);
  $('window').style.transform = `translate(${mix(from.x, to.x, t)}px,${mix(from.y, to.y, t)}px) scale(${Math.exp(mix(Math.log(from.s), Math.log(to.s), t))}) translate(${W / 2}px) perspective(1800px) rotateX(${mix(a[3], b[3], t)}deg) translate(${-W / 2}px)`;
  const out = clamp(p / .75);
  logo(0, (1 - clamp((p - .04) / .6)) * LAST);
  all('.hero h1, .hero .buttons, .hero .motion').forEach((e) => { e.style.opacity = 1 - clamp((p - .08) / .27); });
  $('hero').style.transform = `translateY(${-out * 60}px)`;
  $('hero').inert = p > .4;
  all('.step').forEach((e, n) => { const [s, f] = TEXT[n], o = clamp((p - s) / .25) * clamp((f - p) / .25); e.style.opacity = o; e.style.transform = `translateY(${(1 - clamp((p - s) / .25)) * 40 - (1 - clamp((f - p) / .25)) * 40}px)`; e.inert = o < .5; });
  const playing = p > 5.8;
  $('playhead').style.opacity = clamp((p - 5.75) / .25);
  $('playhead').inert = $('spots').inert = !playing;
  if (!playing) show('window');
  play(TEXT.map(([s, f], n) => p > s - .1 && p < f && ['editor', 'bookmark', 'ai'][n]).find(Boolean));
}

// ---- The in-game menu: real pictures too. Name, left and width of each tab ----
const TABS = [['Options', 26, 62], ['Synapse X', 91, 88], ['Console', 185, 82], ['Explorer', 272, 84], ['Scripts', 360, 76]];
const menu = (name) => { $('menupic').src = `media/menu-${name.toLowerCase().replace(' ', '-')}.webp`; $('menupic').alt = `The in-game menu, ${name} tab`; all('#menutabs button').forEach((b) => b.setAttribute('aria-pressed', b.title === name)); };
$('menutabs').append(...TABS.map(([name, x, w]) => { const b = make('button'); b.title = name; b.setAttribute('aria-label', name); b.style.cssText = `left:${x / 7.52}%;width:${w / 7.52}%`; b.onclick = () => menu(name); b.onpointerenter = () => { new Image().src = `media/menu-${name.toLowerCase().replace(' ', '-')}.webp`; }; return b; }));
menu('Explorer');
const flip = () => { const off = $('menu').classList.toggle('off'); $('menu').inert = off; $('insert').setAttribute('aria-pressed', !off); };
$('insert').onclick = flip;
addEventListener('keydown', (e) => { if (e.key !== 'Insert') return; const r = $('ingame').getBoundingClientRect(); if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) flip(); });

// ---- Interfaces, and the newest version's changes ----
$('faces').append(...INTERFACES.map((f) => { const a = make('a', f.image ? 'face' : 'face soon'); a.href = f.link; a.dataset.reveal = ''; const pic = make('div', 'pic'); if (f.image) { const i = make('img'); i.src = f.image; i.alt = ''; i.loading = 'lazy'; pic.append(i); } else { const c = make('canvas'); c.width = c.height = 400; pic.append(c); loop(c); } a.append(pic, make('h3', '', f.name), make('p', '', f.about), make('small', '', f.state)); return a; }));
fetch('https://raw.githubusercontent.com/dimsumaddiction/SynapseV3-dist/main/app.json').then((r) => r.json()).then(({ version, notes }) => { const lines = String(notes ?? '').split('\n').map((l) => l.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean); if (!lines.length) return; $('version').textContent = version; $('notes').replaceChildren(...lines.map((l) => make('li', '', l))); }).catch(() => { /* the text in the page stays */ });

// ---- Scrolling ----
const scenes = all('[data-scene]'), shows = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); shows.unobserve(e.target); } }), { threshold: .15 });
all('[data-reveal]').forEach((e) => shows.observe(e));
let waiting = false, lastP = -1, lastSize = '';
function draw() {
  waiting = false;
  const vh = innerHeight, size = innerWidth + 'x' + vh, p = still ? 6.2 : clamp(-$('stage').getBoundingClientRect().top / vh, 0, END);
  if (p !== lastP || size !== lastSize) { film(p); lastP = p; lastSize = size; }
  for (const s of scenes) { const r = s.getBoundingClientRect(); s.style.setProperty('--p', still ? 1 : clamp((vh - r.top) / Math.min(vh, r.height)).toFixed(4)); }
  const end = clamp(1 - parseFloat(scenes.at(-1).style.getPropertyValue('--p')));
  logo(1, (1 - clamp(end / .7)) * LAST);
  document.querySelector('.nav').classList.toggle('solid', scrollY > 20);
}
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
all('[data-play]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); still ? $('playhead').scrollIntoView() : scrollTo({ top: $('stage').offsetTop + innerHeight * 6.2, behavior: 'smooth' }); }));
draw();
document.fonts.ready.then(() => { lastP = -1; ask(); });   // the text has its real height now

// Only for people whose Windows has animations turned off
if (calm) {
  $('motion').hidden = false;
  $('motion').textContent = still ? 'Your Windows has animations turned off. Turn them on here' : 'Turn animations off';
  $('motion').onclick = () => { try { localStorage.motion = still ? 'on' : 'off'; } catch { /* not allowed */ } scrollTo(0, 0); location.reload(); };
}
