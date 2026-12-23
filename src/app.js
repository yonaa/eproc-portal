{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fD = s => s ? pd(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const dTo = s => Math.round((pd(s) - TODAY) / 864e5);
const grp = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const rp = n => 'Rp ' + grp(n);
const short = n => n >= 1e9 ? 'Rp ' + (n / 1e9).toFixed(2) + ' bn' : 'Rp ' + (n / 1e6).toFixed(1) + ' M';
const ini = n => n.replace(/^(PT|CV) /, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const rel = s => { const n = dTo(s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`; };

const I = {
  chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>',
  ok: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>',
  warn: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17v.5"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

/* ---------- state ---------- */
const KEY = 'kal-eproc-v1';
let S, pop = null, undoSnap = null, view = { q: '', st: 'all', sort: 'deadline', f: null }, replyTo = null, postErr = '', signErr = '';
const clone = x => JSON.parse(JSON.stringify(x));
const fresh = () => ({ v: 1, user: null, theme: '', layout: 'list', procs: clone(PROCS), pick: {}, hide: {}, bellSeen: '' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const snap = () => undoSnap = JSON.stringify({ procs: S.procs, pick: S.pick });
const P = id => S.procs.find(p => p.id === id), V = id => VENDORS.find(v => v.id === id), staff = id => STAFF.find(s => s.id === id);
const me = () => staff(S.user);
const canAct = () => S.user?.startsWith('s');
const log = (p, a, x = '') => p.log.push({ d: iso(TODAY), by: S.user, a, x });

const ST = {
  draft: ['grey', 'Draft'], open: ['blue', 'Open for offers'], submitted: ['indigo', 'Offers in'], reviewed: ['purple', 'Reviewed'],
  onhold: ['orange', 'On hold'], awarded: ['green', 'Awarded'], closed: ['grey', 'Closed'],
};
const ST_MEAN = { draft: 'Not sent to vendors yet', open: 'Vendors can still send offers', submitted: 'Bidding closed, offers waiting for evaluation', reviewed: 'Evaluation done, ready to award', onhold: 'Paused, see the reason', awarded: 'Vendor chosen, purchase order next', closed: 'Purchase order issued' };
const badge = (h, l, title = '') => `<span class="badge st-${h}" ${title ? `title="${esc(title)}"` : ''}><i></i>${esc(l)}</span>`;
const stB = p => badge(ST[p.st][0], ST[p.st][1], ST_MEAN[p.st]);
const av = (name, c, cls = '') => `<span class="av ${cls}" style="--c:${c}" aria-hidden="true">${esc(ini(name))}</span>`;
const personL = id => { const s = staff(id); return s ? `<a class="lk" href="#procs/person/${id}">${esc(s.name)}</a>` : ''; };
const vendorL = (id, full) => `<a class="lk" href="#v/${id}">${esc(full ? V(id).name : V(id).short)}</a>`;
const whoL = by => by?.startsWith('v:') ? vendorL(by.slice(2), 1) : personL(by);
const whoAv = by => by?.startsWith('v:') ? av(V(by.slice(2)).name, 'var(--h-grey)') : av(staff(by).name, staff(by).c);
const procL = p => `<a class="lk" href="#p/${p.id}">${esc(p.name)}</a>`;
const stars = r => `<span class="stars" aria-hidden="true">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}</span> <span class="num" aria-label="${r} out of 5">${r.toFixed(1)}</span>`;
const months = m => m % 12 === 0 ? plural(m / 12, 'year') : plural(m, 'month');
const best = '<span class="bt">' + I.ok + ' Best</span>';

/* ---------- offers and evaluation ---------- */
const choice = (p, v, i) => S.pick[p.id]?.[v]?.[i] ?? 0;
// The first product is the offer: scores, totals and awards always use it. A product picked in the comparison is only a preview.
const opt = (p, v, i) => p.offers[v]?.items[i]?.[0] || null;
const shown = (p, v, i) => p.offers[v]?.items[i]?.[choice(p, v, i)] || opt(p, v, i);
const previewed = (p, v) => p.items.some((_, i) => shown(p, v, i) !== opt(p, v, i));
const previewTotal = (p, v) => p.items.reduce((a, it, i) => a + it.q * (shown(p, v, i)?.price || 0), 0);
const unitBudget = T => Math.round(T.base * 1.08 / 1e4) * 1e4;
const offered = p => p.inv.filter(v => p.offers[v]);
// Missing items are priced at the highest other offer, so an incomplete package can never look cheaper.
const pkg = (p, v) => {
  const lines = p.items.map((it, i) => opt(p, v, i)), miss = p.items.filter((_, i) => !lines[i]).map(it => TYPES[it.t].n);
  const fill = i => Math.max(0, ...offered(p).map(w => opt(p, w, i)?.price || 0));
  const got = lines.filter(Boolean);
  return { v, lines, miss, total: p.items.reduce((a, it, i) => a + it.q * (lines[i] ? lines[i].price : fill(i)), 0), real: p.items.reduce((a, it, i) => a + (lines[i] ? it.q * lines[i].price : 0), 0),
    lead: Math.max(...got.map(l => l.lead)), warranty: Math.min(...got.map(l => l.warranty)), rating: got.reduce((a, l) => a + l.rating, 0) / got.length, certs: [...new Set(got.flatMap(l => l.certs))] };
};
const evaluate = (p, vs = offered(p)) => {
  const ks = vs.map(v => pkg(p, v)); if (!ks.length) return [];
  const minT = Math.min(...ks.map(k => k.total)), minL = Math.min(...ks.map(k => k.lead)), maxW = Math.max(...ks.map(k => k.warranty));
  ks.forEach(k => { k.parts = { price: minT / k.total * 100, lead: minL / k.lead * 100, warranty: k.warranty / maxW * 100, rating: k.rating / 5 * 100 }; k.score = Object.keys(WEIGHTS).reduce((a, w) => a + k.parts[w] * WEIGHTS[w] / 100, 0); });
  return ks;
};
// Top score goes to the best complete package; an incomplete one cannot be recommended.
const rank = ks => ks.slice().sort((a, b) => (a.miss.length ? 1 : 0) - (b.miss.length ? 1 : 0) || b.score - a.score);
const top = p => rank(evaluate(p))[0];
const offerState = (p, v) => p.award?.v === v ? ['green', 'Awarded'] : p.award ? (p.offers[v] ? ['grey', 'Not chosen'] : ['grey', 'No offer']) : p.offers[v] ? ['indigo', 'Offer in'] : ['draft', 'open'].includes(p.st) ? ['blue', 'Waiting'] : ['red', 'No offer'];

/* ---------- shared UI ---------- */
const ddw = (k, label, items, cls = '', aria = '') => `<div class="ddw"><button type="button" class="dd" data-pop="${k}" aria-haspopup="true" aria-expanded="${pop === k}" ${aria ? `aria-label="${esc(aria)}"` : ''}>${label} ${I.chev}</button>${pop === k ? `<div class="pop ${cls}" role="menu">${items}</div>` : ''}</div>`;
const kpi = (v, l, x, href) => `<a class="kpi" href="#${href}"><span class="v ${String(v).startsWith('Rp') ? 'm' : ''}">${v}</span><span class="l">${esc(l)}</span>${x ? `<span class="x">${x}</span>` : ''}</a>`;
const tabsNav = (items, cur, label) => `<div class="tabs" role="tablist" aria-label="${label}">${items.map(([h, l, k]) => `<a role="tab" href="#${h}" aria-selected="${cur === k}">${l}</a>`).join('')}</div>`;
let tT;
const toast = (msg, undo) => {
  const el = $('#toast'); el.hidden = false;
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="link" id="undo">Undo</button>' : ''}`;
  if (undo) $('#undo').onclick = () => { if (undoSnap) Object.assign(S, JSON.parse(undoSnap)); undoSnap = null; save(); el.hidden = true; reR(); };
  clearTimeout(tT); tT = setTimeout(() => el.hidden = true, 6000);
};
const dlg = (html, onOk, onKey) => {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}</form>`;
  const f = d.querySelector('form');
  f.onsubmit = e => { e.preventDefault(); if (onOk(f) !== false) d.close(); };
  f.onclick = e => { const b = e.target.closest('button,a'); if (b?.hasAttribute('data-x')) { e.preventDefault(); d.close(); } else if (b?.tagName === 'A') d.close(); };
  f.onkeydown = onKey || null;
  if (!d.open) d.showModal();
  f.querySelector('input,textarea,select,button:not([data-x])')?.focus();
};
const dlgBtns = (ok, cls = '') => `<div class="row wrap"><button class="btn ${cls}">${esc(ok)}</button><button type="button" class="btn q" data-x>Cancel</button></div>`;
const reqErr = (f, sel) => { const field = f.querySelector(sel).closest('.field'); field.classList.add('err'); field.querySelector('.em').hidden = false; };
const applyTheme = () => { const a = document.documentElement.dataset.theme; const th = S.theme || a || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); document.body.classList.toggle('light', th === 'light'); };
const demo = '<p class="demo">Demo data. Fictional company, people, vendors and products.</p>';

/* ---------- notifications ---------- */
const notes = () => {
  const out = [];
  S.procs.forEach(p => {
    p.log.filter(e => e.a === 'Offer submitted' && dTo(e.d) >= -3).forEach(e => out.push({ d: e.d, h: 'indigo', w: 'Offer', t: `${V(e.by.slice(2)).short} sent an offer for ${p.name}`, href: `p/${p.id}/compare` }));
    if (p.st === 'open' && dTo(p.deadline) <= 3) out.push({ d: p.deadline, h: 'orange', w: 'Deadline', t: `Offers for ${p.name} close ${rel(p.deadline)}`, href: `p/${p.id}` });
    p.comments.filter(c => !c.parent && c.by.startsWith('v:') && !p.comments.some(r => r.parent === c.id)).forEach(c => out.push({ d: c.d, h: 'blue', w: 'Question', t: `${V(c.by.slice(2)).short} asked about ${p.name}`, href: `p/${p.id}/talk` }));
  });
  return out.sort((a, b) => b.d.localeCompare(a.d));
};
const bellKey = () => notes().map(n => n.href + n.d).join('|');

/* ---------- shell ---------- */
const route = () => location.hash.slice(1) || 'procs';
const shell = () => { applyDens();
  const r = route(), u = me(), ns = notes(), unseen = ns.length && S.bellSeen !== bellKey();
  $('#top').innerHTML = `<a class="logo" href="#procs" aria-label="Kalandra eProcurement, home" style="text-decoration:none"><b></b><span class="lt">Kalandra</span> <small>eProcurement</small></a>
  <nav id="nav" aria-label="Main">${[['procs', 'Procurements', /^(procs|p\/)/], ['vendors', 'Vendors', /^(vendors|v\/)/]].map(([h, l, re]) => `<a href="#${h}" class="${re.test(r) ? 'on' : ''}" ${re.test(r) ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <span class="sp"></span>
  <button class="ghost" data-act="cmdk" aria-label="Search (Ctrl K)" title="Search (Ctrl K)">${I.search}</button>
  <div class="ddw"><button class="ghost" data-pop="bell" aria-label="Notifications${unseen ? ', new' : ''}" aria-haspopup="true" aria-expanded="${pop === 'bell'}">${I.bell}${unseen ? '<span class="dot"></span>' : ''}</button>${pop === 'bell' ? `<div class="pop" role="menu" style="width:min(340px,calc(100vw - 30px))"><div class="over" style="padding:8px 12px">Notifications</div>${ns.length ? ns.slice(0, 8).map(n => `<a role="menuitem" href="#${n.href}" class="row" style="padding:8px 12px;border-radius:10px;color:var(--text);text-decoration:none;align-items:flex-start">${badge(n.h, n.w)}<span class="s">${esc(n.t)}<br><span class="muted">${fD(n.d)}</span></span></a>`).join('') : '<p class="s muted" style="padding:8px 12px">Nothing new.</p>'}</div>` : ''}</div>
  <div class="ddw"><button class="dd" data-pop="me" aria-haspopup="true" aria-expanded="${pop === 'me'}" aria-label="Account: ${esc(u.name)}">${av(u.name, u.c)}<span class="dsk">${esc(u.name.split(' ')[0])}</span> ${I.chev}</button>${pop === 'me' ? `<div class="pop" role="menu">
    <div style="padding:8px 12px"><div class="strong">${esc(u.name)}</div><div class="s muted">${esc(u.role)}</div></div>
    ${densMenu()}<div class="over" style="padding:6px 12px">Theme</div>${[['', 'System'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => `<button role="menuitemradio" aria-checked="${S.theme === k}" data-theme="${k}">${l}</button>`).join('')}
    <div class="over" style="padding:6px 12px">Demo</div><button role="menuitem" data-act="signout">Switch account</button><button role="menuitem" data-act="reset">Reset demo data<small>Undo stays available for 6 seconds</small></button></div>` : ''}</div>`;
};

/* ---------- sign in ---------- */
const signin = () => `<div class="signin card">
  <div class="logo"><b></b>Kalandra <small>eProcurement</small></div>
  <h1 style="font-size:24px">Sign in</h1>
  <form id="sf" class="col" style="gap:14px" novalidate>
    <label class="field ${signErr ? 'err' : ''}" for="se"><span>Work email</span><input id="se" type="email" autocomplete="username" value="nadia.purba@kalandra.example">${signErr ? `<span class="em">${esc(signErr)}</span>` : ''}</label>
    <label class="field" for="sp"><span>Password</span><input id="sp" type="password" autocomplete="current-password" value="demo-password"></label>
    <button class="btn">Sign in</button>
  </form>
  <div class="col" style="gap:6px"><div class="over">Demo accounts</div>${STAFF.map(s => `<button class="btn q sm" data-as="${s.id}" style="justify-content:flex-start">${av(s.name, s.c)} ${esc(s.name)} <span class="muted s ell">${esc(s.role)}</span></button>`).join('')}
  <p class="s muted">Procurement team members can publish, evaluate and award. Requesters follow their requests and ask questions.</p></div>
  ${demo}</div>`;

/* ---------- procurement list ---------- */
const matchF = p => !view.f || (view.f[0] === 'person' ? p.owner === view.f[1] || p.req === view.f[1] : view.f[0] === 'vendor' ? p.inv.includes(view.f[1]) : p.items.some(i => i.t === view.f[1]));
const fName = () => view.f[0] === 'person' ? staff(view.f[1])?.name : view.f[0] === 'vendor' ? V(view.f[1])?.name : TYPES[view.f[1]]?.n;
const SORTS = { deadline: 'Deadline, soonest first', newest: 'Newest first', budget: 'Budget, highest first' };
const procs = () => {
  const q = view.q.trim().toLowerCase();
  const base = S.procs.filter(p => matchF(p) && (!q || (p.no + ' ' + p.name + ' ' + p.dept + ' ' + staff(p.req).name + ' ' + staff(p.owner).name + ' ' + p.inv.map(v => V(v).name).join(' ')).toLowerCase().includes(q)));
  const cnt = k => base.filter(p => k === 'all' || p.st === k).length;
  const live = p => ['open', 'submitted', 'reviewed', 'onhold', 'draft'].includes(p.st) ? 0 : 1;
  const rows = base.filter(p => view.st === 'all' || p.st === view.st).sort(view.sort === 'newest' ? (a, b) => b.created.localeCompare(a.created) : view.sort === 'budget' ? (a, b) => b.budget - a.budget : (a, b) => live(a) - live(b) || (live(a) ? b.deadline.localeCompare(a.deadline) : a.deadline.localeCompare(b.deadline)));
  const all = S.procs, won = all.filter(p => p.award), spend = won.reduce((a, p) => a + pkg(p, p.award.v).real, 0), bud = won.reduce((a, p) => a + p.budget, 0);
  return `<div class="title"><div><h1>Procurements</h1><p class="muted">${CO.name} · ${plural(all.length, 'procurement')}</p></div></div>
  <div class="kpis">${kpi(all.filter(p => p.st === 'open').length, 'Open for offers', 'Vendors can still send offers', 'procs/st/open')}${kpi(all.filter(p => p.st === 'submitted').length, 'Waiting for evaluation', 'Bidding closed, offers in', 'procs/st/submitted')}${kpi(all.filter(p => p.st === 'onhold').length, 'On hold', 'Each has a reason', 'procs/st/onhold')}${kpi(short(bud - spend), 'Saved against budget', `${plural(won.length, 'award')}: ${short(spend)} of ${short(bud)}`, 'procs/st/awarded')}</div>
  <div class="card">
    <div class="fbar"><input class="search" id="pq" type="search" placeholder="Search name, ID, vendor, person" aria-label="Search procurements" value="${esc(view.q)}">
    ${ddw('sort', `<span class="s muted">Sort</span> <span class="ell">${SORTS[view.sort]}</span>`, Object.entries(SORTS).map(([k, l]) => `<button role="menuitemradio" aria-checked="${view.sort === k}" data-sort="${k}">${l}</button>`).join(''), 'l')}
    <span class="sp"></span><div class="sg" role="group" aria-label="Layout">${[['list', 'List'], ['cards', 'Cards']].map(([k, l]) => `<button aria-pressed="${S.layout === k}" data-layout="${k}">${l}</button>`).join('')}</div></div>
    ${view.f ? `<div class="row wrap"><span class="s muted">Showing procurements for</span><span class="chip" aria-pressed="true" style="display:inline-flex;align-items:center;gap:6px">${esc(fName())} <a class="link" href="#procs" aria-label="Clear filter">${I.x}</a></span></div>` : ''}
    <div class="chips" role="group" aria-label="Status">${['all', ...Object.keys(ST)].map(k => `<button class="chip" aria-pressed="${view.st === k}" data-st="${k}">${k === 'all' ? 'All' : ST[k][1]}<span class="n">${cnt(k)}</span></button>`).join('')}</div>
    ${!rows.length ? `<div class="empty"><p class="strong">No procurements match.</p><button class="btn q sm" data-act="clear">Clear search and filters</button></div>` : S.layout === 'cards' ? cardsView(rows) : listView(rows)}
  </div>${demo}`;
};
const dl = p => `<span class="${p.st === 'open' && dTo(p.deadline) <= 3 ? 'w-t strong' : ''}">${fD(p.deadline)}</span>${p.st === 'open' || p.st === 'draft' ? `<br><span class="s muted">${rel(p.deadline)}</span>` : ''}`;
const listView = rows => `<div class="scroll"><table class="tbl stk"><thead><tr><th>ID</th><th>Procurement</th><th>Requested by</th><th>Owner</th><th>Offer deadline</th><th class="r">Budget</th><th class="r">Offers</th><th>Status</th></tr></thead><tbody>
  ${rows.map(p => `<tr><td data-l="ID" class="num s" style="white-space:nowrap">${p.no}</td><td data-l="Procurement">${procL(p)}<br><span class="s muted">${esc(p.dept)} · ${plural(p.items.length, 'item')}</span></td><td data-l="Requested by">${personL(p.req)}</td><td data-l="Owner">${personL(p.owner)}</td><td data-l="Deadline">${dl(p)}</td><td data-l="Budget" class="r num">${short(p.budget)}</td><td data-l="Offers" class="r num">${offered(p).length}/${p.inv.length}</td><td data-l="Status">${stB(p)}</td></tr>`).join('')}</tbody></table></div>`;
const cardsView = rows => `<div class="cards">${rows.map(p => { const last = p.comments.at(-1); return `<article class="pcard">
  <div class="head"><span class="num s muted">${p.no}</span>${stB(p)}</div>
  <h3>${procL(p)}</h3>
  <div class="meta"><span>${esc(p.dept)}</span><span>Deadline ${fD(p.deadline)}</span><span>${short(p.budget)}</span><span>Offers ${offered(p).length}/${p.inv.length}</span></div>
  ${last ? `<div class="last"><div class="row s">${whoAv(last.by)}<span class="ell">${whoL(last.by)}</span><span class="muted" style="flex:none">${fD(last.d)}</span></div><p style="margin-top:6px" class="ell">${esc(last.text)}</p></div>` : '<div class="last muted s">No questions yet.</div>'}
  <footer><span class="row s">${av(staff(p.owner).name, staff(p.owner).c)} ${personL(p.owner)}</span><span class="row"><a class="link s" href="#p/${p.id}/talk">${plural(p.comments.length, 'message')}</a><a class="btn sm" href="#p/${p.id}">Details</a></span></footer></article>`; }).join('')}</div>`;

/* ---------- procurement detail ---------- */
const actions = (p, onCompare) => {
  if (!canAct()) return '';
  const b = (act, l, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" data-p="${p.id}">${l}</button>`;
  return { draft: b('publish', 'Publish to vendors'), open: b('closebid', 'Close bidding now', 'q'), submitted: b('review', 'Mark evaluation reviewed') + b('hold', 'Put on hold', 'q'), reviewed: (onCompare ? '' : `<a class="btn sm" href="#p/${p.id}/compare">Choose a vendor</a>`) + b('hold', 'Put on hold', 'q'), onhold: b('resume', 'Resume'), awarded: b('closep', 'Purchase order issued, close'), closed: '' }[p.st];
};
const detail = (id, tab = '', sub) => {
  const p = P(id); if (!p) return `<div class="empty"><p class="strong">Procurement not found.</p><a class="btn sm" href="#procs">Back to procurements</a></div>`;
  const cmp = tab === 'compare' && offered(p).length;
  const body = cmp ? '' : tab === 'compare' ? noOffers(p) : tab === 'talk' ? talk(p) : tab === 'log' ? activity(p) : overview(p);
  const intro = `<a class="link s" href="#procs">← Procurements</a>
  <div class="title"><div class="col" style="gap:6px"><span class="num s muted">${p.no}</span><h1>${esc(p.name)}</h1><div class="row wrap">${stB(p)}<span class="s muted">${esc(ST_MEAN[p.st])}</span></div></div><div class="row wrap noprint">${actions(p, cmp)}</div></div>
  ${p.st === 'onhold' ? `<div class="note w">${I.warn}<div><div class="strong">On hold</div><div class="s">${esc(p.hold)}</div></div></div>` : ''}
  ${p.award ? `<div class="note ok">${I.ok}<div><div class="strong">Awarded to ${vendorL(p.award.v, 1)} for ${rp(pkg(p, p.award.v).real)}</div><div class="s">By ${personL(p.award.by)} on ${fD(p.award.d)}${p.award.note ? '. Reason: ' + esc(p.award.note) : ''}</div></div></div>` : ''}
  ${tabsNav([['', 'Overview'], ['compare', 'Compare offers'], ['talk', `Questions <span class="num muted">${p.comments.length}</span>`], ['log', 'Activity']].map(([k, l]) => [`p/${p.id}${k ? '/' + k : ''}`, l, k]), tab, 'Procurement sections')}`;
  if (cmp) { const c = compare(p, sub); return `<div class="cg"><div class="cgl">${intro}${c.side}</div><section class="cgr" aria-label="Comparison">${c.main}</section></div>${demo}`; }
  return `${intro}${body}${demo}`;
};
const overview = p => {
  const ev = evaluate(p), full = ev.filter(k => !k.miss.length).map(k => k.real), low = full.length ? Math.min(...full) : 0;
  return `<div class="g2"><section class="card"><h2>Request</h2><dl class="dl">
    <dt>Requested by</dt><dd>${personL(p.req)} · ${esc(staff(p.req).role)}</dd><dt>Department</dt><dd>${esc(p.dept)}</dd><dt>Owner</dt><dd>${personL(p.owner)}</dd>
    <dt>Created</dt><dd>${fD(p.created)}</dd><dt>Offer deadline</dt><dd>${fD(p.deadline)} <span class="muted">(${rel(p.deadline)})</span></dd>
    <dt>Budget</dt><dd class="num">${rp(p.budget)}</dd>${low ? `<dt>Lowest complete offer</dt><dd><span class="num">${rp(low)}</span> <span class="${low <= p.budget ? 'ok-t' : 'd-t'} strong">${low <= p.budget ? Math.round((1 - low / p.budget) * 100) + '% under budget' : Math.round((low / p.budget - 1) * 100) + '% over budget'}</span></dd>` : ''}</dl></section>
  <section class="card"><div class="head"><h2>Vendors</h2>${ev.length > 1 ? `<a class="btn sm" href="#p/${p.id}/compare">Compare ${ev.length} offers</a>` : ''}</div>
    <table class="tbl stk"><thead><tr><th>Vendor</th><th>Offer</th><th class="r">Package</th></tr></thead><tbody>${p.inv.map(v => { const [h, l] = offerState(p, v), k = ev.find(x => x.v === v); return `<tr><td data-l="Vendor">${vendorL(v, 1)}<br><span class="s muted">${esc(V(v).city)}</span></td><td data-l="Offer">${badge(h, l)}${p.offers[v] ? `<br><span class="s muted">${fD(p.offers[v].at)}</span>` : ''}</td><td data-l="Package" class="r num">${k ? rp(k.real) + (k.miss.length ? `<br><span class="s w-t">Missing ${esc(k.miss.join(', '))}</span>` : '') : '—'}</td></tr>`; }).join('')}</tbody></table></section></div>
  <section class="card"><h2>Items</h2><table class="tbl stk"><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Budget per unit</th><th class="r">Offers</th><th class="r">Lowest unit price</th></tr></thead><tbody>
  ${p.items.map((it, i) => { const T = TYPES[it.t], os = offered(p).map(v => p.offers[v].items[i]).filter(Boolean), lo = os.length ? Math.min(...os.flat().map(o => o.price)) : 0; return `<tr><td data-l="Item"><a class="lk" href="#p/${p.id}/compare/${i + 1}">${esc(T.n)}</a><br><span class="s muted">${esc(CATS[T.cat])} · <a class="link" href="#procs/type/${it.t}">other requests</a></span></td><td data-l="Qty" class="r num">${it.q}</td><td data-l="Budget per unit" class="r num">${rp(unitBudget(T))}</td><td data-l="Offers" class="r num">${os.length}/${p.inv.length}</td><td data-l="Lowest" class="r num">${lo ? rp(lo) : '—'}</td></tr>`; }).join('')}</tbody></table></section>`;
};

/* ---------- comparison ---------- */
const noOffers = p => `<div class="card empty"><p class="strong">No offers yet.</p><p class="muted">${p.st === 'draft' ? 'Publish the procurement to invite vendors.' : `Offers close ${fD(p.deadline)}.`}</p></div>`;
// Own line art, one drawing per item type: [shape, extra detail for every other product]. Drawn on 64 × 48.
const ART = {
  chair: ['M24 5h16l-2 19H26zM22 24h20v5H22zM32 29v9M20 43l12-5 12 5M32 38v6', 'M19 17v8M45 17v8M17 17h5M42 17h5'],
  desk: ['M8 14h48v4H8zM12 18v25M52 18v25', 'M36 18h16v13H36zM36 24h16'],
  sofa3: ['M10 12h44v14H10zM6 20h6v18H6zM52 20h6v18h-6zM12 26h40v12H12zM10 38v4M54 38v4', 'M25 26v12M39 26v12M25 12v14M39 12v14'],
  sofa2: ['M16 12h32v14H16zM12 20h6v18h-6zM46 20h6v18h-6zM18 26h28v12H18zM16 38v4M48 38v4', 'M32 12v26'],
  beanbag: ['M27 9c3-3 7-3 10 0 3 8 15 14 15 25 0 8-40 8-40 0 0-11 12-17 15-25z', 'M30 9c-3 10-6 17-6 30M35 9c3 10 5 17 5 30'],
  cabinet: ['M20 4h24v40H20zM20 14h24M20 24h24M20 34h24M29 9h6M29 19h6M29 29h6M29 39h6', 'M40 8v2'],
  mtable: ['M10 14h44l6 9H4zM14 23v19M50 23v19', 'M28 17h8v3h-8zM24 23v13M40 23v13'],
  laptop: ['M15 9h34v24H15zM8 33h48l-4 6H12z', 'M20 14h24v14H20z'],
  monitor: ['M9 6h46v28H9zM32 34v8M22 42h20', 'M9 29h46M32 31v1'],
  ups: ['M6 14h52v20H6zM12 20h14v8H12zM34 20h4M34 28h4M44 20h4M44 28h4', 'M6 34v4M58 34v4M53 20v8'],
  rack: ['M10 4v40M54 4v40M10 14h44M10 27h44M10 40h44', 'M18 6h11v8H18zM35 19h12v8H35zM18 32h11v8H18z'],
  hpt: ['M14 6h10M19 6v24M14 24h10v12H14zM24 32h32v4H24zM17 40a3 3 0 1 0 6 0 3 3 0 1 0-6 0M48 39a2 2 0 1 0 4 0 2 2 0 1 0-4 0', 'M12 10h14'],
};
const art = (t, name, w = 80) => { const n = [...name].reduce((a, c) => a + c.charCodeAt(0), 0); return `<svg class="art" aria-hidden="true" width="${w}" height="${w * .75}" viewBox="0 0 64 48" style="--c:var(--h-${['grey', 'blue', 'orange', 'indigo', 'green', 'red'][n % 6]})"><path d="${ART[t][0]}"/>${n % 2 ? `<path d="${ART[t][1]}"/>` : ''}</svg>`; };
const starBar = r => `<span class="st5" style="--r:${r}" aria-hidden="true">★★★★★</span>`;
const chg = (up, good, text) => `<span class="chg ${good ? 'ok-t' : 'd-t'}"><i aria-hidden="true">${up ? '▲' : '▼'}</i> ${text}</span>`;
const against = (n, base, words) => n === base ? '' : chg(n > base, n < base, `${Math.max(1, Math.round(Math.abs(n / base - 1) * 100))}% ${words[n > base ? 0 : 1]}`);
const offerNo = (p, v) => `No. ${p.id.slice(1)}-${String(p.inv.indexOf(v) + 1).padStart(2, '0')}`;

// Returns the left block (vendors, score, award) and the comparison card.
const compare = (p, sub) => {
  const all = offered(p), hidden = S.hide[p.id] || [], vs = all.filter(v => !hidden.includes(v)), tab = Math.min(+sub || 0, p.items.length), ev = evaluate(p, vs), topV = rank(ev)[0]?.v, many = vs.length > 1;
  const awardable = canAct() && ['submitted', 'reviewed'].includes(p.st), wonC = v => p.award?.v === v ? 'won' : '';
  const bestOf = (vals, dir) => { const ok = vals.filter(x => x != null); if (vs.length < 2 || ok.length < 2) return () => false; const b = dir < 0 ? Math.min(...ok) : Math.max(...ok); if (ok.every(x => x === b)) return () => false; return x => x != null && x === b; };
  // One row: cells are [value, unit, extra] or null when not offered. The first column only holds the row name for screen readers.
  const row = (cap, cells, vals, dir, long) => { const isB = dir ? bestOf(vals, dir) : () => false; return `<tr><th scope="row"><span class="sr">${cap}</span></th>${cells.map((c, i) => { if (!c) return '<td class="miss">Not offered</td>'; const b = isB(vals?.[i]), cc = `<span class="cc"><span aria-hidden="true">${cap}</span>${b ? ' ' + best : ''}</span>`;
    return `<td class="${b ? 'best' : ''} ${wonC(vs[i])} ${long ? 'long' : ''}">${long ? `${cc}<span class="ct">${c[0]}</span>` : `<span class="cv">${c[0]}</span>${c[1] || c[2] ? `<span class="cu">${c[1] || ''} ${c[2] || ''}</span>` : ''}${cc}`}</td>`; }).join('')}</tr>`; };
  // Free text: a number with a unit is split, short text stays large, longer text goes left-aligned under its caption.
  const textRow = (cap, ts) => {
    const m = ts.map(t => t && /^([\d.,]+(?: × [\d.,]+)*) ([a-zA-Z]+)$/.exec(t)), got = ts.filter(Boolean);
    if (got.length && ts.every((t, i) => !t || m[i])) return row(cap, m.map(x => x && [x[1].replace(/ × /g, '<small> × </small>'), x[2]]));
    return row(cap, ts.map(t => t && [esc(t)]), null, 0, got.some(t => t.length > 15));
  };
  const time = m => months(m).split(' '), certs = c => [esc(c[0]), esc(c.slice(1).join(', '))], dayY = d => { const x = fD(d).split(' '); return [x.slice(0, 2).join(' '), x[2]]; };
  const col0 = l => `<th class="c0"><span class="sr">${l}</span></th>`;
  let head, body, foot = '';
  if (!tab) {
    const rB = bestOf(ev.map(k => +k.rating.toFixed(1)), 1);
    head = `<tr>${col0('Measure')}${ev.map(k => { const v = k.v, r = +k.rating.toFixed(1); return `<th scope="col" class="vh ${rB(r) ? 'best' : ''} ${wonC(v)}"><div><a class="vn" href="#v/${v}" title="${esc(V(v).name)}">${esc(V(v).short)}</a><span class="cu">${offerNo(p, v)}</span><span class="cc">${fD(p.offers[v].at)}</span><span class="room">${p.award?.v === v ? badge('green', 'Awarded') : v === topV && many ? badge('indigo', 'Top score') : ''}</span>${starBar(r)}<span class="cc"><span class="sr">Average rating </span><b class="strong">${r.toFixed(1)}</b> of 5${rB(r) ? ' ' + best : ''}</span></div></th>`; }).join('')}</tr>`;
    body = row('Score', ev.map(k => [k.score.toFixed(1), 'of 100', k.miss.length ? '<span class="cx w-t">Incomplete, cannot be top</span>' : '']), ev.map(k => k.miss.length ? undefined : +k.score.toFixed(1)), 1)
      + row('Package total', ev.map(k => [grp(k.real), 'rupiah', k.miss.length ? `<span class="cx">Scored as ${rp(k.total)}</span>` : '']), ev.map(k => k.miss.length ? undefined : k.total), -1)
      + row('Against budget', ev.map(k => [grp(Math.abs(k.real - p.budget)), 'rupiah', against(k.real, p.budget, ['over', 'under'])]))
      + row('Items offered', ev.map(k => [`${p.items.length - k.miss.length}<small> of </small>${p.items.length}`, plural(p.items.length, 'item').split(' ')[1], k.miss.length ? `<span class="cx w-t">Missing ${esc(k.miss.join(', '))}</span>` : '']))
      + row('Longest lead time', ev.map(k => [k.lead, 'days']), ev.map(k => k.lead), -1)
      + row('Shortest warranty', ev.map(k => time(k.warranty)), ev.map(k => k.warranty), 1)
      + row('Certification', ev.map(k => certs(k.certs)))
      + row('Payment', vs.map(v => [esc(p.offers[v].pay)]), null, 0, 1) + row('Offer valid until', vs.map(v => dayY(p.offers[v].valid))) + row('Vendor note', vs.map(v => [esc(p.offers[v].note) || 'No note']), null, 0, 1);
  } else {
    const i = tab - 1, it = p.items[i], T = TYPES[it.t], os = vs.map(v => shown(p, v, i)), off = vs.map(v => opt(p, v, i)), val = f => os.map((o, k) => o ? f(o, off[k], o !== off[k]) : null);
    head = `<tr class="slim">${col0(esc(T.n))}${vs.map(v => `<th scope="col" class="${wonC(v)}"><a class="vn" href="#v/${v}">${esc(V(v).short)}</a></th>`).join('')}</tr>
    <tr class="prod"><th scope="row" class="c0"><span class="sr">Product</span></th>${vs.map((v, k) => { const list = p.offers[v].items[i], cur = os[k], key = `opt-${v}-${i}`; if (!list) return '<td class="miss">Not offered</td>';
      return `<td class="${pop === key ? 'on' : ''}">${pop === key ? '<i class="dim"></i>' : ''}${ddw(key, `<span class="pn">${esc(cur.name)}</span>`, list.map((o, j) => `<button type="button" role="menuitemradio" aria-checked="${o === cur}" data-opt="${j}" data-v="${v}" data-i="${i}" data-p="${p.id}">${art(it.t, o.name, 32)}<span class="on"><span class="strong ell">${esc(o.name)}</span><small>${rp(o.price)}${j ? '' : ', as offered'}</small></span>${o === cur ? I.ok : ''}</button>`).join(''), k === 0 ? 'l' : k === vs.length - 1 ? '' : 'mid', `Product from ${V(v).short}: ${cur.name}. Preview another`)}</td>`; }).join('')}</tr>`;
    const days = (a, b, w) => a === b ? '' : chg(a > b, w ? a > b : a < b, `${w ? months(Math.abs(a - b)) : plural(Math.abs(a - b), 'day')} vs offer`);
    body = `<tr class="pic"><th scope="row"><span class="sr">Picture</span></th>${os.map((o, k) => o ? `<td class="${wonC(vs[k])}">${art(it.t, o.name)}${o !== off[k] ? `<span class="cx">${badge('orange', 'Preview')}</span>` : ''}</td>` : '<td class="miss">Not offered</td>').join('')}</tr>`
      + row('Unit price', val((o, b, pv) => [grp(o.price), 'rupiah', pv ? against(o.price, b.price, ['vs offer', 'vs offer']) : against(o.price, unitBudget(T), ['over budget', 'under budget'])]), val(o => o.price), -1)
      + row(`Line total, ${it.q} units`, val(o => [grp(o.price * it.q), 'rupiah']))
      + T.rows.map(r => textRow(esc(r), val(o => o.spec[r]))).join('')
      + row('Lead time', val((o, b) => [o.lead, 'days', days(o.lead, b.lead)]), val(o => o.lead), -1) + row('Warranty period', val((o, b) => [...time(o.warranty), days(o.warranty, b.warranty, 1)]), val(o => o.warranty), 1)
      + row('Rating', val(o => [o.rating.toFixed(1), starBar(o.rating), `<span class="cx">${plural(o.reviews, 'review')}</span>`]), val(o => o.rating), 1) + row('Certification', val(o => certs(o.certs)));
    foot = `<div class="row wrap s muted cfoot"><span class="grow">Choosing another product is a preview. The offer, scores and award stay the same.</span>${vs.some(v => previewed(p, v)) ? `<button class="btn q sm" data-act="unpreview" data-p="${p.id}">Show offered products</button>` : ''}</div>`;
  }
  const full = ev.map(k => k.miss.length ? undefined : k.total), lo = bestOf(full, -1), fast = bestOf(ev.map(k => k.lead), -1), war = bestOf(ev.map(k => k.warranty), 1);
  const side = `<section class="card vl"><div class="head"><h2>${awardable ? 'Choose a vendor' : 'Vendors'}</h2>${all.length > 2 ? '<span class="s muted">Tick to compare</span>' : ''}</div><ul aria-label="Vendors to compare">${all.map(v => { const n = vs.indexOf(v), k = ev[n], nm = esc(V(v).short);
    const good = k && many ? [v === topV && 'Top score', lo(full[n]) && 'Lowest total', fast(k.lead) && 'Shortest lead time', war(k.warranty) && 'Longest warranty'].filter(Boolean) : [];
    return `<li>${all.length > 2 ? `<button class="vt" aria-pressed="${!!k}" data-hide="${v}" data-p="${p.id}"><i>${k ? I.ok : ''}</i>${nm}</button>` : `<span class="strong">${nm}</span>`}${awardable && k ? `<button class="btn sm" data-act="award" data-p="${p.id}" data-v="${v}" aria-label="Award to ${nm}">Award</button>` : p.award?.v === v ? badge('green', 'Awarded') : ''}
    ${k ? `<div class="vf"><span>Score <b class="strong">${k.score.toFixed(1)}</b></span><span>${rp(k.real)}</span></div>` : '<div class="vf muted">Not in the comparison</div>'}
    ${good.length ? `<div class="vf ok-t">${I.ok} ${good.join(', ')}</div>` : ''}${k?.miss.length ? `<div class="vf w-t">Missing ${esc(k.miss.join(', '))}</div>` : ''}${k && previewed(p, v) ? `<div class="vf muted">Preview total ${rp(previewTotal(p, v))}, not saved to the offer</div>` : ''}</li>`; }).join('')}</ul></section>
  <details class="card"><summary class="strong" style="cursor:pointer">How the score works</summary><div class="col"><p class="s">Each package uses the product the vendor offered first; previews do not count. Missing items are priced at the highest other offer for that item, so an incomplete package can never look cheaper.</p>${Object.entries(WEIGHTS).map(([k, w]) => `<div class="wbar"><span>${{ price: 'Package price', lead: 'Lead time', warranty: 'Warranty', rating: 'Rating' }[k]}</span><span class="track"><i style="width:${w * 2}%"></i></span><span class="num s">${w}%</span></div>`).join('')}<p class="s muted">Lowest price, shortest lead time, longest warranty and highest rating each score 100; the others score in proportion.</p></div></details>`;
  const main = `${tabsNav(['Package', ...p.items.map(it => `${TYPES[it.t].n.replace(/ \(.*/, '')} ×${it.q}`)].map((l, i) => [`p/${p.id}/compare/${i}`, esc(l), i]), tab, 'Package or item').replace('class="tabs"', 'class="tabs itabs"')}
  <div class="cmpw" tabindex="0" role="region" aria-label="Vendor columns, scroll to see more"><table class="ctab" style="--n:${vs.length}"><caption class="sr">${tab ? esc(TYPES[p.items[tab - 1].t].n) : 'Package'}, ${plural(vs.length, 'vendor')} side by side</caption><thead>${head}</thead><tbody>${body}</tbody></table></div>${foot}`;
  return { side, main };
};
const awardDlg = (p, v) => {
  const k = evaluate(p).find(x => x.v === v), t = top(p), notTop = t.v !== v;
  dlg(`<h2>Award to ${esc(V(v).name)}?</h2><p>${esc(p.name)}: ${rp(k.real)}${k.miss.length ? `, without ${esc(k.miss.join(', '))}` : ''}.</p>
  ${notTop ? `<div class="note w">${I.warn}<p class="s">${esc(V(t.v).short)} is the recommended package (score ${t.score.toFixed(1)}, this one ${k.score.toFixed(1)}${k.miss.length ? ", incomplete" : ""}). Write down why you chose differently, for the audit trail.</p></div>` : ''}
  <label class="field" for="an"><span class="${notTop ? 'req' : ''}">Reason ${notTop ? '' : '<span class="hint">(optional)</span>'}</span><textarea id="an"></textarea><span class="em" hidden>Write a reason before awarding.</span></label>
  ${dlgBtns('Award')}`, f => {
    const note = f.querySelector('#an').value.trim();
    if (notTop && !note) { reqErr(f, '#an'); return false; }
    snap(); p.st = 'awarded'; p.award = { v, by: S.user, d: iso(TODAY), note }; log(p, 'Awarded to ' + V(v).name, note); save(); toast(`Awarded to ${V(v).short}`, 1); reR();
  });
};

/* ---------- questions and activity ---------- */
const msg = (c, reply) => `<div class="msg ${reply ? 'reply' : ''}">${whoAv(c.by)}<div><div class="who">${whoL(c.by)}<span class="s muted">${c.by.startsWith('v:') ? 'Vendor' : esc(staff(c.by).role)} · ${fD(c.d)}</span></div><p>${esc(c.text)}</p></div></div>`;
const form = (p, parent) => `<form id="cf" data-p="${p.id}" ${parent ? `data-parent="${parent}"` : ''} class="col" style="${parent ? 'margin-left:38px' : 'border-top:1px solid var(--line2);padding-top:14px'}">
  <label class="field ${postErr ? 'err' : ''}" for="ct"><span>${parent ? 'Reply' : 'Post a note or answer'}</span><textarea id="ct" placeholder="${parent ? 'Write a reply' : 'Visible to the team and invited vendors'}"></textarea>${postErr ? `<span class="em">${esc(postErr)}</span>` : ''}</label>
  <div class="row"><button class="btn sm">Post</button>${parent ? '<button type="button" class="btn q sm" data-reply="">Cancel</button>' : ''}</div></form>`;
const talk = p => {
  const roots = p.comments.filter(c => !c.parent), canReply = canAct() || S.user === p.req;
  return `<section class="card"><div class="head"><h2>Questions and answers</h2><span class="s muted">Every invited vendor sees the answers, so all get the same information.</span></div>
  ${roots.length ? roots.map(c => msg(c) + p.comments.filter(r => r.parent === c.id).map(r => msg(r, 1)).join('') + (replyTo === c.id ? form(p, c.id) : canReply ? `<div style="margin-left:38px;padding:4px 0 8px"><button class="link s" data-reply="${c.id}">Reply</button></div>` : '')).join('') : '<p class="muted">No questions yet.</p>'}
  ${replyTo ? '' : form(p)}</section>`;
};
const activity = p => `<section class="card"><h2>Activity</h2><ol class="tl">${p.log.slice().reverse().map((e, i) => `<li class="${i ? 'done' : 'cur'}"><span class="dt"></span><div><div class="strong">${esc(e.a)}</div><div class="s muted">${fD(e.d)} · ${whoL(e.by)}</div>${e.x ? `<div class="s">${esc(e.x)}</div>` : ''}</div></li>`).join('')}</ol></section>`;

/* ---------- vendors ---------- */
const vstats = v => { const ps = S.procs.filter(p => p.inv.includes(v)), off = ps.filter(p => p.offers[v]), won = ps.filter(p => p.award?.v === v), rs = off.flatMap(p => p.offers[v].items.filter(Boolean).flat().map(o => o.rating)); return { ps, off, won, rating: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0 }; };
const vendors = () => `<div class="title"><div><h1>Vendors</h1><p class="muted">${plural(VENDORS.length, 'registered vendor')}</p></div></div>
  <div class="card"><table class="tbl stk"><thead><tr><th>Vendor</th><th>Supplies</th><th>City</th><th class="r">Invited</th><th class="r">Offers</th><th class="r">Awards</th><th>Average rating</th></tr></thead><tbody>
  ${VENDORS.map(v => { const s = vstats(v.id); return `<tr><td data-l="Vendor">${vendorL(v.id, 1)}</td><td data-l="Supplies">${v.cats.map(c => esc(CATS[c])).join(', ')}</td><td data-l="City">${esc(v.city)}</td><td data-l="Invited" class="r num"><a class="link" href="#procs/vendor/${v.id}">${s.ps.length}</a></td><td data-l="Offers" class="r num">${s.off.length}</td><td data-l="Awards" class="r num">${s.won.length}</td><td data-l="Rating">${s.rating ? stars(+s.rating.toFixed(1)) : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div>${demo}`;
const vendor = id => {
  const v = V(id); if (!v) return `<div class="empty"><p class="strong">Vendor not found.</p><a class="btn sm" href="#vendors">Back to vendors</a></div>`;
  const s = vstats(id);
  return `<a class="link s" href="#vendors">← Vendors</a><div class="title"><div class="row">${av(v.name, 'var(--h-grey)', 'lg')}<div><h1>${esc(v.name)}</h1><p class="muted">${v.cats.map(c => esc(CATS[c])).join(', ')} · ${esc(v.city)}</p></div></div></div>
  <div class="kpis">${kpi(s.ps.length, 'Invited', 'Procurements', 'procs/vendor/' + id)}${kpi(s.off.length, 'Offers sent', s.ps.length ? Math.round(s.off.length / s.ps.length * 100) + '% response' : '', 'procs/vendor/' + id)}${kpi(s.won.length, 'Awards', s.won.map(p => p.no).join(', '), 'procs/vendor/' + id)}</div>
  <div class="g2"><section class="card"><h2>Contact</h2><dl class="dl"><dt>Sales contact</dt><dd>${esc(v.contact)}</dd><dt>Email</dt><dd>${esc(v.email)}</dd><dt>Phone</dt><dd class="num">${esc(v.phone)}</dd><dt>Vendor since</dt><dd class="num">${v.since}</dd></dl></section>
  <section class="card"><h2>Procurements</h2><table class="tbl stk"><thead><tr><th>Procurement</th><th>Result</th><th class="r">Their package</th></tr></thead><tbody>${s.ps.map(p => { const [h, l] = offerState(p, id); return `<tr><td data-l="Procurement">${procL(p)}<br><span class="s muted">${p.no} · ${ST[p.st][1]}</span></td><td data-l="Result">${badge(h, l)}</td><td data-l="Package" class="r num">${p.offers[id] ? `<a class="link" href="#p/${p.id}/compare">${rp(pkg(p, id).real)}</a>` : '—'}</td></tr>`; }).join('')}</tbody></table></section></div>${demo}`;
};

/* ---------- search palette (Ctrl K) ---------- */
const cmdk = () => {
  const items = [...S.procs.map(p => ({ l: p.name, x: p.no + ' · ' + ST[p.st][1], h: 'p/' + p.id })), ...VENDORS.map(v => ({ l: v.name, x: 'Vendor · ' + v.city, h: 'v/' + v.id })), ...STAFF.map(s => ({ l: s.name, x: s.role, h: 'procs/person/' + s.id })), ...Object.entries(TYPES).map(([k, T]) => ({ l: T.n, x: 'Item · ' + CATS[T.cat], h: 'procs/type/' + k }))];
  let hi = 0;
  const list = q => items.filter(it => !q || (it.l + ' ' + it.x).toLowerCase().includes(q.toLowerCase())).slice(0, 10);
  const draw = () => { const r = list($('#kq').value); hi = Math.min(hi, Math.max(0, r.length - 1)); $('#kr').innerHTML = r.length ? r.map((it, i) => `<a href="#${it.h}" class="${i === hi ? 'hi' : ''}" role="option" aria-selected="${i === hi}"><span class="strong ell">${esc(it.l)}</span><span class="s muted ell">${esc(it.x)}</span></a>`).join('') : '<p class="s muted" style="padding:10px 12px">No match.</p>'; };
  dlg(`<div class="cmdk"><input id="kq" type="search" placeholder="Search procurements, vendors, people, items" aria-label="Search" aria-controls="kr" autocomplete="off"><div class="res" id="kr" role="listbox"></div><p class="s muted"><span class="kbd">↑</span> <span class="kbd">↓</span> to move, <span class="kbd">Enter</span> to open, <span class="kbd">Esc</span> to close</p></div>`,
    () => { const a = $$('#kr a')[hi]; if (a) location.hash = a.getAttribute('href').slice(1); },
    e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi + (e.key === 'ArrowDown' ? 1 : -1)); draw(); } });
  $('#kq').oninput = () => { hi = 0; draw(); }; draw();
};

/* ---------- render ---------- */
const render = () => {
  applyTheme();
  if (!S.user || !staff(S.user)) { $('#top').innerHTML = ''; $('#view').innerHTML = signin(); document.title = 'Sign in · Kalandra eProcurement'; return; }
  const [k, a, b, c] = route().split('/');
  if (k === 'procs') { view.f = ['person', 'vendor', 'type'].includes(a) && b ? [a, b] : null; if (a === 'st' && ST[b]) view.st = b; }
  shell();
  $('#view').innerHTML = k === 'p' ? detail(a, b || '', c) : k === 'vendors' ? vendors() : k === 'v' ? vendor(a) : procs();
  document.title = (k === 'p' && P(a) ? P(a).name : k === 'vendors' ? 'Vendors' : k === 'v' && V(a) ? V(a).name : 'Procurements') + ' · Kalandra eProcurement';
  save();
};
const safe = () => { try { render(); } catch (e) { $('#view').innerHTML = '<div class="note d">Something went wrong: ' + esc(e.message) + ' <button class="link" data-act="reset">Reset demo data</button></div>'; console.error(e); } };
const reR = () => { const y = scrollY, c = $('.cmpw'), x = c?.scrollLeft, t = c?.scrollTop, n = $('.itabs')?.scrollLeft; safe(); scrollTo(0, y); if (c && $('.cmpw')) { $('.cmpw').scrollTo?.(x, t); $('.itabs').scrollLeft = n; } };

/* ---------- events ---------- */
const setStatus = (p, st, a, message, x = '') => { snap(); p.st = st; log(p, a, x); save(); toast(message, 1); reR(); };
document.addEventListener('click', e => {
  if (e.target.closest('#dlg')) return;
  const b = e.target.closest('button, a'), d = b?.dataset || {};
  if (pop && !e.target.closest('.pop') && d.pop !== pop) { pop = null; if (!d.pop) { reR(); if (!b) return; } }
  if (!b) return;
  if (d.pop) { pop = pop === d.pop ? null : d.pop; if (pop === 'bell') S.bellSeen = bellKey(); reR(); if (pop?.startsWith('opt-')) { const m = $('.ctab .pop'); m.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); m.querySelector('[aria-checked=true]').focus({ preventScroll: true }); } return; }
  if (b.closest('.pop') && b.tagName === 'A') pop = null;
  if (d.theme != null) { S.theme = d.theme; pop = null; save(); reR(); return; }
  if (d.as) { S.user = d.as; signErr = ''; save(); location.hash = 'procs'; safe(); return; }
  if (d.st) { view.st = d.st; if (/^procs\/st\//.test(route())) location.hash = 'procs'; else reR(); return; }
  if (d.sort) { view.sort = d.sort; pop = null; reR(); return; }
  if (d.layout) { S.layout = d.layout; save(); reR(); return; }
  if (d.hide) { const h = S.hide[d.p] ||= [], i = h.indexOf(d.hide); if (i >= 0) h.splice(i, 1); else if (offered(P(d.p)).length - h.length > 2) h.push(d.hide); else { toast('Keep at least two vendors to compare.'); return; } save(); reR(); return; }
  if (d.opt != null) { ((S.pick[d.p] ||= {})[d.v] ||= {})[d.i] = +d.opt; const k = pop; pop = null; save(); const p = P(d.p), o = shown(p, d.v, +d.i); toast(`${V(d.v).short}: ${o.name} ${o === opt(p, d.v, +d.i) ? 'shown, as offered' : 'previewed. The offer, scores and award stay the same'}`); reR(); $(`[data-pop="${k}"]`)?.focus(); return; }
  if (d.reply != null) { replyTo = d.reply || null; postErr = ''; reR(); $('#ct')?.focus(); return; }
  const p = d.p && P(d.p);
  switch (d.act) {
    case 'clear': view = { q: '', st: 'all', sort: view.sort, f: null }; if (route() !== 'procs') location.hash = 'procs'; else reR(); break;
    case 'cmdk': cmdk(); break;
    case 'signout': S.user = null; pop = null; save(); safe(); break;
    case 'reset': { const keep = { user: S.user, theme: S.theme }; undoSnap = JSON.stringify({ procs: S.procs, pick: S.pick, hide: S.hide }); S = { ...fresh(), ...keep }; pop = null; save(); toast('Demo data reset', 1); reR(); break; }
    case 'publish': setStatus(p, 'open', `Published to ${p.inv.length} vendors`, 'Published to vendors'); break;
    case 'closebid': { const left = p.inv.length - offered(p).length; dlg(`<h2>Close bidding now?</h2><p>The deadline is ${fD(p.deadline)}. ${left ? `${plural(left, 'vendor')} without an offer will not be able to send one.` : 'All vendors have sent an offer.'}</p>${dlgBtns('Close bidding', 'dg')}`, () => setStatus(p, 'submitted', 'Bidding closed early', 'Bidding closed')); break; }
    case 'review': setStatus(p, 'reviewed', 'Evaluation reviewed', 'Marked as reviewed'); break;
    case 'hold': dlg(`<h2>Put on hold</h2><label class="field" for="hr"><span class="req">Reason</span><span class="hint">Shown to the requester and the team</span><textarea id="hr"></textarea><span class="em" hidden>Write a reason.</span></label>${dlgBtns('Put on hold')}`, f => { const r = f.querySelector('#hr').value.trim(); if (!r) { reqErr(f, '#hr'); return false; } snap(); p.hold = r; p.st = 'onhold'; log(p, 'Put on hold', r); save(); toast('Put on hold', 1); reR(); }); break;
    case 'resume': setStatus(p, offered(p).length ? 'submitted' : 'open', 'Resumed', 'Resumed'); break;
    case 'unpreview': delete S.pick[p.id]; save(); toast('Back to the offered products'); reR(); break;
    case 'award': awardDlg(p, d.v); break;
    case 'closep': setStatus(p, 'closed', 'Purchase order issued, procurement closed', 'Procurement closed'); break;
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'pq') { const pos = e.target.selectionStart; view.q = e.target.value; reR(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.closest('#dlg')) return; e.preventDefault();
  if (f.id === 'sf') { const em = $('#se').value.trim().toLowerCase(), s = STAFF.find(x => x.email === em); signErr = !s ? 'No demo account with that email. Pick one below.' : !$('#sp').value ? 'Enter a password.' : ''; if (!signErr) { S.user = s.id; save(); location.hash = 'procs'; } safe(); }
  if (f.id === 'cf') { const text = $('#ct').value.trim(), p = P(f.dataset.p); if (!text) { postErr = 'Write something first.'; reR(); $('#ct').focus(); return; } postErr = ''; p.comments.push({ id: crypto.randomUUID(), by: S.user, d: iso(TODAY), text, parent: f.dataset.parent || undefined }); replyTo = null; save(); toast('Posted'); reR(); }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.user) { e.preventDefault(); if (!$('#dlg').open) cmdk(); return; }
  if (/^Arrow(Up|Down)$/.test(e.key) && e.target.closest?.('.ctab .pop')) { e.preventDefault(); const o = $$('.ctab .pop button'); o[(o.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : o.length - 1)) % o.length].focus(); return; }
  if (e.key === 'Escape' && pop) { const k = pop; pop = null; reR(); $(`[data-pop="${k}"]`)?.focus(); }
});
// Switching item tabs keeps the page and the vendor columns where they are.
const cmpOf = u => /#(p\/\w+\/compare)/.exec(u)?.[1];
addEventListener('hashchange', e => { pop = null; replyTo = null; postErr = ''; if ($('#dlg').open) $('#dlg').close();
  if (cmpOf(e.newURL) && cmpOf(e.newURL) === cmpOf(e.oldURL)) { reR(); const t = $('.itabs [aria-selected=true]'), n = $('.itabs'); if (t) { $('.cmpw').scrollTop = 0; n.scrollLeft = t.offsetLeft - n.offsetLeft - (n.clientWidth - t.offsetWidth) / 2; t.focus({ preventScroll: true }); } return; }
  safe(); scrollTo(0, 0); });

/* ---------- boot ---------- */
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
const okP = p => p && typeof p.id === 'string' && ST[p.st] && Array.isArray(p.items) && Array.isArray(p.inv) && p.offers && typeof p.offers === 'object' && Array.isArray(p.log) && Array.isArray(p.comments);
const okS = x => x && x.v === 1 && Array.isArray(x.procs) && x.procs.length === PROCS.length && x.procs.every(okP) && x.pick && typeof x.pick === 'object' && x.hide && typeof x.hide === 'object';
if (!okS(S)) { const o = S && typeof S === 'object' ? S : {}; S = fresh(); if (typeof o.user === 'string') S.user = o.user; if (typeof o.theme === 'string') S.theme = o.theme; }
else S.procs.forEach(p => p.offers = clone(PROCS.find(x => x.id === p.id)?.offers || p.offers)); // offers are read-only here, so older saved states get the full product lists
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme); } catch (e) { }
safe();
}
