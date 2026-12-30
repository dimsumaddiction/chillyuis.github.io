// The scripts in the list are in bookmarks.json. Links look like synx://add-bookmark/<base64url of {"name","uri"}>.
// Names and links can come from anybody, so they are only ever added as text, and only https links are accepted.
const $ = (id) => document.getElementById(id);
const encode = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

// Turns the address of a page about a script into the address of the script itself
function scriptUrl(text) {
  let u;
  try { u = new URL(text.trim()); } catch { throw Error('That is not a link. It should start with https://'); }
  if (u.protocol !== 'https:' || u.username || u.password) throw Error('Use a link that starts with https://');
  const parts = u.pathname.split('/').filter(Boolean);
  if (u.hostname === 'gist.github.com' && parts.length >= 2 && !parts.includes('raw')) return `https://gist.githubusercontent.com/${parts[0]}/${parts[1]}/raw`;
  if (u.hostname === 'github.com' && parts[2] === 'blob') return `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts.slice(3).join('/')}`;
  if (u.hostname === 'pastebin.com' && parts.length === 1) return `https://pastebin.com/raw/${parts[0]}`;
  return u.href;
}
const appLink = (name, url) => `synx://add-bookmark/${encode({ name, uri: url })}`;
const webLink = (name, url) => `${location.origin}${location.pathname}#${encode({ name, uri: url })}`;
const clicked = () => setTimeout(() => { $('hint').hidden = false; }, 1200);

function showIncoming() {
  $('incoming').hidden = true;
  $('pagehead').hidden = false;
  if (location.hash.length < 9) return;
  try {
    const { name, uri } = decode(location.hash.slice(1));
    const url = scriptUrl(String(uri)), title = String(name || 'this script').slice(0, 60);
    $('inName').textContent = title;
    $('inHost').textContent = new URL(url).hostname;
    $('inUrl').textContent = url;
    $('inAdd').href = appLink(title, url);
    $('inRead').href = url;
    $('incoming').hidden = false;
    $('pagehead').hidden = true;
  } catch { /* not one of our links */ }
}
addEventListener('hashchange', showIncoming);
$('inAdd').addEventListener('click', clicked);
showIncoming();

fetch('bookmarks.json').then((r) => r.json()).then((list) => {
  for (const s of list) {
    const card = document.createElement('article'), head = document.createElement('header'), title = document.createElement('h3'), about = document.createElement('p'), by = document.createElement('small'), add = document.createElement('a');
    title.textContent = s.name; about.textContent = s.about; by.textContent = `By ${s.by}`;
    card.className = 'box'; title.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true"><use href="images/icons.svg#bookmark"/></svg>');
    add.className = 'do'; add.textContent = 'Add'; add.href = appLink(s.name, s.url); add.setAttribute('aria-label', `Add ${s.name} to Synapse`);
    add.addEventListener('click', clicked);
    head.append(title, add);
    card.append(head, about, by);
    $('scripts').append(card);
  }
}).catch(() => { $('scripts').textContent = "The list couldn't be loaded. Reload the page to try again."; });

let made = null;
function make() {
  made = null;
  $('problem').textContent = '';
  if ($('url').value.trim()) {
    try {
      const url = scriptUrl($('url').value);
      made = { url, name: $('name').value.trim() || decodeURIComponent(new URL(url).pathname.split('/').pop()) || 'My script' };
      $('previewName').textContent = made.name;
      $('tryIt').href = appLink(made.name, made.url);
    } catch (e) { $('problem').textContent = e.message; }
  }
  $('result').hidden = !made;
}
$('maker').addEventListener('input', make);
$('maker').addEventListener('submit', (e) => { e.preventDefault(); make(); });
$('tryIt').addEventListener('click', clicked);
for (const [id, link] of [['copyWeb', webLink], ['copyApp', appLink]]) $(id).addEventListener('click', async () => {
  const b = $(id), text = b.lastChild.data;
  try { await navigator.clipboard.writeText(link(made.name, made.url)); b.lastChild.data = 'Copied'; } catch { prompt('Copy this link:', link(made.name, made.url)); }
  setTimeout(() => { b.lastChild.data = text; }, 1500);
});
