/* match.js —— 渊迂市青少年篮球联赛（初中组）· 决赛
   ------------------------------------------------------------------
   设定更正（v3.7.1）：上场的是汾阳中学篮球队的**学生**。
   主角（体育教师 / 校友）与秦磷（篮球教练）坐在场下技术台，
   只能喊战术、叫暂停、换人，不亲自上场、没有摇杆和投篮条。
   平时在篮球场找秦磷打的 1v1 半场是课余陪练，与这场比赛无关。
   ------------------------------------------------------------------ */
(function () {
  const PC = window.PC = window.PC || {};
  const $ = id => document.getElementById(id);
  const W = 960, H = 440;
  const HOOP_L = { x: 96, y: 212 }, HOOP_R = { x: 864, y: 212 };
  const CT = { x0: 70, y0: 128, x1: 890, y1: 300 };

  let wrap, cv, ctx, active = false, raf = 0, last = 0, cb = {}, S = null;

  /* ---------------- 回合剧本：四次场下决策，正解全部呼应三次训练与赛前那句「往左一次」 ---------------- */
  const ROUNDS = [
    {
      q: '第一节', clock: '08:12', title: '开局 · 他们往里砸',
      desc: '开场第一个回合，客队中锋果然先往篮下硬吃，比我们高半个头。\n秦磷没站起来，只把哨子在手里转了半圈：「别慌，等他们自己急。」',
      opts: [
        { k: '1', l: '📣 站住联防，别追球', s: '第二次训练磨的那条缝，合上它', grade: 'good',
          call: '位置！别跟着球跑！', qin: '（点了一下头）这条缝合上了。' },
        { k: '2', l: '📣 全线压上抢断', s: '赌一把，但身后会空', grade: 'ok',
          call: '上前逼一下！', qin: '（皱眉）急了半拍。' },
        { k: '3', l: '⏸ 先叫暂停讲两句', s: '开局就停，节奏断在自己手里', grade: 'bad',
          call: '都回来一下。', qin: '（把表按停）才第一个回合。' }
      ]
    },
    {
      q: '第二节', clock: '05:40', title: '被逼到底线 · 往哪边传',
      desc: '4 号被两个人夹在底线，习惯性地抬手往右——第三次训练时秦磷说过，你们每次都往右。\n赛前你只交代了一句：往左一次。',
      opts: [
        { k: '1', l: '📣 往左！就这一次', s: '把模拟赛最后那球再打一遍', grade: 'good',
          call: '往左！', qin: '（猛地站起来，又坐回去）……他们没记住。' },
        { k: '2', l: '📣 回传外线重新组织', s: '稳，但白丢一次机会', grade: 'ok',
          call: '回传，别硬塞。', qin: '稳是稳，可惜了。' },
        { k: '3', l: '📣 往右，按老习惯打', s: '对面已经站在那条线上了', grade: 'bad',
          call: '往右！', qin: '（捂了下脸）第三次了。' }
      ],
      key: true   // 选对这一球，终场才有「最后一次往左」的加成
    },
    {
      q: '第三节', clock: '03:26', title: '腿软了 · 第四节还没到',
      desc: '9 号扶着膝盖，折返跑那天的影子又回来了。看台有人开始拍手，节奏一下一下。\n秦磷把替补席那件外套往你这边推了推。',
      opts: [
        { k: '1', l: '⏸ 暂停，换上跑得动的', s: '第一次训练那三圈没白跑', grade: 'good',
          call: '换人，9 号下来喘口气。', qin: '（把表按停）比上次快了半秒，够用。' },
        { k: '2', l: '📣 放慢，落阵地打', s: '拖住比分，但两边都没进', grade: 'ok',
          call: '稳下来，一个个跑。', qin: '行，先别散。' },
        { k: '3', l: '📣 顶住，别换人', s: '腿到不了，位置就到不了', grade: 'bad',
          call: '再顶一会儿！', qin: '（摇头）腿软了不是意志的事。' }
      ]
    },
    {
      q: '第四节', clock: '00:41', title: '最后一个回合 · 高半个头',
      desc: '差着两分。客队把中锋又摆到篮下，全场都以为我们要往里砸。\n洪果校长第一排，膝盖上那卷图纸一直没打开。',
      opts: [
        { k: '1', l: '📣 拉出来，别往里砸', s: '秦磷赛前那句：等他们自己急', grade: 'good',
          call: '拉出来！别进去了！', qin: '（哨子攥在手里，没吹）' },
        { k: '2', l: '📣 突进去造犯规', s: '能拿分，但撞在最硬的地方', grade: 'ok',
          call: '往里冲一次！', qin: '……胆子倒是不小。' },
        { k: '3', l: '📣 中锋硬打', s: '正对面的身高，正对面的防守', grade: 'bad',
          call: '给中锋！', qin: '（站起来）别！——' }
      ]
    }
  ];
  const SCORE = { good: [6, 2], ok: [4, 4], bad: [0, 6] };
  const MORALE = { good: 12, ok: 3, bad: -10 };

  /* ---------------- 状态 ---------------- */
  function fresh() {
    return {
      t: 0, round: 0, phase: 'intro', phaseT: 0,
      score: [36, 34], morale: 50, picks: [], qs: [],
      anim: null, talk: { text: '', shown: 0, cps: 24, pause: 0, done: true },
      bubble: null, particles: [], net: { l: 0, r: 0 }, flash: 0,
      win: false, finalDone: false, chosen: -1
    };
  }
  function say(text, cps) {
    S.talk = { text: text, shown: 0, cps: cps || 24, pause: 0, done: false };
    const el = $('mtText'); if (el) el.textContent = '';
  }
  function bubble(who, text, dur) { S.bubble = { who: who, text: text, t: 0, dur: dur || 2.2 }; }
  function sfx(n) { try { PC.Audio.sfx(n); } catch (e) {} }
  function beep(f, d, v) { try { PC.Audio.beep(f, d, 'square', v || .03); } catch (e) {} }

  /* ---------------- 打字机 ---------------- */
  function tickTalk(dt) {
    const k = S.talk;
    if (k.done) return;
    if (k.pause > 0) { k.pause -= dt; return; }
    k.shown += dt * k.cps;
    const i = Math.min(Math.floor(k.shown), k.text.length);
    const ch = k.text[i - 1];
    if (ch && '。！？，、；：'.indexOf(ch) >= 0) k.pause = .16;
    const el = $('mtText');
    if (el) el.textContent = k.text.slice(0, i);
    if (i >= k.text.length) k.done = true;
  }
  function finishTalk() {
    const k = S.talk; k.shown = k.text.length; k.done = true; k.pause = 0;
    const el = $('mtText'); if (el) el.textContent = k.text;
  }

  /* ---------------- 阶段 ---------------- */
  function toIntro() {
    S.phase = 'intro'; S.phaseT = 0;
    renderOpts(null);
    say('🏀 渊迂市青少年篮球联赛（初中组）· 决赛，开场。\n汾阳中学篮球队上场。你和秦磷坐在技术台，不上场——该喊的，赛前都交代过了。', 36);
  }
  function toDecide() {
    const r = ROUNDS[S.round];
    S.phase = 'decide'; S.phaseT = 0; S.chosen = -1;
    say('【' + r.q + ' · ' + r.clock + '】' + r.title + '\n' + r.desc, 36);
    renderOpts(r);
  }
  function choose(i) {
    if (!active || S.phase !== 'decide') return;
    const r = ROUNDS[S.round], o = r.opts[i];
    if (!o) return;
    S.chosen = i; S.picks.push(o.grade); S.qs.push(r.q);
    S.morale = Math.max(0, Math.min(100, S.morale + MORALE[o.grade]));
    const add = SCORE[o.grade];
    S.anim = { t: 0, dur: 3.5, grade: o.grade, add: add, aFen: false, aVis: false,
      ball: null, scoredFen: o.grade !== 'bad', scoreAt: [-1, -1] };
    S.phase = 'play'; S.phaseT = 0;
    renderOpts(null);
    say('你（场下）：「' + o.call + '」\n秦磷 ' + o.qin, 34);
    bubble('你 · 体育教师', o.call, 1.5);
    sfx('click');
  }
  function toFinale() {
    S.phase = 'finale'; S.phaseT = 0;
    /* 呼应赛前「往左一次」：第二节选对了，终场前学生自己又往左走了一次 */
    let extra = 0;
    if (S.picks[1] === 'good' || S.picks[1] === 'ok') extra = 6;
    if (S.morale >= 70) extra += 2;
    S.score[0] += extra;
    S.win = S.score[0] > S.score[1];
    const line = '终场哨响。' + (extra ? '最后一次进攻，4 号自己往左切了一次——没人喊。\n' : '') +
      '记分牌定格：汾阳中学 ' + S.score[0] + ' : ' + S.score[1] + ' 客队。\n' +
      (S.win ? '看台上的声音一下子涨起来。洪果校长把膝盖上的图纸打开了。'
             : '看台安静了一拍才想起鼓掌。图纸还卷着，没收起来。');
    say(line, 32);
    beep(880, .18, .05); setTimeout(() => beep(660, .22, .045), 190);
    renderFinal();
  }

  /* ---------------- 按钮 ---------------- */
  function renderOpts(r) {
    const box = $('mtOpts'); if (!box) return;
    box.innerHTML = '';
    if (!r) { const t = $('mtTip'); if (t) t.innerHTML = '<b>场上是汾阳中学篮球队的学生</b> · 你和秦磷坐在技术台，只能喊战术（数字键 1 / 2 / 3）'; return; }
    r.opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'mt-opt';
      b.innerHTML = '<span class="k">' + o.k + '</span><span class="l">' + o.l + '</span><span class="s">' + o.s + '</span>';
      b.addEventListener('click', () => choose(i));
      box.appendChild(b);
    });
    const t = $('mtTip');
    if (t) t.innerHTML = '<b>场下指挥</b> · 选一条喊给场上（数字键 1 / 2 / 3）· 你不上场、不投篮、没有摇杆';
  }
  function renderFinal() {
    const box = $('mtOpts'); if (!box) return;
    box.innerHTML = '';
    const d = document.createElement('div');
    d.className = 'mt-final';
    d.innerHTML = '<div><div class="r">' + (S.win ? '🏆 一等奖 · 汾阳中学' : '终场 · 差着几分') +
      '　' + S.score[0] + ' : ' + S.score[1] + '</div>' +
      '<div class="d">四次场下指挥：' + S.picks.map((g, i) => S.qs[i] + ' ' +
        (g === 'good' ? '✓' : g === 'ok' ? '—' : '✕')).join('　') + '　·　士气 ' + S.morale + '</div></div>' +
      '<button class="mt-go" id="mtGo">▸ ' + (S.win ? '去看颁奖' : '回队里') + '</button>';
    box.appendChild(d);
    const g = $('mtGo');
    if (g) g.addEventListener('click', () => finish());
  }
  function finish() {
    if (S.phase === 'over') return;
    S.phase = 'over';
    const win = S.win, f = cb;
    stop();
    setTimeout(() => { try { (win ? f.onWin : f.onLose) && (win ? f.onWin : f.onLose)(); } catch (e) {} }, 260);
  }

  /* ---------------- 回合动画 ---------------- */
  function updateAnim(dt) {
    const a = S.anim; if (!a) return;
    a.t += dt;
    const u = a.t / a.dur;
    /* 汾阳攻右筐 0~0.46；客队攻左筐 0.50~0.96 */
    if (u < .46) {
      const p = u / .46;
      a.ball = { from: { x: 400, y: 206 }, to: { x: HOOP_R.x - 14, y: HOOP_R.y },
        u: Math.max(0, (p - .34) / .66), side: 'fen' };
      if (p >= .34 && !a.aFen) {
        a.aFen = true;
        if (a.scoredFen) { S.net.r = 1; S.particles.push({ x: HOOP_R.x, y: HOOP_R.y, t: 0, col: '#ffd25a' }); beep(1046, .07, .035); }
        else beep(220, .09, .03);
      }
      if (p >= .40 && a.scoreAt[0] < 0) { a.scoreAt[0] = 1; S.score[0] += a.add[0];
        if (a.scoredFen) { S.flash = .35; sfx(a.add[0] >= 3 ? 'ach' : 'coin'); } }
      if (p > .42) bubble('秦磷 · 篮球教练', ROUNDS[S.round].opts[S.chosen].qin, 1.7);
    } else if (u < .50) {
      a.ball = null; a.netTick = 0;
    } else {
      const p = (u - .50) / .46;
      a.ball = { from: { x: 560, y: 218 }, to: { x: HOOP_L.x + 14, y: HOOP_L.y },
        u: Math.max(0, (p - .34) / .66), side: 'vis' };
      if (p >= .34 && !a.aVis) { a.aVis = true; S.net.l = 1; beep(880, .06, .028); }
      if (p >= .40 && a.scoreAt[1] < 0) { a.scoreAt[1] = 1; S.score[1] += a.add[1]; S.flash = .2; }
      if (p > .55 && !a.told) { a.told = true; say('【' + ROUNDS[S.round].q + '】' +
        (a.grade === 'good' ? '这个回合站住了。秦磷把哨子放下，没吹。'
         : a.grade === 'ok' ? '两边各拿一点，比分还咬着。'
         : '看台安静了一拍。你没起身，只在本子上记了一笔。'), 28); }
    }
    if (u >= 1) {
      a.ball = null; S.anim = null;
      S.round++;
      if (S.round >= ROUNDS.length) toFinale();
      else toDecide();
    }
  }

  /* ---------------- 绘制小工具 ---------------- */
  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function C(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function LN(x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function ARC(x, y, r, a, b, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w || 1.5; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); }
  function T(s, x, y, size, c, align, bold) {
    ctx.fillStyle = c; ctx.textAlign = align || 'left';
    ctx.font = (bold ? 'bold ' : '') + size + 'px "WenQuanYi Micro Hei","PingFang SC",monospace';
    ctx.fillText(s, Math.round(x), Math.round(y)); ctx.textAlign = 'left';
  }
  function rnd(i) { const v = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return v - Math.floor(v); }

  /* ---------------- 画面 ---------------- */
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const t = S.t;

    /* 背景 */
    R(0, 0, W, H, '#0b0d1e');

    /* ===== 记分牌 ===== */
    R(0, 0, W, 48, '#141735'); R(0, 46, W, 2, '#3b3b8f');
    R(12, 8, 8, 30, '#3b6ea8'); R(W - 20, 8, 8, 30, '#a83b4b');
    T('汾阳中学', 28, 20, 12, '#cfe4ff', 'left', true);
    T('FENYANG HS', 28, 35, 9, '#7f92b5');
    T(String(S.score[0]), 150, 37, 30, '#ffd25a', 'center', true);
    T('客队 · 去年亚军', W - 28, 20, 12, '#ffc9c9', 'right', true);
    T('VISITORS', W - 28, 35, 9, '#b58f8f');
    T(String(S.score[1]), W - 150, 37, 30, '#ff9a8a', 'center', true);
    const rq = S.round < ROUNDS.length ? ROUNDS[S.round].q : '终场';
    const rk = S.round < ROUNDS.length ? ROUNDS[S.round].clock : '00:00';
    T(rq, W / 2, 17, 11, '#c3bfff', 'center', true);
    T(rk, W / 2, 32, 13, '#e9e0cc', 'center', true);
    /* 士气条 */
    R(W / 2 - 62, 38, 124, 5, '#2a2a5e');
    R(W / 2 - 62, 38, 124 * S.morale / 100, 5, S.morale >= 60 ? '#7fe0c8' : '#ffd25a');
    T('士气', W / 2 - 68, 43, 8, '#8f92b5', 'right');

    /* ===== 观众席 ===== */
    R(0, 48, W, 80, '#1a1c3a');
    for (let row = 0; row < 3; row++) {
      const yy = 56 + row * 23;
      R(0, yy + 16, W, 5, '#24274d');
      R(0, yy + 21, W, 2, '#10132c');
      for (let i = 0; i < 58; i++) {
        const x = 12 + i * 16 + (row % 2) * 8;
        const rr = rnd(i + row * 91);
        if (rr < .10) continue;
        const shake = S.flash > 0 ? Math.sin(t * 24 + i) * 1.6 : Math.sin(t * 1.6 + i) * .3;
        const col = rr < .45 ? '#4a6cb0' : rr < .72 ? '#c9a227' : rr < .88 ? '#e9e0cc' : '#7fe0c8';
        C(x, yy + 9 + shake, 3.4, col);
        R(x - 3, yy + 12 + shake, 6, 6, col);
        if (rr > .93) { R(x + 4, yy + 4, 2, 4, '#fff3c4'); }   // 举手机
      }
    }
    /* 横幅 */
    R(W / 2 - 226, 48, 452, 19, '#10132c');
    R(W / 2 - 222, 50, 444, 15, '#233a6b'); R(W / 2 - 222, 50, 444, 2, '#ffd25a');
    T('渊迂市青少年篮球联赛（初中组）· 决 赛', W / 2, 61, 11, '#ffd25a', 'center', true);
    /* 校旗 */
    [74, W - 74].forEach((x, k) => {
      R(x - 1, 54, 2, 44, '#8f92b5');
      R(x + 1, 56, 22, 14, k ? '#a83b4b' : '#233a6b');
      T(k ? '客' : '汾', x + 12, 66, 9, '#ffd25a', 'center', true);
    });

    /* ===== 球场 ===== */
    R(0, 128, W, 176, '#0e1028');
    /* 木地板 */
    for (let i = 0; i < 26; i++) R(CT.x0, CT.y0 + i * 6.6, CT.x1 - CT.x0, 6, i % 2 ? '#c99b5e' : '#c09357');
    R(CT.x0, CT.y0, CT.x1 - CT.x0, CT.y1 - CT.y0, 'rgba(255,235,190,.06)');
    /* 边线 / 中线 / 中圈 */
    ctx.strokeStyle = '#f4e6c8'; ctx.lineWidth = 2;
    ctx.strokeRect(CT.x0 + 4, CT.y0 + 6, CT.x1 - CT.x0 - 8, CT.y1 - CT.y0 - 12);
    LN(W / 2, CT.y0 + 6, W / 2, CT.y1 - 6, '#f4e6c8', 2);
    ARC(W / 2, (CT.y0 + CT.y1) / 2, 34, 0, Math.PI * 2, '#f4e6c8', 2);
    const cy = (CT.y0 + CT.y1) / 2;
    C(W / 2, cy, 23, '#c9a227');            // 土金外环
    C(W / 2, cy, 20, '#233a6b');            // 深蓝环
    C(W / 2, cy, 14, '#8a3b4b');            // 酒红内圆
    C(W / 2 - 3.5, cy - 3, 3.4, '#7fe0c8'); C(W / 2 + 3.5, cy - 3, 3.4, '#7fe0c8');
    R(W / 2 - 7, cy - 3, 14, 4, '#7fe0c8');
    ctx.fillStyle = '#7fe0c8'; ctx.beginPath();
    ctx.moveTo(W / 2 - 7, cy - 1); ctx.lineTo(W / 2 + 7, cy - 1); ctx.lineTo(W / 2, cy + 8); ctx.closePath(); ctx.fill();
    C(W / 2 + 1, cy - 8, 2.2, '#e9e0cc');  // 白鸽
    R(W / 2 - 2, cy - 9, 5, 2, '#e9e0cc');
    /* 罚球区 / 三分弧 */
    [[CT.x0 + 4, 1], [CT.x1 - 4, -1]].forEach(side => {
      const x = side[0], d = side[1];
      R(d > 0 ? x : x - 62, CT.y0 + 52, 62, CT.y1 - CT.y0 - 110, 'rgba(35,58,107,.30)');
      ARC(x, HOOP_L.y, 58, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5, '#f4e6c8', 2);
      ARC(x, HOOP_L.y, 22, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5, 'rgba(244,230,200,.6)', 1.4);
    });
    /* 篮架 */
    [[HOOP_L.x, HOOP_L.y, -1], [HOOP_R.x, HOOP_R.y, 1]].forEach(h => {
      const x = h[0], y = h[1], d = h[2];
      R(x - 2, y - 26, 4, 52, '#e9e0cc');
      R(x - 8, y - 30, 16, 14, 'rgba(220,240,255,.35)');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.strokeRect(x - 8, y - 30, 16, 14);
      ctx.strokeRect(x - 4, y - 25, 8, 8);
      C(x + d * 8, y, 5, '#e2564d');
      /* 会摆动的网 */
      const wave = (d < 0 ? S.net.l : S.net.r);
      for (let i = 0; i < 7; i++) {
        const nx = x + d * 8 + d * (i - 3) * 1.6 + Math.sin(t * 9 + i) * wave * 2.2;
        LN(x + d * 8 + d * (i - 3) * 1.2, y + 3, nx, y + 16, 'rgba(255,255,255,.65)', 1);
      }
    });

    /* ===== 球员：汾阳 5 人 / 客队 5 人，全是学生 ===== */
    const FEN = [[190, 168, 4], [268, 196, 7], [340, 236, 9], [400, 206, 11], [318, 266, 15]];
    const VIS = [[770, 168, 6], [692, 196, 8], [620, 236, 10], [560, 218, 12], [642, 266, 14]];
    const a = S.anim, u = a ? a.t / a.dur : -1;
    let pushF = 0, pushV = 0;
    if (a && u < .46) pushF = (u / .46) * 74;
    else if (a && u >= .50) pushV = ((u - .50) / .46) * 74;

    function player(x, y, num, team, i, dx) {
      const bob = Math.sin(t * 9 + i * 1.7) * 1.5;
      const xx = x + dx, yy = y + bob;
      C(xx + 1, yy + 15, 7, 'rgba(0,0,0,.28)');
      const main = team === 'fen' ? '#e9e0cc' : '#8f2f3f';
      const trim = team === 'fen' ? '#233a6b' : '#e9e0cc';
      R(xx - 5, yy + 8, 3, 7, trim); R(xx + 2, yy + 8, 3, 7, trim);
      R(xx - 6, yy - 2, 12, 11, main);
      R(xx - 6, yy + 1, 12, 2, trim);
      C(xx, yy - 6, 4.2, team === 'fen' ? '#f2c39a' : '#d9a07a');
      R(xx - 4, yy - 10, 8, 2, '#2a2a3e');
      T(String(num), xx, yy + 6, 7, trim, 'center', true);
      /* 手臂随跑动摆 */
      R(xx - 9, yy + 1 + Math.sin(t * 9 + i) * 2, 3, 6, main);
      R(xx + 6, yy + 1 - Math.sin(t * 9 + i) * 2, 3, 6, main);
    }
    FEN.forEach((p, i) => player(p[0], p[1], p[2], 'fen', i, pushF));
    VIS.forEach((p, i) => player(p[0], p[1], p[2], 'vis', i + 5, -pushV));

    /* 球 */
    if (a && a.ball && a.ball.u > 0 && a.ball.u < 1.2) {
      const b = a.ball, q = Math.min(1, b.u);
      const bx = b.from.x + (b.to.x - b.from.x) * q;
      const by = b.from.y + (b.to.y - b.from.y) * q - Math.sin(q * Math.PI) * 48;
      C(bx + 1, by + 14, 4, 'rgba(0,0,0,.2)');
      for (let k = 3; k >= 1; k--) C(bx - (b.to.x - b.from.x) * .012 * k, by + k * 2.4, 5.6 - k * .9,
        'rgba(224,123,42,' + (.34 - k * .08).toFixed(2) + ')');   // 飞行拖尾
      C(bx, by, 5.6, '#e07b2a');
      C(bx - 1.8, by - 1.8, 1.5, '#ffbe73');
      LN(bx - 5, by - 1, bx + 5, by + 1, '#7a3b18', 1.2);
      LN(bx, by - 5, bx, by + 5, '#7a3b18', 1);
    } else if (!a) {
      /* 死球时球在 4 号手里 */
      C(400 + Math.sin(t * 3) * 2, 200, 4.4, '#e07b2a');
    }
    /* 进球粒子 */
    S.particles = S.particles.filter(p => p.t < .9);
    S.particles.forEach(p => {
      for (let i = 0; i < 9; i++) {
        const ang = i * .7 + p.t * 4;
        C(p.x + Math.cos(ang) * p.t * 26, p.y + Math.sin(ang) * p.t * 20 - p.t * 8, 1.8, i % 2 ? '#ffd25a' : '#7fe0c8');
      }
    });
    if (S.flash > 0) { R(0, 128, W, 176, 'rgba(255,242,190,' + (S.flash * .18).toFixed(3) + ')'); }

    /* ===== 场下技术台：主角与秦磷坐着，绝不上场 ===== */
    R(0, 304, W, 136, '#10132c');
    R(0, 304, W, 2, '#3b3b8f');
    /* 看台第一排（洪果校长） */
    R(W / 2 - 44, 310, 88, 20, '#24274d');
    C(W / 2 - 24, 316, 4, '#e8c39a'); R(W / 2 - 30, 320, 12, 12, '#233a6b');
    R(W / 2 - 12, 326, 26, 5, '#e9d9b8');  // 膝盖上那卷图纸
    R(W / 2 - 12, 326, 26, 1, '#c9a227');
    T('洪果校长 · 第一排', W / 2 + 36, 322, 9, '#8f92b5');
    /* 长桌 */
    R(W / 2 - 210, 344, 420, 14, '#3a2c22'); R(W / 2 - 210, 344, 420, 3, '#6b4c32');
    R(W / 2 - 210, 358, 420, 4, '#241a14');
    /* 水瓶 / 记分表 / 战术板 */
    R(W / 2 - 190, 334, 5, 11, '#7fe0c8'); R(W / 2 - 189, 331, 3, 3, '#e9e0cc');
    R(W / 2 + 170, 337, 28, 8, '#e9e0cc'); LN(W / 2 + 178, 337, W / 2 + 178, 345, '#8f92b5', 1);
    /* 主角（青绿）与秦磷（黄 + 哨子）坐姿 */
    function bench(x, col, hair, label, whistle) {
      C(x + 1, 388, 12, 'rgba(0,0,0,.3)');
      R(x - 8, 356, 16, 20, col);                 // 上身
      R(x - 8, 372, 16, 4, '#233a6b');
      R(x - 12, 376, 10, 6, col); R(x + 2, 376, 10, 6, col);  // 坐姿前伸的腿
      C(x, 349, 6, '#f2c39a'); R(x - 6, 340, 12, 4, hair);
      R(x - 11, 358, 3, 10, col); R(x + 8, 358, 3, 10, col);
      if (whistle) { LN(x + 5, 357, x + 10, 366, '#e9e0cc', 1.2); C(x + 10, 367, 2, '#ffd25a'); }
      T(label, x, 402, 9, '#c3bfff', 'center', true);
    }
    bench(W / 2 - 76, '#3f8f86', '#2a2a3e', '你 · 体育教师（场下）', false);
    bench(W / 2 + 62, '#c9a227', '#191922', '秦磷 · 篮球教练（场下）', true);
    /* 场下气泡 */
    if (S.bubble && S.bubble.t < S.bubble.dur) {
      const b = S.bubble, bx = b.who.indexOf('你') === 0 ? W / 2 - 76 : W / 2 + 62;
      const w = Math.max(90, b.text.length * 11 + 18), x = Math.max(8, Math.min(W - w - 8, bx - w / 2)), y = 288;
      R(x, y, w, 22, 'rgba(20,23,53,.94)'); R(x, y, w, 1, '#c3bfff');
      T(b.text, x + w / 2, y + 15, 10, '#fff3c4', 'center', true);
      R(bx - 3, y + 22, 6, 4, 'rgba(20,23,53,.94)');
    }
    /* 左右角注 */
    T('◀ 客队篮筐', 78, 296, 9, '#8f92b5');
    T('汾阳进攻方向 ▶', W - 78, 296, 9, '#8f92b5', 'right');
    T('场上：汾阳中学篮球队 5 人　|　场下：你 · 秦磷 · 洪果', W / 2, 428, 10, '#7fe0c8', 'center', true);
  }

  /* ---------------- 主循环 ---------------- */
  function loop(ts) {
    if (!active) return;
    const dt = Math.min((ts - last) / 1000 || .016, .05); last = ts;
    S.t += dt; S.phaseT += dt;
    tickTalk(dt);
    if (S.bubble) { S.bubble.t += dt; if (S.bubble.t >= S.bubble.dur) S.bubble = null; }
    S.net.l = Math.max(0, S.net.l - dt * 2.2); S.net.r = Math.max(0, S.net.r - dt * 2.2);
    S.flash = Math.max(0, S.flash - dt);
    S.particles.forEach(p => p.t += dt);
    if (S.phase === 'intro' && S.talk.done && S.phaseT > .35) toDecide();
    if (S.phase === 'play' && S.anim) updateAnim(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  /* ---------------- 输入 ---------------- */
  function onKey(e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); doExit(); return; }
    if (S.phase === 'decide' && ['1', '2', '3'].indexOf(e.key) >= 0) { e.preventDefault(); choose(Number(e.key) - 1); }
    if ((e.key === 'Enter' || e.key === ' ') && S.talk && !S.talk.done) { e.preventDefault(); finishTalk(); }
    if (e.key === 'Enter' && S.phase === 'finale') { e.preventDefault(); finish(); }
  }
  function doExit() {
    if (!active) return;
    const f = cb;
    stop();
    try { f.onExit && f.onExit(); } catch (e) {}
  }

  /* ---------------- 生命周期 ---------------- */
  function start(opts) {
    if (active) return;
    cb = opts || {};
    wrap = $('matchOverlay'); cv = $('matchCanvas');
    if (!wrap || !cv) { try { cb.onWin && cb.onWin(); } catch (e) {} return; }
    ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    wrap.classList.remove('hidden'); wrap.setAttribute('aria-hidden', 'false');
    S = fresh(); active = true;
    const help = $('help');
    if (help && !help.classList.contains('hidden')) { help.classList.add('hidden'); S._help = 1; }
    document.addEventListener('keydown', onKey, true);
    $('mtExit').onclick = doExit;
    const cast = document.querySelector('.mt-cast');
    if (cast) cast.onclick = e => { if (!e.target.closest('button')) { finishTalk(); sfx('click'); } };
    cv.onclick = () => { if (S && S.talk && !S.talk.done) finishTalk(); };
    try { PC.Orientation && PC.Orientation.hide && PC.Orientation.hide(); } catch (e) {}
    toIntro();
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    if (wrap) { wrap.classList.add('hidden'); wrap.setAttribute('aria-hidden', 'true'); }
    const help = $('help');
    if (help && S && S._help) help.classList.remove('hidden');
    try { PC.Orientation && PC.Orientation.sync && PC.Orientation.sync(); } catch (e) {}
  }

  PC.Match = {
    start, stop,
    get active() { return active; },
    get state() { return S; },
    _choose: choose,
    _finishTalk: finishTalk,
    ROUNDS
  };
})();
