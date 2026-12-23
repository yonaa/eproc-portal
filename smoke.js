// jsdom smoke test: node smoke.js  (jsdom from the TB project's node_modules; set JSDOM_PATH to override)
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const html = require('fs').readFileSync(__dirname + '/demo/index.html', 'utf8');
const KEY = 'kal-eproc-v1';
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
const boot = (pre, hash = '') => new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/' + hash, pretendToBeVisual: true,
  beforeParse(w) { if (pre) w.localStorage.setItem(KEY, pre); w.matchMedia = () => ({ matches: false, addEventListener() { } }); w.scrollTo = () => { }; w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; }; w.crypto.randomUUID ||= () => 'id-' + Math.random(); } });
const sleep = () => new Promise(r => setTimeout(r, 15));

(async () => {
// broken or old saved state must never blank the page
for (const pre of ['not json', 'null', '[]', '{"v":1}', '{"v":1,"user":"s2","procs":[{"id":"x"}]}', '{"v":0,"user":"s2","theme":"light"}']) {
  const x = boot(pre), errs = []; x.window.addEventListener('error', e => errs.push(e.message)); await sleep();
  const t = x.window.document.querySelector('#view').textContent;
  ok(t.length > 100 && !errs.length && !/went wrong/.test(t), 'state ' + pre + ' ' + errs.join());
}

const dom = boot();
const w = dom.window, d = w.document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
const errs = []; w.addEventListener('error', e => errs.push(e.message));
const click = async el => { if (!el) throw new Error('no element ' + new Error().stack.split('\n')[2]); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); await sleep(); };
const nav = async h => { w.location.hash = h; await sleep(); };
const txt = () => $('#view').textContent;
const btn = s => $$('button, a').find(b => b.textContent.trim().includes(s));
const submit = async f => { f.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await sleep(); };
const st = () => JSON.parse(w.localStorage.getItem(KEY));
await sleep();

// sign in
ok(/Sign in/.test(txt()) && $('#sf'), 'sign-in page first');
$('#se').value = 'nobody@x.example'; await submit($('#sf'));
ok(/No demo account/.test(txt()), 'unknown email error');
$('#se').value = 'nadia.purba@kalandra.example'; await submit($('#sf'));
ok(st().user === 's2' && /Procurements/.test($('h1').textContent), 'signed in as Nadia');
ok($$('#nav a').length === 2 && $('#nav a.on').textContent === 'Procurements', 'nav');

// fictional data only: no real brand, no phone-spec placeholders
const all = d.documentElement.outerHTML;
ok(!/Astra|Agro Lestari|Gorilla|titanium|Acidity|bastard|Jackie/i.test(all), 'no real brand or placeholder leftovers');
ok(/Demo data\. Fictional/.test(txt()), 'demo note');

// list: 16 procurements, status chips, filters
ok($$('tbody tr').length === 16, 'list rows ' + $$('tbody tr').length);
await click($('[data-st="open"]'));
ok($$('tbody tr').length === 3 && $$('tbody tr').every(r => /Open for offers/.test(r.textContent)), 'open filter');
await click($('[data-st="all"]'));
const pq = $('#pq'); pq.value = 'racking'; pq.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep();
ok($$('tbody tr').length === 2, 'search racking ' + $$('tbody tr').length);
await click($('[data-act="clear"]') || btn('Clear search')).catch(() => { });
$('#pq').value = ''; $('#pq').dispatchEvent(new w.Event('input', { bubbles: true })); await sleep();
await click($('[data-pop="sort"]')); ok($('.pop [data-sort="budget"]'), 'sort dropdown opens');
await click($('[data-sort="budget"]')); ok(!$('.pop') && /Head office furniture/.test($('tbody tr').textContent), 'sort by budget, popover closed');
await click($('[data-layout="cards"]')); ok($$('.pcard').length === 16 && st().layout === 'cards', 'card view');
await click($('[data-layout="list"]'));
await nav('procs/person/r4'); ok($$('tbody tr').length === 4 && /Fajar Nugroho/.test(txt()), 'person filter ' + $$('tbody tr').length);
await nav('procs/vendor/v3'); ok($$('tbody tr').length > 0 && $$('tbody tr').every(r => r.textContent.length), 'vendor filter');
await nav('procs/st/onhold'); ok($$('tbody tr').length === 2, 'KPI link onhold');
await nav('procs'); await click($('[data-st="all"]'));

// detail + comparison of the flagship
await nav('p/P041');
ok(/Head office furniture/.test($('h1').textContent) && /Offers in/.test(txt()), 'detail');
ok(/Missing Bean bag/.test(txt()) && /Missing Work desk/.test(txt()), 'missing items shown');
await nav('p/P041/compare');
const heads = $$('.ctab thead th'); ok(heads.length === 6, 'five vendors side by side ' + heads.length);
ok(/Top score/.test($('.ctab thead').textContent) && $$('.ctab .best .bt').length >= 4, 'best markers');
ok($$('.tabs[aria-label="Package or item"] a').length === 6, 'package + 5 item tabs');
await click($('[data-hide="v5"]')); ok($$('.ctab thead th').length === 5, 'hide a vendor');
await click($('[data-hide="v5"]')); ok($$('.ctab thead th').length === 6, 'show it again');
await nav('p/P041/compare/1');
ok(/Office chair/.test($('.ctab thead th').textContent) && /Adjustments/.test(txt()) && /Dimensions/.test(txt()), 'chair rows are furniture specs');
const dd = $('.ctab [data-pop^="opt-"]');
if (dd) {
  const [, v, i] = dd.dataset.pop.split('-'), before = $('.ctab').textContent;
  // picking is a preview: the column changes; saved offers, scores, totals and awards do not
  const facts = () => $$('.vl li').map(li => li.querySelector('.vf').textContent).join('|'), col = dd.closest('td').cellIndex;
  const others = () => $$('.ctab tbody tr').map(r => [...r.cells].filter((_, k) => k && k !== col).map(c => c.querySelector('.cv')?.textContent || c.textContent).join()).join();
  const saved = JSON.stringify(st().procs), scores = facts(), rest = others(), key = dd.dataset.pop;
  const press = async k => { d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); await sleep(); };
  await click(dd); ok($$('.pop [data-opt]').length >= 3 && $$('.pop [data-opt] svg.art').length === $$('.pop [data-opt]').length, 'product dropdown options with pictures');
  ok($$('.pop [aria-checked="true"]').length === 1 && $('.pop [aria-checked="true"]') === d.activeElement && $('.dim'), 'current product checked and focused, rest dimmed');
  await press('ArrowDown'); ok(d.activeElement.dataset.opt === '1', 'arrow key moves in the dropdown');
  await press('Escape'); ok(!$('.pop') && d.activeElement.dataset.pop === key && $('.ctab').textContent === before, 'Escape closes the dropdown, focus returns');
  await click($(`[data-pop="${key}"]`)); await click($$('.pop [data-opt]')[1]);
  ok(st().pick.P041[v][i] === 1 && !$('.pop') && $('.ctab').textContent !== before, 'product picked, column updated');
  ok(/Preview/.test($('.ctab .pic').cells[col].textContent) && others() === rest && /is a preview/.test(txt()), 'only that column changes, marked as preview');
  ok(JSON.stringify(st().procs) === saved && facts() === scores, 'saved offers, scores and totals unchanged by a preview');
  await nav('p/P045/compare/2'); const won = $('.note.ok').textContent, wsaved = JSON.stringify(st().procs), a = st().procs.find(p => p.id === 'P045').award.v;
  await click($(`[data-pop="opt-${a}-1"]`)); await click($$('.pop [data-opt]')[2]);
  ok(st().pick.P045[a][1] === 2 && $('.note.ok').textContent === won && JSON.stringify(st().procs) === wsaved, 'award unchanged by a preview');
  await click($('[data-act="unpreview"]')); ok(!st().pick.P045 && !/vs offer/.test($('.ctab').textContent), 'back to offered products');
  await nav('p/P041/compare/1');
} else ok(false, 'no product dropdown on chair tab');
ok(st().procs.every(p => Object.values(p.offers).every(o => o.items.every(l => !l || l.length >= 3))), 'every offered item has alternatives');
ok($$('.ctab tbody tr').every(r => r.cells[0].getAttribute('scope') === 'row' && r.cells[0].textContent.trim()) && $$('.ctab thead tr:first-child th[scope="col"]').length === 5, 'row and column headers for screen readers');
await nav('p/P041/compare/5'); ok($$('.ctab tbody tr')[0].querySelectorAll('td.miss').length === 1, 'not offered cell for bean bag');

// award a vendor that is not top: reason required, then undo
await nav('p/P041/compare');
const topName = $$('.ctab thead th').find(th => /Top score/.test(th.textContent)).querySelector('a').getAttribute('href').slice(3);
const other = $$('[data-act="award"]').find(b => b.dataset.v !== topName);
await click(other); ok($('#dlg').open && /recommended package/.test($('#dlg').textContent), 'award dialog warns');
await submit($('#dlg form')); ok($('#dlg').open && $('#dlg .field.err'), 'reason required');
$('#an').value = 'Matches the chairs already on floor 2'; await submit($('#dlg form'));
ok(!$('#dlg').open && st().procs[0].st === 'awarded' && st().procs[0].award.v === other.dataset.v, 'awarded');
ok(/Awarded to/.test(txt()), 'awarded note');
await click($('#undo')); ok(st().procs[0].st === 'submitted' && !st().procs[0].award, 'undo award');

// status actions
await nav('p/P047'); await click(btn('Publish to vendors')); ok(st().procs.find(p => p.id === 'P047').st === 'open', 'publish');
await nav('p/P041'); await click(btn('Put on hold')); await submit($('#dlg form')); ok($('#dlg').open, 'hold needs reason');
$('#hr').value = 'Floor plan changed'; await submit($('#dlg form')); ok(/Floor plan changed/.test(txt()) && st().procs[0].st === 'onhold', 'on hold with reason');
await click(btn('Resume')); ok(st().procs[0].st === 'submitted', 'resume');

// questions
await nav('p/P041/talk'); ok($$('.msg').length === 5, 'thread ' + $$('.msg').length);
await submit($('#cf')); ok(/Write something first/.test(txt()), 'empty post blocked');
$('#ct').value = 'Delivery window confirmed for 12 to 14 January.'; await submit($('#cf')); ok($$('.msg').length === 6, 'posted');
await click($('[data-reply]')); ok($('#cf[data-parent]'), 'reply form');

// activity, vendors, cross links
await nav('p/P041/log'); ok($$('.tl li').length > 5, 'activity');
await nav('vendors'); ok($$('tbody tr').length === 11, 'vendors list');
await nav('v/v3'); ok(/Interior Sentosa/.test($('h1').textContent) && $$('tbody tr').length >= 3, 'vendor detail');
ok($$('#view a[href^="#p/"]').length >= 3, 'vendor links to procurements');

// header: notifications, account menu, theme, search palette
await click($('[data-pop="bell"]')); ok($('.pop') && /Notifications/.test($('.pop').textContent), 'bell popover');
await click($('#view')); ok(!$('.pop'), 'click outside closes popover');
await click($('[data-pop="me"]')); await click($('[data-theme="light"]')); ok(d.body.classList.contains('light') && st().theme === 'light', 'light theme');
await click($('[data-act="cmdk"]')); ok($('#dlg').open && $$('#kr a').length, 'search palette');
$('#kq').value = 'Duduk'; $('#kq').dispatchEvent(new w.Event('input')); await sleep(); ok(/Duduk Nyaman/.test($('#kr').textContent), 'palette search');
await submit($('#dlg form')); ok(w.location.hash === '#v/v4', 'palette opens vendor ' + w.location.hash);

// requester is read-only
await click($('[data-pop="me"]')); await click($('[data-act="signout"]')); await click($('[data-as="r1"]'));
await nav('p/P041/compare'); ok(!$('[data-act="award"]') && !btn('Put on hold'), 'requester cannot award');

ok(!errs.length, 'no runtime errors: ' + errs.join(' | '));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
