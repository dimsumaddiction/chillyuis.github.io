// The home page: one working copy of the Synapse window, moved by a "camera" while you scroll.
const $ = (id) => document.getElementById(id);
const all = (s, e = document) => [...e.querySelectorAll(s)];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const icon = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', `images/icons.svg#${name}`); s.append(u); return s; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const still = document.documentElement.classList.contains('still');

// To add an interface: { name, about, state, link, image }
const INTERFACES = [
  { name: 'Synapse', about: 'The editor, the in-game menu and SynapseAI.', state: 'Out now', link: 'getting-started.html', image: 'images/app-editor.png' },
  { name: 'Next interface', about: 'Follow along on Discord to see it first.', state: 'Coming soon', link: 'https://discord.gg/ecuZyF854x' },
];

// ---- The squares behind the S: x, y, turn, colour, and where each one flies to ----
const SQUARES = [[75, 40, 25, '#6b3', -.1, -1], [102, 52, 18, '#6b7', .75, -.8], [48, 60, -14, '#c72', -.9, -.75], [40, 108, 4, '#c35', -1, .1], [100, 108, -12, '#428', 1, .15],
  [70, 128, 38, '#b17', -.25, 1], [96, 128, 10, '#628', .6, .9], [44, 96, 25, '#d32', -.75, .75], [103, 82, 22, '#48a', .95, -.3]];
const squares = (host) => SQUARES.map(([x, y, turn, color, dx, dy]) => { const s = make('i'); s.style.cssText = `left:${(x - 29) / 8}%;top:${(y - 29) / 1.67}%;background:${color}`; host.append(s); return { s, turn, dx, dy }; });
const big = squares($('squares')), small = squares($('squares2'));
const spread = (list, t, x, y) => list.forEach(({ s, turn, dx, dy }, i) => { s.style.transform = `translate(${dx * t * x}px,${dy * t * y}px) rotate(${turn + t * (i % 2 ? 150 : -190)}deg) scale(${1 + t * 1.2})`; });

// ---- The working window ----
const SAMPLE = `local Players = game:GetService("Players")\nlocal player = Players.LocalPlayer\n\nlocal function speed(value)\n    local character = player.Character\n    if character then\n        character.Humanoid.WalkSpeed = value\n    end\nend\n\nspeed(32)\nprint("Synapse winning!")`;
const files = [{ name: 'speed.lua', kind: 'file', code: SAMPLE }, { name: 'hello.lua', kind: 'file', code: 'for i = 1, 3 do\n    print("hello")\nend' }, { name: 'notes.lua', kind: 'gist', code: '-- saved to GitHub while you type\nprint("synced")' }];
const marked = { name: 'Infinite Yield', kind: 'bookmark', code: '-- The real one loads the newest version from its link\nprint("Infinite Yield")' };
let tabs = [{ name: 'speed.lua', code: SAMPLE }, { name: 'Untitled tab', code: 'print("hello")' }], tab = 0, touched = false;

const RULE = /(--.*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|\b(local|function|if|then|else|elseif|end|for|in|do|while|return|not|and|or|repeat|until|break)\b|\b(true|false|nil|\d+(?:\.\d+)?)\b|\b(game|print|warn|workspace|task|wait|pairs|ipairs|loadstring)\b/g;
function paint(code, caret) {
  const out = document.createDocumentFragment(); let at = 0;
  for (const m of code.matchAll(RULE)) { out.append(code.slice(at, m.index), make('span', ['', 'c', 's', 'k', 'n', 'g'][m.slice(1).findIndex((x) => x !== undefined) + 1], m[0])); at = m.index + m[0].length; }
  out.append(code.slice(at));
  if (caret) out.append(make('i', 'caret'));
  $('paint').replaceChildren(out, '\n');
  $('gutter').textContent = code.split('\n').map((_, i) => i + 1).join('\n');
}
function showCode(code, caret) { if ($('source').value !== code) $('source').value = code; paint(code, caret); }
function showTabs() {
  $('tabs').replaceChildren(...tabs.map((t, i) => {
    const e = make('div', i === tab ? 'tab on' : 'tab'), open = make('button', '', t.name), close = make('button', 'x');
    open.prepend(icon('omega')); close.append(icon('close')); close.setAttribute('aria-label', `Close ${t.name}`);
    open.onclick = () => { tab = i; showTabs(); };
    close.onclick = () => { tabs.splice(i, 1); if (!tabs.length) tabs = [{ name: 'Untitled tab', code: '' }]; tab = clamp(tab > i ? tab - 1 : tab, 0, tabs.length - 1); showTabs(); };
    e.append(open, close); return e;
  }), (() => { const add = make('button', 'add'); add.append(icon('add')); add.setAttribute('aria-label', 'New tab'); add.onclick = () => { tabs.push({ name: 'Untitled tab', code: '' }); tab = tabs.length - 1; showTabs(); $('source').focus({ preventScroll: true }); }; return add; })());
  showCode(tabs[tab].code);
}
const open = (f) => { const i = tabs.findIndex((t) => t.name === f.name); if (i < 0) { tabs.push({ name: f.name, code: f.code }); tab = tabs.length - 1; } else tab = i; showTabs(); };
function showTree() {
  const find = $('find').value.toLowerCase();
  $('tree').replaceChildren(...[['file', 'drive', 'Local Filesystem'], ['bookmark', 'bookmark', 'Bookmarks'], ['gist', 'github', 'GitHub Gists']].flatMap(([kind, ic, title]) => {
    const head = make('div', `head ${kind}`, title); head.prepend(icon(ic));
    return [head, ...files.filter((f) => f.kind === kind && f.name.toLowerCase().includes(find)).map((f) => { const b = make('button', f.fresh ? 'fresh' : '', f.name); b.onclick = () => open(f); return b; })];
  }));
}
const setBookmark = (on) => { const i = files.indexOf(marked); if (on === i >= 0) return; on ? files.push(marked) : files.splice(i, 1); marked.fresh = on; showTree(); };
function log(text, kind) { $('console').hidden = false; $('console').append(make('div', kind, text)); $('console').scrollTop = 1e6; }
$('source').addEventListener('input', () => { tabs[tab].code = $('source').value; paint(tabs[tab].code); });
$('source').addEventListener('keydown', (e) => { if (e.key !== 'Tab' || e.shiftKey) return; e.preventDefault(); $('source').setRangeText('    ', $('source').selectionStart, $('source').selectionEnd, 'end'); $('source').dispatchEvent(new Event('input')); });
$('source').addEventListener('scroll', () => { $('paint').style.transform = `translate(${-$('source').scrollLeft}px,${-$('source').scrollTop}px)`; $('gutter').style.transform = `translateY(${-$('source').scrollTop}px)`; });
$('find').addEventListener('input', showTree);
all('[data-do]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.do === 'clear') { tabs[tab].code = ''; showCode(''); }
  if (b.dataset.do === 'save') { const name = tabs[tab].name === 'Untitled tab' ? `script ${files.length}.lua` : tabs[tab].name; tabs[tab].name = name; const old = files.find((f) => f.name === name); old ? old.code = tabs[tab].code : files.push({ name, kind: 'file', code: tabs[tab].code }); showTabs(); showTree(); }
  if (b.dataset.do === 'execute') { const said = [...tabs[tab].code.replace(/--.*/g, '').matchAll(/\b(print|warn)\(\s*(["'])(.*?)\2\s*\)/g)]; log(`Ran ${tabs[tab].name}`, 'dim'); said.forEach((m) => log(m[3], m[1])); if (!said.length) log('Put a print("...") in your script to see it here.', 'dim'); }
}));
const THEMES = ['', 'ocean', 'ember', 'moss'];
all('[data-toggle]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.toggle === 'console') { $('console').hidden = !$('console').hidden; if (!$('console').childElementCount) log('The console is empty. Press Execute.', 'dim'); } else $('window').dataset.theme = THEMES[(THEMES.indexOf($('window').dataset.theme ?? '') + 1) % THEMES.length]; }));

// ---- SynapseAI, with prepared answers ----
const ANSWERS = [[/speed|walk/i, 'speed(32) sets how fast your character walks. The normal value is 16.'], [/print|console/i, 'print writes to the console. Press Execute, then look below the editor.'], [/explain|what|how/i, 'The script finds your character and changes its WalkSpeed, if the character is there.'], [/./, 'This is only a demo, so I know a few answers. In Synapse I read your real script.']];
const say = (who, text) => { const e = make('div', who); e.append(icon(who === 'me' ? 'person' : 'bot'), make('p', '', text)); return e; };
const TALK = [['me', 'What does this do?'], ['bot', 'It finds your character and sets its WalkSpeed to 32. The normal speed is 16.'], ['me', 'Make it 50'], ['bot', 'Change the last call to speed(50).']];
$('ask').addEventListener('submit', (e) => { e.preventDefault(); const text = $('askText').value.trim(); if (!text) return; $('askText').value = ''; $('chat').append(say('me', text)); $('chat').scrollTop = 1e6; setTimeout(() => { $('chat').append(say('bot', ANSWERS.find(([re]) => re.test(text))[1])); $('chat').scrollTop = 1e6; }, 500); });
const PROVIDERS = ['OpenAI', 'Claude', 'Gemini', 'OpenRouter', 'Groq', 'Ollama'];
$('providers').append(...PROVIDERS.map((p) => { const b = make('button', '', p); b.onclick = () => { $('provider').textContent = p; list(false); }; return b; }));
const list = (on) => { $('providers').hidden = !on; $('providerButton').setAttribute('aria-expanded', on); };
$('providerButton').onclick = () => list($('providers').hidden);
all('[data-answer]').forEach((b) => { b.onclick = () => { $('askDialog').hidden = true; setBookmark(b.dataset.answer === 'yes'); }; });
$('askName').textContent = marked.name;
showTabs(); showTree();

// ---- The camera ----
const W = 1100, H = 640;
//        look at x, y, w, h of the window
const SHOTS = { full: [0, 0, W, H], editor: phone => phone ? [262, 0, 648, 420] : [0, 0, 760, 560], marks: [700, 34, 400, 260], ai: [0, 30, 420, 600] };
const small_ = () => innerWidth < 860;
function shot(name, where) {
  const vw = document.documentElement.clientWidth, vh = $('stage').firstElementChild.clientHeight, phone = small_();
  let [x, y, w, h] = typeof SHOTS[name] === 'function' ? SHOTS[name](phone) : SHOTS[name];
  if (phone && where === 'play') [x, y, w, h] = [262, 0, 838, 640];
  const room = where === 'side' ? (phone ? [16, vh * .4, vw - 32, vh * .54] : [vw * .42, vh * .14, vw * .54, vh * .76])
    : where === 'left' ? (phone ? [16, vh * .4, vw - 32, vh * .54] : [vw * .04, vh * .16, vw * .52, vh * .72])
    : where === 'low' ? [vw * .08, vh * .6, vw * .84, vh * .9] : phone ? [10, vh * .24, vw - 20, vh * .7] : [vw * .06, vh * .2, vw * .88, vh * .74];
  let s = Math.min(room[2] / w, room[3] / h);
  if (where !== 'side' && where !== 'left') s = Math.min(s, 1.25);
  return { s, x: room[0] + (room[2] - w * s) / 2 - x * s, y: room[1] + (where === 'low' ? 0 : (room[3] - h * s) / 2) - y * s };
}
//             scroll position (in screens), what to show, tilt
const PATH = [[0, 'full', 'low', 34], [.9, 'full', 'play', 0], [1.15, 'full', 'play', 0], [1.7, 'editor', 'side', 0], [2.6, 'editor', 'side', 0], [3.1, 'marks', 'left', 0], [4, 'marks', 'left', 0], [4.5, 'ai', 'side', 0], [5.4, 'ai', 'side', 0], [6, 'full', 'play', 0]];
const END = 6.35, TEXT = [[1.45, 2.85], [2.85, 4.25], [4.25, 5.7]];
function film(p) {
  if (still) {   // no camera: everything is below each other
    const w = small_() ? 560 : W, s = Math.min(1, (document.documentElement.clientWidth - 32) / w);
    Object.assign($('window').style, { width: `${w}px`, transform: `scale(${s})`, marginLeft: `${(document.documentElement.clientWidth - w * s) / 2}px`, marginBottom: `${-(1 - s) * H + 60}px` });
    spread(big, 0, 0, 0); $('window').inert = false; if (!touched) { touched = true; setBookmark(true); }
    return;
  }
  let i = PATH.findIndex(([at]) => at > p); if (i < 0) i = PATH.length - 1; i = Math.max(1, i);
  const a = PATH[i - 1], b = PATH[i], t = ease(clamp((p - a[0]) / (b[0] - a[0]))), from = shot(a[1], a[2]), to = shot(b[1], b[2]);
  $('window').style.transform = `translate(${mix(from.x, to.x, t)}px,${mix(from.y, to.y, t)}px) scale(${Math.exp(mix(Math.log(from.s), Math.log(to.s), t))}) translate(${W / 2}px) perspective(1800px) rotateX(${mix(a[3], b[3], t)}deg) translate(${-W / 2}px)`;
  const out = clamp(p / .75);
  spread(big, ease(out), innerWidth * .5, innerHeight * .5);
  $('squares').style.opacity = 1 - clamp((p - .5) / .35);
  all('#mark img, .hero h1, .hero .buttons, .hero .motion').forEach((e) => { e.style.opacity = 1 - clamp((p - .08) / .27); });   // the squares stay longer
  $('hero').style.transform = `translateY(${-out * 60}px)`;
  $('hero').inert = p > .4;
  all('.step').forEach((e, n) => { const [s, f] = TEXT[n], o = clamp((p - s) / .25) * clamp((f - p) / .25); e.style.opacity = o; e.style.transform = `translateY(${(1 - clamp((p - s) / .25)) * 40 - (1 - clamp((f - p) / .25)) * 40}px)`; e.inert = o < .5; });
  const play = p > 5.95;
  $('playhead').style.opacity = clamp((p - 5.75) / .25);
  if ($('window').inert === play) $('window').inert = !play;
  if (play) { if (!touched) { touched = true; setBookmark(true); $('askDialog').hidden = true; showTabs(); $('chat').replaceChildren(...TALK.map(([w, t]) => say(w, t))); } return; }
  if (touched) return;   // what somebody typed or clicked stays
  const typing = clamp((p - 1.75) / .8);
  p > 1.2 && p < 2.65 ? showCode(SAMPLE.slice(0, Math.round(SAMPLE.length * typing)), true) : showCode(SAMPLE);
  $('askDialog').hidden = !(p > 3.1 && p < 3.55);
  setBookmark(p >= 3.55);
  const lines = p < 4.4 ? 0 : 1 + Math.floor((p - 4.4) / .25);
  if ($('chat').childElementCount !== Math.min(lines, TALK.length)) $('chat').replaceChildren(...TALK.slice(0, lines).map(([w, t]) => say(w, t)));
  const names = PROVIDERS; $('provider').textContent = names[p < 4.6 ? 0 : p < 4.9 ? 1 : p < 5.2 ? 2 : 1];
}

// ---- The in-game menu ----
const IM = {
  Scripts: () => files.map((f) => { const b = make('button', 'imrow', f.name); b.onclick = () => { b.textContent = `${f.name}  (running)`; setTimeout(() => { b.textContent = f.name; }, 900); }; return b; }),
  'Synapse X': () => { const t = make('textarea'); t.value = 'print("Synapse winning!")'; t.spellcheck = false; t.setAttribute('aria-label', 'Script'); const b = make('button', 'imbutton', 'Execute'), o = make('pre', 'imout'); b.onclick = () => { o.textContent += [...t.value.matchAll(/print\(\s*(["'])(.*?)\1\s*\)/g)].map((m) => `${m[2]}\n`).join(''); o.scrollTop = 1e6; }; return [t, b, o]; },
  Explorer: () => { const tree = (n, kids) => { if (!kids) return make('div', 'leaf', n); const d = make('details'); d.append(make('summary', '', n), ...Object.entries(kids).map(([k, v]) => tree(k, v))); return d; }; const g = tree('game', { Workspace: { Camera: 0, Terrain: 0, You: { Humanoid: 0, HumanoidRootPart: 0, Head: 0 } }, Players: { You: { Backpack: 0, PlayerGui: 0 } }, Lighting: { Sky: 0 }, ReplicatedStorage: { Remotes: 0 } }); g.open = true; return [g]; },
  Options: () => ['Show fps', 'Dark sky'].map((n, i) => { const l = make('label', 'imcheck', n), c = make('input'); c.type = 'checkbox'; c.checked = document.querySelector('.game').classList.contains(`opt${i}`); c.onchange = () => document.querySelector('.game').classList.toggle(`opt${i}`, c.checked); l.prepend(c); return l; }),
};
function im(name) { $('imtabs').replaceChildren(...Object.keys(IM).map((n) => { const b = make('button', '', n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', n === name); b.onclick = () => im(n); return b; })); $('imbody').replaceChildren(...IM[name]()); }
im('Synapse X');
const flip = () => $('imgui').classList.toggle('off');
$('insert').onclick = flip;
addEventListener('keydown', (e) => { if (e.key !== 'Insert') return; const r = $('ingame').getBoundingClientRect(); if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) flip(); });

// ---- Interfaces, and the newest version's changes ----
$('faces').append(...INTERFACES.map((f) => { const a = make('a', f.image ? 'face' : 'face soon'); a.href = f.link; a.dataset.reveal = ''; const pic = make('div', 'pic'); if (f.image) { const i = make('img'); i.src = f.image; i.alt = ''; i.loading = 'lazy'; pic.append(i); } else squares(pic).forEach(({ s, turn }) => { s.style.transform = `rotate(${turn}deg)`; }); a.append(pic, make('h3', '', f.name), make('p', '', f.about), make('small', '', f.state)); return a; }));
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
  const end = clamp(1 - parseFloat(scenes[1].style.getPropertyValue('--p')));
  spread(small, ease(end), innerWidth * .45, innerHeight * .4);
  document.querySelector('.nav').classList.toggle('solid', scrollY > 20);
}
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
all('[data-play]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); still ? $('playhead').scrollIntoView() : scrollTo({ top: $('stage').offsetTop + innerHeight * 6.2, behavior: 'smooth' }); }));
draw();

// Only for people whose Windows has animations turned off
if (calm) {
  $('motion').hidden = false;
  $('motion').textContent = still ? 'Your Windows has animations turned off. Turn them on here' : 'Turn animations off';
  $('motion').onclick = () => { try { localStorage.motion = still ? 'on' : 'off'; } catch { /* not allowed */ } scrollTo(0, 0); location.reload(); };
}
