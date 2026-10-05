// テスト:全状況の全選択肢でアナウンス文が作れるか / 作成された文で読む前のチェックが警告を出さないか /
// 自由作成の文の一覧が作り直しても同じ文になるか。画面(70_app.js)は使わず、文の組み立てだけを確かめる。
//   node tests/run.js                          … すべてのテスト(失敗があれば終了コード 1)
//   node tests/run.js show air turb,svcInflight '{"svcInflight":{"svc":"cold"}}'  … 文を表示
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(SRC).filter(f => f.endsWith('.js') && f !== '70_app.js').sort();
const ctx = vm.createContext({ console });
vm.runInContext(files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n') +
  '\n;globalThis.__ = { SITS, S, compose, checkPA, phraseLibrary, resolvePiece, sigOf, toText };', ctx);
const { SITS, S, compose, checkPA, phraseLibrary, resolvePiece, sigOf, toText } = ctx.__;

const BAD = /undefined|NaN|\[object|null|false|true/;
const NESTED = /⁅[^⁆]*⁅/;   // 修正箇所の印が二重になっている(画面に記号がそのまま出る)
const plain = p => p.replace(/⁅([^¦⁆]*)¦([^⁆]*)⁆/g, '$1').replace(/⟦(.*?)⟧/g, '〔$1〕');
const clone = o => JSON.parse(JSON.stringify(o));
const setSel = (tm, ids) => { S.sel = { pre: [], air: [], arr: [], emg: [], free: [] }; S.sel[tm] = ids; };

// 文を表示するだけ
if (process.argv[2] === 'show') {
  const [, , , tm, ids, vals] = process.argv;
  S.v = vals ? JSON.parse(vals) : {};
  setSel(tm, ids.split(','));
  const r = compose(tm);
  console.log(r.ja.map(plain).join('\n') + '\n---\n' + r.en.map(plain).join('\n'));
  process.exit(0);
}

// 入力欄と同じように既定値を入れ、時刻・数字・手入力にはテスト用の値を入れる
function fill(v, fields) {
  for (const f of fields) {
    if (f.t === 'row') { fill(v, f.items); continue; }
    if (f.t === 'num' && v[f.k] === undefined) v[f.k] = '15';
    if (f.t === 'time' && v[f.k] === undefined) v[f.k] = '15:45';
    if (f.t === 'text2') { v[f.k + 'Ja'] ??= 'テスト'; v[f.k + 'En'] ??= 'test'; }
    if (f.t === 'airport' && v[f.k] === undefined) v[f.k] = 'ITM';
    if (f.t === 'landmark') { v.lmR ??= '2'; v.lmI ??= '6'; }
    if ((f.t === 'sel' || f.t === 'seg') && v[f.k] === undefined) v[f.k] = f.opts[0][0];
  }
}
// 選択肢を1つずつ変えた入力の組み合わせ
function variants(s) {
  const base = clone(s.defaults || {});
  fill(base, s.fields || []);
  const out = [base];
  const walk = fs => fs.forEach(f => {
    if (f.t === 'row') return walk(f.items);
    if (f.t === 'sel' || f.t === 'seg') f.opts.forEach(o => out.push({ ...base, [f.k]: o[0] }));
    if (f.t === 'chk') { out.push({ ...base, [f.k]: true }); out.push({ ...base, [f.k]: false }); }
    if (f.t === 'num' || f.t === 'time') out.push({ ...base, [f.k]: '' });
    if (f.t === 'chips') { out.push({ ...base, [f.k]: [] }); out.push({ ...base, [f.k]: f.opts.map(o => o[0]) }); }
  });
  walk(s.fields || []);
  return out;
}

const errs = [];
// 1. 全状況・全タイミング・全選択肢で文が作れるか
let n = 0;
for (const s of SITS) for (const tm of s.t) for (const v of variants(s)) {
  S.v = { [s.id]: clone(v) };
  setSel(tm, [s.id]);
  try {
    const r = compose(tm), all = r.ja.join('\n') + r.en.join('\n');
    if (BAD.test(all)) errs.push(`${s.id}/${tm}: 「${all.match(BAD)[0]}」が文に入っている`);
    if (NESTED.test(all)) errs.push(`${s.id}/${tm}: 修正箇所の印が二重`);
    n++;
  } catch (e) { errs.push(`${s.id}/${tm}: エラー ${e.message}`); }
}
console.log(`1. 文の組み立て:状況 ${SITS.length}、組み合わせ ${n}`);

// 2. 作成された文(初期値)で、読む前のチェックが「直したほうがよい」を出さないか
let warned = 0;
for (const s of SITS) for (const tm of s.t) {
  S.v = {};
  setSel(tm, [s.id]);
  const x = compose(tm);
  if (!x) continue;
  const w = checkPA({ ja: x.ja, en: x.en }, { ja: x.ja, en: x.en }, {}, { ja: toText([x.open.ja]), en: toText([x.open.en]) }).filter(i => i.lv === 'warn');
  if (w.length) { warned++; errs.push(`${s.id}/${tm}: チェックの警告 ${w.map(i => i.msg).join(' / ')}`); }
}
console.log(`2. 読む前のチェック:警告が出た状況 ${warned}`);

// 3. 自由作成の文の一覧:選んだ文を作り直しても同じ文になるか
function library(label) {
  const items = phraseLibrary().flatMap(g => g.items);
  let miss = 0;
  for (const it of items) {
    const b = resolvePiece({ id: it.id, tm: it.tm, kind: it.kind, key: it.key, o: it.o, sec: it.sec });
    if (!b || sigOf(b) !== it.sig) { miss++; errs.push(`文の一覧(${label}):${it.id} ${it.key} が作り直すと違う文になる`); }
    if (BAD.test(it.ja.join('') + it.en.join(''))) errs.push(`文の一覧(${label}):${it.id} ${it.key} に「${(it.ja.join('') + it.en.join('')).match(BAD)[0]}」`);
  }
  console.log(`3. 自由作成の文の一覧(${label}):${items.length}文、作り直しの違い ${miss}`);
}
S.v = {};
library('初期値');
S.v = { flow: { at: ['route'], tt: '15:20', early: true }, delay: { reason: 'maint', sys: 'hyd' }, arrDelay: { r: 'wind', min: '10' }, boarding: { dwx: 'rainy', dtemp: '22', route: 'bumpy' } };
library('入力あり');

if (errs.length) {
  console.log(`\n失敗 ${errs.length}件`);
  errs.slice(0, 30).forEach(e => console.log(' - ' + e));
  process.exit(1);
}
console.log('\nすべて成功');
