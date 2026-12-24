// Car Deal (AppADay 219) CORE tests. Run: node test.js
// Reads index.html, pulls out the CORE block and runs it in a Node vm. No dependencies.
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
var file = process.argv[2] || path.join(__dirname, 'index.html');
var html = fs.readFileSync(file, 'utf8');
var a = html.indexOf('/* CORE-START */'), b = html.indexOf('/* CORE-END */');
assert(a >= 0 && b > a, 'CORE markers found');
var ctx = {}; vm.createContext(ctx);
vm.runInContext(html.slice(a, b) + '\nthis.CORE = CORE;', ctx);
var C = ctx.CORE;
var passed = 0;
function t(name, fn) { try { fn(); passed++; } catch (e) { console.error('FAIL ' + name + '\n  ' + e.message); process.exitCode = 1; } }
function near(x, y, eps, msg) { assert(Math.abs(x - y) <= (eps || 0.005), (msg || '') + ' expected ' + y + ' got ' + x); }
function base(over) { var o = C.defaultOtd(24000); for (var k in over || {}) o[k] = over[k]; return o; }

/* ---------- OTD ---------- */
t('Wichita dealer example', function () {
  var r = C.otd(base({ tradeAllowance: 6000 }));
  near(r.taxable, 18499); near(r.tax, 1387.43);
  near(r.dealerTotal, 24000 + 499 + 1387.43);
  near(r.tagOfficeTotal, 64.5);
  near(r.otd, 25886.43 + 64.5);
  near(r.dueAfterTrade, 25950.93 - 6000);
  assert(r.missing.indexOf('propertyTax') >= 0, 'property tax flagged missing');
});
t('round2 half cent', function () { near(C.round2(18499 * 0.075), 1387.43, 0); near(C.round2(1.005), 1.01, 0); near(C.round2(2.675), 2.68, 0); });
t('property tax filled clears flag', function () { var r = C.otd(base({ propertyTax: 300 })); assert.strictEqual(r.missing.indexOf('propertyTax'), -1); near(r.tagOfficeTotal, 364.5); });
t('private sale: no doc fee, no trade credit', function () {
  var r = C.otd(base({ privateSale: true, tradeAllowance: 6000, tradePayoff: 1000 }));
  near(r.taxable, 24000); near(r.tax, 1800); near(r.dealerTotal, 25800); near(r.dueAfterTrade, r.otd);
});
t('GAP not taxed, service contract taxed', function () {
  var r = C.otd(base({ gap: 700, serviceContract: 2000 }));
  near(r.taxable, 26499); near(r.tax, C.round2(26499 * 0.075)); near(r.dealerTotal, 24000 + 499 + 2000 + 700 + r.tax);
});
t('unwanted add-on excluded', function () {
  var r = C.otd(base({ addOns: [{ label: 'Nitrogen', amount: 199, taxable: true, wanted: false }, { label: 'Mats', amount: 150, taxable: true, wanted: true }] }));
  near(r.taxable, 24000 + 499 + 150); assert(!r.lines.some(function (l) { return l.label === 'Nitrogen'; }));
});
t('dealer discount before tax, rebate after tax', function () {
  var d = C.otd(base({ dealerDiscount: 1000 })), m = C.otd(base({ mfrRebate: 1000 }));
  near(d.taxable, 23499); near(m.taxable, 24499);
  near(m.dealerTotal, 24499 + C.round2(24499 * 0.075) - 1000);
  assert(d.otd < m.otd, 'discount saves more than rebate');
});
t('tag office toggle', function () { var a = C.otd(base()), b = C.otd(base({ includeTagOffice: false })); near(a.otd - b.otd, 64.5); near(b.otd, b.dealerTotal); });
t('taxable floors at zero', function () { var r = C.otd(base({ price: 3000, tradeAllowance: 6000 })); near(r.taxable, 0); near(r.tax, 0); });
t('maxPriceForOtd round trips', function () {
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < 10; i++) {
    var inp = base({ taxRate: 5 + rnd() * 5, docFee: Math.round(rnd() * 900), tradeAllowance: rnd() > 0.5 ? Math.round(rnd() * 8000) : 0, dealerDiscount: Math.round(rnd() * 500), mfrRebate: rnd() > 0.7 ? 750 : 0, gap: rnd() > 0.5 ? 600 : 0, includeTagOffice: rnd() > 0.3 });
    var target = 15000 + Math.round(rnd() * 30000), p = C.maxPriceForOtd(target, inp), c = Object.assign({}, inp, { price: p }), o = C.otd(c).otd;
    assert(o <= target + 1e-9, 'otd not above target'); assert(target - o <= 1, 'within $1, gap ' + (target - o));
  }
  var low = base({ tradeAllowance: 9000 }), p2 = C.maxPriceForOtd(5000, low); assert(C.otd(Object.assign({}, low, { price: p2 })).otd <= 5000);
});

/* ---------- pricing ---------- */
function L(items) { var o = {}; items.forEach(function (x, i) { x.uid = 'i' + i; x.updatedAt = 1; o[x.uid] = x; }); return o; }
t('pricing basic', function () {
  var r = C.pricing({ fairLow: 22000, fairMid: 23500, fairHigh: 25000 }, {});
  assert.strictEqual(r.opening, 22000); assert.strictEqual(r.target, 22750); assert.strictEqual(r.walkAway, 23500);
});
t('pricing with deductions and additions, round50', function () {
  var r = C.pricing({ fairLow: 22010, fairMid: 23490, fairHigh: 25000 }, L([
    { status: 'accepted', sign: -1, costLow: 400, costHigh: 800 }, { status: 'accepted', sign: 1, costLow: 200, costHigh: 200 },
    { status: 'pending', sign: -1, costLow: 5000, costHigh: 5000 }, { status: 'rejected', sign: -1, costLow: 900, costHigh: 900 },
    { status: 'accepted', sign: -1, costLow: 100, costHigh: 900, chosen: 333 }]));
  near(r.deductions, 600 + 333); near(r.additions, 200); assert.strictEqual(r.pending, 1);
  assert.strictEqual(r.opening, C.round50(22010 - 733)); assert.strictEqual(r.target, C.round50((22010 + 23490) / 2 - 733)); assert.strictEqual(r.walkAway, C.round50(23490 - 733));
  assert.strictEqual(r.opening % 50, 0);
});
t('manual overrides win per field', function () {
  var r = C.pricing({ fairLow: 20000, fairMid: 21000, fairHigh: 22000, manual: { fairLow: null, fairMid: 21500, fairHigh: '' } }, {});
  assert.strictEqual(r.fairMid, 21500); assert.strictEqual(r.fairLow, 20000); assert.strictEqual(r.src.fairMid, 'manual'); assert.strictEqual(r.src.fairLow, 'ai');
});
t('walk-away never below target, floors at 0', function () {
  var r = C.pricing({ fairLow: 1000, fairMid: 1000, fairHigh: 1200 }, L([{ status: 'accepted', sign: -1, costLow: 5000, costHigh: 5000 }]));
  assert.strictEqual(r.opening, 0); assert.strictEqual(r.target, 0); assert.strictEqual(r.walkAway, 0);
  var r2 = C.pricing({ fairLow: 20000, fairMid: 20000 }, {}); assert(r2.walkAway >= r2.target);
});
t('no market gives null numbers', function () { var r = C.pricing({}, {}); assert.strictEqual(r.target, null); });
t('numbers() converts to OTD', function () {
  var nb = C.numbers({ market: { fairLow: 22000, fairMid: 23500 }, ledger: {}, otd: base() });
  near(nb.target.otd, C.otd(base({ price: 22750 })).otd);
});
t('clampCounter', function () { var c = C.clampCounter(20000, 21000, 24000); assert(c.clamped && c.value === 21000); assert(!C.clampCounter('22,500', 21000, 24000).clamped); });

/* ---------- loans ---------- */
t('loan math', function () {
  near(C.loan(25000, 6.49, 60).payment, 489.04, 0.01);
  var z = C.loan(24000, 0, 48); near(z.payment, 500); near(z.totalInterest, 0);
});
t('compareLoans flags', function () {
  var o = { dueAfterTrade: 30000 };
  var rows = C.compareLoans(o, [{ uid: 'a', lender: 'CU', apr: 5.49, termMonths: 60, down: 5000 }, { uid: 'b', lender: 'Dealer', apr: 7.9, termMonths: 84, down: 5000 }, { uid: 'c', lender: 'Cash', apr: 0, termMonths: 0, down: 30000 }]);
  near(rows[0].amountFinanced, 25000); assert(rows[1].lowestPayment, '84 month has lowest payment'); assert(rows[2].cheapest, 'cash cheapest');
  near(rows[2].totalPaid, 30000); assert(rows[1].totalPaid > rows[0].totalPaid);
  near(C.tradeEquity(8000, 9500), -1500);
});

/* ---------- merge ---------- */
function car(uid, extra) { var c = { uid: uid, title: 'Car ' + uid, status: 'considering', stage: 'listing', metaAt: 1, createdAt: 1, listing: { text: 'x', updatedAt: 1 }, market: { updatedAt: 1 }, otd: Object.assign(C.defaultOtd(null), { updatedAt: 1 }), ledger: {}, quotes: {}, photos: {}, notes: {}, talks: {} }; for (var k in extra || {}) c[k] = extra[k]; return c; }
function doc(cars, tombs) { var d = C.emptyDoc(); cars.forEach(function (c) { d.cars[c.uid] = c; }); d.tombs = tombs || {}; return d; }
t('merge remote newer group wins', function () {
  var a = doc([car('x')]), b = doc([car('x', { market: { fairLow: 9, updatedAt: 5 } })]);
  assert.strictEqual(C.merge(a, b).cars.x.market.fairLow, 9);
});
t('merge local newer group wins', function () {
  var a = doc([car('x', { otd: Object.assign(C.defaultOtd(1), { docFee: 1, updatedAt: 9 }) })]), b = doc([car('x', { otd: Object.assign(C.defaultOtd(1), { docFee: 2, updatedAt: 5 }) })]);
  assert.strictEqual(C.merge(a, b).cars.x.otd.docFee, 1);
});
t('per-ledger-item merge with edits on both sides', function () {
  var a = doc([car('x', { ledger: { i1: { uid: 'i1', status: 'accepted', updatedAt: 10 }, i2: { uid: 'i2', status: 'pending', updatedAt: 2 } } })]);
  var b = doc([car('x', { ledger: { i1: { uid: 'i1', status: 'rejected', updatedAt: 3 }, i2: { uid: 'i2', status: 'rejected', updatedAt: 8 }, i3: { uid: 'i3', status: 'pending', updatedAt: 4 } } })]);
  var m = C.merge(a, b).cars.x.ledger;
  assert.strictEqual(m.i1.status, 'accepted'); assert.strictEqual(m.i2.status, 'rejected'); assert(m.i3);
});
t('tombstone versus edit', function () {
  var a = doc([car('x', { metaAt: 5 })]), b = doc([], { x: 10 });
  assert(!C.merge(a, b).cars.x, 'delete newer wins');
  var a2 = doc([car('x', { metaAt: 20 })]); assert(C.merge(a2, b).cars.x, 'edit after delete wins'); assert(!C.merge(a2, b).tombs.x);
  var old = doc([], { y: 1 }); assert(!C.merge(old, null, 1 + 91 * 864e5).tombs.y, 'old tombs purged');
});
t('deleted sub-item wins tie', function () {
  var a = doc([car('x', { notes: { n: { uid: 'n', text: 'a', updatedAt: 5 } } })]), b = doc([car('x', { notes: { n: { uid: 'n', text: 'a', updatedAt: 5, deletedAt: 5 } } })]);
  assert(C.merge(a, b).cars.x.notes.n.deletedAt);
});
t('local-only keys preserved and stripped', function () {
  var a = doc([car('x', { photos: { p: { uid: 'p', thumb: 't', blobKey: 'blob1', updatedAt: 1 } }, talks: { k: { uid: 'k', transcript: 'a', audioKey: 'aud', updatedAt: 1 } } })]);
  var b = doc([car('x', { photos: { p: { uid: 'p', thumb: 't2', caption: 'new', updatedAt: 5 } }, talks: { k: { uid: 'k', transcript: 'b', updatedAt: 6 } } })]);
  var m = C.merge(a, b);
  assert.strictEqual(m.cars.x.photos.p.caption, 'new'); assert.strictEqual(m.cars.x.photos.p.blobKey, 'blob1'); assert.strictEqual(m.cars.x.talks.k.audioKey, 'aud');
  var s = C.stripLocal(m); assert(!s.cars.x.photos.p.blobKey && !s.cars.x.talks.k.audioKey); assert(m.cars.x.photos.p.blobKey, 'strip does not mutate');
});
t('merge is symmetric for content', function () {
  var a = doc([car('x', { title: 'A', metaAt: 3 }), car('y')]), b = doc([car('x', { title: 'B', metaAt: 4 }), car('z')]);
  var m1 = C.merge(a, b), m2 = C.merge(b, a);
  assert.strictEqual(C.stable(m1), C.stable(m2)); assert.strictEqual(m1.cars.x.title, 'B'); assert(m1.cars.y && m1.cars.z);
});
t('profile newer wins', function () { var a = C.emptyDoc(), b = C.emptyDoc(); a.profile = { zip: '67202', updatedAt: 2 }; b.profile = { zip: '67037', updatedAt: 3 }; assert.strictEqual(C.merge(a, b).profile.zip, '67037'); });

/* ---------- normalizers ---------- */
t('fenced JSON', function () { var o = C.firstJson('Here:\n```json\n{"a": 1, "b": "x}"}\n```'); assert.strictEqual(o.a, 1); assert.strictEqual(o.b, 'x}'); });
t('JSON after prose and tool text', function () { var o = C.firstJson('I searched {not json} and found: {"fairLow": "$24,995", "fairMid": 25500}'); assert.strictEqual(o.fairMid, 25500); });
t('normalizeMarket coerces and orders', function () {
  var m = C.normalizeMarket({ fairLow: '$26,000', fairMid: '24,995', fairHigh: 25500, confidence: 'pretty sure?', comps: [{ title: 'CR-V', price: '$24,500', url: 'https://x.com/a' }, { title: '' }], adjustments: [{ label: 'Low miles', sign: 1, costLow: 300, costHigh: 500 }, { label: 'Nothing', costLow: 0 }] });
  assert.strictEqual(m.fairLow, 24995); assert.strictEqual(m.fairMid, 25500); assert.strictEqual(m.fairHigh, 26000);
  assert.strictEqual(m.confidence, 'Low'); assert.strictEqual(m.comps.length, 1); assert.strictEqual(m.comps[0].price, 24500); assert.strictEqual(m.adjustments.length, 1); assert.strictEqual(m.adjustments[0].sign, 1);
  assert.strictEqual(C.normalizeMarket({ confidence: 'MEDIUM' }).confidence, 'Medium');
});
t('normalizeFindings categories and costs', function () {
  var f = C.normalizeFindings({ findings: [{ label: 'Brake pads 3mm', category: 'Brakes', costLow: 400, costHigh: 250 }, { label: 'Odd', category: 'weird stuff', costLow: '$1,200', costHigh: '$1,800' }, { label: 'Recall open', category: 'Info', costLow: 50 }, { label: 'Airbag light', category: 'SAFETY', cost: 600 }] });
  assert.strictEqual(f.findings[0].category, 'Tires and brakes'); assert.strictEqual(f.findings[0].costLow, 250); assert.strictEqual(f.findings[0].costHigh, 400);
  assert.strictEqual(f.findings[1].category, 'Mechanical'); assert.strictEqual(f.findings[1].costHigh, 1800);
  assert.strictEqual(f.findings[2].costHigh, 0); assert(f.findings[3].safety); assert.strictEqual(f.findings[3].costLow, 600);
  assert.strictEqual(f.findings[0].sign, -1);
  var g = C.normalizeFindings({ findings: [{ label: 'Nearly new tires', category: 'Tires', sign: 1, costLow: 200, costHigh: 400 }, { label: 'Airbag', category: 'Safety', sign: 1, cost: 300 }], condition: { grade: 'very good', vsPrice: 'Cleaner than most comps.' } });
  assert.strictEqual(g.findings[0].sign, 1); assert.strictEqual(g.findings[1].sign, -1, 'safety always deducts'); assert.strictEqual(g.condition.grade, 'Good'); assert.strictEqual(C.normalizeFindings({}).condition, null);
});
t('normalizeFees', function () { var f = C.normalizeFees({ taxRate: 0.0875, confidence: 'high', sources: [{ title: 'KDOR', url: 'https://ksrevenue.gov' }, 'nope'] }); near(f.taxRate, 8.75, 0.0001); assert.strictEqual(f.confidence, 'High'); assert.strictEqual(f.sources.length, 1); });
t('normalizeExtract with hints', function () {
  var e = C.normalizeExtract({ vehicle: { year: '2021', make: 'Honda', model: 'CR-V', miles: '45k', vin: 'bad' }, askingPrice: '$24,995', sellerType: 'Private owner' }, { vin: '1HGCV1F34LA000001', zip: '67202' });
  assert.strictEqual(e.vehicle.year, 2021); assert.strictEqual(e.vehicle.miles, 45000); assert.strictEqual(e.vehicle.vin, '1HGCV1F34LA000001'); assert.strictEqual(e.askingPrice, 24995); assert.strictEqual(e.sellerType, 'private'); assert.strictEqual(e.dealerZip, '67202');
});
t('normalizeCoach', function () {
  var c = C.normalizeCoach({ timeline: [{ speaker: 'Sales', point: 'Said 27k OTD' }], tactics: ['Payment focus'], nextMove: { counterOtd: '$25,900', script: ['I can do 25,900 out the door.'] }, dealerQuote: { lines: { price: '24,500', docFee: 499, addOns: [{ label: 'Tint', amount: 399 }] }, quotedOtd: '27,100' } });
  assert.strictEqual(c.nextMove.counterOtd, 25900); assert.strictEqual(c.dealerQuote.lines.price, 24500); assert.strictEqual(c.dealerQuote.quotedOtd, 27100); assert.strictEqual(c.dealerQuote.lines.addOns[0].amount, 399);
  assert.strictEqual(C.normalizeCoach({}).dealerQuote, null);
});

t('normalizeHistory', function () {
  var h = C.normalizeHistory({ owners: '2', useType: 'Rental vehicle', accidents: [{ date: '2023-04', severity: 'moderate', note: 'Front impact', airbags: true }, {}], titleBrands: ['Clean'], redFlags: ['Rental use'], ppiChecks: ['Front structure'], adjustments: [{ label: 'Accident history', sign: -1, costLow: 1500, costHigh: 2500 }, { label: 'One owner', sign: 1, costLow: 0, costHigh: 0 }] });
  assert.strictEqual(h.owners, 2); assert.strictEqual(h.useType, 'Rental'); assert.strictEqual(h.accidents.length, 1); assert(h.accidents[0].airbags);
  assert.strictEqual(h.adjustments.length, 1); assert.strictEqual(h.adjustments[0].sign, -1); assert.strictEqual(h.ppiChecks[0], 'Front structure');
});
t('merge keeps history group by its own time', function () {
  var a = doc([car('x', { history: { summary: 'old', updatedAt: 2 } })]), b = doc([car('x', { history: { summary: 'new', updatedAt: 9 } })]);
  assert.strictEqual(C.merge(a, b).cars.x.history.summary, 'new');
});

/* ---------- preParse ---------- */
t('preParse listing', function () {
  var p = C.preParse('2021 Honda CR-V EX-L AWD\nPrice: $24,995  or $389/mo\nMileage: 45k\nVIN 7FARW2H86ME012345\nSmith Motors, Wichita, KS 67207', 2026);
  assert.strictEqual(p.year, 2021); assert.strictEqual(p.price, 24995); assert.strictEqual(p.miles, 45000); assert.strictEqual(p.vin, '7FARW2H86ME012345'); assert.strictEqual(p.zip, '67207');
});
t('preParse skips monthly payment and bad VIN', function () {
  var p = C.preParse('Only $389/mo! Now $18,500. 61,204 miles. VIN IOQ00000000000000 (fake)', 2026);
  assert.strictEqual(p.price, 18500); assert.strictEqual(p.miles, 61204); assert.strictEqual(p.vin, '');
  assert(!C.validVin('1HGCV1F34LA00000I')); assert(C.validVin('1HGCV1F34LA000001'));
});
t('preParse zip code label', function () { assert.strictEqual(C.preParse('Zip code: 67037', 2026).zip, '67037'); });

t('cleanUrl strips tracking and stays under 250', function () {
  var u = 'https://www.cargurus.com/details/466449833?utm_content=nlViewDetails&amp;utm_listing_index=2&amp;source=email&amp;type=USED_LISTINGS_NEWSLETTER&amp;utm_term=12%2F11%2F26&amp;px8324=p83&amp;ax8324=1&amp;message_id=b06898dfe40149df831860645472ad16&amp;pid=view_vdp_listing_btn';
  assert.strictEqual(C.cleanUrl(u), 'https://www.cargurus.com/details/466449833');
  assert.strictEqual(C.cleanUrl('https://dealer.com/vdp?id=123&utm_source=x'), 'https://dealer.com/vdp?id=123');
  assert(C.cleanUrl('https://x.com/?' + 'a=' + 'b'.repeat(400)).length <= 250);
  assert.strictEqual(C.blockedHost('https://www.cargurus.com/details/1'), 'CarGurus'); assert.strictEqual(C.blockedHost('https://dealer.com/x'), '');
  assert.strictEqual(C.bareUrl('  https://x.com/a  '), 'https://x.com/a'); assert.strictEqual(C.bareUrl('see https://x.com'), '');
});

/* ---------- builders ---------- */
t('taxForZip', function () { assert.strictEqual(C.taxForZip('67207').rate, 7.5); assert.strictEqual(C.taxForZip('67219').rate, 8.5); assert.strictEqual(C.taxForZip('64101'), null); });
t('money and csv', function () { assert.strictEqual(C.money(25950.93, true), '$25,950.93'); assert.strictEqual(C.money(-1500), '-$1,500'); assert.strictEqual(C.csv([['a,b', 'c"d']]), '"a,b","c""d"\r\n'); });
t('shareText and otdRequest', function () {
  var c = { title: '2021 Honda CR-V', listing: { askingPrice: 24995, extracted: { vin: '7FARW2H86ME012345', miles: 45000 } }, market: { fairLow: 22000, fairMid: 23500, fairHigh: 25000, confidence: 'Medium' }, ledger: {}, otd: base() };
  var s = C.shareText(c); assert(/Target: \$/.test(s)); assert(/45,000/.test(s)); assert(/VIN 7FARW2H86ME012345/.test(C.otdRequest(c)));
});

/* ---------- comp links and radius ---------- */
t('listingLink tells single listings from search pages', function () {
  var L = C.listingLink;
  [['https://www.cars.com/vehicledetail/1234abcd-5678/', 'listing'], ['https://www.cars.com/shopping/results/?makes[]=honda&zip=67202', 'search'],
   ['https://www.cargurus.com/details/466449833', 'listing'], ['https://www.cargurus.com/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action?zip=67202#listing=399112233', 'listing'],
   ['https://www.cargurus.com/Cars/l-Used-Honda-CR-V-d590', 'search'], ['https://www.autotrader.com/cars-for-sale/vehicle/712345678', 'listing'],
   ['https://www.autotrader.com/cars-for-sale/all-cars/honda/cr-v/wichita-ks', 'search'], ['https://www.carmax.com/car/25123456', 'listing'],
   ['https://www.carmax.com/cars/honda/cr-v', 'search'], ['https://www.carvana.com/vehicle/2876543', 'listing'], ['https://www.carvana.com/cars/honda-cr-v', 'search'],
   ['https://www.edmunds.com/honda/cr-v/2021/vin/7FARW2H86ME012345/', 'listing'], ['https://www.edmunds.com/inventory/srp.html?make=honda', 'search'],
   ['https://www.smithmotors.com/used/Honda/2021-Honda-CR-V-wichita-ks-7FARW2H86ME012345', 'listing'], ['https://www.smithmotors.com/used-inventory/index.htm?make=Honda', 'search'],
   ['https://dealer.example/vehicle-details/2021-honda-cr-v-ex-l-id-12345678', 'listing'], ['not a url', '']
  ].forEach(function (p) { assert.strictEqual(L(p[0]), p[1], p[0]); });
});
t('screenComps drops search pages, missing links, duplicates and far comps', function () {
  var center = { lat: 37.69, lon: -97.34 }, places = { '67207': { lat: 37.66, lon: -97.23 }, '80202': { lat: 39.75, lon: -104.99 }, 'derby|ks': { lat: 37.55, lon: -97.27 } };
  var r = C.screenComps([
    { title: 'A', price: 1, url: 'https://www.cars.com/vehicledetail/abc12345/', zip: '67207' },
    { title: 'B', price: 1, url: 'https://www.cars.com/shopping/results/?zip=67202' },
    { title: 'C', price: 1, url: '' },
    { title: 'D', price: 1, url: 'https://www.carmax.com/car/25123456', zip: '80202', distance: 20 },
    { title: 'E', price: 1, url: 'https://www.cars.com/vehicledetail/abc12345/?ref=x' },
    { title: 'F', price: 1, url: 'https://www.carvana.com/vehicle/2876543', distance: 250 },
    { title: 'G', price: 1, url: 'https://www.carvana.com/vehicle/2876544', location: 'Derby, KS' },
    { title: 'H', price: 1, url: 'https://www.carvana.com/vehicle/2876545', distance: 5 }
  ], { radius: 200, center: center, places: places });
  assert.strictEqual(r.used.map(function (c) { return c.title; }).join(), 'A,G');
  assert.strictEqual(r.used[0].distanceFrom, 'zip'); assert(r.used[0].distance < 15);
  var why = {}; r.excluded.forEach(function (c) { why[c.title] = c.why; });
  assert(/Search/.test(why.B)); assert(/No direct/.test(why.C)); assert(/Outside 200/.test(why.D)); assert(/Duplicate/.test(why.E)); assert(/Location unknown/.test(why.F)); assert(/Location unknown/.test(why.H)); assert.strictEqual(r.used[1].distanceFrom, 'city');
  assert(/unknown/.test(C.screenComps([{ title: 'A', url: 'https://www.cars.com/vehicledetail/abc12345/', zip: '67207' }], { center: null, places: places }).excluded[0].why));
  assert.strictEqual(C.cityKey('Derby, KS 67037'), 'derby|ks'); assert.strictEqual(C.cityKey('Derby'), '');
  assert.strictEqual(C.capConfidence('High', 2), 'Low'); assert.strictEqual(C.capConfidence('High', 4), 'Medium'); assert.strictEqual(C.capConfidence('High', 7), 'High');
  assert.strictEqual(C.normalizeMarket({ comps: [{ title: 'x', price: 2, zip: 'Wichita KS 67207', vin: '7farw2h86me012345' }] }).comps[0].vin, '7FARW2H86ME012345');
});
/* ---------- handoff from Car Scout ---------- */
function link(o) { return '#add=' + Buffer.from(JSON.stringify(o)).toString('base64url'); }
t('handoff round trip keeps accents and facts', function () {
  var h = C.parseHandoff('https://x/' + link({ v: 1, from: '230', vehicle: { year: 2020, make: 'Citro\u00ebn', model: 'C3', miles: 41000, vin: '7FARW2H86ME012345', owners: 1, accidents: 'none reported' }, askingPrice: 17500, sellerType: 'dealer', sellerName: 'Jos\u00e9 Motors', dealerZip: '67207', url: 'https://d.example/v/1?utm_source=x', notes: 'Score 4/5' }));
  assert.strictEqual(h.ex.vehicle.make, 'Citro\u00ebn'); assert.strictEqual(h.ex.sellerName, 'Jos\u00e9 Motors'); assert.strictEqual(h.ex.askingPrice, 17500);
  assert.strictEqual(h.url, 'https://d.example/v/1'); assert.strictEqual(h.notes, 'Score 4/5'); assert.strictEqual(h.ex.vehicle.vin, '7FARW2H86ME012345');
});
t('handoff refuses odd and hostile links', function () {
  ['', '#car/abc', '#add=!!!!', '#add=' + Buffer.from('not json').toString('base64url'), link({ v: 2, vehicle: { make: 'a' } }), link({ v: 1 }), link({ v: 1, vehicle: {} })].forEach(function (x) { assert.strictEqual(C.parseHandoff(x), null, x); });
  var h = C.parseHandoff(link({ v: 1, vehicle: { make: 'x'.repeat(500), model: { a: 1 }, options: ['q'] }, url: 'javascript:alert(1)', notes: 'n'.repeat(5000), __proto__: { z: 1 }, askingPrice: 'abc' }));
  assert.strictEqual(h.ex.vehicle.make.length, 120); assert.strictEqual(h.ex.vehicle.model, ''); assert.strictEqual(h.url, ''); assert.strictEqual(h.notes.length, 4000); assert.strictEqual(h.ex.askingPrice, null);
});
console.log(passed + ' tests passed' + (process.exitCode ? ', with failures above' : ''));
