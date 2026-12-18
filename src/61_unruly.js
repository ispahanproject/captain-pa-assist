/* =====================================================================
   安全阻害行為(抑止・引き返しなど)。段階ごとのアナウンスを1か所にまとめた状況
   抑止(走行中)はいつもの文例(機長の文)で、出発前の標準(キーは warn)。従っていただけない場合は駐機場へ引き返すことを予告する(英語は作成)。
   上空の抑止(指示に従わない方がいる)は走行中と同じ形で、出発地への引き返し・緊急着陸の可能性を伝える(その部分は作成・点線)。
   抑止(駐機場で)と全体への注意(予防)はハンドブックに文例がないため作成(点線)。最初の1文だけはハンドブックの安全阻害行為等の文。
   毅然と対応しつつ、表現は穏やかに(機長の方針)。罰金の額や「命じる」「拘束」のような強い言葉は使わない。
   ほかの段階はハンドブックの文例で、それぞれの状況の選択肢と同じ文を使う(文はその状況の build から作る)。
     出発前:出発の遅れ(2.3.2.4.3.1)/駐機場への引き返し(2.3.2.4.5.5 安全阻害行為等・2.3.2.4.4.1 GTB)/降機後の再出発(2.3.2.4.4.2)
     上空:出発地への引き返し・臨時着陸(2.3.2.4.5.5)
     到着後:引き返し・ダイバート後の再出発(2.3.2.4.6.2)
   ===================================================================== */
// 例として挙げる行為 [key, ラベル, 日本語, 英語]
const UNR_ACTS = [
  ['smoke', '化粧室での喫煙', '化粧室での喫煙', 'smoking in the lavatories'],
  ['crew', '乗務員の業務の妨害', '乗務員の業務の妨害', 'interfering with the duties of the crew'],
  ['belt', 'シートベルトを締めない', 'シートベルトを締めないこと', 'not fastening your seat belt when instructed'],
  ['device', '電子機器の使用', '使用が制限されている電子機器の使用', 'using restricted electronic devices'],
  ['door', '非常口・ドアの操作', '非常口やドアの操作', 'tampering with the doors or emergency exits'],
];
// 出発前の抑止は機長の文(走行中)が標準。前の版の taxi は 65_state.js で warn に引き継ぐ
const UNR_PRE = [['warn', '抑止(走行中)'], ['gate', '抑止(駐機場で)'], ['delay', '出発の遅れ'], ['gtb', '駐機場への引き返し'], ['redep', '降機後の再出発']];
const UNR_AIR = [['warn', '抑止(警告)'], ['div', '引き返し・臨時着陸']];
// 上空の抑止で予告する対応 [key, ラベル, 日本語, 英語](「〜も含め、必要な対応をとらせていただきます」に入る)
const UNR_AIR_ACT = [
  ['both', '引き返し・緊急着陸', '出発地への引き返しや緊急着陸', 'returning to our departure airport or making an emergency landing'],
  ['ret', '引き返し', '出発地への引き返し', 'returning to our departure airport'],
  ['land', '緊急着陸', '緊急着陸', 'making an emergency landing'],
];
// 指示に従わない方がいるときの締め(いつもの文例。英語は作成)
const UNR_CLOSE = { g: 'understand', ja: '皆さまには大変ご心配をおかけいたしますが、安全運航へのご理解とご協力をお願いいたします。', en: FX('We apologize for any concern this may cause and ask for your understanding and cooperation.') };
// 今の段階(画面の入力欄の表示用。文の組み立てでは build の x.t を使う)
const unrStage = v => (S.tm === 'air' ? v.stAir : S.tm === 'pre' ? v.stPre : '');
// 言い方(指示に従わない方がいる・全体への注意)を選べる抑止:出発前の駐機場で・上空
const unrWarn = v => (S.tm === 'air' ? v.stAir === 'warn' : S.tm === 'pre' && v.stPre === 'gate');
// 上空の抑止で、指示に従わない方がいるとき(走行中と同じ形の文。例の行為・対応の文の入力欄は使わない)
const unrAirOne = v => S.tm === 'air' && v.stAir === 'warn' && v.who !== 'all';
SITS.push({
  id: 'unruly', t: ['pre', 'air', 'arr'], g: { pre: '特殊', air: '特殊', arr: '引き返し・ダイバート後' },
  label: '安全阻害行為(抑止・引き返しなど)', src: 'ハンドブックの各文例・抑止はいつもの文例と作成(点線)',
  // 上空で引き返し・臨時着陸を選んだときは、行き先が変わるので上空での挨拶の到着予定時刻は入れない
  etaSaid: v => v.stAir === 'div',
  defaults: { stPre: 'warn', stAir: 'warn', who: 'one', airAct: 'both', acts: [], law: true, measure: false, verb: 'late', gtbStyle: 'full', act3: 'ret', order: true },
  fields: [
    { k: 'stPre', t: 'seg', label: '内容', opts: UNR_PRE, show: () => S.tm === 'pre' },
    { k: 'stAir', t: 'seg', label: '内容', opts: UNR_AIR, show: () => S.tm === 'air' },
    // 抑止(駐機場で・上空)
    { k: 'who', t: 'seg', label: '言い方', opts: [['one', '指示に従わない方がいる'], ['all', '全体への注意(予防)']], show: unrWarn },
    { k: 'airAct', t: 'seg', label: '予告する対応', opts: optsOf(UNR_AIR_ACT), show: unrAirOne },
    { k: 'acts', t: 'chips', label: '例として挙げる行為(任意)', opts: optsOf(UNR_ACTS), show: v => unrWarn(v) && !unrAirOne(v) },
    { k: 'law', t: 'chk', label: '「法律に基づき、機長として必要な対応を」を入れる', show: v => unrWarn(v) && !unrAirOne(v) },
    { k: 'measure', t: 'chk', label: '「場合によっては、飛行機から降りていただく(上空:安全確保の措置)」を入れる', show: v => unrWarn(v) && !unrAirOne(v) },
    // 出発の遅れ・降機後の再出発
    { k: 'verb', t: 'seg', label: '言い方', opts: [['late', '出発が遅れております'], ['hold', '出発を見合わせております']], show: v => unrStage(v) === 'delay' },
    { k: 'depMin', t: 'num', label: '出発までの見込み', unit: '分', show: v => ['delay', 'redep'].includes(unrStage(v)) },
    // 駐機場への引き返し
    { k: 'gtbStyle', t: 'seg', label: '文例', opts: [['full', '詳しく(安全阻害行為等)'], ['short', '短く(GTB)']], show: v => unrStage(v) === 'gtb' },
    // 上空の引き返し・臨時着陸
    { k: 'act3', t: 'seg', label: '行き先', opts: [['ret', '出発地へ引き返す'], ['div', '臨時着陸']], show: v => unrStage(v) === 'div' },
    { k: 'alt', t: 'airport', label: '着陸する空港', show: v => unrStage(v) === 'div' && v.act3 === 'div' },
    { k: 'arrMin', t: 'num', label: '到着まで(任意)', unit: '分', show: v => unrStage(v) === 'div' },
    { k: 'order', t: 'chk', label: '「機内の秩序が守れないと判断いたしました」を入れる', show: v => unrStage(v) === 'div' || (unrStage(v) === 'gtb' && v.gtbStyle !== 'short') },
  ],
  notes: [
    '出発前の抑止は、いつもの文例の「抑止(走行中)」が標準です。従っていただけない場合は駐機場へ引き返すことを予告します。',
    '上空の抑止(指示に従わない方がいる)は走行中と同じ形で、出発地への引き返し・緊急着陸の可能性を伝えます(その部分は作成・点線)。実際に引き返す・着陸するときは「引き返し・臨時着陸」の文を使います。',
    '抑止(駐機場で)と全体への注意(予防)はハンドブックに文例がないため作成しています(点線)。毅然と対応しつつ、表現は穏やかにしています。機長の対応・措置の言い方は、社内規定と照らして確認してください。',
    '出発の遅れ・駐機場への引き返し・降機後の再出発・上空の引き返し/臨時着陸・到着後の再出発は、ハンドブックの文例です(それぞれの状況の選択肢と同じ文)。',
    '特定の方を名指ししない言い方にしています。',
  ],
  build(v, x) {
    const st = x.t === 'air' ? v.stAir : x.t === 'arr' ? 'redep' : v.stPre;
    // ハンドブックの文例は、その状況の文をそのまま使う
    if (x.t === 'arr') return sit('afterDivert').build({ st: 'unruly' }, x);
    if (st === 'delay') {
      const r = sit('delay').build({ reason: 'unruly', verb: v.verb, min: v.depMin }, x);
      return { ja: [], en: [], parts: [{ s: 'delay', ja: r.ja, en: r.en }], close: r.close };
    }
    if (st === 'redep') return sit('restart').build({ r: 'unruly', min: v.depMin }, x);
    if (st === 'gtb') return v.gtbStyle === 'short' ? sit('gtbOther').build({ r: 'unruly' }, x) : sit('divert').build({ kind: 'unruly', act3: 'term', order: v.order }, x);
    if (st === 'div') return sit('divert').build({ kind: 'unruly', act3: v.act3, alt: v.alt, altJa: v.altJa, altEn: v.altEn, min: v.arrMin, order: v.order }, x);
    // 抑止(走行中):いつもの文例。2文目はハンドブックの安全阻害行為等の文の頭に「現在」を付けたもの(taxi は前の版のキー)
    if (x.t === 'pre' && (st === 'warn' || st === 'taxi')) return {
      ja: [J('当機は離陸に向けて滑走路まで走行しておりましたが、',
        '現在この飛行機内に、法律に基づいた安全に関する指示に従っていただけない方がいらっしゃいます。',
        '航空法に基づく乗務員の指示に従っていただけない場合には、駐機場へ引き返し、必要な対応をとらせていただきます。')],
      en: [E(`${FX('We were taxiing to the runway for takeoff, but')} we seem to have a passenger on board who will not follow the in-flight safety regulations.`,
        FX("If our crew's instructions under the Civil Aeronautics Act are not followed, we will return to a parking spot and take the necessary action."))],
      close: [UNR_CLOSE],
    };
    // 抑止(駐機場で・上空)
    const one = v.who !== 'all', ground = x.t !== 'air';
    // 上空で指示に従わない方がいるとき:走行中と同じ形。引き返し・緊急着陸の可能性を伝える部分は作成
    if (!ground && one) {
      const a = opt(UNR_AIR_ACT, v.airAct);
      return {
        ja: [J('現在この飛行機内に、法律に基づいた安全に関する指示に従っていただけない方がいらっしゃいます。',
          `航空法に基づく乗務員の指示に従っていただけない場合には、${FX(`${a[2]}も含め、`)}必要な対応をとらせていただきます。`)],
        en: [E('We seem to have a passenger on board who will not follow the in-flight safety regulations.',
          FX(`If our crew's instructions under the Civil Aeronautics Act are not followed, we will take the necessary action, which may include ${a[3]}.`))],
        close: [UNR_CLOSE],
      };
    }
    const acts = UNR_ACTS.filter(a => (v.acts || []).includes(a[0]));
    const aj = acts.length ? `${acts.map(a => a[2]).join('、')}など、` : '', ae = acts.length ? `, such as ${orEn(acts.map(a => a[3]))},` : '';
    return {
      ja: [J(
        one && 'この飛行機内に、法律に基づいた安全に関する指示に従っていただけない方がいらっしゃいます。',
        FX(`${aj}航空機の安全を害したり、機内の秩序を乱したりする行為は、航空法により禁止されております。`),
        FX(`機内では、乗務員の${one ? '' : '安全に関する'}指示に必ず従っていただきますよう、お願いいたします。`),
        v.law && FX('従っていただけない場合は、法律に基づき、機長として必要な対応をとらせていただくことがございます。'),
        v.measure && FX(ground ? '場合によっては、飛行機から降りていただくこともございます。' : '場合によっては、安全確保のための措置を講じることもございます。'),
      )],
      en: [E(
        one && 'We seem to have a passenger on board who will not follow the in-flight safety regulations.',
        FX(`Under the Civil Aeronautics Act of Japan, acts that endanger the safety of the aircraft or disrupt order on board${ae} are prohibited.`),
        FX(`We ask that you follow our crew's ${one ? '' : 'safety '}instructions at all times.`),
        v.law && FX('If the instructions are not followed, the captain may take necessary action under the Act.'),
        v.measure && FX(ground ? 'In some cases, we may ask the passenger to leave the aircraft.' : "In some cases, we may need to take measures to ensure everyone's safety."),
      )],
      close: [one ? UNR_CLOSE : { g: 'thanks', ja: FX('皆さまのご協力をお願いいたします。'), en: FX('Thank you for your cooperation.') }],
    };
  },
});
