// Kalandra eProcurement demo data library. Fictional company, people, vendors and products; seeded so every load matches.
const TODAY = new Date(2026, 11, 22); // Tue 22 Dec 2026
const CO = { name: 'PT Kalandra Pangan Distribusi', short: 'Kalandra', city: 'Jakarta' };

let _s = 20261222; const rnd = () => ((_s = (_s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = a => a[Math.floor(rnd() * a.length)];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = n => iso(addD(TODAY, n));

const STAFF = [
  { id: 's1', name: 'Rahmat Siregar', role: 'Head of Procurement', c: '#4d4cb3', email: 'rahmat.siregar@kalandra.example' },
  { id: 's2', name: 'Nadia Purba', role: 'Procurement Officer', c: '#238632', email: 'nadia.purba@kalandra.example' },
  { id: 's3', name: 'Bayu Wicaksono', role: 'Procurement Officer', c: '#a2670b', email: 'bayu.wicaksono@kalandra.example' },
  { id: 'r1', name: 'Dewi Anggraini', role: 'General Affairs Manager', c: '#0c5eb0', email: 'dewi.anggraini@kalandra.example' },
  { id: 'r2', name: 'Andre Wijaya', role: 'IT Manager', c: '#8441a5', email: 'andre.wijaya@kalandra.example' },
  { id: 'r3', name: 'Sekar Ayuningtyas', role: 'Finance Controller', c: '#964abc', email: 'sekar.ayuningtyas@kalandra.example' },
  { id: 'r4', name: 'Fajar Nugroho', role: 'Warehouse Manager, Cikarang', c: '#2b7b77', email: 'fajar.nugroho@kalandra.example' },
];

const CATS = { fur: 'Office furniture', it: 'IT equipment', wh: 'Warehouse equipment' };
const CERTS = { fur: ['SNI', 'ISO 9001', 'FSC', 'GREENGUARD', 'BIFMA X5.1'], it: ['ISO 9001', 'SNI', 'TKDN 40%', 'Energy Star'], wh: ['SNI', 'ISO 9001', 'CE'] };

const cm = (a, b, c) => `${a} × ${b} × ${c} cm`;
// Item types: spec rows are the same for every product of a type, so offers line up row by row.
const TYPES = {
  chair: { n: 'Office chair', cat: 'fur', base: 2400000, rows: ['Dimensions', 'Weight', 'Build', 'Adjustments'], names: ['FlexiSeat 360', 'ErgoLine', 'Komodo Task', 'AeroMesh', 'Sandar', 'Tenang'],
    spec: () => ({ Dimensions: cm(between(60, 68), between(58, 66), between(108, 128)), Weight: between(12, 19) + ' kg', Build: pick(['Nylon base, mesh back', 'Aluminium base, mesh back', 'Steel base, fabric seat and back']), Adjustments: pick(['Height, tilt, 2D arms', 'Height, tilt, lumbar, 3D arms', 'Height, tilt, headrest, 4D arms']) }) },
  desk: { n: 'Work desk', cat: 'fur', base: 3100000, rows: ['Dimensions', 'Weight', 'Build', 'Adjustments'], names: ['Meja Lurus', 'Modula', 'Studio Desk', 'Kerja One', 'LineaWork', 'Panel 140'],
    spec: () => ({ Dimensions: cm(pick([140, 150, 160]), pick([70, 75, 80]), 75), Weight: between(28, 46) + ' kg', Build: pick(['Steel frame, 25 mm melamine top', 'Steel frame, 18 mm laminate top', 'Teak-veneer top, powder-coated legs']), Adjustments: pick(['Fixed height, cable tray', 'Fixed height, modesty panel', 'Electric height 70–120 cm']) }) },
  sofa3: { n: 'Long sofa (3 seats)', cat: 'fur', base: 8900000, rows: ['Dimensions', 'Weight', 'Build', 'Upholstery'], names: ['Lounge Tiga', 'Nara 3', 'Bale Long', 'Cozy Line 3', 'Senja 3', 'Teras 3'],
    spec: () => ({ Dimensions: cm(between(200, 230), between(82, 95), between(76, 86)), Weight: between(48, 70) + ' kg', Build: pick(['Kiln-dried meranti frame, pocket springs', 'Steel frame, high-density foam', 'Solid mahogany frame, foam and fibre']), Upholstery: pick(['Woven fabric, 50,000 rub count', 'Faux leather, stain resistant', 'Wool-blend fabric, 80,000 rub count']) }) },
  sofa2: { n: 'Small sofa (2 seats)', cat: 'fur', base: 6200000, rows: ['Dimensions', 'Weight', 'Build', 'Upholstery'], names: ['Lounge Dua', 'Nara 2', 'Bale Short', 'Cozy Line 2', 'Senja 2', 'Teras 2'],
    spec: () => ({ Dimensions: cm(between(150, 175), between(80, 92), between(76, 86)), Weight: between(34, 52) + ' kg', Build: pick(['Kiln-dried meranti frame, pocket springs', 'Steel frame, high-density foam', 'Solid mahogany frame, foam and fibre']), Upholstery: pick(['Woven fabric, 50,000 rub count', 'Faux leather, stain resistant', 'Wool-blend fabric, 80,000 rub count']) }) },
  beanbag: { n: 'Bean bag', cat: 'fur', base: 950000, rows: ['Dimensions', 'Weight', 'Build', 'Upholstery'], names: ['Santai', 'Puff XL', 'Rebah', 'Bulat', 'CloudSack', 'Lazy L'],
    spec: () => ({ Dimensions: cm(between(80, 110), between(80, 100), between(60, 90)), Weight: between(4, 9) + ' kg', Build: pick(['EPS beads, inner liner', 'Recycled foam mix, inner liner']), Upholstery: pick(['Canvas, removable cover', 'Water-repellent polyester', 'Corduroy, removable cover']) }) },
  cabinet: { n: 'Filing cabinet (4 drawers)', cat: 'fur', base: 3400000, rows: ['Dimensions', 'Weight', 'Build', 'Lock'], names: ['Arsip 4', 'SafeFile', 'Laci Pro', 'Vault 4D', 'Rapi 4', 'Steelbox'],
    spec: () => ({ Dimensions: cm(46, 62, 132), Weight: between(38, 55) + ' kg', Build: pick(['0.8 mm steel, powder coated', '1.0 mm steel, powder coated', '0.7 mm steel, epoxy coated']), Lock: pick(['Central key lock', 'Central key lock, anti-tilt', 'Combination lock, anti-tilt']) }) },
  mtable: { n: 'Meeting table (10 seats)', cat: 'fur', base: 14500000, rows: ['Dimensions', 'Weight', 'Build', 'Power'], names: ['Rapat 10', 'Boardline', 'Musyawarah', 'Konferens', 'Meja Besar', 'Agora 10'],
    spec: () => ({ Dimensions: cm(pick([300, 320, 360]), pick([120, 130]), 75), Weight: between(90, 140) + ' kg', Build: pick(['Teak veneer, steel legs', 'Laminate top, aluminium legs', 'Solid oak top, steel legs']), Power: pick(['2 pop-up boxes (power, HDMI, USB-C)', '1 pop-up box (power, USB)', 'Cable tray only']) }) },
  laptop: { n: 'Laptop, 14 inch', cat: 'it', base: 14500000, rows: ['Processor', 'Memory and storage', 'Screen', 'Weight'], names: ['Nimbus 14', 'WorkBook S', 'Arka Pro 14', 'Lintas 14', 'Swift Kerja', 'Bima 14'],
    spec: () => ({ Processor: pick(['8-core, 4.4 GHz boost', '10-core, 4.6 GHz boost', '12-core, 4.8 GHz boost']), 'Memory and storage': pick(['16 GB, 512 GB SSD', '16 GB, 1 TB SSD', '32 GB, 1 TB SSD']), Screen: pick(['14", 1920 × 1200, 300 nits', '14", 2560 × 1600, 400 nits', '14", 2880 × 1800 OLED']), Weight: (1.2 + rnd() * .4).toFixed(2) + ' kg' }) },
  monitor: { n: 'Monitor, 27 inch', cat: 'it', base: 4300000, rows: ['Resolution', 'Ports', 'Stand', 'Weight'], names: ['Layar 27', 'ClearView 27', 'Panorama Q', 'Jendela 27', 'Vista 27', 'Netra 27'],
    spec: () => ({ Resolution: pick(['2560 × 1440, IPS', '3840 × 2160, IPS', '2560 × 1440, VA']), Ports: pick(['USB-C 65 W, HDMI, DP', 'USB-C 90 W, HDMI, DP, RJ45', 'HDMI ×2, DP']), Stand: pick(['Height, tilt, swivel, pivot', 'Height and tilt', 'Tilt only']), Weight: (4.5 + rnd() * 3).toFixed(1) + ' kg' }) },
  ups: { n: 'UPS, rack mount', cat: 'it', base: 9800000, rows: ['Capacity', 'Runtime at half load', 'Outlets', 'Weight'], names: ['Daya 3K', 'PowerGuard', 'Arus Stabil', 'Cadang 3000', 'VoltaRack', 'Nyala 3K'],
    spec: () => ({ Capacity: pick(['3 kVA / 2.7 kW', '3 kVA / 3 kW', '2 kVA / 1.8 kW']), 'Runtime at half load': between(9, 22) + ' min', Outlets: pick(['8 × C13, 1 × C19', '6 × C13, 2 × C19', '8 × C13']), Weight: between(26, 41) + ' kg' }) },
  rack: { n: 'Pallet rack bay', cat: 'wh', base: 6800000, rows: ['Dimensions', 'Load per level', 'Levels', 'Finish'], names: ['Rak Kuat', 'BayMax', 'Tumpuk 3', 'Selective R', 'Gudang One', 'Palet Pro'],
    spec: () => ({ Dimensions: cm(pick([270, 280]), pick([100, 110]), pick([450, 500, 600])), 'Load per level': pick(['2,000 kg', '2,500 kg', '3,000 kg']), Levels: pick(['3 + floor', '4 + floor']), Finish: pick(['Blue uprights, orange beams, powder coated', 'Galvanised uprights, powder-coated beams']) }) },
  hpt: { n: 'Hand pallet truck', cat: 'wh', base: 4600000, rows: ['Capacity', 'Fork length', 'Weight', 'Wheels'], names: ['Dorong 2.5', 'LiftEasy', 'Angkut 3T', 'Garpu Pro', 'Muat 25', 'PalletMate'],
    spec: () => ({ Capacity: pick(['2,500 kg', '3,000 kg']), 'Fork length': pick(['1,150 mm', '1,220 mm']), Weight: between(62, 84) + ' kg', Wheels: pick(['Polyurethane', 'Nylon', 'Polyurethane, tandem rollers']) }) },
};

const VENDORS = [
  { id: 'v1', name: 'PT Ruang Kerja Abadi', short: 'Ruang Kerja', cats: ['fur'], city: 'Jakarta Barat', contact: 'Yohanes Siahaan' },
  { id: 'v2', name: 'CV Mebel Kayu Lestari', short: 'Mebel Kayu', cats: ['fur'], city: 'Jepara', contact: 'Siti Rahayu' },
  { id: 'v3', name: 'PT Interior Sentosa Jaya', short: 'Interior Sentosa', cats: ['fur'], city: 'Tangerang', contact: 'Hendro Kusnadi' },
  { id: 'v4', name: 'PT Duduk Nyaman Indonesia', short: 'Duduk Nyaman', cats: ['fur'], city: 'Bekasi', contact: 'Maya Kartika' },
  { id: 'v5', name: 'CV Tata Kantor Prima', short: 'Tata Kantor', cats: ['fur', 'it'], city: 'Jakarta Selatan', contact: 'Rudi Hartanto' },
  { id: 'v6', name: 'PT Nusa Komputindo', short: 'Nusa Komputindo', cats: ['it'], city: 'Jakarta Pusat', contact: 'Felix Tanoto' },
  { id: 'v7', name: 'PT Data Andal Solusi', short: 'Data Andal', cats: ['it'], city: 'Surabaya', contact: 'Ayu Pertiwi' },
  { id: 'v8', name: 'PT Gudang Teknik Mandiri', short: 'Gudang Teknik', cats: ['wh'], city: 'Cikarang', contact: 'Darmawan Putra' },
  { id: 'v9', name: 'CV Rak Baja Utama', short: 'Rak Baja', cats: ['wh'], city: 'Surabaya', contact: 'Imam Syafii' },
  { id: 'v10', name: 'PT Lintas Daya Elektrik', short: 'Lintas Daya', cats: ['it'], city: 'Bandung', contact: 'Rina Marlina' },
  { id: 'v11', name: 'PT Baja Rakit Nusantara', short: 'Baja Rakit', cats: ['wh'], city: 'Karawang', contact: 'Teguh Prasetyo' },
].map((v, i) => ({ ...v, since: 2016 + (i * 3) % 9, phone: '021 ' + between(5000, 8999) + ' ' + between(1000, 9999), email: 'sales@' + v.short.toLowerCase().replace(/[^a-z]/g, '') + '.example' }));

const PAY_TERMS = ['NET 30 after delivery', '30% down payment, 70% on delivery', 'NET 14 after delivery', '50% down payment, 50% on installation'];

// [id, name, requester, owner, status, created (days from today), bid deadline, items [type, qty], invited vendors, extra]
const PDEF = [
  ['041', 'Head office furniture, Cilandak floor 3', 'r1', 's2', 'submitted', -21, -2, [['chair', 40], ['desk', 40], ['sofa3', 4], ['sofa2', 6], ['beanbag', 10]], ['v1', 'v2', 'v3', 'v4', 'v5'], { missing: { v2: ['beanbag'], v4: ['desk'] } }],
  ['042', 'Laptops for new sales hires', 'r2', 's3', 'open', -6, 5, [['laptop', 12]], ['v5', 'v6', 'v7']],
  ['043', 'Cikarang warehouse racking, bays 7 to 9', 'r4', 's1', 'reviewed', -30, -9, [['rack', 24], ['hpt', 3]], ['v8', 'v9', 'v11']],
  ['044', 'UPS for the server room', 'r2', 's3', 'onhold', -25, -6, [['ups', 4]], ['v6', 'v7', 'v10'], { hold: 'Waiting for the electrical survey of the server room before choosing a capacity.' }],
  ['045', 'Meeting room refresh, Surabaya branch', 'r1', 's2', 'awarded', -45, -24, [['mtable', 2], ['chair', 16]], ['v1', 'v3', 'v4', 'v5'], { award: 'v3' }],
  ['046', 'Monitors for the finance team', 'r3', 's3', 'closed', -70, -50, [['monitor', 14]], ['v5', 'v6', 'v7'], { award: 'v6' }],
  ['047', 'Filing cabinets, archive room', 'r3', 's2', 'draft', -1, 14, [['cabinet', 12]], ['v2', 'v3', 'v5']],
  ['048', 'Lounge seating, Cikarang staff canteen', 'r4', 's2', 'open', -4, 3, [['sofa3', 3], ['beanbag', 12]], ['v1', 'v2', 'v4']],
  ['049', 'Spare hand pallet trucks, Surabaya', 'r4', 's1', 'submitted', -12, -1, [['hpt', 4]], ['v8', 'v9', 'v11']],
  ['050', 'Monitors for hybrid desks', 'r2', 's3', 'reviewed', -18, -4, [['monitor', 20]], ['v5', 'v6', 'v7']],
  ['051', 'Training room chairs', 'r1', 's2', 'awarded', -38, -20, [['chair', 30]], ['v1', 'v2', 'v4'], { award: 'v4' }],
  ['052', 'Laptop refresh, finance', 'r3', 's3', 'closed', -90, -70, [['laptop', 6]], ['v6', 'v7'], { award: 'v7' }],
  ['053', 'Reception sofa set', 'r1', 's2', 'onhold', -16, -3, [['sofa3', 1], ['sofa2', 2]], ['v1', 'v2', 'v3'], { hold: 'Budget moved to Q1 2027. Waiting for Finance to confirm.' }],
  ['054', 'Racking for the Surabaya warehouse mezzanine', 'r4', 's1', 'draft', 0, 21, [['rack', 12]], ['v8', 'v9', 'v11']],
  ['055', 'Desks for the IT support room', 'r2', 's2', 'closed', -60, -41, [['desk', 8], ['chair', 8]], ['v1', 'v3', 'v5'], { award: 'v1' }],
  ['056', 'UPS for branch routers', 'r2', 's3', 'open', -3, 9, [['ups', 10]], ['v6', 'v10']],
];

const DEPT = { r1: 'General Affairs', r2: 'IT', r3: 'Finance', r4: 'Warehouse' };
const QUESTIONS = [
  ['Can we offer an equivalent colour if the requested one is out of stock until January?', 'Yes, an equivalent is fine. Please name it in your offer so we can compare.'],
  ['Is delivery to the site included in the scope, or should we quote it separately?', 'Delivery and installation on site are in scope. Please include them in the unit price.'],
  ['Do you need a sample before the award?', 'Not for this round. We may ask the shortlisted vendors for one sample each.'],
  ['Can the deadline move by two days because of the holidays?', 'No. The deadline stays, so every vendor is treated the same.'],
  ['Is partial delivery acceptable?', 'Yes, in at most two drops, both before the date in the request.'],
];

const ROUND = n => Math.round(n / 1e4) * 1e4;
const PROCS = PDEF.map(([no, name, req, owner, st, c, dl, items, inv, x = {}]) => {
  const id = 'P' + no, budget = Math.round(items.reduce((a, [t, q]) => a + TYPES[t].base * q, 0) * 1.08 / 1e5) * 1e5;
  const offers = {};
  inv.forEach((v, vi) => {
    const submitted = st === 'draft' ? false : st === 'open' ? vi % 2 === 0 : true;
    if (!submitted) return;
    const vend = VENDORS.find(z => z.id === v), names = new Set();
    offers[v] = {
      at: day(Math.min(dl, -1) - between(0, 3)), valid: day(dl + 60), pay: pick(PAY_TERMS), note: pick(['', '', 'Prices include delivery and installation.', 'Free replacement parts for the first year.']),
      items: items.map(([t]) => {
        if (x.missing?.[v]?.includes(t)) return null;
        const T = TYPES[t];
        return Array.from({ length: between(1, 3) }, (_, oi) => {
          let nm; do { nm = pick(T.names) + (oi ? ' ' + pick(['Pro', 'Lite', 'Plus', 'S']) : ''); } while (names.has(nm)); names.add(nm);
          const certs = CERTS[T.cat].filter(() => rnd() < .45);
          return { name: nm, price: ROUND(T.base * (.8 + rnd() * .4)), lead: between(7, 42), warranty: pick([12, 12, 24, 24, 36, 60]), certs: certs.length ? certs : [CERTS[T.cat][0]], rating: +(3.6 + rnd() * 1.3).toFixed(1), reviews: between(4, 180), spec: T.spec() };
        });
      }),
    };
    if (vend) vend.n = (vend.n || 0) + 1;
  });
  const log = [{ d: day(c), by: owner, a: 'Created from the request by ' + STAFF.find(s => s.id === req).name }];
  if (st !== 'draft') log.push({ d: day(c + 1), by: owner, a: `Published to ${inv.length} vendors` });
  Object.entries(offers).forEach(([v, o]) => log.push({ d: o.at, by: 'v:' + v, a: 'Offer submitted' }));
  if (['submitted', 'reviewed', 'onhold', 'awarded', 'closed'].includes(st)) log.push({ d: day(dl), by: owner, a: 'Bidding closed' });
  if (['reviewed', 'awarded', 'closed'].includes(st)) log.push({ d: day(dl + 2), by: owner, a: 'Evaluation reviewed' });
  if (st === 'onhold') log.push({ d: day(dl + 1), by: 's1', a: 'Put on hold', x: x.hold });
  if (x.award) log.push({ d: day(dl + 4), by: 's1', a: 'Awarded to ' + VENDORS.find(v => v.id === x.award).name });
  if (st === 'closed') log.push({ d: day(dl + 9), by: owner, a: 'Purchase order issued, procurement closed' });
  const comments = [];
  const nq = no === '041' ? 0 : between(0, 2);
  for (let k = 0; k < nq && Object.keys(offers).length; k++) {
    const [q, a] = QUESTIONS[(+no + k) % QUESTIONS.length], v = inv[k % inv.length], qid = id + '-q' + k;
    comments.push({ id: qid, by: 'v:' + v, d: day(c + 2 + k), text: q });
    comments.push({ id: qid + 'a', by: owner, d: day(c + 3 + k), text: a, parent: qid });
  }
  return { id, no: 'PR-2026-' + no, name, req, owner, dept: DEPT[req], st, created: day(c), deadline: day(dl), items: items.map(([t, q]) => ({ t, q })), inv, offers, budget, log: log.sort((a, b) => a.d.localeCompare(b.d)), comments, hold: x.hold || '', award: x.award ? { v: x.award, by: 's1', d: day(dl + 4), note: '' } : null };
});

// Every vendor also shows 2 to 4 alternatives per item. The first product is the one offered and scored; the added ones cost more, so the lowest prices stay as offered.
PROCS.forEach(p => Object.values(p.offers).forEach(o => o.items.forEach((list, i) => {
  if (!list) return;
  const T = TYPES[p.items[i].t], a = list[0], n = between(3, 5);
  while (list.length < n) {
    const name = pick(T.names) + ' ' + pick(['Plus', 'Max', 'Prime', 'Edge']); if (list.some(x => x.name === name)) continue;
    list.push({ name, price: ROUND(a.price * (1.04 + rnd() * .18)), lead: Math.max(7, a.lead + between(-6, 8)), warranty: Math.max(a.warranty, pick([24, 36, 60])), certs: a.certs, rating: +(3.8 + rnd() * 1.1).toFixed(1), reviews: between(4, 90), spec: T.spec() });
  }
})));

// Curated thread for the flagship procurement (the one with the most offers).
PROCS[0].comments = [
  { id: 'c1', by: 'v:v2', d: day(-17), text: 'For the bean bags, we only make furniture from wood and rattan. Can we skip that item and still be evaluated for the rest?' },
  { id: 'c2', by: 's2', d: day(-16), text: 'Yes. Partial offers are accepted. For a fair comparison, a missing item is priced at the highest other offer for that item.', parent: 'c1' },
  { id: 'c3', by: 'v:v4', d: day(-15), text: 'We do not stock work desks. Same question as above.' },
  { id: 'c4', by: 's2', d: day(-15), text: 'Same rule applies. Thank you for asking.', parent: 'c3' },
  { id: 'c5', by: 'r1', d: day(-3), text: 'Floor 3 opens on 18 January. Delivery must finish by 14 January so IT can set up the desks.' },
];

// Evaluation weights (percent). Explained on the comparison screen.
const WEIGHTS = { price: 50, lead: 20, warranty: 15, rating: 15 };
