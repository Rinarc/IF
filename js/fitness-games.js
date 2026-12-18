/* ==================================================================
   fitness-games.js —— v3.18.13 · 每台健身器材都是小游戏
   三种玩法覆盖全部 20 台器材，逐台调速度 / 区宽 / 按钮文案 / 回合：
     · tempo   区间保持：光标（配速）自己会漂，点「跑慢 / 跑快」把它
                         一直留在绿色目标区里，区内越久得分越高 —— 跑步机
     · timing  捞锦鲤式：光标来回跑，点「发力！」在绿色区抓住时机，
                         PERFECT / GOOD / 空 —— 举重、卧推、深蹲这类
     · balance 稳住：目标区固定在中间，随机风把光标吹偏，点「左倾 / 右倾」
                         微调 —— 瑜伽、平衡垫、拉伸、引体
   结算按表现给 PC.Body.train(eq, quality) 的训练质量系数，融入身体机制。
   自带覆盖层与键盘操作，不碰主循环、不碰存档结构。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 每台器材的玩法与手感参数 */
  const GAME_FOR = {
    /* --- 区间保持：跑快 / 跑慢 --- */
    treadmill:  { mode: 'tempo',   sec: 15, drift: .9, step: 1.9, zone: 22, icon: '🏃', unit: '配速',
                  slow: '🐢 跑慢', fast: '🐇 跑快', tip: '配速光标自己会漂，点两个按钮让它一直待在绿色区里。' },
    elliptical:  { mode: 'tempo',   sec: 13, drift: .8, step: 1.8, zone: 24, icon: '🚶', unit: '步频',
                  slow: '🐢 放慢', fast: '🚶 加快', tip: '踏频会慢慢变，踩住绿色区不撒手。' },
    bike:        { mode: 'tempo',   sec: 14, drift: 1.0, step: 2.0, zone: 20, icon: '🚴', unit: '踏频',
                  slow: '🔽 减阻', fast: '🔼 加阻', tip: '飞轮惯性会把光标带跑，用阻力按钮稳住。' },
    stair:       { mode: 'tempo',   sec: 14, drift: 1.1, step: 2.1, zone: 20, icon: '🪜', unit: '爬速',
                  slow: '🐢 慢爬', fast: '⏫ 快爬', tip: '台阶越转越快，别让光标冲出绿区。' },
    rowing:      { mode: 'tempo',   sec: 14, drift: .95, step: 2.0, zone: 22, icon: '🚣', unit: '桨频',
                  slow: '🐢 收桨', fast: '💨 拉桨', tip: '每桨都影响光标，保持节奏在绿色区。' },
    pool:        { mode: 'tempo',   sec: 16, drift: .7, step: 1.7, zone: 26, icon: '🏊', unit: '划水',
                  slow: '🐢 慢游', fast: '🌊 加速', tip: '水阻平缓但会累积，稳稳游在绿区里。' },
    rope:        { mode: 'tempo',   sec: 12, drift: 1.4, step: 2.3, zone: 18, icon: '〰', unit: '甩绳',
                  slow: '🐢 收力', fast: '💥 甩猛点', tip: '战绳最难稳，光标飘得快，绿区也窄。' },
    /* --- 时机条：捞锦鲤式 --- */
    dumbbell:    { mode: 'timing',  rounds: 5, speed: 3.4, icon: '🏋', unit: '发力',
                  tip: '重量片来回滑，按「发力！」在中间绿区举起：PERFECT +30 / GOOD +12。' },
    bench:       { mode: 'timing',  rounds: 5, speed: 3.0, icon: '🛏', unit: '推起',
                  tip: '杠铃杆左右晃，绿区正中时推起才算一组漂亮卧推。' },
    barbell:     { mode: 'timing',  rounds: 5, speed: 3.8, icon: '🏋', unit: '推举',
                  tip: '彩片越重光标越快，卡准中间那一下。' },
    squat:       { mode: 'timing',  rounds: 6, speed: 3.2, icon: '🦵', unit: '蹲起',
                  tip: '蹲到底再起，光标进绿区时按「发力！」，下肢收益看这一下。' },
    kettle:      { mode: 'timing',  rounds: 5, speed: 4.0, icon: '⚫', unit: '摆荡',
                  tip: '壶铃摆得又快又飘，像捞锦鲤一样等它游到中间。' },
    jumpbox:     { mode: 'timing',  rounds: 5, speed: 4.4, icon: '📦', unit: '起跳',
                  tip: '起跳条跑得很快，正中绿区才是满分弹跳。' },
    diving:      { mode: 'timing',  rounds: 4, speed: 4.2, icon: '🤿', unit: '蹬台',
                  tip: '出发台蹬的那一下，抓绿区正中。' },
    punch:       { mode: 'timing',  rounds: 6, speed: 4.6, icon: '🥊', unit: '出拳',
                  tip: '沙袋晃得厉害，看准中间一拳打出去。' },
    pullup:      { mode: 'timing',  rounds: 5, speed: 3.3, icon: '💪', unit: '上拉',
                  tip: '引体的节奏条，绿区正中拉上去。' },
    /* --- 稳住：左倾 / 右倾 --- */
    yoga:        { mode: 'balance', sec: 12, drift: 1.5, step: 4.5, zone: 24, icon: '🧘', unit: '重心',
                  slow: '← 左倾', fast: '右倾 →', tip: '重心会被随机吹偏，点左右把光标稳在中间绿区。' },
    ball:        { mode: 'balance', sec: 12, drift: 1.8, step: 4.8, zone: 22, icon: '⚪', unit: '球心',
                  slow: '← 压左', fast: '压右 →', tip: '瑜伽球一直在晃，别让它滚出去。' },
    balance:     { mode: 'balance', sec: 13, drift: 2.0, step: 5.0, zone: 20, icon: '🌀', unit: '平衡',
                  slow: '← 收左', fast: '收右 →', tip: '平衡盘最难，区窄风大，靠小幅微调。' },
    stretch:     { mode: 'balance', sec: 11, drift: 1.2, step: 4.2, zone: 26, icon: '🙆', unit: '拉伸',
                  slow: '← 缓一点', fast: '再开一点 →', tip: '拉伸幅度慢慢走偏，微调保持在绿区。' }
  };
  const MODE_NAME = { tempo: '区间保持', timing: '时机 · 捞锦鲤式', balance: '稳住重心' };
  function gameFor(id) {
    return GAME_FOR[id] || { mode: 'timing', rounds: 5, speed: 3.5, icon: '🏋', unit: '发力',
      tip: '光标进绿区时按「发力！」。' };
  }

  let G = null, timer = null;
  function active() { return !!G && !G.done; }

  function shell(eq, g) {
    const mode = g.mode;
    const hud = mode === 'timing'
      ? '回合 <b id="fgRound">1</b>/' + g.rounds + '　得分 <b id="fgScore">0</b>　评级 <b id="fgGrade">—</b>'
      : '⏱ <b id="fgSec">' + g.sec + '</b>s　得分 <b id="fgScore">0</b>　连保持 <b id="fgCombo">0</b>';
    const btns = mode === 'timing'
      ? '<button class="fg-btn main" data-fg-act="hit">🏋 发力！</button>' +
        '<span class="fg-key">空格 / A / Enter</span>'
      : '<button class="fg-btn" data-fg-act="slow">' + (g.slow || '🐢 收一点') + '</button>' +
        '<button class="fg-btn main" data-fg-act="fast">' + (g.fast || '💨 加一点') + '</button>' +
        '<span class="fg-key">← / → 或 空格</span>';
    $('fitGame').innerHTML =
      '<div class="fg-dim"></div><div class="fg-box">' +
      '<div class="fg-head"><span>🏋 ' + eq.name + ' · ' + MODE_NAME[mode] +
      ' <small>' + (PC.HardwareSport ? PC.HardwareSport.CAT[eq.cat] : '') + ' · ' + eq.zone + '区</small></span>' +
      '<button id="fgQuit" data-fg-act="quit">×</button></div>' +
      '<div class="fg-hud">' + hud + '</div>' +
      '<div class="fg-track"><div class="fg-zone" id="fgZone"></div>' +
      '<div class="fg-cursor" id="fgCursor">' + g.icon + '</div>' +
      '<div class="fg-center"></div></div>' +
      '<div class="fg-btns">' + btns + '</div>' +
      '<div class="fg-tip" id="fgTip">' + g.tip + '　<span>目标：' + g.unit + '落在绿色区</span></div>' +
      '</div>';
  }

  function start(eqId) {
    stop();
    const H = PC.HardwareSport, eq = H && H.byId(eqId);
    if (!eq) return { ok: false, msg: '这台器材还没接好' };
    if (PC.Body) {
      const b = PC.Body.info();
      if (b.trainLeft <= 0) return { ok: false, msg: '今天已经练了 3 组，明天再来（身体机制按天算）' };
      if (b.hunger <= 12) return { ok: false, msg: '太饿了，先吃点东西再练' };
    }
    const g = gameFor(eqId);
    G = {
      eq, eqId, g, mode: g.mode, done: false, ticks: 0, total: g.mode === 'timing' ? 0 : Math.round(g.sec * 16),
      score: 0, combo: 0, best: 0, inTicks: 0, pos: 50, vel: 0, dir: 1,
      lo: 50 - (g.zone || 22) / 2, hi: 50 + (g.zone || 22) / 2,
      round: 1, rounds: g.rounds || 5, grade: '—', zoneMove: 0
    };
    try { PC.UI.closePanel(); } catch (e) { }
    const ov = $('fitGame'); if (!ov) return { ok: false, msg: '小游戏层未加载' };
    ov.classList.remove('hidden');
    shell(eq, g);
    draw();
    PC.Audio.sfx('ok');
    timer = setInterval(() => step(1), 62);
    return { ok: true, msg: eq.name + ' · ' + MODE_NAME[g.mode] + ' 开始' };
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    G = null;
    const ov = $('fitGame');
    if (ov) { ov.classList.add('hidden'); ov.innerHTML = ''; }
  }

  /* 一个 tick：mode 各自推进；step(n) 供快速结算 / 测试 */
  function step(n) {
    if (!G || G.done) return state();
    n = Math.max(1, n || 1);
    for (let k = 0; k < n && !G.done; k++) {
      G.ticks++;
      if (G.mode === 'timing') {
        G.pos += G.dir * G.g.speed;
        if (G.pos >= 98) { G.pos = 98; G.dir = -1; }
        if (G.pos <= 2) { G.pos = 2; G.dir = 1; }
      } else {
        /* 漂移：每 6 tick 给速度一点随机扰动，越难的器材飘得越狠 */
        if (G.ticks % 6 === 0) G.vel += (Math.random() - .5) * G.g.drift * 2.4;
        G.vel = clamp(G.vel, -G.g.step * 2.2, G.g.step * 2.2);
        G.pos = clamp(G.pos + G.vel * .55 + (Math.random() - .5) * .4, 0, 100);
        /* tempo 的绿区每 ~3.5 秒换位置；balance 固定中间 */
        if (G.mode === 'tempo' && G.ticks % 56 === 0) {
          const z = (G.g.zone || 22), c = 16 + Math.random() * 68;
          G.lo = clamp(c - z / 2, 2, 98 - z); G.hi = G.lo + z;
          G.zoneMove++;
        }
        if (G.pos >= G.lo && G.pos <= G.hi) {
          G.inTicks++; G.combo++;
          G.best = Math.max(G.best, G.combo);
          G.score += 1 + Math.min(3, Math.floor(G.combo / 20));
        } else { G.combo = 0; }
        if (G.ticks >= G.total) { finish(); break; }
      }
    }
    if (!G.done) draw();
    return state();
  }

  function tap(act) {
    if (!G || G.done) return { ok: false };
    if (act === 'quit') { stop(); return { ok: true, quit: true }; }
    if (G.mode === 'timing') {
      if (act !== 'hit' && act !== 'fast') act = 'hit';
      const p = G.pos;
      const sc = p >= 42 && p <= 58 ? 30 : (p >= 32 && p <= 68 ? 12 : 0);
      G.score += sc;
      G.grade = sc === 30 ? 'PERFECT +30' : sc === 12 ? 'GOOD +12' : '空了…';
      PC.Audio.sfx(sc ? 'coin' : 'error');
      const tip = $('fgTip');
      if (tip) tip.innerHTML = '<b style="color:' + (sc === 30 ? '#7fe0c8' : sc ? '#ffd25a' : '#e2564d') +
        '">' + G.grade + '</b>　' + G.g.tip;
      G.round++;
      if (G.round > G.rounds) { finish(); return { ok: true, sc, grade: G.grade }; }
      draw();
      return { ok: true, sc, grade: G.grade };
    }
    /* tempo / balance：slow 与 fast 就是「跑慢 / 跑快」「左倾 / 右倾」 */
    if (act === 'slow' || act === 'left') {
      if (G.mode === 'balance') G.pos = clamp(G.pos - G.g.step, 0, 100);
      else G.vel = clamp(G.vel - G.g.step * .55, -G.g.step * 2.2, G.g.step * 2.2);
    } else {
      if (G.mode === 'balance') G.pos = clamp(G.pos + G.g.step, 0, 100);
      else G.vel = clamp(G.vel + G.g.step * .55, -G.g.step * 2.2, G.g.step * 2.2);
    }
    PC.Audio.sfx('click');
    draw();
    return { ok: true };
  }

  function draw() {
    if (!G) return;
    const z = $('fgZone'), c = $('fgCursor');
    if (z) { z.style.left = G.lo + '%'; z.style.width = (G.hi - G.lo) + '%'; }
    if (c) { c.style.left = G.pos + '%'; c.classList.toggle('in', G.pos >= G.lo && G.pos <= G.hi); }
    const s = $('fgScore'); if (s) s.textContent = Math.round(G.score);
    const combo = $('fgCombo'); if (combo) combo.textContent = G.combo;
    const sec = $('fgSec'); if (sec) sec.textContent = Math.max(0, Math.ceil((G.total - G.ticks) / 16));
    const r = $('fgRound'); if (r) r.textContent = Math.min(G.round, G.rounds);
    const gr = $('fgGrade'); if (gr) gr.textContent = G.grade;
  }

  function quality() {
    if (!G) return 1;
    if (G.mode === 'timing') {
      const max = G.rounds * 30;
      const r = G.score / max;
      return r >= .8 ? 1.35 : r >= .5 ? 1.1 : r >= .25 ? .9 : .65;
    }
    const r = G.inTicks / Math.max(1, G.total);
    return r >= .7 ? 1.35 : r >= .45 ? 1.1 : r >= .2 ? .9 : .65;
  }
  function gradeText(q) {
    return q >= 1.3 ? 'S · 漂亮的一组！' : q >= 1.05 ? 'A · 稳稳拿下' : q >= .85 ? 'B · 还算到位' : 'C · 再练练';
  }

  function finish() {
    if (!G || G.done) return;
    G.done = true;
    if (timer) { clearInterval(timer); timer = null; }
    const q = quality(), score = Math.round(G.score), eq = G.eq, eqId = G.eqId, mode = G.mode;
    const before = PC.Body ? PC.Body.info() : null;
    const r = PC.Body ? PC.Body.train(eq, q) : { ok: true, msg: '' };
    const after = PC.Body ? PC.Body.info() : null;
    PC.Audio.sfx('ach');
    if (PC.UI) PC.UI.updateHUD();
    const ov = $('fitGame');
    if (ov) ov.innerHTML = '<div class="fg-dim"></div><div class="fg-box fg-result">' +
      '<div class="fg-head"><span>🏋 ' + eq.name + ' · 一组结束</span><button data-fg-act="quit">×</button></div>' +
      '<div class="fg-big">' + gradeText(q) + '</div>' +
      '<div class="fg-rscore">' + score + ' <small>分</small>　·　' +
      (mode === 'timing' ? G.rounds + ' 回合' : '绿区保持 ' + Math.round(G.inTicks / Math.max(1, G.total) * 100) + '%') + '</div>' +
      '<div class="fg-eff">训练质量 ×' + q.toFixed(2) + '　' +
      (before && after ? '肌肉 +' + (after.muscle - before.muscle).toFixed(1) +
        '　下肢 +' + (after.lower - before.lower).toFixed(1) +
        '　体脂 −' + (before.fat - after.fat).toFixed(1) +
        (after.speed > before.speed ? '　<span class="fg-up">移速 ' + after.speedPct + '！</span>' : '') : '') +
      '</div>' +
      '<div class="fg-tip">' + (r.msg || '') + '</div>' +
      '<div class="fg-btns"><button class="fg-btn main" data-fg-again="' + eqId + '">再练一组 →</button>' +
      '<button class="fg-btn" data-fg-close="' + eqId + '">← 器材面板</button></div>' +
      '<div class="fg-tip">今日还可练 ' + (after ? after.trainLeft : 0) + ' 组 · 身体机制按天结算</div>' +
      '</div>';
    return { score, q, grade: gradeText(q), r };
  }

  function state() {
    if (!G) return null;
    return { eqId: G.eqId, mode: G.mode, ticks: G.ticks, total: G.total, score: Math.round(G.score),
      pos: G.pos, vel: G.vel, lo: G.lo, hi: G.hi, combo: G.combo, inTicks: G.inTicks,
      round: G.round, rounds: G.rounds, done: G.done, grade: G.grade, quality: quality() };
  }

  function init() {
    const ov = $('fitGame'); if (!ov) return;
    ov.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fgAgain) { start(b.dataset.fgAgain); return; }
      if (b.dataset.fgClose) { const id = b.dataset.fgClose; stop(); if (PC.HardwareSport) PC.HardwareSport.openPanel(id); return; }
      const a = b.dataset.fgAct;
      if (a) tap(a);
    });
    document.addEventListener('keydown', e => {
      if (!active()) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); return; }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowRight') {
        e.preventDefault(); e.stopPropagation(); tap(G && G.mode === 'timing' ? 'hit' : 'fast');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault(); e.stopPropagation(); tap('slow');
      }
    }, true);
  }

  PC.FitnessGames = { GAME_FOR, MODE_NAME, gameFor, start, stop, tap, step, draw,
    finish, quality, gradeText, state, active, get G() { return G; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
