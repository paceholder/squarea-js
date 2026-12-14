// Page shell: a tab per game, lazy-loaded; only the visible game runs.
// A help dialog shows the rules of the current game, once automatically on the first visit.

const GAMES = [
  { id: 'duel', title: 'Plaid Duel', load: () => import('./duel/index.js') },
  // `fill`: the game wants a definite panel height instead of sizing itself to its content
  { id: 'racing', title: 'Plaid Racing', fill: true, load: () => import('./racing/index.js') },
  { id: 'area', title: 'Area Duel', fill: true, load: () => import('./area/index.js') },
];

const tabsEl = document.getElementById('tabs');
const stage = document.getElementById('stage');
const helpDialog = document.getElementById('help');
const running = new Map(); // id -> { activate, deactivate } once mounted
const modules = new Map(); // id -> loaded game module (for its `help` text)
let current = null;
// Handy for debugging and for scripts/screenshots.mjs: the mounted games by id.
window.squarea = { games: running };

const tabButtons = new Map();
for (const g of GAMES) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('role', 'tab');
  btn.id = `tab-${g.id}`;
  btn.textContent = g.title;
  btn.setAttribute('aria-controls', `panel-${g.id}`);
  btn.addEventListener('click', () => select(g.id));
  tabsEl.append(btn);
  tabButtons.set(g.id, btn);

  const panel = document.createElement('section');
  panel.className = g.fill ? 'panel fill' : 'panel';
  panel.id = `panel-${g.id}`;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', btn.id);
  panel.hidden = true;
  stage.append(panel);
}

tabsEl.addEventListener('keydown', (e) => {
  const i = GAMES.findIndex((g) => g.id === current);
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const next = GAMES[(i + step + GAMES.length) % GAMES.length].id;
  select(next);
  tabButtons.get(next).focus();
});

// ---- help dialog ----
function showHelp(id) {
  const help = modules.get(id)?.help;
  if (!help) return;
  document.getElementById('help-title').textContent = `${help.title}: rules and controls`;
  document.getElementById('help-body').innerHTML = help.html; // trusted static text from help.js
  if (!helpDialog.open) helpDialog.showModal();
}

const seenKey = (id) => `squarea.helpSeen.${id}`;
function helpSeen(id) {
  try { return localStorage.getItem(seenKey(id)) === '1'; } catch { return true; } // no storage: do not nag
}
function markHelpSeen(id) {
  try { localStorage.setItem(seenKey(id), '1'); } catch { /* ignore */ }
}

document.getElementById('help-btn').addEventListener('click', () => current && showHelp(current));
helpDialog.addEventListener('click', (e) => { if (e.target === helpDialog) helpDialog.close(); }); // backdrop

// ---- tabs ----
async function select(id) {
  if (!GAMES.some((g) => g.id === id)) id = GAMES[0].id;
  if (id === current) return;
  if (current) running.get(current)?.deactivate();
  current = id;
  if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
  for (const g of GAMES) {
    const on = g.id === id;
    tabButtons.get(g.id).setAttribute('aria-selected', String(on));
    tabButtons.get(g.id).tabIndex = on ? 0 : -1;
    document.getElementById(`panel-${g.id}`).hidden = !on;
  }
  const panel = document.getElementById(`panel-${id}`);
  if (!running.has(id)) {
    try {
      const mod = await GAMES.find((g) => g.id === id).load();
      if (current !== id) return; // the user switched tab while loading
      modules.set(id, mod);
      running.set(id, mod.mount(panel));
    } catch (err) {
      console.error(err);
      panel.innerHTML = '<p class="error">This game failed to load.</p>';
      return;
    }
  }
  running.get(id).activate();
  if (!helpSeen(id)) {
    markHelpSeen(id);
    showHelp(id);
  }
}

window.addEventListener('hashchange', () => select(location.hash.slice(1)));
select(location.hash.slice(1));
