/* Skyhive: a tower of AI-run companies. UI, agents and Pollinations Pay.
   The 3D scene lives in scene.js and is loaded lazily, so the app still works without WebGL. */
const C = window.SkyhiveCore;
const $ = (id) => document.getElementById(id);
const GEN = 'https://gen.pollinations.ai', ENTER = 'https://enter.pollinations.ai';
const TEXT_MODELS = ['openai/gpt-5.4-nano', 'openai/gpt-5-nano', 'deepseek/deepseek-v4.1-flash'];
const AGENT_BASE_MODEL = 'openai/gpt-5.4-nano';
const KEY_STORE = 'sh_pollen_key', STATE_STORE = 'sh_oauth_state', TENANT_STORE = 'sh_tenants', OFFICE_PREFIX = 'sh_office_';

const state = {
  tenants: loadJson(TENANT_STORE, []).filter((x) => x && x.name && x.slug && Array.isArray(x.agents) && x.agents.length),
  visitor: null,              // a floor shared via #floor=
  floors: [], current: 0, tower: null, filter: 'All', query: '',
  office: null,               // { floor, company, data }
  shiftCost: 0, busy: false,
  agentKey: null              // device-flow key with account:keys (memory only)
};
const auth = { el: null, key: null };

function loadJson(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function saveJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function esc(s) { return C.escapeHtml(s); }
function toast(msg, kind) { const t = $('toast'); t.textContent = msg; t.className = 'toast show ' + (kind || ''); clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = 'toast'; }, kind === 'err' ? 6000 : 3200); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- floors ---------------- */
function tenantsForLayout() {
  const list = state.tenants.slice();
  if (state.visitor && !list.some((t) => t.slug === state.visitor.slug)) list.push(Object.assign({}, state.visitor, { visiting: true }));
  return list;
}
function rebuildFloors() {
  state.floors = C.layoutFloors(C.SEED, tenantsForLayout());
  if (state.tower) state.tower.build(state.floors);
  renderElevator(); renderDirectory(); renderLeaseHeader();
}
function floorByN(n) { return state.floors.find((f) => f.n === n) || state.floors[0]; }
function vacantFloor() { return state.floors[state.floors.length - 1]; }
function floorLabel(n) { return n === 0 ? 'L' : String(n); }
function officeData(slug) { return loadJson(OFFICE_PREFIX + slug, { day: 1, inbox: [], decided: [], feed: [], history: [] }); }
function saveOffice(slug, d) { saveJson(OFFICE_PREFIX + slug, d); }
function pendingCount(slug) { return (officeData(slug).inbox || []).length; }

/* ---------------- elevator tab ---------------- */
function renderElevator() {
  const grid = $('elev-grid'); grid.innerHTML = '';
  const fl = state.floors.slice().reverse();
  fl.forEach((f) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'ebtn' + (f.n === state.current ? ' active' : '') + (f.type === 'vacant' ? ' vacant' : '') + (f.company && f.company.tenant ? ' tenant' : '');
    b.innerHTML = esc(floorLabel(f.n)) + '<small>' + esc(f.type === 'company' ? f.company.name : f.type === 'vacant' ? 'For lease' : 'Lobby') + '</small>';
    if (f.company) b.style.setProperty('--dot', pendingCount(f.company.slug) ? '#ffb347' : 'transparent');
    b.title = f.company ? f.company.name : f.name;
    b.addEventListener('click', () => ride(f.n));
    grid.appendChild(b);
  });
  $('elev-count').textContent = (state.floors.length - 2) + ' companies';
  renderFloorCard();
}
function renderFloorCard() {
  const f = floorByN(state.current), el = $('floorcard');
  if (f.type === 'lobby') {
    el.style.setProperty('--accent', '#ffd166');
    el.innerHTML = '<div class="fc-top"><div class="fc-num">L</div><div><p class="fc-name">Skyhive Lobby</p><div class="fc-owner">' + (state.floors.length - 2) + ' companies · 1 office for lease</div></div></div>' +
      '<p class="fc-tag">Every floor above you is one person and their AI agents. The agents research, reach out, build and report all day, then bring finished jobs to the owner for the calls only a human should make.</p>' +
      '<div class="fc-actions"><button class="btn btn-gold" data-act="up">Ride to floor 1 ▲</button><button class="btn btn-ghost" data-act="dir">Browse directory</button><button class="btn btn-ghost" data-act="lease">Lease floor ' + vacantFloor().n + '</button></div>';
  } else if (f.type === 'vacant') {
    el.style.setProperty('--accent', '#ffd166');
    el.innerHTML = '<div class="fc-top"><div class="fc-num">' + f.n + '</div><div><p class="fc-name">Vacant office</p><div class="fc-owner">Top floor · city views · agents included</div></div></div>' +
      '<p class="fc-tag">Apply to rent it: name your company, hire 2–4 agents, and they start work today on your own Pollen.</p>' +
      '<div class="fc-actions"><button class="btn btn-gold" data-act="lease">Apply for this office</button></div>';
  } else {
    const c = f.company, pend = pendingCount(c.slug);
    el.style.setProperty('--accent', c.color);
    el.innerHTML = '<div class="fc-top"><div class="fc-num">' + f.n + '</div><div><p class="fc-name">' + esc(c.name) + (c.visiting ? ' <span class="badge">visiting</span>' : c.tenant ? ' <span class="badge ok">your floor</span>' : '') + '</p><div class="fc-owner">Owner: ' + esc(c.owner) + ' · ' + esc(c.category) + '</div></div></div>' +
      '<p class="fc-tag">' + esc(c.tagline) + '</p>' +
      '<div class="fc-agents">' + c.agents.map((a) => '<span class="pill kind-' + a.kind + (a.model ? ' real' : '') + '" title="' + esc(a.title + (a.model ? ' · ' + a.model : '')) + '">' + esc(a.emoji) + ' ' + esc(a.name) + '</span>').join('') + '</div>' +
      '<div class="fc-actions"><button class="btn btn-gold" data-act="enter">Step inside →</button>' + (pend ? '<span class="badge">' + pend + ' waiting for the owner</span>' : '') + '</div>';
  }
  el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const act = b.dataset.act;
    if (act === 'up') ride(1); else if (act === 'dir') setTab('directory'); else if (act === 'lease') { ride(vacantFloor().n); setTab('lease'); } else if (act === 'enter') openOffice(state.current);
  }));
}

/* ---------------- directory ---------------- */
function renderDirectory() {
  const chips = $('dir-chips');
  if (!chips.childElementCount) {
    ['All'].concat(C.CATEGORIES).forEach((cat) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (cat === state.filter ? ' active' : ''); b.textContent = cat;
      b.addEventListener('click', () => { state.filter = cat; chips.querySelectorAll('.chip').forEach((x) => x.classList.toggle('active', x === b)); renderDirectory(); });
      chips.appendChild(b);
    });
  }
  const q = state.query.trim().toLowerCase();
  const items = state.floors.filter((f) => f.type === 'company').filter((f) => state.filter === 'All' || f.company.category === state.filter).filter((f) => {
    if (!q) return true; const c = f.company;
    return [c.name, c.owner, c.tagline, c.category].concat(c.agents.map((a) => a.name + ' ' + a.title)).join(' ').toLowerCase().includes(q);
  });
  const list = $('dir-list'); list.innerHTML = '';
  if (!items.length) { list.innerHTML = '<li class="empty">No companies match. The office on floor ' + vacantFloor().n + ' is free, though.</li>'; return; }
  items.forEach((f) => {
    const c = f.company, li = document.createElement('li'); li.className = 'dir-item'; li.style.setProperty('--accent', c.color); li.tabIndex = 0;
    const pend = pendingCount(c.slug);
    li.innerHTML = '<div class="dir-num">' + f.n + '</div><div><div class="dir-name">' + esc(c.name) + '</div><div class="dir-sub">' + esc(c.owner) + ' · ' + esc(c.tagline) + '</div></div>' +
      '<div class="dir-meta">' + c.agents.map((a) => esc(a.emoji)).join('') + '<br>' + esc(c.category) + (pend ? '<span class="badge">' + pend + '</span>' : '') + '</div>';
    const go = () => { ride(f.n); if (matchMedia('(max-width: 820px)').matches) setTab('elevator'); };
    li.addEventListener('click', go); li.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    list.appendChild(li);
  });
}

/* ---------------- tabs + panel ---------------- */
function setTab(name) {
  document.querySelectorAll('.tab').forEach((t) => { const on = t.dataset.tab === name; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
  document.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + name));
  const panel = $('panel'); if (panel.classList.contains('collapsed')) panel.classList.remove('collapsed');
}
function initPanel() {
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));
  $('dir-search').addEventListener('input', (e) => { state.query = e.target.value; renderDirectory(); });
  const panel = $('panel');
  $('grabber').addEventListener('click', () => {
    if (panel.classList.contains('expanded')) { panel.classList.remove('expanded'); panel.classList.add('collapsed'); }
    else if (panel.classList.contains('collapsed')) panel.classList.remove('collapsed');
    else panel.classList.add('expanded');
  });
  // swipe the grabber on phones
  let y0 = null;
  $('grabber').addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  $('grabber').addEventListener('touchend', (e) => {
    if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
    if (dy < -30) { panel.classList.remove('collapsed'); panel.classList.add('expanded'); } else if (dy > 30) { if (panel.classList.contains('expanded')) panel.classList.remove('expanded'); else panel.classList.add('collapsed'); }
  });
  addEventListener('keydown', (e) => {
    if (e.target.closest('input,textarea,select')) return;
    if (e.key === 'Escape' && !$('office').hidden) closeOffice();
    if ($('office').hidden && (e.key === 'ArrowUp' || e.key === 'PageUp')) { e.preventDefault(); ride(Math.min(state.current + 1, vacantFloor().n)); }
    if ($('office').hidden && (e.key === 'ArrowDown' || e.key === 'PageDown')) { e.preventDefault(); ride(Math.max(state.current - 1, 0)); }
    if ($('office').hidden && e.key === 'Enter' && floorByN(state.current).type === 'company') openOffice(state.current);
  });
}

/* ---------------- ride ---------------- */
function ride(n) {
  state.current = n;
  if (state.tower) state.tower.goTo(n); else updateIndicator(n, 0);
  renderElevator();
  if (!state.tower) ding();
}
function updateIndicator(n, dir) {
  const f = floorByN(n);
  $('ind-floor').textContent = floorLabel(n);
  $('ind-arrow').textContent = dir > 0 ? '▲' : dir < 0 ? '▼' : '●';
  $('ind-name').textContent = f.type === 'company' ? f.company.name : f.type === 'vacant' ? 'For lease' : 'Lobby';
}
let audioCtx = null;
function ding() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [1318.5, 1046.5].forEach((f, i) => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * 0.18); g.gain.linearRampToValueAtTime(0.06, t + i * 0.18 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.7); o.connect(g).connect(audioCtx.destination); o.start(t + i * 0.18); o.stop(t + i * 0.18 + 0.75); });
  } catch (e) {}
}

/* ---------------- auth: Pollinations Pay ---------------- */
function appKey() { const m = document.querySelector('meta[name="pollinations-app-key"]'); const v = m && m.content ? m.content.trim() : ''; return /^pk_[A-Za-z0-9_\-]+$/.test(v) ? v : ''; }
function redirectUri() { return location.origin + location.pathname; }
function randomToken() { const b = crypto.getRandomValues(new Uint8Array(24)); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function currentKey() { return (auth.el && auth.el.apiKey) || auth.key || state.agentKey; }
function setFallbackKey(k) {
  auth.key = k || null;
  if (k) sessionStorage.setItem(KEY_STORE, k); else sessionStorage.removeItem(KEY_STORE);
  $('fallback-connect').hidden = !!k; $('fallback-disconnect').hidden = !k;
  const st = $('auth-status'); st.hidden = !k; st.textContent = k ? 'Pollen connected' : '';
}
function startFragmentConnect() {
  const st = randomToken(); sessionStorage.setItem(STATE_STORE, st);
  const p = new URLSearchParams({ redirect_uri: redirectUri(), state: st, models: 'text', budget: '2', expiry: '7' });
  if (appKey()) p.set('client_id', appKey());
  location.href = ENTER + '/authorize?' + p;
}
function handleFragmentReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('api_key') && !h.has('error')) return;
  const expected = sessionStorage.getItem(STATE_STORE); sessionStorage.removeItem(STATE_STORE);
  const keep = sessionStorage.getItem('sh_return_hash') || ''; sessionStorage.removeItem('sh_return_hash');
  history.replaceState(null, '', location.pathname + location.search + keep);
  if (h.get('error')) { toast('Sign-in was cancelled.', 'err'); return; }
  if (expected && h.get('state') !== expected) return;
  if (/^sk_/.test(h.get('api_key') || '')) { setFallbackKey(h.get('api_key')); toast('Pollen connected. Agents now run on your balance.', 'ok'); }
}
function initAuth() {
  $('fallback-connect').addEventListener('click', () => { if (location.hash.startsWith('#floor=')) sessionStorage.setItem('sh_return_hash', location.hash); startFragmentConnect(); });
  $('fallback-disconnect').addEventListener('click', () => setFallbackKey(null));
  handleFragmentReturn();
  const key = appKey();
  if (key) {
    const el = document.createElement('polli-connect');
    el.setAttribute('app-key', key); el.setAttribute('budget', '2'); el.setAttribute('expiry', '7'); el.setAttribute('models', 'text');
    el.setAttribute('menu-links', JSON.stringify([{ label: 'Source on GitHub', href: 'https://github.com/danieljbinns/skyhive', icon: 'app' }]));
    el.addEventListener('change', () => { auth.key = el.apiKey || auth.key; if (el.apiKey) setFallbackKey(el.apiKey); });
    $('connect-slot').appendChild(el); auth.el = el;
    $('fallback-connect').hidden = true;
    Promise.race([customElements.whenDefined('polli-connect'), new Promise((_, rej) => setTimeout(rej, 10000))])
      .then(() => { if (el.apiKey) setFallbackKey(el.apiKey); else setFallbackKey(sessionStorage.getItem(KEY_STORE)); $('fallback-connect').hidden = true; $('fallback-disconnect').hidden = true; })
      .catch(() => { el.remove(); auth.el = null; setFallbackKey(sessionStorage.getItem(KEY_STORE)); });
  } else setFallbackKey(sessionStorage.getItem(KEY_STORE));
}
function needKey(what) {
  const k = currentKey(); if (k) return k;
  toast('Connect your Pollen first (top right) to ' + (what || 'run agents live') + '. Or replay the free sample shift.', 'err');
  return null;
}
function apiErrorText(status, body) {
  if (status === 401) return 'Your Pollen connection expired. Connect again.';
  if (status === 402) return 'Out of Pollen or this key\'s budget is used up. Top up or reconnect with a bigger budget.';
  if (status === 403) return 'This key is not allowed to do that (' + C.clip(body, 120) + ').';
  if (status === 429) return 'Pollinations is rate-limiting this key. Wait a few seconds and try again.';
  return 'Pollinations error ' + status + ': ' + C.clip(body, 140);
}
async function post(url, key, body) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) { const e = new Error(apiErrorText(r.status, text)); e.status = r.status; e.body = text; throw e; }
  try { return JSON.parse(text); } catch (e) { return { raw: text }; }
}

// One agent turn. Real Pollinations agents (community/<owner>/<name>) carry their own system prompt;
// otherwise the same prompt runs on a cheap text model.
async function callAgent(company, agent, userPrompt) {
  const key = currentKey(); if (!key) throw Object.assign(new Error('Connect Pollen first'), { status: 0 });
  if (agent.model) {
    try {
      const j = await post(GEN + '/v1/chat/completions', key, { model: agent.model, messages: [{ role: 'user', content: userPrompt }], max_tokens: 700 });
      return { text: j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '', usage: j.usage, model: agent.model, real: true };
    } catch (e) {
      if (e.status === 401 || e.status === 402) throw e;
      if (C.isAgentNotReady(e.status, e.body)) logFeed('⏳ ' + agent.name + '\'s Pollinations agent is still deploying, so this turn ran on ' + TEXT_MODELS[0] + '.');
      else logFeed('⚠️ ' + agent.name + '\'s agent failed (' + (e.status || 'network') + '), retried on a text model.');
    }
  }
  let lastErr;
  for (const model of TEXT_MODELS) {
    try {
      const j = await post(GEN + '/v1/chat/completions', key, { model, messages: [{ role: 'system', content: C.systemPromptFor(company, agent) }, { role: 'user', content: userPrompt }], max_tokens: 700 });
      return { text: j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '', usage: j.usage, model, real: false };
    } catch (e) { lastErr = e; if (e.status === 401 || e.status === 402 || e.status === 403) throw e; }
  }
  throw lastErr;
}

/* ---------------- office ---------------- */
function openOffice(n) {
  const f = floorByN(n); if (!f || f.type !== 'company') return;
  const c = f.company;
  state.office = { floor: f, company: c, data: officeData(c.slug) };
  const go = () => {
    document.body.classList.add('in-office');
    const o = $('office'); o.hidden = false; o.style.setProperty('--accent', c.color);
    $('office-floor').textContent = f.n; $('office-name').textContent = c.name; $('office-tag').textContent = c.tagline;
    $('owner-line').textContent = (c.tenant && !c.visiting ? 'You decide' : c.owner + ' decides') + '. Agents never send, buy or publish on their own.';
    $('hire-agents').hidden = !(c.tenant && !c.visiting);
    $('share-floor').hidden = !c.tenant;
    renderOffice(); $('office-close').focus();
    state.shiftCost = 0; $('shift-cost').textContent = '';
  };
  if (state.tower) { state.tower.enterOffice(n, go); } else go();
}
function closeOffice() {
  $('office').hidden = true; document.body.classList.remove('in-office');
  if (state.tower) { state.tower.leaveOffice(); state.tower.resize(); }
  state.office = null; renderElevator(); renderDirectory();
}
function renderOffice() {
  const { company: c, data: d } = state.office;
  $('office-day').textContent = 'Day ' + d.day;
  const desks = $('desks'); desks.innerHTML = '';
  c.agents.forEach((a, i) => {
    const el = document.createElement('div'); el.className = 'desk'; el.id = 'desk-' + i;
    el.innerHTML = '<span class="monitor">' + esc(C.KINDS[a.kind].icon + ' ' + C.KINDS[a.kind].label) + '</span>' +
      '<div class="desk-top"><div class="avatar">' + esc(a.emoji) + '</div><div><div class="desk-name">' + esc(a.name) + '</div><div class="desk-role">' + esc(a.title) + '</div></div></div>' +
      '<div class="desk-task">' + esc(a.task || 'Waiting for today\'s assignment') + '</div>' +
      '<span class="status">Idle</span><div class="bar"><i></i></div>' +
      '<span class="model">' + esc(a.model ? '🐝 ' + a.model : 'text model · ' + TEXT_MODELS[0]) + '</span>';
    desks.appendChild(el);
  });
  const sel = $('order-agent'); sel.innerHTML = c.agents.map((a, i) => '<option value="' + i + '">' + esc(a.emoji + ' ' + a.name + ' · ' + a.title) + '</option>').join('');
  renderInbox(); renderFeed();
}
function setDesk(i, status, label, pct) {
  const el = $('desk-' + i); if (!el) return;
  el.classList.remove('working', 'done', 'error'); if (status) el.classList.add(status);
  el.querySelector('.status').textContent = label; el.querySelector('.bar i').style.width = (pct || 0) + '%';
}
function nowClock() { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function logFeed(text, at) {
  if (!state.office) return;
  const d = state.office.data; d.feed.push({ t: at || $('office-clock').textContent || nowClock(), text }); d.feed = d.feed.slice(-60);
  saveOffice(state.office.company.slug, d); renderFeed();
}
function renderFeed() {
  const d = state.office.data, ol = $('feed');
  ol.innerHTML = d.feed.length ? d.feed.slice().reverse().map((x) => '<li><time>' + esc(x.t) + '</time><span>' + esc(x.text) + '</span></li>').join('') : '<li><time>—</time><span>Quiet so far. Run a shift or replay the sample day.</span></li>';
}
function renderInbox() {
  const { company: c, data: d } = state.office;
  $('inbox-count').textContent = d.inbox.length; $('shipped-count').textContent = d.decided.length;
  const box = $('inbox'); box.innerHTML = '';
  if (!d.inbox.length) box.innerHTML = '<p class="muted small">Nothing waiting. Finished jobs land here for the owner to decide.</p>';
  d.inbox.forEach((job) => {
    const a = c.agents[job.agent] || c.agents[0];
    const el = document.createElement('article'); el.className = 'job';
    el.innerHTML = '<div class="job-head"><span>' + esc(a.emoji + ' ' + a.name) + '</span><span>·</span><span>' + esc(C.KINDS[a.kind].label) + '</span><span>·</span><span>Day ' + job.day + '</span>' + (job.sample ? '<span class="badge">sample</span>' : job.real ? '<span class="badge ok">agent</span>' : '') + '</div>' +
      '<div class="job-title">' + esc(job.d.title) + '</div><p class="job-sum">' + esc(job.d.summary) + '</p>' +
      (job.d.body ? '<details><summary>Open deliverable</summary><div class="body">' + C.mdLite(job.d.body) + '</div></details>' : '') +
      '<div class="job-q">' + esc(job.d.question) + '</div><div class="job-actions"></div>' +
      '<div class="revise-row" hidden><input class="input" maxlength="200" placeholder="What should change?" /><button class="btn btn-gold" type="button">Send back</button></div>';
    const actions = el.querySelector('.job-actions');
    job.d.options.forEach((opt, oi) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (oi === 0 ? 'btn-gold' : 'btn-ghost'); b.textContent = opt;
      b.addEventListener('click', () => decide(job.id, opt)); actions.appendChild(b);
    });
    const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'btn btn-ghost'; rb.textContent = '↺ Revise…';
    const row = el.querySelector('.revise-row');
    rb.addEventListener('click', () => { row.hidden = !row.hidden; if (!row.hidden) row.querySelector('input').focus(); });
    actions.appendChild(rb);
    const send = () => { const note = row.querySelector('input').value.trim(); if (note) revise(job.id, note); };
    row.querySelector('button').addEventListener('click', send);
    row.querySelector('input').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    box.appendChild(el);
  });
  $('shipped').innerHTML = d.decided.slice().reverse().map((x) => '<li><b>' + esc(x.choice) + '</b> · ' + esc(x.title) + ' <span class="muted">(' + esc(x.agent) + ', day ' + x.day + ')</span></li>').join('');
}
function decide(id, choice) {
  const { company: c, data: d } = state.office;
  const job = d.inbox.find((j) => j.id === id); if (!job) return;
  const a = c.agents[job.agent] || c.agents[0];
  d.inbox = d.inbox.filter((j) => j.id !== id);
  d.decided.push({ title: job.d.title, choice, agent: a.name, day: job.day });
  d.history.push('"' + job.d.question + '" → ' + choice); d.history = d.history.slice(-12);
  saveOffice(c.slug, d); logFeed('🧑‍💼 Owner chose "' + choice + '" on ' + a.name + '\'s ' + job.d.title.toLowerCase().slice(0, 60) + '.');
  renderInbox();
}
async function revise(id, note) {
  const { company: c, data: d } = state.office;
  const job = d.inbox.find((j) => j.id === id); if (!job) return;
  if (!needKey('have an agent redo the work')) return;
  const i = job.agent, a = c.agents[i];
  d.inbox = d.inbox.filter((j) => j.id !== id); saveOffice(c.slug, d); renderInbox();
  logFeed('↺ Sent back to ' + a.name + ': "' + C.clip(note, 80) + '"');
  await runAgent(i, { revise: note, order: job.d.title });
}
async function runAgent(i, opts) {
  const { company: c, data: d } = state.office, a = c.agents[i];
  setDesk(i, 'working', 'Working…', 15);
  const tick = setInterval(() => { const bar = $('desk-' + i) && $('desk-' + i).querySelector('.bar i'); if (bar) bar.style.width = Math.min(90, parseFloat(bar.style.width) + 7) + '%'; }, 600);
  try {
    const res = await callAgent(c, a, C.shiftUserPrompt(c, a, d.day, Object.assign({ history: d.history }, opts || {})));
    const del = C.normaliseDeliverable(res.text, a);
    if (res.usage) { state.shiftCost += C.estimateCost(res.usage.prompt_tokens, res.usage.completion_tokens); $('shift-cost').textContent = '≈ ' + C.formatPollen(state.shiftCost) + ' pollen spent here'; }
    d.inbox.push({ id: randomToken(), agent: i, day: d.day, d: del, real: res.real });
    saveOffice(c.slug, d);
    setDesk(i, 'done', 'Brought a job to the owner', 100);
    logFeed('✅ ' + a.name + ' finished "' + C.clip(del.title, 70) + '" and needs a decision.');
    renderInbox(); renderElevator();
    return true;
  } catch (e) {
    setDesk(i, 'error', 'Stopped', 0);
    logFeed('❌ ' + a.name + ': ' + e.message); toast(e.message, 'err');
    return false;
  } finally { clearInterval(tick); }
}
function runClock(ms) {
  const el = $('office-clock'), t0 = performance.now(), start = 9 * 60, end = 17 * 60 + 30;
  return setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms), m = Math.round(start + (end - start) * k); el.textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, 120);
}
async function runShift(live) {
  if (state.busy || !state.office) return;
  if (live && !needKey('run a live shift')) return;
  state.busy = true; $('run-shift').disabled = $('demo-shift').disabled = true;
  const { company: c, data: d } = state.office;
  logFeed('🌅 Day ' + d.day + ' begins. ' + c.agents.length + ' agents clock in' + (live ? ' (live, on your Pollen).' : ' (sample day, free).'), '09:00');
  const clock = runClock(live ? 14000 : 6500);
  c.agents.forEach((a, i) => setDesk(i, 'working', 'Working…', 5));
  try {
    if (live) {
      // two at a time keeps it gentle on rate limits
      const queue = c.agents.map((_, i) => i); const workers = [0, 1].map(async () => { while (queue.length) await runAgent(queue.shift()); });
      await Promise.all(workers);
    } else {
      for (let i = 0; i < c.agents.length; i++) {
        const a = c.agents[i];
        for (let p = 10; p <= 100; p += 15) { setDesk(i, 'working', 'Working…', p); await sleep(140); }
        const del = a.sample ? C.sampleDeliverable(c, a) : C.normaliseDeliverable({ title: a.task, summary: 'Sample output: connect Pollen and run a live shift to have ' + a.name + ' do this for real.', question: 'Run it live?' }, a);
        d.inbox.push({ id: randomToken(), agent: i, day: d.day, d: del, sample: true });
        saveOffice(c.slug, d); setDesk(i, 'done', 'Brought a job to the owner', 100);
        logFeed('✅ ' + a.name + ' finished "' + C.clip(del.title, 70) + '".');
        renderInbox();
      }
    }
    d.day += 1; saveOffice(c.slug, d);
    logFeed('🌙 Shift over. ' + d.inbox.length + ' job' + (d.inbox.length === 1 ? '' : 's') + ' waiting for ' + (c.tenant && !c.visiting ? 'you' : c.owner) + '.', '17:30');
    $('office-day').textContent = 'Day ' + d.day;
  } finally {
    clearInterval(clock); $('office-clock').textContent = '17:30';
    state.busy = false; $('run-shift').disabled = $('demo-shift').disabled = false; renderElevator();
  }
}
function initOffice() {
  $('office-close').addEventListener('click', closeOffice);
  $('run-shift').addEventListener('click', () => runShift(true));
  $('demo-shift').addEventListener('click', () => runShift(false));
  $('order-form').addEventListener('submit', async (e) => {
    e.preventDefault(); const txt = $('order-text').value.trim(); if (!txt || !state.office) return;
    if (!needKey('give agents orders')) return;
    const i = +$('order-agent').value; $('order-text').value = '';
    logFeed('📝 Order for ' + state.office.company.agents[i].name + ': "' + C.clip(txt, 90) + '"');
    await runAgent(i, { order: txt });
  });
  $('share-floor').addEventListener('click', shareFloor);
  $('hire-agents').addEventListener('click', hireAgents);
}

/* ---------------- lease ---------------- */
function renderLeaseHeader() { $('lease-floor').textContent = 'Floor ' + vacantFloor().n; }
function initLease() {
  $('lease-cat').innerHTML = C.CATEGORIES.map((c) => '<option>' + c + '</option>').join('');
  $('lease-roles').innerHTML = C.ROLE_TEMPLATES.map((r, i) => '<label class="role"><input type="checkbox" name="role" value="' + r.id + '"' + (i < 4 && i !== 0 ? '' : '') + (['researcher', 'outreach', 'analyst'].includes(r.id) ? ' checked' : '') + ' /><span>' + r.emoji + ' ' + esc(r.title) + ' <small>' + esc(C.KINDS[r.kind].label + ': ' + r.focus) + '</small></span></label>').join('');
  $('lease-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target); const roles = fd.getAll('role');
    if (roles.length < 2 || roles.length > 4) { toast('Pick between 2 and 4 agents.', 'err'); return; }
    const draft = { name: fd.get('name'), owner: fd.get('owner'), tagline: fd.get('tagline'), category: fd.get('category'), color: fd.get('color') };
    draft.agents = C.buildStaff(roles, draft);
    let company = C.sanitiseCompany(draft); if (!company) { toast('Add a company name and what it does.', 'err'); return; }
    if (state.tenants.some((t) => t.slug === company.slug) || C.SEED.some((s) => s.slug === company.slug)) company.slug += '-' + Math.random().toString(36).slice(2, 5);
    const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Building manager is reviewing…';
    let note = 'Welcome to Skyhive, ' + company.owner + '. Floor ' + vacantFloor().n + ' is yours: your agents have keys and start today.';
    if (currentKey()) {
      try {
        const j = await post(GEN + '/v1/chat/completions', currentKey(), { model: TEXT_MODELS[0], max_tokens: 200, messages: [
          { role: 'system', content: 'You are the warm, witty building manager of Skyhive, a tower where every floor is a one-person company run with AI agents. Approve the application in at most two sentences, mentioning the floor number and one specific thing the agents could do first. Plain text.' },
          { role: 'user', content: 'Floor ' + vacantFloor().n + ' application. Company: ' + company.name + '. Owner: ' + company.owner + '. Does: ' + company.tagline + '. Staff: ' + company.agents.map((a) => a.name + ' (' + a.title + ')').join(', ') } ] });
        const t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content; if (t) note = C.clip(t.trim(), 300);
      } catch (err) { if (err.status === 401 || err.status === 402) toast(err.message, 'err'); }
    }
    btn.disabled = false; btn.textContent = 'Submit application';
    state.tenants.push(company); saveJson(TENANT_STORE, state.tenants);
    const d = officeData(company.slug); d.feed.push({ t: nowClock(), text: '🔑 Lease approved. ' + note }); saveOffice(company.slug, d);
    e.target.reset(); initLeaseDefaults();
    rebuildFloors();
    const f = state.floors.find((x) => x.company && x.company.slug === company.slug);
    toast('🔑 ' + note, 'ok'); setTab('elevator'); ride(f.n);
    setTimeout(() => openOffice(f.n), state.tower ? 1400 : 200);
  });
}
function initLeaseDefaults() { document.querySelectorAll('#lease-roles input').forEach((x) => { x.checked = ['researcher', 'outreach', 'analyst'].includes(x.value); }); }

async function shareFloor() {
  const c = state.office && state.office.company; if (!c) return;
  const url = redirectUri() + '#floor=' + C.encodeCompany(c);
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: c.name + ' on Skyhive', url }); else { await navigator.clipboard.writeText(url); toast('Share link copied. Anyone who opens it sees your floor in the tower.', 'ok'); } }
  catch (e) { prompt('Copy your floor link:', url); }
}

/* ---------------- real Pollinations agents via device login ---------------- */
let devAbort = null;
async function hireAgents() {
  const c = state.office && state.office.company; if (!c || !c.tenant) return;
  const modal = $('device-modal'); modal.hidden = false; $('dev-status').textContent = 'Requesting a code…'; $('dev-code').textContent = '········';
  const ctl = { stop: false }; devAbort = ctl;
  try {
    let key = state.agentKey;
    if (!key) {
      const body = { scope: 'generate keys' }; if (appKey()) body.client_id = appKey();
      const r = await fetch(ENTER + '/api/device/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('Could not start the device login (' + r.status + ').');
      const dc = await r.json();
      $('dev-code').textContent = dc.user_code; const link = $('dev-link'); link.href = dc.verification_uri_complete || C.deviceAuthorizeUrl(dc.user_code); link.textContent = 'enter.pollinations.ai/device';
      $('dev-status').textContent = 'Waiting for you to approve…';
      const until = Date.now() + (dc.expires_in || 1800) * 1000; let interval = (dc.interval || 5) * 1000;
      while (!key) {
        if (ctl.stop) return; if (Date.now() > until) throw new Error('The code expired. Try again.');
        await sleep(interval); if (ctl.stop) return;
        const t = await fetch(ENTER + '/api/device/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device_code: dc.device_code }) });
        const tj = await t.json().catch(() => ({}));
        if (tj.access_token) key = tj.access_token;
        else if (tj.error === 'slow_down') interval += 5000;
        else if (tj.error && tj.error !== 'authorization_pending') throw new Error('Login failed: ' + tj.error);
      }
      state.agentKey = key;
    }
    $('dev-status').textContent = 'Approved. Creating ' + c.agents.length + ' agents in your account…';
    let existing = null;
    for (let i = 0; i < c.agents.length; i++) {
      const a = c.agents[i], name = C.agentName(c.slug, a);
      const payload = { type: 'prompt_agent', name, title: C.agentTitle(c, a), description: C.clip(a.title + ' for ' + c.name + ' on Skyhive. ' + c.tagline, 1000), systemPrompt: C.systemPromptFor(c, a), baseModel: AGENT_BASE_MODEL, mcpServers: [], visibility: 'private' };
      let res;
      try { res = await post(GEN + '/account/agents', key, payload); }
      catch (e) {
        if (e.status === 401 || e.status === 402) throw e;
        // already exists from an earlier hire: find it and update instead
        if (!existing) { const r = await fetch(GEN + '/account/agents', { headers: { Authorization: 'Bearer ' + key } }); existing = r.ok ? ((await r.json()).data || []) : []; }
        const found = existing.find((x) => x.name === name);
        if (!found) throw e;
        const r2 = await fetch(GEN + '/account/agents/' + encodeURIComponent(found.id), { method: 'PATCH', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ systemPrompt: payload.systemPrompt, baseModel: payload.baseModel, title: payload.title, description: payload.description }) });
        if (!r2.ok) throw new Error(apiErrorText(r2.status, await r2.text()));
        res = await r2.json();
      }
      a.model = res.model || a.model; a.agentId = res.id;
      $('dev-status').textContent = '🐝 ' + a.name + ' is now ' + (a.model || 'an agent') + ' (' + (i + 1) + '/' + c.agents.length + ')';
    }
    const idx = state.tenants.findIndex((t) => t.slug === c.slug); if (idx >= 0) { state.tenants[idx] = c; saveJson(TENANT_STORE, state.tenants); }
    logFeed('🐝 Hired ' + c.agents.length + ' real Pollinations agents: ' + c.agents.map((a) => a.model).filter(Boolean).join(', ') + '. New agents can take a minute or two to answer; until then turns fall back to a text model.');
    modal.hidden = true; renderOffice(); renderElevator(); toast('Your staff are now Pollinations agents in your account.', 'ok');
  } catch (e) {
    $('dev-status').textContent = '❌ ' + e.message;
  }
}
function initDevice() { $('dev-cancel').addEventListener('click', () => { if (devAbort) devAbort.stop = true; $('device-modal').hidden = true; }); }

/* ---------------- shared floor links ---------------- */
function readVisitor() {
  const m = location.hash.match(/^#floor=([A-Za-z0-9_-]+)/); if (!m) return;
  const c = C.decodeCompany(m[1]); if (!c) { toast('That floor link is broken.', 'err'); return; }
  if (state.tenants.some((t) => t.slug === c.slug)) { state.visitSlug = c.slug; return; }
  state.visitor = c; state.visitSlug = c.slug;
}

/* ---------------- boot ---------------- */
async function boot() {
  initAuth(); readVisitor(); initPanel(); initOffice(); initLease(); initDevice();
  rebuildFloors(); updateIndicator(0, 0);
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!gl) throw new Error('no webgl');
    const { createTower } = await import('./scene.js');
    state.tower = createTower($('scene'), {
      preserve: /[?&]shot=1/.test(location.search),
      onPick: (n) => { if (n === state.current && floorByN(n).type === 'company') openOffice(n); else ride(n); },
      onFloorChange: (n, dir) => updateIndicator(n, dir),
      onArrive: () => { ding(); },
      onInteract: () => $('hint').classList.add('gone')
    });
    state.tower.build(state.floors);
    setTimeout(() => $('hint').classList.add('gone'), 7000);
  } catch (e) {
    console.warn('3D unavailable:', e); document.body.classList.add('flat'); $('no3d').hidden = false; $('hint').hidden = true;
  }
  if (state.visitSlug) { const f = state.floors.find((x) => x.company && x.company.slug === state.visitSlug); if (f) { setTimeout(() => ride(f.n), 600); toast('Visiting ' + f.company.name + ' on floor ' + f.n + '. Step inside to meet the team.', 'ok'); } }
  window.__skyhive = { state, ride, openOffice, closeOffice, runShift };
}
boot();
