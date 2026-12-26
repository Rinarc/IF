/* ================================================================
   story.js —— 剧情模式 · 万丈高楼起新帆（v3.6.1）
   · 非强制：解锁第一套球场后开启，随时「稍后再看」，任务索引可隐藏
   · Galgame 表现：大号像素立绘（表情差分 / 动态身份）+ 名牌 + 大对话框
     + 左→右打字机（按角色语速、按标点停顿）+ 旁白专用样式 + 带小注的选项
   · 自然断开：阶段之间用「…… N 天后」过场字幕，靠日期与地点推进；
     等待期散布「日常片段」，不推进主线，让断开的几天有生活气
   · 续播：自动弹出的剧情若被「稍后再看」，会留在索引里等玩家点「继续剧情」
   · 回想：独立的剧情回顾目录，已看过的段落随时重读
   · 旧档兼容：更新前已解锁球场的存档，进游戏自动补开这条线，不必再打 12 局
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const $ = id => document.getElementById(id);
  const TITLE = '万丈高楼起新帆';

  /* ---------------- 说话人 ---------------- */
  const WHO = {
    hong:  { name: '洪果', role: '汾阳中学校长', col: '#7fe0c8', hair: '#c9c6b4', skin: '#e8c39a', suit: '#233a6b', tie: '#b5503c', glass: 1, speed: 32 },
    qin:   { name: '秦磷', role: '体育组 · 篮球教练', col: '#ffd25a', hair: '#191922', skin: '#4a2c1c', suit: '#c9a227', tie: '#e9e0cc', whistle: 1, speed: 23 },
    me:    { name: '你', role: '汾阳中学校友', col: '#4fb8a8', hair: '#2a2a3e', skin: '#f2c39a', suit: '#3f8f86', tie: '#ffd25a', speed: 25 },
    stu:   { name: '校队的同学', role: '初一 · 校篮球队', col: '#c05b86', hair: '#3b3b8f', skin: '#f2c39a', suit: '#e9e0cc', tie: '#3b3b8f', badge: 1, speed: 20 },
    stuB:  { name: '另一个同学', role: '初一 · 校篮球队', col: '#4fb8a8', hair: '#7a3b52', skin: '#f2c39a', suit: '#e9e0cc', tie: '#c05b86', badge: 1, speed: 20 },
    clerk: { name: '窗口工作人员', role: '渊迂市高级人民法院 · 招标办', col: '#8f92b5', hair: '#2b2b3a', skin: '#e8c39a', suit: '#3b4a68', tie: '#b5503c', glass: 1, speed: 29 },
    bao:   { name: '包子铺老板', role: '曙光路 · 老面馒头', col: '#d99b1f', hair: '#3a3a48', skin: '#e8c39a', suit: '#e9e0cc', tie: '#b5503c', apron: 1, speed: 26 },
    guard: { name: '门卫老周', role: '汾阳中学 · 校门', col: '#3b3b8f', hair: '#8f92b5', skin: '#e8c39a', suit: '#2a3a5c', tie: '#7fe0c8', cap: 1, speed: 30 },
    narr:  { name: '', role: '', col: '#c3bfff', narr: 1, speed: 24 }
  };
  /* 身份随进度变化：名牌上的一行小字会跟着你在这条线里的位置走 */
  function roleOf(who) {
    const f = S();
    if (who === 'me') return f.done ? '汾阳中学 · 体育校长'
      : f.teacher ? '汾阳中学 · 体育教师'
      : (f.stage === 'exam_wait' || f.stage === 'exam_ready') ? '回母校备考的校友'
      : (f.stage === 'cert') ? '刚拿到证的准老师'
      : '汾阳中学校友';
    if (who === 'qin') return f.teacher ? '体育组 · 同事' : '体育组 · 篮球教练';
    if (who === 'bao') return f.teacher ? '曙光路 · 老面馒头（老主顾）' : '曙光路 · 老面馒头';
    return (WHO[who] || WHO.narr).role;
  }

  /* ---------------- 存档状态 ---------------- */
  const DEF = {
    stage: 'locked', seen: [], hidden: false, pendingIntro: false,
    examDay: 0, cert: false, teacher: false, classDay: 0, proposal: false,
    train: 0, trainDay: 0, leagueWin: false,
    bidDay: 0, bidDone: false, resultDay: 0, resultShown: false,
    buildStart: 0, buildDays: 30, done: false, lastCfg: null, hinted: {},
    leagueRematch: false,
    /* cue：被「稍后再看」搁下的必看段落；chat：日常片段按天去重 */
    cue: '', cuePlayed: false, chat: {}
  };
  function S(d) {
    d = d || St.d();
    if (!d.story) d.story = {};
    if (!d.story.fenyang) d.story.fenyang = JSON.parse(JSON.stringify(DEF));
    const f = d.story.fenyang;
    Object.keys(DEF).forEach(k => { if (f[k] === undefined) f[k] = JSON.parse(JSON.stringify(DEF[k])); });
    return f;
  }
  function save() { St.save(); renderQuest(); }
  function log(t) { St.logMsg(t); }
  function esc(s) { return U.escape ? U.escape(s) : String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

  function notify(title, body) {
    try { PC.UI.toast(title); } catch (e) {}
    try {
      PC.Phone.receiveSMS({ from: TITLE, title: title, text: body, body: body, unread: true });
    } catch (e) {}
    log('📖 ' + title + ' · ' + body);
  }

  /* ---------------- 像素立绘 ---------------- */
  function portrait(who, expr) {
    const cv = $('stPortrait'); if (!cv) return;
    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const w = WHO[who] || WHO.narr;
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    if (w.narr) {
      ctx.fillStyle = 'rgba(20,22,54,.55)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(195,191,255,.55)'; ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, W - 60, H - 60);
      ctx.fillStyle = '#c3bfff';
      for (let i = 0; i < 7; i++) ctx.fillRect(52 + i * 12, 110 + Math.sin(i) * 6, 8, 8 + ((i * 17) % 26));
      ctx.font = 'bold 22px monospace'; ctx.fillStyle = '#ffd25a';
      ctx.textAlign = 'center'; ctx.fillText('F Y', W / 2, 176);
      $('stPortraitWrap').classList.add('off');
      return;
    }
    $('stPortraitWrap').classList.remove('off');
    const e = expr || 'calm';
    /* 光晕：情绪会影响光色 */
    const glowCol = e === 'surprise' ? '#ffd25a' : e === 'frown' ? '#e2564d' : w.col;
    const g = ctx.createRadialGradient(W / 2, H * .48, 10, W / 2, H * .5, W * .7);
    g.addColorStop(0, glowCol + '55'); g.addColorStop(1, 'rgba(6,8,24,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 肩 / 身体 */
    R(24, 176, 172, 84, w.suit);
    R(24, 176, 172, 6, 'rgba(255,255,255,.18)');
    R(96, 176, 28, 84, 'rgba(0,0,0,.16)');
    if (w.apron) { R(74, 184, 72, 76, '#f4f1e4'); R(74, 184, 72, 4, '#b9becb'); }
    /* 领口 + 领带 */
    R(88, 176, 44, 18, '#f4f1e4');
    R(104, 190, 12, 46, w.tie);
    R(100, 186, 20, 6, w.tie);
    /* 脖子 */
    R(94, 156, 32, 24, w.skin);
    /* 头 */
    R(62, 52, 96, 112, w.skin);
    R(62, 52, 96, 8, 'rgba(255,255,255,.12)');
    /* 头发 / 帽子 */
    R(56, 40, 108, 30, w.hair);
    R(56, 40, 16, 60, w.hair); R(152, 40, 12, 58, w.hair);
    R(60, 40, 100, 8, 'rgba(255,255,255,.13)');
    if (w.cap) { R(52, 34, 116, 16, w.suit); R(46, 46, 128, 6, '#1c2742'); R(96, 38, 28, 7, '#ffd25a'); }
    /* ---- 表情差分：眉 / 眼 ---- */
    const browY = e === 'surprise' ? 92 : e === 'frown' ? 102 : 98;
    if (e === 'frown') {
      R(80, browY + 4, 24, 3, w.hair); R(84, browY, 20, 3, w.hair);
      R(120, browY, 20, 3, w.hair); R(120, browY + 4, 24, 3, w.hair);
    } else if (e === 'think') {
      R(80, browY + 2, 24, 3, w.hair); R(120, browY + 4, 24, 3, w.hair);
    } else {
      R(80, browY, 24, 4, w.hair); R(120, browY, 24, 4, w.hair);
    }
    const eyeY = e === 'surprise' ? 104 : 108;
    if (e === 'think' || e === 'smile') {
      R(84, eyeY + 4, 12, 3, '#26263a'); R(124, eyeY + 4, 12, 3, '#26263a');
    } else if (e === 'wink') {
      R(84, eyeY, 12, 10, '#26263a'); R(86, eyeY + 1, 4, 4, '#ffffff');
      R(124, eyeY + 4, 12, 3, '#26263a');
    } else {
      const eh = e === 'surprise' ? 13 : 10;
      R(84, eyeY, 12, eh, '#26263a'); R(124, eyeY, 12, eh, '#26263a');
      R(86, eyeY + 1, 4, 4, '#ffffff'); R(126, eyeY + 1, 4, 4, '#ffffff');
    }
    /* 鼻 */
    R(108, 118, 6, 12, 'rgba(0,0,0,.14)');
    /* ---- 嘴 ---- */
    if (e === 'surprise') { R(105, 137, 12, 9, '#a8635a'); R(107, 139, 8, 5, '#7a4038'); }
    else if (e === 'frown') { R(98, 143, 26, 3, '#a8635a'); R(102, 140, 6, 3, '#a8635a'); R(114, 140, 6, 3, '#a8635a'); }
    else if (e === 'smile') { R(98, 139, 26, 3, '#a8635a'); R(96, 136, 5, 3, '#a8635a'); R(121, 136, 5, 3, '#a8635a'); }
    else if (e === 'think') { R(100, 141, 18, 3, '#a8635a'); }
    else R(98, 140, 26, 3, '#a8635a');
    if (e === 'smile' || e === 'surprise') {
      R(70, 128, 14, 6, 'rgba(224,110,110,.20)'); R(136, 128, 14, 6, 'rgba(224,110,110,.20)');
    }
    if (e === 'sweat') {
      R(150, 84, 6, 10, '#7ff6ff'); R(152, 80, 3, 4, '#b6f4ff');
      R(146, 92, 4, 5, 'rgba(127,246,255,.55)');
    }
    /* 眼镜 */
    if (w.glass) {
      ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 3;
      ctx.strokeRect(76, 100, 32, 22); ctx.strokeRect(116, 100, 32, 22);
      ctx.beginPath(); ctx.moveTo(108, 110); ctx.lineTo(116, 110); ctx.stroke();
    }
    if (w.whistle) { R(126, 214, 16, 10, '#e9e0cc'); R(130, 224, 8, 8, '#ffd25a'); }
    if (w.badge) { R(40, 196, 16, 12, '#3b3b8f'); R(43, 199, 10, 6, '#ffd25a'); }
    for (let i = 0; i < 12; i++) R(10 + i * 18, H - 8, 10, 4, i % 2 ? w.col + '66' : 'rgba(195,191,255,.25)');
  }

  /* ---------------- Galgame 对话层 ---------------- */
  let legacyChecked = false;   // 旧存档兼容只判一次
  /* 必须在 renderQuest()/S() 建出 fenyang 之前就锁定，否则会被误判成「已有剧情状态」。
     直读磁盘原始存档：State 的内存对象此刻可能尚未 load，且要能区分「旧档」与
     「_reset() 过（有 fenyang 但 stage=locked）」。 */
  function legacyScan() {
    try {
      const key = (PC.CFG && PC.CFG.SAVE_KEY) || 'shuguanglu-pixel-city-v1';
      const raw = JSON.parse(localStorage.getItem(key) || 'null');
      return !raw || !raw.story || !raw.story.fenyang;
    } catch (e) { return null; }
  }
  let legacyNeverHadStory = legacyScan();
  let ui = { open: false, lines: [], idx: 0, chars: 0, full: '', timer: null, typing: false,
    options: null, onEnd: null, cfg: null, speed: 26, stepMs: 26, lastWho: '' };
  let lastQuestKey = '';

  function isOpen() { return !!ui.open; }

  function setCue(id) { const f = S(); f.cue = id; St.save(); renderQuest(); }
  function clearCue(id) {
    const f = S();
    if (!id || f.cue === id) { f.cue = ''; f.cuePlayed = false; }
    St.save(); renderQuest();
  }

  function close() {
    clearTimeout(ui.timer);
    ui.open = false; ui.typing = false; ui.lastWho = '';
    $('storyOverlay').classList.add('hidden');
    const app = $('app'); if (app) app.classList.remove('story-mode');
    $('stOpts').classList.add('hidden'); $('stOpts').innerHTML = '';
    $('stExtra').classList.remove('on');
    const rc = $('storyRecap'); if (rc) rc.classList.add('hidden');
    try { PC.UI.updateHUD(); } catch (e) {}
  }

  function play(cfg) {
    if (!cfg || !cfg.lines || !cfg.lines.length) return;
    clearTimeout(ui.timer);
    try { PC.UI.closeDialog(); PC.UI.closePanel(); } catch (e) {}
    const f = S(), ro = !!cfg.readonly;
    if (!ro) {
      if (cfg.cueId) f.cue = cfg.cueId;                  // 被搁下时仍留在索引里
      if (cfg.id && f.seen.indexOf(cfg.id) < 0) {
        f.seen.push(cfg.id); if (f.seen.length > 90) f.seen.shift();
      }
      if (cfg.main !== false) f.lastCfg = cfg.id || null;
      St.save();
    }
    ui.open = true; ui.cfg = cfg; ui.lines = cfg.lines; ui.idx = 0;
    ui.options = cfg.options || null; ui.onEnd = cfg.onEnd || null;
    ui.speed = cfg.speed || 26; ui.lastWho = '';
    const rc = $('storyRecap'); if (rc) rc.classList.add('hidden');
    const app = $('app'); if (app) app.classList.add('story-mode');
    $('storyOverlay').classList.remove('hidden');
    const ch = $('stChapter');
    ch.innerHTML = esc(TITLE + ' · ' + (cfg.chapter || '') + (ro ? ' · 回想' : '')) +
      '<small>' + esc(cfg.place || ('D' + St.d().day + ' · ' + (PC.State.placeLabel ? PC.State.placeLabel() : '曙光路'))) + '</small>';
    ch.classList.remove('chapter-in'); void ch.offsetWidth; ch.classList.add('chapter-in');
    $('stOpts').classList.add('hidden'); $('stOpts').innerHTML = '';
    $('stExtra').classList.remove('on');
    showLine(0);
    renderQuest();
  }

  function showLine(i) {
    ui.idx = i;
    const ln = ui.lines[i], w = WHO[ln.who] || WHO.narr;
    const pw = $('stPortraitWrap'), np = $('stNameplate'), box = $('stBox');
    box.classList.toggle('narr', !!w.narr);
    if (w.narr) {
      pw.classList.add('off'); np.classList.add('hidden');
      box.style.setProperty('--who', w.col);
    } else {
      const changed = ui.lastWho !== ln.who;
      portrait(ln.who, ln.expr);
      if (changed) {
        pw.classList.remove('enter'); void pw.offsetWidth; pw.classList.add('enter');
        try { PC.Audio.sfx('click'); } catch (e) {}
      }
      np.classList.remove('hidden');
      np.style.setProperty('--who', w.col);
      const nm = (ln.who === 'me' && PC.Identity) ? PC.Identity.label(w.name) : w.name;
      np.innerHTML = esc(nm) + '<small>' + esc(roleOf(ln.who)) + '</small>';
      box.style.setProperty('--who', w.col);
    }
    ui.lastWho = ln.who;
    if (ln.place) $('stChapter').querySelector('small').textContent = ln.place;
    ui.full = (ln.who === 'narr' && PC.Identity) ? PC.Identity.narr(ln.text || '') : (ln.text || '');
    ui.chars = 0; ui.typing = true;
    ui.stepMs = w.speed || ui.speed || 26;
    $('stText').innerHTML = '<span class="cur">▍</span>';
    $('stHint').classList.add('hidden');
    $('stOpts').classList.add('hidden'); $('stOpts').innerHTML = '';
    typeNext();
  }

  function typeNext() {
    if (!ui.open) return;
    if (ui.chars >= ui.full.length) { ui.typing = false; finishType(); return; }
    ui.chars++;
    $('stText').innerHTML = esc(ui.full.slice(0, ui.chars)) + '<span class="cur">▍</span>';
    const ch = ui.full.charAt(ui.chars - 1);
    let ms = ui.stepMs;
    if (ch === '…') ms = 285;                       // 欲言又止，停久一点
    else if ('。！？'.indexOf(ch) >= 0) ms = 210;
    else if ('，、；：'.indexOf(ch) >= 0) ms = 145;
    else if (ch === '\n') ms = 130;
    ui.timer = setTimeout(typeNext, ms);
  }

  function finishType() {
    $('stText').innerHTML = esc(ui.full);
    const last = ui.idx === ui.lines.length - 1;
    if (last && ui.options && ui.options.length) {
      $('stHint').classList.add('hidden');
      const box = $('stOpts'); box.innerHTML = '';
      ui.options.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'st-opt';
        b.innerHTML = '<span class="idx">' + (i + 1) + '</span>' +
          '<span class="st-opt-main">' + esc(o.label) + '</span>' +
          (o.note ? '<small class="st-opt-note">' + esc(o.note) + '</small>' : '');
        b.addEventListener('click', ev => {
          ev.stopPropagation();
          PC.Audio.sfx('click');
          const run = o.run, ro = !!(ui.cfg && ui.cfg.readonly);
          close();
          if (ro) { PC.UI.toast('（剧情回想 · 只重读，不改动进度）'); return; }
          if (run) run();
        });
        box.appendChild(b);
      });
      box.classList.remove('hidden');
    } else {
      $('stHint').classList.remove('hidden');
      $('stHint').textContent = last ? '▾ 点击 / 空格 结束' : '▾ 点击 / 空格 继续';
    }
  }

  function advance() {
    if (!ui.open) return;
    if ($('stExtra').classList.contains('on')) return;   // 考试 / 图纸面板打开时不推进
    if (ui.typing) {
      clearTimeout(ui.timer); ui.chars = ui.full.length; ui.typing = false; finishType(); return;
    }
    if (ui.idx < ui.lines.length - 1) { showLine(ui.idx + 1); return; }
    if (ui.options && ui.options.length) return;   // 等选项
    const cb = ui.onEnd, cfg = ui.cfg;
    if (cfg && cfg.readonly) { close(); return; }        // 回想只重读，不触发 onEnd
    if (cb && cfg && cfg.keepOpen) { ui.onEnd = null; cb(); return; }
    close(); if (cb) cb();
  }

  function intertitle(big, sub, cb) {
    const el = $('stIntertitle');
    el.classList.remove('hidden');
    el.querySelector('b').textContent = big;
    el.querySelector('span').textContent = sub || '';
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    setTimeout(() => { el.classList.add('hidden'); if (cb) cb(); }, 2150);
  }

  /* ---------------- 任务索引 ---------------- */
  function quest(f) {
    const d = St.d(), day = d.day;
    const left = n => Math.max(0, n - day);
    switch (f.stage) {
      case 'locked': return null;
      case 'intro': return { goto: { scene: 'campus', act: 'storyEntry' }, chapter: '序章', goal: '回汾阳中学篮球场，看看谁在那儿', where: '校园 · 四片球场边',
        eta: '解锁第一套球场后', pulse: true,
        hint: '刚打完一局，退出半场回到校园就会触发。不想看也能先去忙别的，他不会走。' };
      case 'offer': return { goto: { scene: 'campus', act: 'storyEntry' }, chapter: '阶段一 · 一把钥匙', goal: '和洪果校长再谈谈', where: '校园 · 四片球场边',
        eta: '校长会一直等', pulse: true,
        hint: '他还在那条边线外，位置几乎没挪。回去按 A，开口的不是原来那句了。' };
      case 'exam_wait': return { chapter: '阶段一 · 考一张证', goal: 'D' + f.examDay + ' · 1F 教室 · 教师资格证考试',
        where: '汾阳中学 1F 西头', eta: '还有 ' + left(f.examDay) + ' 天',
        hint: '六道题答对四道（>60%）就发证。这两天去包子铺、校门口都能碰见人聊两句；睡觉、打工、作息钟都会推日子。' };
      case 'exam_ready': return { goto: { scene: 'floor:1', act: 'exam' }, chapter: '阶段一 · 考一张证', goal: '今天去 1F 教室参加考试', where: '汾阳中学 1F · 临时考场',
        eta: '就是今天 D' + day, pulse: true,
        hint: '进教学楼 → 1F 西头那间，门口有张秦磷手写纸条。门卫说东头在修灯，别走错。' };
      case 'cert': return { goto: { scene: 'campus', act: 'hong' }, chapter: '阶段一 · 一把钥匙', goal: '拿资格证回篮球场找洪果校长', where: '校园 · 四片球场边',
        eta: '证已到手', pulse: true, hint: '那串带蓝牌的钥匙他一直揣着。配一把要跑三趟总务，别弄丢。' };
      case 's2_wait': return { chapter: '阶段二 · 一栋楼', goal: 'D' + f.classDay + ' 回学校上第一节篮球课', where: '校园 · 操场',
        eta: '还有 ' + left(f.classDay) + ' 天',
        hint: '这几天照常过：打工、逛街、去 2F 听雨亭坐一会儿都行。学校不会催，但学生们已经开始打听新老师了。' };
      case 's2_class': return { goto: { scene: 'campus', act: 'class' }, chapter: '阶段二 · 太挤了', goal: '去操场上一节篮球课', where: '校园 · 左后侧操场',
        eta: '就是今天', pulse: true, hint: '四个班挤一块场地。操场左侧有剧情标记，按 A。' };
      case 's2_proposal': return { goto: { scene: 'campus', act: 'hong' }, chapter: '阶段二 · 不拨经费', goal: '找洪果校长提「体育综合楼」', where: '校长办公室外的走廊',
        eta: '想到就去做', pulse: true,
        hint: '他抽屉里那份图纸比你的钥匙还旧。答案会是「早有此意」，和一个市级奖项。' };
      case 's2_train': return { goto: { scene: 'campus', act: 'train' }, chapter: '阶段二 · 带队', goal: '带篮球队训练 ' + f.train + ' / 3 次', where: '校园 · 操场',
        eta: f.trainDay === day ? '今天已练过，明天再来' : '每天一次',
        hint: '三次各不一样：基本功、联防、模拟赛。每次推进两小时，换一天再来，练满就打决赛。' };
      case 's2_league': return { goto: { scene: 'campus', act: 'league' }, chapter: '阶段二 · 决赛', goal: '打赢渊迂市青少年篮球联赛（初中组）决赛', where: '校园 · 篮球场',
        eta: '决赛日', pulse: true,
        hint: '决赛由校队学生上场，你和秦磷坐场下技术台喊战术（1/2/3）。四次指挥呼应三次训练与赛前那句「往左一次」；赢了一等奖，输了可以重约。对面去年第二，中锋高半个头。' };
      case 's2_bid_wait': return { chapter: '阶段二 · 图纸', goal: 'D' + f.bidDay + ' 带设计图纸去迂龙路法院招标', where: '迂龙路 · 法院',
        eta: '还有 ' + left(f.bidDay) + ' 天',
        hint: '奖状要先备案，图纸要重描。这几天去曙光路坐坐也行，纸筒上那道橡皮筋印还没消。' };
      case 's2_bid': return { goto: { scene: 'yulong', act: 'bid' }, chapter: '阶段二 · 招标', goal: '去法院招标办交图纸', where: '迂龙路 · 渊迂市高级人民法院',
        eta: '就是今天', pulse: true,
        hint: '台阶很高，门厅挂着「为人民服务」。带上备案回执，窗口在立案厅右手边。' };
      case 's2_bid_result': return f.cue === 's2_bid_result'
        ? { chapter: '阶段二 · 结果', goal: '公函到了 · 有段剧情还没看完', where: '任意地点 · 任务索引',
            eta: '就是今天', pulse: true,
            hint: '点索引里的「继续剧情」把信拆完，之后才正式开工。晚点看完全没关系。' }
        : { chapter: '阶段二 · 等消息', goal: '等待招标评审结果', where: '—',
            eta: 'D' + f.resultDay + '（还有 ' + left(f.resultDay) + ' 天）',
            hint: '初审、复核、公示，一样跳不过。窗口员说别天天去问，问了也只回这句。' };
      case 's2_build': {
        const done = Math.max(1, Math.min(f.buildDays, day - f.buildStart));
        return { goto: { scene: 'campus', act: 'site' }, chapter: '阶段二 · 施工', goal: '体育综合楼施工中 ' + done + ' / 30 天',
          where: '校园 · 操场封闭', eta: '还剩 ' + Math.max(0, 30 - done) + ' 天',
          hint: done < 8 ? '刚围起来，塔吊吊钩还空着。秦磷带队在十分钟路程外的临时场地。'
               : done < 22 ? '楼冒到三层了。有学生趴在围挡外数楼层，被秦磷拦回去半步。'
               : '玻璃幕墙一块块装上去。门房已经有人来问球馆几点开门。' };
      }
      case 's2_ready_done': return f.cue === 's2_build_done'
        ? { goto: { scene: 'campus', act: 'hall' }, chapter: '阶段二 · 落成', goal: '新楼落成了 · 有段剧情还没看完', where: '任意地点 · 任务索引',
            eta: '就是今天', pulse: true,
            hint: '点「继续剧情」看落成那天。围挡已经拆了，回校园也会自动接上。' }
        : { goto: { scene: 'campus', act: 'hall' }, chapter: '阶段二 · 竣工', goal: '回汾阳中学看看落成的新楼', where: '校园 · 原四片球场原址',
            eta: '就是今天', pulse: true, hint: '围挡拆了，塔吊开走了。老周把校门又开大一格。' };
      case 's2_done': return { chapter: '万丈高楼起新帆 · 完', goal: '已完结 · 你是汾阳中学体育校长', where: '—',
        eta: '全部完成',
        hint: '第二天早上有段可选的尾声；新楼门口还能再逛逛。所有段落都在「剧情回想」里。' };
      default: return null;
    }
  }

  /* 任务索引「📍 前往任务地点」：动态查当前场景里真实的剧情点坐标，
     不写死 tile，避免安全避让挪过位置后按钮指错地方 */
  function gotoTarget(f) {
    const q = quest(f);
    if (!q || !q.goto) return null;
    const g = q.goto;
    try {
      const sc = PC.World.build(g.scene);
      const p = (sc.points || []).find(x => x.type === 'story' && (
        (g.act === 'storyEntry' && x.entry) || x.act === g.act));
      if (!p) return null;
      return { scene: g.scene, x: p.x, y: p.y, label: p.label };
    } catch (e) { return null; }
  }

  function goToQuest() {
    const g = gotoTarget(S());
    if (!g) { try { PC.UI.toast('这一步没有固定地点，看任务索引里的提示'); } catch (e) {} return; }
    const T = PC.CFG.TILE;
    let sx = g.x - T, sy = g.y + T;
    try {
      const sc = PC.World.build(g.scene);
      const tx = Math.floor(sx / T), ty = Math.floor(sy / T);
      if (sc.solid[ty] && sc.solid[ty][tx]) { sx = g.x + T; sy = g.y + T; }
    } catch (e) {}
    try {
      /* 一律走 setScene：PC.Main 上挂的 player/scene 是导出时的快照，
         setScene 内部会重建 player，直接改快照不会作用到真正的主角。 */
      PC.Main.setScene(g.scene, { spawn: { x: sx, y: sy } });
      try { PC.UI.toast('📍 已带到任务点旁 · 按 A 交互'); } catch (e) {}
      try { PC.Audio.sfx('ok'); } catch (e) {}
    } catch (e) {}
  }

  function renderQuest() {
    const el = $('storyQuest'); if (!el) return;
    const f = S(), q = quest(f);
    /* 3.24：剧情做完了就收起索引，不再常驻一块「已完结」 */
    if (!q || f.done || f.stage === 's2_done') { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.classList.toggle('pulse', !!q.pulse);
    el.classList.toggle('mini', !!f.hidden);
    if (f.hidden) {
      el.querySelector('.stq-head').innerHTML = '<span>📖</span><button data-act="show">▸</button>';
      el.querySelector('.stq-body').classList.add('hidden');
      el.querySelector('.stq-detail').classList.add('hidden');
      return;
    }
    el.querySelector('.stq-head').innerHTML = '<span>📖 ' + TITLE + '</span><button data-act="fold">−</button>';
    const body = el.querySelector('.stq-body');
    body.classList.remove('hidden');
    body.innerHTML = '<div class="stq-goal">' + esc(q.goal) + '</div>' +
      '<div class="stq-meta">' + esc(q.chapter) + '　·　' + esc(q.where) + '</div>' +
      '<div class="stq-meta">' + esc(q.eta) + '</div>';
    const det = el.querySelector('.stq-detail');
    det.classList.remove('hidden');
    det.innerHTML = '<p><b>地点</b>　' + esc(q.where) + '</p>' +
      '<p><b>进度</b>　' + esc(q.eta) + '</p>' +
      '<p class="stq-hint">💡 ' + esc(q.hint) + '</p>' +
      (gotoTarget(f) ? '<button class="stq-btn stq-goto" data-act="goto">📍 前往任务地点</button>' : '') +
      '<button class="stq-btn" data-act="replay">' + (f.cue ? '▸ 继续剧情' : '▸ 回看上一段剧情') + '</button>' +
      '<button class="stq-btn" data-act="recap">▸ 剧情回想（' + f.seen.length + '）</button>' +
      '<button class="stq-btn" data-act="hide">隐藏索引</button>';
  }

  /* ---------------- 教师资格证考试 ---------------- */
  const QUIZ = [
    { q: '篮球比赛中，每队同时上场的队员人数是？', a: ['4 人', '5 人', '6 人', '7 人'], ok: 1 },
    { q: '汾阳中学教学楼右翼竖排的四个金字是？', a: ['激发潜能', '为人民服务', 'PASS ALL EXAM', '无限起程'], ok: 0 },
    { q: '体育课正式训练之前，最该先做的是？', a: ['直接打全场', '热身与拉伸', '先喝冰水', '加练一百个投篮'], ok: 1 },
    { q: '三步上篮最后一步起跳之后，球应该？', a: ['继续运球', '持球上篮', '回传给中圈', '踢出边线'], ok: 1 },
    { q: '渊迂市青少年篮球联赛（初中组）的参赛对象是？', a: ['高中生', '初中生', '在校教师', '任意年龄'], ok: 1 },
    { q: '学生在烈日下喊头晕，第一步应该？', a: ['让他再跑两圈', '移到阴凉处、补水并报告', '马上加练折返跑', '等下课再说'], ok: 1 }
  ];
  let examState = null;

  function openExam() {
    examState = { i: 0, right: 0, last: undefined };
    const ex = $('stExtra'); ex.classList.add('on');
    drawExam();
  }
  function drawExam() {
    const e = examState, ex = $('stExtra'), item = QUIZ[e.i];
    const fb = e.last === undefined ? '' :
      '<div class="exam-fb" style="color:' + (e.last ? '#7fe0c8' : '#e2564d') + '">' +
      (e.last ? '✓ 上一题答对了。' : '✗ 上一题没答对，别慌，后面还有题。') + '</div>';
    ex.innerHTML = '<h3>📝 中学教师资格证 · 渊迂市教委考场</h3>' +
      fb +
      '<div class="prog">第 ' + (e.i + 1) + ' / ' + QUIZ.length + ' 题　·　当前答对 ' + e.right + ' 题　·　答对 4 题即合格</div>' +
      '<div class="q">' + esc(item.q) + '</div><div class="opts">' +
      item.a.map((t, i) => '<button data-q="' + i + '">' + String.fromCharCode(65 + i) + '．' + esc(t) + '</button>').join('') +
      '</div>';
    ex.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
      const pick = Number(b.dataset.q);
      e.last = (pick === item.ok);
      if (e.last) e.right++;
      e.i++;
      PC.Audio.sfx(pick === item.ok ? 'ok' : 'click');
      if (e.i < QUIZ.length) drawExam();
      else finishExam();
    }));
  }
  function finishExam() {
    const e = examState, pass = e.right / QUIZ.length > .6;
    const ex = $('stExtra');
    ex.innerHTML = '<h3>📝 阅卷结果</h3>' +
      '<div class="q">答对 ' + e.right + ' / ' + QUIZ.length + ' 题　·　正确率 ' +
      Math.round(e.right / QUIZ.length * 100) + '%　·　' + (pass ? '<b style="color:#7fe0c8">合格</b>' : '<b style="color:#e2564d">未合格</b>') + '</div>' +
      '<div class="cap">' + (pass ? '窗口盖了章，一张「中学教师资格证」推到你面前。' : '差一点。工作人员把报名表留了下来，明天可以补考。') + '</div>' +
      '<button class="close" id="examClose">收好，走出教室 →</button>';
    $('examClose').addEventListener('click', () => {
      ex.classList.remove('on');
      const f = S();
      if (pass) {
        f.cert = true; f.stage = 'cert';
        St.change('fame', 4); St.addItem('pen');
        notify('🎓 拿到中学教师资格证', '回篮球场找洪果校长，他还在等你。');
        save();
      } else {
        f.examDay = St.d().day + 1; f.stage = 'exam_wait';
        notify('📝 差一点，明天补考', 'D' + f.examDay + ' · 1F 教室，名额给你留着。');
        save();
      }
      close();
      if (!pass) setTimeout(() => play(SC.examFail()), 240);
    });
  }

  /* ---------------- 设计图纸 ---------------- */
  function showBlueprint(cb) {
    const ex = $('stExtra'); ex.classList.add('on');
    ex.innerHTML = '<h3>📐 汾阳中学 · 体育综合楼 设计图</h3>' +
      '<canvas id="stBp" width="420" height="215"></canvas>' +
      '<div class="cap">选址：原四片篮球场 + 足球场那一整块地。<br>' +
      '地上 5 层（球馆 / 训练房 / 教室 / 看台），地下 1 层停车场；工期 30 天。</div>' +
      '<button class="close" id="bpClose">把图纸卷好，递给窗口 →</button>';
    const cv = $('stBp'), c = cv.getContext('2d');
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    R(0, 0, 420, 215, '#0a0c22');
    for (let gx = 0; gx < 420; gx += 20) R(gx, 0, 1, 215, 'rgba(127,246,255,.07)');
    for (let gy = 0; gy < 215; gy += 20) R(0, gy, 420, 1, 'rgba(167,119,255,.08)');
    /* 地上五层 */
    for (let L = 0; L < 5; L++) {
      const y = 18 + (4 - L) * 26;
      R(90, y, 240, 26, L % 2 ? '#1b2c52' : '#213662');
      c.strokeStyle = '#7ff6ff'; c.lineWidth = 1; c.strokeRect(90, y, 240, 26);
      for (let wx = 100; wx < 318; wx += 22) R(wx, y + 6, 12, 12, L === 0 ? '#ffd25a' : '#4fb8a8');
      R(336, y + 8, 44, 2, '#c3bfff');
      c.fillStyle = '#ffd25a'; c.font = 'bold 11px monospace';
      c.fillText((L + 1) + 'F', 336, y + 6);
    }
    R(86, 150, 248, 4, '#ff7ce5');
    /* B1 停车场 */
    R(90, 158, 240, 44, '#182038');
    c.strokeStyle = '#a877ff'; c.strokeRect(90, 182, 240, 44);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = 'rgba(233,224,204,.45)'; c.strokeRect(100 + i * 38, 166, 30, 26);
      R(106 + i * 38, 174, 18, 9, i % 2 ? '#4fb8a8' : '#c05b86');
    }
    c.fillStyle = '#c3bfff'; c.font = 'bold 11px monospace';
    c.fillText('B1 · 停车场', 336, 180);
    /* 地面线 + 标注 */
    c.strokeStyle = '#7fe0c8'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(20, 154); c.lineTo(400, 154); c.stroke();
    c.fillStyle = '#7fe0c8'; c.font = '11px monospace';
    c.fillText('±0.00 原球场地面', 20, 148);
    c.fillStyle = '#ffd25a'; c.font = 'bold 13px monospace';
    c.fillText('FENYANG HS / SPORTS COMPLEX', 90, 18);
    $('bpClose').addEventListener('click', () => { ex.classList.remove('on'); if (cb) cb(); });
  }

  /* ---------------- 剧情段落 ---------------- */
  const D = () => 'D' + St.d().day;
  const SC = {
    /* ================= 阶段一 · 一把钥匙 ================= */
    intro() {
      return { id: 's1_intro', chapter: '阶段一 · 一把钥匙', place: D() + ' · 汾阳中学 · 四片篮球场',
        lines: [
          { who: 'narr', text: '毕业以后头一回回母校，第一套新球场亮起来的那个傍晚，风把漆味吹得很淡。\n四片场子的边线刚画完，白得有点晃眼。' },
          { who: 'narr', text: '作息钟指向六点，人潮从教学楼那头散下去，前庭一下子空了。\n只有球场这边的灯还亮着。' },
          { who: 'hong', expr: 'smile', text: '（背着手站在边线外，看了很久）……真漂亮。' },
          { who: 'qin', text: '（把球在指尖转了一圈，收住）是啊。' },
          { who: 'qin', expr: 'smile', text: '这孩子一局一局打下来的。你数数那道三分线，磨掉的那层漆，全是他的脚印。' },
          { who: 'hong', text: '我看了半小时，他一次都没看记分牌。' },
          { who: 'qin', text: '他不看那个。他看球进没进。' },
          { who: 'hong', expr: 'think', text: '（转过身）你是这届毕业的吧。\n上学潮那回你站在校门外，18:00 放学那回你还在。毕业好几年了，倒比本校学生还熟这块地。' },
          { who: 'me', expr: 'sweat', text: '（擦了把汗）……球架还是那副球架，篮网换过三回。' },
          { who: 'hong', text: '一局一局打了十二场，是吧。秦磷跟我报过数。' },
          { who: 'qin', expr: 'wink', text: '我记性好。' },
          { who: 'hong', expr: 'smile', text: '那我问一句正经的——' },
          { who: 'hong', text: '愿不愿意加入汾阳中学，成为体育组的一员？\n秦磷一个人带四片场子、两支校队，哨子都吹薄了，早该有个帮手。' },
          { who: 'narr', text: '灯下的飞蛾绕着灯柱转。球在地上弹了两下，停住了。' }
        ],
        options: [
          { label: '「我愿意。」', note: '把汗擦干净，伸手把这件事接过来', run: () => play(SC.offerYes()) },
          { label: '「再想想……」', note: '不急着答应；他会一直站在场边等你', run: () => play(SC.offerNo()) }
        ] };
    },
    /* 选过「再想想」之后，再靠近校长不会原样重播开场 */
    introAgain() {
      return { id: 's1_intro_again', chapter: '阶段一 · 一把钥匙', place: D() + ' · 汾阳中学 · 四片篮球场',
        lines: [
          { who: 'narr', text: '他又站在那条边线外，位置几乎没挪。\n门房老周说，校友回来看球，不用登记。\n手里多了一杯凉透的茶。' },
          { who: 'hong', expr: 'smile', text: '来了。' },
          { who: 'hong', text: '我说过球场不会跑，你看，它也没跑。' },
          { who: 'qin', text: '（从场那头抬了抬下巴）他今天问了我三回「那孩子还来吗」。' },
          { who: 'hong', expr: 'frown', text: '秦磷。' },
          { who: 'qin', expr: 'wink', text: '……两回。' },
          { who: 'me', expr: 'smile', text: '（笑了一下）' },
          { who: 'hong', expr: 'think', text: '不用现在给我答案也行。\n不过那句话我还留着：愿不愿意加入汾阳中学，成为体育组的一员？' },
          { who: 'narr', text: '风把茶杯上的热气吹散了。四片场子的灯一盏一盏稳稳亮着。' }
        ],
        options: [
          { label: '「我想好了，我愿意。」', note: '这次不绕弯了', run: () => play(SC.offerYes()) },
          { label: '「再等等，我还有些事没办完。」', note: '他还是会在这儿', run: () => play(SC.offerNo()) }
        ] };
    },
    offerNo() {
      return { id: 's1_offer_no', chapter: '阶段一 · 一把钥匙', place: D() + ' · 篮球场',
        lines: [
          { who: 'hong', expr: 'smile', text: '不急。' },
          { who: 'hong', text: '球场又不会跑。' },
          { who: 'hong', text: '我在这所学校待了二十三年，等过三任经费、两次翻修、一整排白玉兰长大。\n等一个人想清楚，不算久。' },
          { who: 'qin', text: '（把哨子挂回脖子上）校长一固执起来，连下雨都不挪地方。' },
          { who: 'hong', expr: 'frown', text: '去年那场雨，我挪了。挪到门廊底下。' },
          { who: 'qin', expr: 'wink', text: '……挪了三步。' },
          { who: 'hong', text: '想好了，我就在这儿等你。四片场子天天亮着灯，七点四十有人来，六点有人走。' },
          { who: 'narr', text: '他把双手背到身后，顺着边线慢慢踱了一圈。\n真的没有走。' },
          { who: 'narr', text: '（任务索引会一直替你记着这件事。想通了，回来按 A 就行。）' }
        ],
        onEnd: () => { const f = S(); f.stage = 'offer'; save(); } };
    },
    offerYes() {
      return { id: 's1_offer_yes', chapter: '阶段一 · 考一张证', place: D() + ' · 篮球场',
        lines: [
          { who: 'hong', expr: 'smile', text: '好。' },
          { who: 'hong', text: '不过公办学校进人，规矩还是要走。\n不是我不信你——是校务会那张表上，得有一个能盖章的格子。' },
          { who: 'me', text: '要什么？' },
          { who: 'hong', text: '一张「中学教师资格证」。' },
          { who: 'qin', text: '（从裤兜里摸出一张折过的纸）巧了，市教委的资格考试两天后在咱们一楼教室设个点。\n我早上替你报上名了，桌子都排好了。' },
          { who: 'me', expr: 'surprise', text: '……我还没答应。' },
          { who: 'qin', expr: 'wink', text: '你眼睛先答应的。' },
          { who: 'hong', expr: 'frown', text: '秦磷，别替人事科说话。' },
          { who: 'hong', text: '六道题，答对六成就算过。不难，但也不是走个过场：热身、场地、上场人数、带队，都问。' },
          { who: 'qin', text: '尤其别把「先喝冰水」选上去。去年真有人选了。' },
          { who: 'hong', text: '考完拿着证来找我。\n体育组的钥匙我给你留着——就是那串带蓝牌的，别弄丢，配一把要跑三趟总务。' },
          { who: 'narr', text: '…… 两天。\n不是明天，也不是现在。\n日子照旧要一天一天过：睡觉、打工、去曙光路吃个包子，都算数。' }
        ],
        onEnd: () => {
          const f = S(); f.examDay = St.d().day + 2; f.stage = 'exam_wait'; save();
          notify('📝 教师资格证考试报名成功', 'D' + f.examDay + ' · 汾阳中学 1F 教室，六题答对四题即可。');
        } };
    },
    exam() {
      return { id: 's1_exam', chapter: '阶段一 · 考一张证', place: D() + ' · 汾阳中学 1F · 临时考场',
        lines: [
          { who: 'narr', text: '一楼西头那间教室，门口贴了张手写纸条：「资格考试 · 请勿喧哗」。\n字是秦磷的，最后一笔撇得老远。' },
          { who: 'narr', text: '课桌拼成两排，桌角还留着学生刻的小星星。\n窗外是中心花园，四棵塔形针叶树一动不动。' },
          { who: 'clerk', expr: 'calm', text: '（扶了扶眼镜）中学教师资格证 · 渊迂市教委考场。' },
          { who: 'clerk', text: '六道题，答对四道以上发证。' },
          { who: 'clerk', expr: 'think', text: '……你是秦老师早上报的那个？他把名字写了两遍，怕我们漏。' },
          { who: 'me', expr: 'sweat', text: '（点头）' },
          { who: 'clerk', text: '别紧张。\n题里有一道问「学生在烈日下喊头晕」，你要是选了「再跑两圈」，我这边会有点为难。' },
          { who: 'clerk', expr: 'smile', text: '慢慢看题。铃不响，就不收卷。' }
        ],
        keepOpen: true, onEnd: () => openExam() };
    },
    examFail() {
      return { id: 's1_exam_fail', chapter: '阶段一 · 考一张证', place: D() + ' · 1F 走廊',
        lines: [
          { who: 'narr', text: '走廊里能听见楼外球撞地板的声音，一下，又一下。' },
          { who: 'clerk', text: '差一点。' },
          { who: 'clerk', expr: 'smile', text: '表我给你留着了，明天同一间教室，不用重新排队。' },
          { who: 'qin', text: '（靠在门框上，没进来）我什么都没问。' },
          { who: 'qin', expr: 'wink', text: '……明早七点四十，我照样在操场。' },
          { who: 'narr', text: '一次没过，不算把门关上。' }
        ] };
    },
    cert() {
      return { id: 's1_cert', chapter: '阶段一 · 一把钥匙', place: D() + ' · 篮球场 · 傍晚',
        lines: [
          { who: 'narr', text: '从 1F 出来时，前庭的林荫道正落着光。\n那张纸轻得不像能换一串钥匙。' },
          { who: 'hong', text: '（还在边线外）证带来了？' },
          { who: 'me', text: '（递过去）' },
          { who: 'hong', expr: 'think', text: '（翻了两遍，连背面那行小字都看了）……盖章是今早的。' },
          { who: 'qin', text: '我说了吧，他眼睛先答应的。' },
          { who: 'hong', expr: 'smile', text: '（从西装内袋取出一串钥匙，蓝牌朝上，放进你手里）' },
          { who: 'hong', text: '从今天起，你是汾阳中学体育组的老师了。' },
          { who: 'hong', text: '四片场子、两支校队、器材室那把老锁，还有秦磷用了十年的哨子——都归你管一半。' },
          { who: 'qin', expr: 'frown', text: '哨子不归。哨子归我。' },
          { who: 'hong', text: '……归他管一半的「借用权」。' },
          { who: 'qin', expr: 'wink', text: '这还差不多。' },
          { who: 'qin', text: '欢迎。明早七点四十，操场见。别吃太饱，第一节课要跑。' },
          { who: 'me', expr: 'smile', text: '（把钥匙攥进掌心，蓝牌硌了一下）' },
          { who: 'narr', text: '…… 几天后。' },
          { who: 'narr', text: '这几天里你可以在曙光路照常过日子。学校不会催你。' }
        ],
        onEnd: () => {
          const f = S(); f.teacher = true; f.classDay = St.d().day + 3; f.stage = 's2_wait';
          St.change('fame', 8); St.addItem('wristBand'); save();
          notify('🏫 成为汾阳中学体育教师', '第一节篮球课在 D' + f.classDay + '，这几天照常过日子就行。');
          intertitle('…… 几天后', 'FENYANG HS · 阶段二 · 太挤了');
        } };
    },

    /* ================= 阶段二 · 一栋楼 ================= */
    s2class() {
      return { id: 's2_class', chapter: '阶段二 · 太挤了', place: D() + ' · 操场 · 第一节篮球课',
        lines: [
          { who: 'narr', text: '入职后第一节篮球课。\n太阳比排课表上写的毒，塑胶跑道晒出一层薄薄的味道。' },
          { who: 'me', text: '（吹哨）两列，先热身。绕半场三圈，慢慢来。' },
          { who: 'stu', expr: 'sweat', text: '老——师——' },
          { who: 'stu', expr: 'sweat', text: '热死了……能不能去那边阴凉地方练？就那边，有树的那块。' },
          { who: 'stuB', text: '树底下是人家二班的地盘，他们上节课就占上了。' },
          { who: 'stu', text: '那我们去听雨亭？二楼那个，有顶。' },
          { who: 'stuB', expr: 'surprise', text: '亭子里能跑折返跑吗！' },
          { who: 'qin', text: '（从场边走过来，掐着表）别聊亭子了。\n三班在东半场练垫球，足球队把西半场圈了，咱们这半块还是跟一年级借的。' },
          { who: 'me', expr: 'think', text: '（看了一眼：四个班，一块场地，两个球门，一群人贴着边线站）' },
          { who: 'stu', text: '老师，上回下雨，我们全班在楼梯间做了四十分钟原地高抬腿。' },
          { who: 'stuB', text: '走廊还有个班在跳绳，两边差点打起来。' },
          { who: 'qin', expr: 'frown', text: '我上报过。三次。' },
          { who: 'qin', text: '总务说地方就这么多，谁都想要，谁都排不进去。' },
          { who: 'narr', text: '有个学生把校服袖子拉下来擦汗，没擦干净，干脆把袖子拧了一把。' },
          { who: 'me', text: '（又吹了一声哨，把队伍收拢）今天先到这儿。' },
          { who: 'me', expr: 'calm', text: '别散，去门廊底下喝水。\n……这件事，我去找校长。' },
          { who: 'stu', expr: 'surprise', text: '现在吗？！' },
          { who: 'qin', expr: 'smile', text: '（把表按停）他一认真起来，就这样。走吧，我陪你到门口。' }
        ],
        onEnd: () => { const f = S(); f.stage = 's2_proposal'; save(); } };
    },
    proposal() {
      return { id: 's2_proposal', chapter: '阶段二 · 不拨经费', place: D() + ' · 校长办公室外的走廊',
        lines: [
          { who: 'narr', text: '办公室外那排窗开着。走廊尽头是二楼的挑空，能看见听雨亭的一角青瓦。' },
          { who: 'hong', text: '（把茶杯往你这边推了推，又想起来你是刚从操场过来的，换成凉水）' },
          { who: 'hong', expr: 'smile', text: '脸晒红了。第一节课就赶上这种天。' },
          { who: 'me', text: '校长，学校该有一栋体育综合楼了。' },
          { who: 'me', text: '四片篮球场加一块足球场，晴天晒、雨天停；两个班撞车，四个班贴着边线站。\n今天有学生问能不能去亭子里跑折返跑——他们不是捣乱，是真没地方。' },
          { who: 'hong', expr: 'think', text: '（把杯子放下）……早有此意。' },
          { who: 'hong', text: '我抽屉里那份图纸，比你这串钥匙还旧。\n地上五层，地下一层停车，就盖在原来那四片场子和足球场的位置。' },
          { who: 'me', expr: 'surprise', text: '那为什么没盖？' },
          { who: 'hong', expr: 'frown', text: '上报过三次。经费一次没批下来。' },
          { who: 'hong', text: '第一次说「先解决教室」，第二次说「先修围墙」，第三次连回执都没给，只夹了张便条：暂缓。' },
          { who: 'qin', text: '（靠在门框上）暂缓两年，我又白了点头发。' },
          { who: 'hong', expr: 'think', text: '不过今年风向变了。市里现在认奖项。' },
          { who: 'hong', text: '要是汾阳能拿回一个市级体育奖项——比如渊迂市青少年篮球联赛（初中组）的一等奖——议案就能重新过会。' },
          { who: 'hong', text: '有奖状压在封面上的申报表，财务那边不好再写「暂缓」。' },
          { who: 'me', text: '要拿，就得有人带。' },
          { who: 'qin', text: '校队我带得动。基本功、折返、联防，我都能磨。\n缺的是个能站在场边压住阵、输了也不让大家散掉的人。' },
          { who: 'qin', expr: 'smile', text: '……最好还顶得住我这套练法。' },
          { who: 'me', expr: 'smile', text: '我来。比赛我不上场，场边归我。' },
          { who: 'hong', expr: 'smile', text: '（站起来，把那卷旧图纸从抽屉里抽出来，掸了掸灰）' },
          { who: 'hong', text: '那就别只拿嘴说。\n练三次，打一场，把一等奖拿回来。图纸我先替你收着。' },
          { who: 'narr', text: '窗外的哨声又响了一遍。这次是别的班在抢场地。' }
        ],
        onEnd: () => { const f = S(); f.proposal = true; f.train = 0; f.stage = 's2_train'; save(); } };
    },
    train(n) {
      const T = [
        { chapter: '第一次 · 基本功', place: D() + ' · 操场 · 下午', lines: [
          { who: 'narr', text: '第一次训练。秦磷把四个标志桶摆成一条直线，自己站在线头掐表。' },
          { who: 'qin', text: '今天不练花活。折返、传球、定点，就这三样。' },
          { who: 'stu', expr: 'sweat', text: '又是折返……' },
          { who: 'qin', expr: 'frown', text: '上次联赛第四节，谁在底线腿软来着？' },
          { who: 'stu', expr: 'surprise', text: '……我。' },
          { who: 'qin', text: '那就跑。' },
          { who: 'me', text: '（站到线尾）我陪最后一趟。谁掉队，我跟着掉。' },
          { who: 'stuB', expr: 'smile', text: '老师你也跑啊？' },
          { who: 'me', expr: 'wink', text: '我刚拿的证，总得用一次。' },
          { who: 'narr', text: '太阳压到教学楼那道弧形山墙后面，才收队。\n有人把水瓶递过来，瓶身全是汗。' },
          { who: 'qin', text: '（按停表）比上次快了半秒。剩下的，明天接着磨。' }
        ] },
        { chapter: '第二次 · 联防', place: D() + ' · 操场 · 阴天', lines: [
          { who: 'narr', text: '第二次训练赶上天阴。风从铁栅栏那边穿过来，四片场子难得不烫脚。' },
          { who: 'qin', text: '今天讲联防。别一个个追着球跑，站住位置，球会自己过来。' },
          { who: 'stu', expr: 'think', text: '……可它看起来不会自己过来。' },
          { who: 'qin', expr: 'smile', text: '所以昨天让你们跑折返。腿到了，位置才到。' },
          { who: 'me', text: '（把两个人往回拽了半步）你俩中间这条缝，够对方整个队走进来。' },
          { who: 'stuB', expr: 'surprise', text: '这么宽吗！' },
          { who: 'me', text: '合上。' },
          { who: 'narr', text: '合上之后，球真的自己过来了，被断在半路。\n场边不知道谁先鼓的掌，稀稀拉拉，后来成了一片。' },
          { who: 'qin', text: '（没鼓掌，但把表按停得比昨天慢了半拍）' },
          { who: 'qin', expr: 'wink', text: '……还行。' },
          { who: 'stu', expr: 'smile', text: '秦老师夸人了！快记下来！' },
          { who: 'qin', expr: 'frown', text: '我说的是「还行」。' }
        ] },
        { chapter: '第三次 · 模拟赛', place: D() + ' · 操场 · 傍晚', lines: [
          { who: 'narr', text: '第三次按决赛打。秦磷把哨子挂上，自己站了对面。' },
          { who: 'qin', text: '我当对手。别让着我，让着我你们周六会输得更难看。' },
          { who: 'stu', expr: 'sweat', text: '秦老师一个人防我们五个？' },
          { who: 'qin', text: '我防你们五个的「习惯」。\n你们每次被逼到底线都往右传，第三次了。' },
          { who: 'me', expr: 'think', text: '（中场把大家叫拢）往左一次。就一次，让他们记不住。' },
          { who: 'narr', text: '最后一次进攻真往左走了。球进的时候，场边正好有列有轨电车从迂龙路那头叮当过去。' },
          { who: 'stuB', expr: 'surprise', text: '进了！真的进了！' },
          { who: 'qin', text: '（把哨子摘下来，捏在手里没吹）' },
          { who: 'qin', expr: 'smile', text: '……差不多了。' },
          { who: 'qin', text: '周六决赛，渊迂市青少年篮球联赛，初中组。\n对面那支队去年拿过第二，个子比你们高半个头。' },
          { who: 'stu', text: '那……' },
          { who: 'qin', text: '按练的打。\n赢了，图纸上那栋楼就有戏。' },
          { who: 'me', text: '（把球捡起来，放回器材筐）散了吧。早点睡。' },
          { who: 'narr', text: '灯一盏盏灭下去。有人走之前，回头看了一眼那块空地。' }
        ] }
      ][n - 1];
      return { id: 's2_train_' + n, chapter: '阶段二 · 带队 / ' + T.chapter, place: T.place,
        lines: T.lines,
        onEnd: () => {
          const f = S(); f.train = n; f.trainDay = St.d().day;
          f.stage = n >= 3 ? 's2_league' : 's2_train';
          St.d().minute += 120; St.change('fitness', 2); St.change('stamina', -8);
          save();
        } };
    },
    leagueIntro() {
      return { id: 's2_league_intro', chapter: '阶段二 · 决赛', place: D() + ' · 渊迂市青少年篮球联赛（初中组）· 决赛',
        lines: [
          { who: 'narr', text: '决赛日。四片场子边临时拉了警戒线，看台那排水泥台阶坐满了人。' },
          { who: 'narr', text: '有家长举着手机，有初一的小孩把校服外套当旗子挥。\n门卫老周把校门开大了一格，说今天人多。' },
          { who: 'hong', text: '（第一排，膝盖上放着那卷旧图纸，没打开）' },
          { who: 'hong', expr: 'smile', text: '（朝你点了点头）' },
          { who: 'qin', text: '（把队员围成一圈，手伸到中间）' },
          { who: 'qin', text: '对面去年第二，中锋比我们高半个头，第一节肯定往里砸。\n别慌，联防站住，等他们自己急。' },
          { who: 'stu', expr: 'sweat', text: '秦、秦老师，我手有点凉。' },
          { who: 'qin', expr: 'wink', text: '凉好。凉了才不会乱投。' },
          { who: 'stuB', text: '老师你不说两句吗？' },
          { who: 'me', expr: 'think', text: '（看了一圈：五张脸，全都记得第二次训练那条「缝」在哪）' },
          { who: 'me', text: '往左一次。\n剩下的，按练的打。' },
          { who: 'narr', text: '手叠在一起，喊了一声。声音不大，但很齐。' },
          { who: 'narr', text: '五个人跑上场。你没跟着过去——体育教师的位置在技术台那排椅子上，\n秦磷把哨子挂好坐下来，膝盖上摊着一张写满箭头的纸。' },
          { who: 'qin', expr: 'think', text: '（侧过头）场上归他们。咱们俩只管该喊的时候喊一句。' },
          { who: 'me', text: '（把战术板翻到第一页）知道了。' },
          { who: 'hong', text: '（第一排，把图纸往膝盖上按了按）我等这场，等了两年。' },
          { who: 'qin', text: '（吹哨）上场。' }
        ],
        onEnd: () => startLeague() };
    },
    leagueWin() {
      return { id: 's2_league_win', chapter: '阶段二 · 一等奖', place: D() + ' · 终场哨响',
        lines: [
          { who: 'narr', text: '终场哨响。\n记分牌定格，看台上的声音一下子涨起来，像谁把整条街的窗都推开了。' },
          { who: 'stu', expr: 'surprise', text: '赢、赢了？！' },
          { who: 'stuB', expr: 'smile', text: '赢了！！' },
          { who: 'qin', text: '（没喊，先弯腰撑着膝盖喘了三秒，才把哨子举起来）' },
          { who: 'qin', expr: 'smile', text: '一等奖。汾阳中学，初中组一等奖。' },
          { who: 'narr', text: '有个学生直接坐地上了，被队友拽起来，又坐下去。\n老周在门口朝里张望，忘了关门。' },
          { who: 'hong', text: '（站起来鼓掌，鼓得很慢，一下一下）' },
          { who: 'hong', expr: 'smile', text: '我这就让人把图纸调出来。' },
          { who: 'hong', text: '老师，这回你替学校把经费挣回来了。\n三次「暂缓」，今天总算能换一张别的文件。' },
          { who: 'me', expr: 'sweat', text: '（接过谁递来的水，没拧开）……是他们自己上场赢的，我一句没替他们打。' },
          { who: 'qin', text: '这话我记下了，回头写进总结。' },
          { who: 'qin', expr: 'wink', text: '不过校长那句也别推，他等了两年。' },
          { who: 'narr', text: '奖状是硬纸壳的，边角有点割手。\n五个人轮流举了一遍，最后塞进秦磷的器材包。' },
          { who: 'narr', text: '…… 几天后。' },
          { who: 'narr', text: '奖状要先送到市里备案，图纸要重描一遍，招标得等公告。这些都不用你守着。' }
        ],
        onEnd: () => {
          const f = S(); f.leagueWin = true; f.bidDay = St.d().day + 2; f.stage = 's2_bid_wait';
          St.change('fame', 18); save();
          notify('🏆 市级一等奖到手', 'D' + f.bidDay + ' 带设计图纸去迂龙路法院招标。');
          intertitle('…… 几天后', 'FENYANG HS · 图纸与招标');
        } };
    },
    leagueLose() {
      return { id: 's2_league_lose', chapter: '阶段二 · 决赛', place: D() + ' · 终场',
        lines: [
          { who: 'narr', text: '终场哨响得有点早。记分牌上差着几分，看台安静了一拍才想起鼓掌。' },
          { who: 'stu', expr: 'sweat', text: '……老师，对不起。' },
          { who: 'qin', text: '（把球从地上捡起来，拍了两下）差几分而已。' },
          { who: 'qin', text: '别垂着头。你们第三节那次往左，我到现在还没反应过来——那就是练出来的。' },
          { who: 'stuB', expr: 'think', text: '还能再打吗？' },
          { who: 'qin', expr: 'smile', text: '决赛还能再约一场。人家又不会跑。' },
          { who: 'hong', text: '（从看台上下来，图纸仍卷着，没打开，也没收起来）' },
          { who: 'hong', expr: 'smile', text: '我等下一场。\n我等过更久的。' },
          { who: 'me', text: '（把队伍拢起来）明天照常练。' },
          { who: 'narr', text: '回去的路上没人说话，但也没人先走。' }
        ],
        onEnd: () => { const f = S(); f.stage = 's2_league'; f.leagueRematch = true; save(); } };
    },
    bid() {
      return { id: 's2_bid', chapter: '阶段二 · 招标', place: D() + ' · 迂龙路 · 渊迂市高级人民法院',
        lines: [
          { who: 'narr', text: '迂龙路。有轨电车从身后叮当过去，钢轨在太阳里亮成两条线。' },
          { who: 'narr', text: '法院的台阶很高，一级一级上去，门厅里挂着那块「为人民服务」。\n立案厅排着队，招标办的窗口在右手边，玻璃上贴着一张塑封的流程图。' },
          { who: 'me', expr: 'think', text: '（把背包里那卷图纸抽出来，橡皮筋勒出一道印）' },
          { who: 'clerk', text: '（抬头，扶眼镜）办什么？' },
          { who: 'me', text: '汾阳中学体育综合楼工程，递交招标材料。' },
          { who: 'me', text: '地上五层，地下一层停车场；选址就是原来四片篮球场加足球场那一整块地。\n不占教学楼，不动围墙，也不碰那排白玉兰。' },
          { who: 'clerk', expr: 'think', text: '（把图纸接过去，展开一角，又卷回去，找了个夹子夹住）' },
          { who: 'clerk', text: '附带材料呢？' },
          { who: 'me', text: '市级一等奖备案回执、校务会决议、选址说明、工期表。都在第二页后面。' },
          { who: 'narr', text: '窗口外有个人在填立案登记表，笔尖戳得太用力，纸都鼓了。' },
          { who: 'clerk', expr: 'surprise', text: '……渊迂市青少年篮球联赛，初中组一等奖？' },
          { who: 'clerk', text: '（翻回封面看了看校名，没多说，但把回执单独抽出来放在最上面）' },
          { who: 'me', expr: 'calm', text: '（点头）孩子们赢的。' }
        ],
        keepOpen: true, onEnd: () => showBlueprint(() => play(SC.bidSubmit())) };
    },
    bidSubmit() {
      return { id: 's2_bid_submit', chapter: '阶段二 · 等消息', place: D() + ' · 招标办窗口',
        lines: [
          { who: 'clerk', text: '（一页一页翻过去，翻到剖面那张停了两秒）' },
          { who: 'clerk', text: '地下一层做停车场，出入口朝西，不压操场排水。这个画得挺老实。' },
          { who: 'me', expr: 'surprise', text: '您看得懂图？' },
          { who: 'clerk', expr: 'smile', text: '每天收十几卷，看不懂也被教会了。' },
          { who: 'clerk', text: '（盖章，红印压在回执下角）材料齐了。' },
          { who: 'clerk', expr: 'calm', text: '评审要走流程：初审、复核、公示，一样都跳不过。\n回去等消息吧，别天天来问，问了我也只能说这句。' },
          { who: 'me', text: '（把回执折好收进内袋）……大概多久？' },
          { who: 'clerk', expr: 'think', text: '快的三五天，慢的……我见过等一个雨季的。' },
          { who: 'narr', text: '走出门厅时，电车又响了一次。台阶下面那排白玉兰影子比来时长了些。' },
          { who: 'narr', text: '…… 漫长的等待。\n这几天不用守在法院门口。该吃饭吃饭，该打工打工。' }
        ],
        onEnd: () => {
          const f = S(); f.bidDone = true; f.resultDay = St.d().day + 2; f.stage = 's2_bid_result'; save();
          notify('📨 招标材料已受理', '评审需要几天，D' + f.resultDay + ' 出结果。');
        } };
    },
    bidResult() {
      return { id: 's2_bid_result', cueId: 's2_bid_result', chapter: '阶段二 · 开工', place: D() + ' · 曙光路 · 一封公函',
        lines: [
          { who: 'narr', text: '信是早上到的，塞在曙光路的信箱里，信封下角盖着一枚红章，边缘有点晕。' },
          { who: 'narr', text: '你站在包子铺门口拆的，老板探头看了一眼，没问，转身多装了一个包子。' },
          { who: 'clerk', expr: 'calm', text: '（公函正文，一行一行很规整）' },
          { who: 'clerk', text: '汾阳中学体育综合楼工程，招标结果：中标。' },
          { who: 'clerk', text: '即日核发施工许可，工期三十日。地下停车场结构与地上五层同步验收。' },
          { who: 'me', expr: 'surprise', text: '（把那行字看了两遍）' },
          { who: 'hong', text: '（电话里，声音有点远，像站在走廊尽头）' },
          { who: 'hong', expr: 'smile', text: '我刚也收到一份。校务会那边，我念到「中标」就停了，让他们自己看纸。' },
          { who: 'hong', text: '操场那块明天先封起来，塔吊后天进场。\n这三十天，委屈你和秦磷带队在别处练了。' },
          { who: 'qin', text: '（抢过电话）临时场地我找好了，就是得走十分钟。' },
          { who: 'qin', expr: 'wink', text: '顺便说，那串钥匙别弄丢，工地要借器材室的电。' },
          { who: 'hong', expr: 'frown', text: '秦磷，电话。' },
          { who: 'narr', text: '挂断之后，纸还捏在手里。\n街对面电子球场的 LED 屏正在滚一行字，滚到一半又从头来。' },
          { who: 'narr', text: '…… 三十天。' }
        ],
        onEnd: () => {
          const f = S(); f.buildStart = St.d().day; f.stage = 's2_build';
          clearCue('s2_bid_result'); save();
          rebuildCurrent();
          notify('🏗 体育综合楼正式开工', '操场整块封闭，塔吊进场，工期 30 天。');
          intertitle('…… 三十天', 'FENYANG HS · 施工中');
        } };
    },
    buildDone() {
      return { id: 's2_build_done', cueId: 's2_build_done', chapter: '阶段二 · 落成', place: D() + ' · 汾阳中学 · 新楼前',
        lines: [
          { who: 'narr', text: '第三十天。围挡拆了，塔吊开走，脚手架最后一根横杆被扛上车。' },
          { who: 'narr', text: '五层的新楼立在原来四片球场的位置上。\n玻璃幕墙把下午的光整片折回来，晃得人先眯了下眼。' },
          { who: 'narr', text: '地下一层入口朝西，坡道旁刷了黄线；屋顶牌匾是老体，「汾陽中學 · 體育綜合樓」。' },
          { who: 'guard', expr: 'smile', text: '（把校门又开大一格）今早来问路的，比颁奖那天还多。' },
          { who: 'stu', expr: 'surprise', text: '老师！一楼真的能打球吗？！' },
          { who: 'stuB', text: '五楼还有看台！我上去数了，一排二十个座！' },
          { who: 'qin', text: '（从门厅里出来，手里拎着两副新哨子）' },
          { who: 'qin', expr: 'smile', text: '地下能停四十辆，一楼球馆，五楼看台。\n以后下雨，咱也有地方打球了。' },
          { who: 'qin', text: '（递过来一副）这副给你。旧的那副我还留着，用了十年。' },
          { who: 'hong', text: '（从楼里出来，手里一块还没挂过的木牌）' },
          { who: 'hong', expr: 'smile', text: '「汾阳中学 · 体育校长」。校务会全票通过。' },
          { who: 'hong', text: '有人提议写「筹建有功」，我说不行——\n那听着像给一件已经办完的事发奖。这牌子是给往后用的。' },
          { who: 'me', expr: 'sweat', text: '（接过牌子，比想象中沉一点）' },
          { who: 'hong', text: '从「毕业了还回来打球」，到这栋楼，一共也没多少天。\n倒是把该等的都等完了：两天考试、几天备课、一场决赛、一轮评审、三十天工期。' },
          { who: 'qin', expr: 'wink', text: '还有十二局球。别忘了开头那十二局。' },
          { who: 'narr', text: '风从新楼和旧教学楼之间穿过去，前庭那排白玉兰响了一下。' },
          { who: 'narr', text: '万丈高楼起新帆 · 完' }
        ],
        onEnd: () => {
          const f = S(); f.done = true; f.stage = 's2_done';
          clearCue('s2_build_done');
          St.change('fame', 50); St.addItem('postcard'); St.addItem('charm');
          d_flags(); save();
          log('🏅 万丈高楼起新帆完结 · 主角成为汾阳中学体育校长');
          notify('🏅 万丈高楼起新帆 · 完结', '你成了汾阳中学体育校长。这条线随时可以回看。');
        } };
    },
    epilogue() {
      return { id: 's2_epilogue', chapter: '尾声 · 次日 7:40', place: D() + ' · 次日 7:40 · 校门口',
        lines: [
          { who: 'narr', text: '第二天，七点四十。作息钟一响，人潮照旧从校门涌进来。' },
          { who: 'stu', expr: 'smile', text: '（隔着老远挥手）体育校长早！' },
          { who: 'stuB', text: '一楼球馆今天开放吗？！' },
          { who: 'me', expr: 'smile', text: '（把那串蓝牌钥匙从口袋里摸出来）第二节课，带你们去。' },
          { who: 'guard', text: '（在门房里抬了抬下巴）新牌子挂上了，我替你擦过一遍灰。' },
          { who: 'qin', text: '（站在门廊下，哨子没吹）' },
          { who: 'qin', expr: 'wink', text: '别站着了。半场还空着，来一局？' },
          { who: 'narr', text: '教学楼那边，上课铃一层一层往上响，到六楼天台才停。' },
          { who: 'narr', text: '—— 完' }
        ] };
    },
    hall() {
      return { id: 's2_hall', chapter: '完结 · 新楼门口', place: D() + ' · 体育综合楼前',
        lines: [
          { who: 'narr', text: '五层楼，地下一层停车场。\n一楼球馆的灯整夜亮着，五楼看台的栏杆被摸得发亮。' },
          { who: 'narr', text: '门口那块牌子旁边，有人用铅笔小小地写了一行「921」，大概是第一批来打球的孩子留的。' },
          { who: 'qin', expr: 'smile', text: '（在门口朝你招手）下雨天也有场地了，来一场？' },
          { who: 'hong', text: '（从楼里出来，手里还是那只旧茶杯）' },
          { who: 'hong', expr: 'smile', text: '牌子挂在校务会那面墙上了。' },
          { who: 'hong', text: '体育校长，别把钥匙弄丢——配一把要跑三趟总务。' },
          { who: 'me', expr: 'wink', text: '（把蓝牌在指间转了一圈）记着呢。' }
        ] };
    },
    smalltalk() {
      return { id: 's2_smalltalk', chapter: '闲聊 · 校园', place: D() + ' · 校园',
        lines: [
          { who: 'hong', expr: 'think', text: '（抬头看了看天）新场子刚亮灯那阵，我就知道你会常来。' },
          { who: 'hong', text: '那时候你一次都没看记分牌。' },
          { who: 'qin', text: '有空还是打半场。楼盖起来了，球也不能丢。' },
          { who: 'qin', expr: 'wink', text: '顺便，我那副旧哨子，到现在还没借出去过。' },
          { who: 'narr', text: '风穿过前庭，作息钟的指针慢慢挪了一格。' }
        ] };
    }
  };

  /* ================================================================
     日常片段（CHAT）
     · 不推进主线、不发奖励、不改 stage，纯粹让「断开的几天」有生活气
     · 按 key + 当天 去重；任务索引不强制，路过想聊才按 A
     ================================================================ */
  const CHAT = {
    exam_qin() {
      return { id: 'chat_exam_qin', chapter: '日常 · 备考', place: D() + ' · 四片球场边', main: false,
        lines: [
          { who: 'qin', text: '（隔着半个场子朝你抬了抬下巴）' },
          { who: 'qin', text: '后天考试，别今天临时抱佛脚跑到腿软。' },
          { who: 'qin', expr: 'think', text: '……你要真想练，就练「怎么在六道题里别选再跑两圈」。' },
          { who: 'me', expr: 'wink', text: '记住了。' },
          { who: 'qin', expr: 'smile', text: '（把球投出去，没看，进了）去吃个包子吧。曙光路那家，别说是我让你去的。' }
        ] };
    },
    exam_bao() {
      return { id: 'chat_exam_bao', chapter: '日常 · 曙光路', place: D() + ' · 包子铺', main: false,
        lines: [
          { who: 'bao', expr: 'smile', text: '哟，今天来得比平时早。' },
          { who: 'bao', text: '（掀笼屉，白气一下扑上来）老规矩？' },
          { who: 'me', text: '两个。' },
          { who: 'bao', expr: 'think', text: '听说你要去考那个……教师证？' },
          { who: 'bao', text: '（多装了一个，把袋子往你这边一推）' },
          { who: 'bao', expr: 'wink', text: '考糊了也来，这第三个不算钱。我们这条街，谁还没补过考。' },
          { who: 'narr', text: '袋子里烫得换了两只手。街对面，电子球场的屏还在滚那行字。' }
        ] };
    },
    exam_guard() {
      return { id: 'chat_exam_guard', chapter: '日常 · 校门', place: D() + ' · 深绿电动门旁', main: false,
        lines: [
          { who: 'guard', text: '（从门房里探头）你不是本校的，我记得脸。' },
          { who: 'guard', expr: 'think', text: '不过这两天秦老师替你报了个名，登记本上有你名字。' },
          { who: 'me', expr: 'surprise', text: '……您连这个也看？' },
          { who: 'guard', expr: 'smile', text: '门房嘛。谁进谁出、几点进、几点出，都得记。' },
          { who: 'guard', text: '后天一楼西头那间，别走错，东头在修灯。' },
          { who: 'narr', text: '七点四十的人潮刚过，前庭一下子安静下来。' }
        ] };
    },
    wait_stu() {
      return { id: 'chat_wait_stu', chapter: '日常 · 课间', place: D() + ' · 前庭林荫道', main: false,
        lines: [
          { who: 'stu', expr: 'surprise', text: '（小声）就是他吧？' },
          { who: 'stuB', text: '（更小声）秦老师说新来的体育老师，会打球那种。' },
          { who: 'stu', text: '可他没穿运动服啊。' },
          { who: 'stuB', expr: 'think', text: '……也许新老师都先不穿。' },
          { who: 'me', expr: 'wink', text: '（假装没听见，从旁边走过去）' },
          { who: 'narr', text: '身后两个人憋着笑，一直憋到上课铃响。' }
        ] };
    },
    wait_pavilion() {
      return { id: 'chat_wait_pavilion', chapter: '日常 · 听雨亭', place: D() + ' · 2F 空中花园', main: false,
        lines: [
          { who: 'narr', text: '二楼不是天井，是一整片种了花草的空中花园。\nS 形曲径绕着花坛，左边一丛竹，右边一枝梅。' },
          { who: 'narr', text: '「聽雨」匾额底下有石台，坐上去是凉的。' },
          { who: 'me', expr: 'think', text: '（把那串还没用过的蓝牌钥匙放在膝盖上，看了一会儿）' },
          { who: 'me', text: '……第一节课，得想好让谁站哪儿。' },
          { who: 'narr', text: '水池里浮着睡莲。风穿过回廊，亭角那点金葫芦晃了一下，没响。' }
        ] };
    },
    bidwait_bao() {
      return { id: 'chat_bidwait_bao', chapter: '日常 · 等公告', place: D() + ' · 包子铺', main: false,
        lines: [
          { who: 'bao', text: '（瞄了眼你背包里露出来的纸筒）又画图呢？' },
          { who: 'me', text: '送出去一份，等回话。' },
          { who: 'bao', expr: 'smile', text: '等回话最磨人。' },
          { who: 'bao', text: '我当年等营业执照，天天把笼屉擦三遍，擦到第四天才想起来面还没发。' },
          { who: 'bao', expr: 'wink', text: '别学我。该干嘛干嘛，消息自己会来。' },
          { who: 'narr', text: '（纸筒上那道橡皮筋印，还没消下去。）' }
        ] };
    },
    result_phone() {
      return { id: 'chat_result_phone', chapter: '日常 · 手机', place: D() + ' · 曙光路', main: false,
        lines: [
          { who: 'narr', text: '手机震了一下。校务群里，秦磷发了张照片：\n一张盖了红章的回执，拍得有点歪，旁边露着半截哨子。' },
          { who: 'qin', expr: 'wink', text: '（群消息）我不说话，我就发个图。' },
          { who: 'hong', text: '（群消息，隔了四分钟）……收到。图纸我收着。' },
          { who: 'stuB', text: '（群消息）老师老师！是真的吗！' },
          { who: 'narr', text: '后面跟了十几个感叹号。你把手机扣回口袋，没回。' }
        ] };
    },
    build_early() {
      return { id: 'chat_build_early', chapter: '日常 · 施工', place: D() + ' · 围挡外', main: false,
        lines: [
          { who: 'narr', text: '黄黑围挡把原来四片球场和足球场整块圈了起来。\n塔吊刚立起来，吊钩还空着，慢慢转了半圈。' },
          { who: 'qin', text: '（在临时场地那头带折返跑，声音得穿过围挡才传得过来）' },
          { who: 'qin', expr: 'frown', text: '走十分钟才到场地，学生已经开始编顺口溜了。' },
          { who: 'me', text: '编的什么？' },
          { who: 'qin', expr: 'wink', text: '……不告诉你。等楼盖好我再说。' },
          { who: 'narr', text: '告示牌上写着：工期 30 天 · 第 3 天。' }
        ] };
    },
    build_mid() {
      return { id: 'chat_build_mid', chapter: '日常 · 施工', place: D() + ' · 围挡外', main: false,
        lines: [
          { who: 'narr', text: '第二周。楼已经冒出地面三层，脚手架一层层往上叠。\n塔吊的影子下午会横过整条林荫道。' },
          { who: 'stu', expr: 'surprise', text: '老师，那个是五楼吗？' },
          { who: 'stuB', text: '才三层！我数了！' },
          { who: 'qin', text: '（把两个人往回拦了半步）别靠围挡。' },
          { who: 'qin', expr: 'smile', text: '……想看，等拆了那天让你们从一楼看到五楼。' },
          { who: 'me', expr: 'think', text: '（抬头数了一遍，确实是三层）' },
          { who: 'narr', text: '吊钩上这次挂着一捆钢筋，稳稳地转过去了。' }
        ] };
    },
    build_late() {
      return { id: 'chat_build_late', chapter: '日常 · 施工', place: D() + ' · 围挡外', main: false,
        lines: [
          { who: 'narr', text: '最后几天。玻璃幕墙一块块装上去，把傍晚整片折回来。' },
          { who: 'guard', expr: 'smile', text: '（路过）围挡明天拆，我这边已经有人来问球馆几点开了。' },
          { who: 'qin', text: '（拎着两副哨子，其中一副还是新的）' },
          { who: 'qin', expr: 'think', text: '三十天，说长也长。' },
          { who: 'qin', expr: 'wink', text: '说短吧……我那顺口溜都还没来得及告诉你。' },
          { who: 'narr', text: '塔吊停了，吊钩垂着不动。告示牌翻到了最后一格。' }
        ] };
    },
    done_stu() {
      return { id: 'chat_done_stu', chapter: '日常 · 新楼', place: D() + ' · 体育综合楼前', main: false,
        lines: [
          { who: 'stu', expr: 'smile', text: '（隔着老远）体育校长！' },
          { who: 'stuB', text: '一楼今天有场吗？我们把作业写完了！' },
          { who: 'qin', expr: 'frown', text: '（从门厅里探头）先热身。谁不热身，谁在场边数看台座位。' },
          { who: 'stu', expr: 'surprise', text: '数过了！二十个一排！' },
          { who: 'me', expr: 'wink', text: '（把蓝牌钥匙在指间转了一圈）那就去吧。' },
          { who: 'narr', text: '球馆的灯亮起来，没有一丝晃动。' }
        ] };
    }
  };

  function d_flags() { const d = St.d(); d.flags = d.flags || {}; d.flags.sportsPrincipal = true; }

  /* ---------------- 联赛决赛：学生队上场，主角与秦磷坐场下 ----------------
     以前这里错用了「主角 vs 秦磷」的课余 1v1 半场模块（PC.Basketball）：
     那是平时在篮球场找秦磷陪练的玩法，不是市级联赛的决赛。
     现在改走 PC.Match：5v5 学生队实况 + 场下四次战术指挥。            */
  function startLeague() {
    try { close(); } catch (e) {}          // 收掉赛前动员的对话框
    try {
      PC.Main.fadeTo(() => {
        if (PC.Match && PC.Match.start) {
          PC.Match.start({
            onWin:  () => { const f = S(); f.leagueRematch = false; save(); play(SC.leagueWin()); },
            onLose: () => { const f = S(); f.leagueRematch = false; save(); play(SC.leagueLose()); },
            onExit: () => { const f = S(); f.stage = 's2_league'; f.leagueRematch = true; save();
              renderQuest(); try { PC.UI.toast('回到决赛日 · 再点任务标记可重约一场'); } catch (e) {} }
          });
        } else {
          play(SC.leagueWin());           // 模块缺失时剧情照常推进
        }
      });
    } catch (e) { play(SC.leagueWin()); }
  }

  /* ---------------- 触发 / 推进 ---------------- */
  function onFirstUnlock(legacy) {
    const f = S();
    if (f.stage !== 'locked') return;
    f.stage = 'intro'; f.pendingIntro = true; save();
    notify('📖 剧情开启 · ' + TITLE, legacy
      ? '你的球场早就全解锁了，这条线现在给你补上。回汾阳中学篮球场，有人在等你。'
      : '解锁第一套球场后，回汾阳中学篮球场，有人在等你。');
  }

  /* ---------------------------------------------------------------
     旧存档兼容（v3.6.1）
     剧情原本挂在「首次解锁皮肤」那一刻；更新前就打满 12/24/36 局的
     老存档不会再产生 freshUnlocks，于是会永远停在 locked。
     这里在运行时补判一次：存档里从未写过 fenyang 状态 + 球场其实早就
     解锁了 → 自动补开，并且沿用原本「回校园才播序章」的非强制节奏。
     --------------------------------------------------------------- */
  function migrateLegacy() {
    if (legacyChecked) return false;
    let pr = null;
    try { pr = PC.Basketball && PC.Basketball.progress ? PC.Basketball.progress() : null; } catch (e) {}
    if (!pr) return false;                       // 篮球模块还没加载完，下一帧再试
    legacyChecked = true;                       // 本次会话只判一次
    if (legacyNeverHadStory !== true) return false;  // 已有剧情进度 / 调试重置过，不动它
    if (S().stage !== 'locked') return false;        // 双保险：只补开从未开过的线
    const skins = (PC.BBALL_SKINS || []).filter(k => k.need > 0).sort((a, b) => a.need - b.need);
    const firstNeed = skins.length ? skins[0].need : 12;
    const unlocked = pr.games >= firstNeed ||
      (Array.isArray(pr.seen) && pr.seen.some(id => id && id !== 'default'));
    if (!unlocked) return false;                // 真·新存档，仍要自己打满局数
    S();                                        // 先落一份状态，避免刷新后重复判定
    onFirstUnlock(true);
    log('📖 旧存档兼容：检测到已解锁球场，自动补开万丈高楼起新帆');
    return true;
  }

  function beginIntro() {
    const f = S();
    if (!f.pendingIntro) return;
    /* 老存档自动补开会把 pendingIntro 置起来；若剧情后来已经推进到
       施工 / 落成 / 完结，这个标志就过期了，绝不能再播一遍序章。 */
    if (f.stage !== 'intro' && f.stage !== 'offer') {
      f.pendingIntro = false; save(); return;
    }
    f.pendingIntro = false; save();
    try {
      PC.Main.fadeTo(() => {
        /* 人已经在校园就别再把他拽回默认出生点：否则点「前往任务地点」
           刚走到球场边，又会被 beginIntro 重置位置、显得像瞬移。 */
        try {
          const sc = PC.Main.scene;
          if (!sc || sc.id !== 'campus') PC.Main.setScene('campus');
        } catch (e) {}
        setTimeout(() => play(SC.intro()), 260);
      });
    } catch (e) { play(SC.intro()); }
  }

  function onEnterScene(id) {
    const f = S();
    /* 一次性引导：告诉玩家紫色「开始剧情」标记就在篮球场旁，按 A 即可 */
    if (id === 'beach' && PC.Beach && PC.Beach.onEnter) PC.Beach.onEnter();
    if (id === 'campus' && (f.stage === 'locked' || f.stage === 'intro' || f.stage === 'offer') && !f.hinted.entry) {
      f.hinted.entry = 1; save();
      setTimeout(() => { try { PC.UI.toast('📖 篮球场旁有紫色「开始剧情」标记，走过去按 A'); } catch (e) {} }, 1100);
    }
    /* 落成剧情被「稍后再看」时，cue 留着；回校园或点索引都能接上 */
    if (f.stage === 's2_ready_done' && id === 'campus' && !f.done) {
      if (f.cue === 's2_build_done' && f.cuePlayed) {
        notify('🏗 新楼落成了', '点任务索引「继续剧情」看落成那天。');
        return;
      }
      setCue('s2_build_done'); f.cuePlayed = true; St.save();
      setTimeout(() => {
        if (!isOpen() && !(PC.UI && PC.UI.isOpen())) play(SC.buildDone());
        else notify('🏗 新楼落成了', '点任务索引「继续剧情」看落成那天。');
      }, 240);
    }
  }

  function onNewDay(d) {
    const f = S(d), day = d.day;
    if (f.stage === 'exam_wait' && day >= f.examDay) {
      f.stage = 'exam_ready'; notify('📝 今天考试', '汾阳中学 1F 西头 · 临时考场，按 A 进场。');
      rebuildCurrent();
    } else if (f.stage === 's2_wait' && day >= f.classDay) {
      f.stage = 's2_class'; notify('🏫 今天有第一节篮球课', '去汾阳中学操场，四个班正挤在一块场地上。');
      rebuildCurrent();
    } else if (f.stage === 's2_bid_wait' && day >= f.bidDay) {
      f.stage = 's2_bid'; notify('📐 今天去法院招标', '迂龙路 · 渊迂市高级人民法院，带好图纸和备案回执。');
      rebuildCurrent();
    } else if (f.stage === 's2_bid_result' && day >= f.resultDay && !f.resultShown && !f.buildStart) {
      f.resultShown = true;
      setCue('s2_bid_result'); f.cuePlayed = true; St.save();
      notify('📨 公函到了', '信封下角盖着红章。点任务索引「继续剧情」拆开它。');
      setTimeout(() => {
        if (!isOpen() && !(PC.UI && PC.UI.isOpen())) play(SC.bidResult());
      }, 420);
      save();
    } else if (f.stage === 's2_build' && day - f.buildStart >= f.buildDays && !f.done) {
      f.stage = 's2_ready_done';
      setCue('s2_build_done'); f.cuePlayed = false; St.save();
      notify('🏗 体育综合楼竣工', '围挡拆了，回汾阳中学看看落成，或在索引里点「继续剧情」。');
      rebuildCurrent();   // 一次即可：setScene 触发 onEnterScene 播落成剧情
    }
    save();
  }

  function refreshDecor() {
    try { PC.World.refresh('campus'); PC.World.refresh('floor:1'); PC.World.refresh('yulong'); } catch (e) {}
  }
  /* 若玩家正站在会被改写的场景里，重新 setScene 一次让围挡/新楼立刻生效 */
  function rebuildCurrent() {
    refreshDecor();
    try {
      const sc = PC.Main && PC.Main.scene;
      if (sc && ['campus', 'floor:1', 'yulong'].indexOf(sc.id) >= 0) PC.Main.setScene(sc.id);
    } catch (e) {}
  }

  function tick() {
    migrateLegacy();                 // 老存档进游戏即补开，不打断既有玩法
    const f = S();
    if (f.pendingIntro && f.stage !== 'intro' && f.stage !== 'offer') { f.pendingIntro = false; St.save(); }
    if (f.pendingIntro && !isOpen() && !(PC.Basketball && PC.Basketball.active) && !PC.UI.isOpen()) {
      const sc = PC.Main && PC.Main.scene;
      if (sc && sc.id === 'campus') beginIntro();
    }
    /* 只在进度/日期变化时才重建索引，避免每帧打断点击 */
    const q = quest(f);
    const key = [f.stage, St.d().day, f.train, f.trainDay, f.hidden, q && q.goal, q && q.eta, q && q.pulse].join('|');
    if (key !== lastQuestKey) { lastQuestKey = key; renderQuest(); }
  }

  /* ---------------- 交互点分发 ---------------- */
  /* ---------------------------------------------------------------
     📖 常驻入口（v3.6.2）
     不依赖自动迁移、不依赖 tick、不依赖「首次解锁那一瞬间」。
     篮球场旁边永远立着一个可见的紫色 📖 标记；点击时实时判定条件：
       球场已解锁 + 剧情未开 → 当场开线并播序章
       球场没够局数        → 明说还差几局
       剧情已开            → 继续剧情 / 回想
     --------------------------------------------------------------- */
  function bballProgress() {
    try { if (PC.Basketball && PC.Basketball.progress) return PC.Basketball.progress(); } catch (e) {}
    /* 篮球模块还没加载 / 存档结构特殊时，直接读本地进度兜底 */
    try {
      const raw = JSON.parse(localStorage.getItem('pixel-city-bball-progress-v1') || 'null');
      if (raw && typeof raw === 'object') return {
        games: Math.max(0, parseInt(raw.games, 10) || 0),
        seen: Array.isArray(raw.seen) ? raw.seen : []
      };
    } catch (e) {}
    return { games: 0, seen: [] };
  }

  function storyEligible() {
    const pr = bballProgress();
    const skins = (PC.BBALL_SKINS || []).filter(k => k.need > 0).sort((a, b) => a.need - b.need);
    const need = skins.length ? skins[0].need : 12;
    const seen = Array.isArray(pr.seen) ? pr.seen : [];
    const ok = pr.games >= need || seen.some(id => id && id !== 'default');
    return { ok: ok, need: need, games: pr.games, left: Math.max(0, need - pr.games) };
  }

  /* 入口点的显示文案：不符合条件也保留点，让玩家看得见、知道差什么 */
  function storyEntry(f) {
    const e = storyEligible();
    if (f.stage === 'locked') return e.ok
      ? { label: '📖 开始剧情 · 万丈高楼起新帆（点这里）', ready: true }
      : { label: '📖 万丈高楼起新帆 · 再打 ' + e.left + ' 局开启（当前 ' + e.games + '）', ready: false };
    if (f.stage === 'intro') return { label: '📖 开始剧情 · 序章（点这里）', ready: true };
    if (f.stage === 'offer') return { label: '📖 开始剧情 · 再和校长谈谈（点这里）', ready: true };
    if (f.done) return { label: '📖 剧情回想 · 万丈高楼起新帆', ready: true };
    return { label: f.cue ? '📖 继续剧情 · 有段剧情还没看完' : '📖 继续剧情 / 任务索引', ready: true };
  }

  /* 点击入口：一切判定在这里现做，绝不留「明明符合条件却开不了」的死角 */
  function startFromPoint() {
    const f = S();
    /* 线已经开了但序章还没走完（关掉过、或自动迁移只推了状态没播）→ 点一下正常播 */
    if (f.stage === 'intro' || f.stage === 'offer') {
      f.pendingIntro = false; f.cue = ''; save();
      play(f.stage === 'offer' ? SC.introAgain() : SC.intro());
      log('📖 从篮球场入口续播序章');
      return;
    }
    if (f.stage === 'cert') { play(SC.cert()); return; }
    if (f.stage !== 'locked') {          // 已经开线 → 直接带去当前任务点
      if (f.done) { openRecap(); return; }
      if (f.cue) { replay(); return; }
      goToQuest();                       // 不再重播阶段一旧剧情，也不改动进度
      return;
    }
    const e = storyEligible();
    if (!e.ok) {
      PC.UI.toast('📖 剧情还没开启：再和秦磷打 ' + e.left + ' 局（当前 ' + e.games + ' / ' + e.need + '）');
      PC.Audio.sfx('error');
      return;
    }
    /* 强制开线：不管自动迁移有没有跑过，点这一下必定进入序章 */
    onFirstUnlock(true);
    const f2 = S();
    f2.pendingIntro = false;             // 人已经在校园，不用再等 tick 触发
    save();
    try {
      PC.Main.fadeTo(() => setTimeout(() => play(SC.intro()), 240));
    } catch (err) { play(SC.intro()); }
    log('📖 从篮球场入口手动开启万丈高楼起新帆');
  }

  /* 日常片段：按「key + 当天」去重，不推进主线 */
  function playChat(key) {
    const f = S(), gen = CHAT[key];
    if (!gen) return;
    const tag = key + ':' + St.d().day;
    if (f.chat[tag]) { PC.UI.toast('……今天已经聊过了，明天再来'); return; }
    f.chat[tag] = 1;
    const ks = Object.keys(f.chat);
    if (ks.length > 40) delete f.chat[ks[0]];
    save();
    play(gen());
  }

  function handle(act) {
    const f = S();
    if (act === 'storyEntry') { startFromPoint(); return; }
    if (act.indexOf('chat:') === 0) { playChat(act.slice(5)); return; }
    switch (act) {
      case 'hong':
        if (f.stage === 'intro') play(SC.intro());
        else if (f.stage === 'offer') play(SC.introAgain());
        else if (f.stage === 'cert') play(SC.cert());
        else if (f.stage === 's2_proposal') play(SC.proposal());
        else play(SC.smalltalk());
        break;
      case 'exam':
        if (f.stage === 'exam_wait') { PC.UI.toast('考场还没布置好，考试在 D' + f.examDay); break; }
        play(SC.exam()); break;
      case 'class': play(SC.s2class()); break;
      case 'train':
        if (f.trainDay === St.d().day) { PC.UI.toast('今天已经练过了，明天再来'); break; }
        play(SC.train(Math.min(3, f.train + 1)));
        break;
      case 'league':
        /* 输过一场后重约：跳过整段赛前动员，直接进场，像真的再打一场 */
        if (f.leagueRematch) { f.leagueRematch = false; save(); startLeague(); }
        else play(SC.leagueIntro());
        break;
      case 'bid': play(SC.bid()); break;
      case 'site': {
        const done = Math.max(1, Math.min(30, St.d().day - f.buildStart));
        const k = done < 8 ? 'build_early' : done < 22 ? 'build_mid' : 'build_late';
        const cfg = CHAT[k]();
        cfg.id = 's2_site';
        cfg.chapter = '阶段二 · 施工 / 第 ' + done + ' 天';
        play(cfg);
        break;
      }
      case 'hall': play(SC.hall()); break;
      case 'epilogue': play(SC.epilogue()); break;
      case 'replay': replay(); break;
      default: break;
    }
  }

  /* 回想目录：把 SC / CHAT 里所有段落按 id 索引，随时只读重看 */
  const RECAP = {
    s1_intro: ['阶段一 · 一把钥匙', '校长站在新球场边，问了一句正经的'],
    s1_intro_again: ['阶段一 · 再谈', '他说过球场不会跑，它果然没跑'],
    s1_offer_no: ['阶段一 · 再想想', '「不急。球场又不会跑。」'],
    s1_offer_yes: ['阶段一 · 考一张证', '两天后一楼教室，六道题'],
    s1_exam: ['阶段一 · 考场', '门口那张秦磷手写的纸条'],
    s1_exam_fail: ['阶段一 · 补考', '表给你留着了，明天同一间教室'],
    s1_cert: ['阶段一 · 一串蓝牌钥匙', '从今天起，你是体育组的老师了'],
    s2_class: ['阶段二 · 太挤了', '「能不能去亭子里跑折返跑？」'],
    s2_proposal: ['阶段二 · 不拨经费', '抽屉里那份比钥匙还旧的图纸'],
    s2_train_1: ['阶段二 · 第一次训练', '折返、传球、定点，就这三样'],
    s2_train_2: ['阶段二 · 第二次训练', '「合上，球会自己过来。」'],
    s2_train_3: ['阶段二 · 第三次训练', '往左一次，就一次'],
    s2_league_intro: ['阶段二 · 决赛日', '看台坐满了人，图纸还卷着'],
    s2_league_win: ['阶段二 · 一等奖', '奖状是硬纸壳的，边角有点割手'],
    s2_league_lose: ['阶段二 · 差几分', '「我等下一场。」'],
    s2_bid: ['阶段二 · 递图纸', '台阶很高，门厅挂着为人民服务'],
    s2_bid_submit: ['阶段二 · 等消息', '「别天天来问，问了我也只能说这句。」'],
    s2_bid_result: ['阶段二 · 中标', '信封下角一枚红章，边缘有点晕'],
    s2_build_done: ['阶段二 · 落成', '五层楼，和一块还没挂过的木牌'],
    s2_epilogue: ['尾声 · 次日 7:40', '「体育校长早！」'],
    s2_hall: ['完结 · 新楼门口', '有人用铅笔写了行小小的 921'],
    s2_site: ['施工 · 围挡外', '塔吊、脚手架和那张进度表'],
    s2_smalltalk: ['闲聊 · 校园', '「有空还是打半场。」'],
    chat_exam_qin: ['日常 · 备考', '「去吃个包子吧，别说是我让你去的。」'],
    chat_exam_bao: ['日常 · 包子铺', '第三个不算钱'],
    chat_exam_guard: ['日常 · 校门', '门房什么都记'],
    chat_wait_stu: ['日常 · 课间', '两个人在林荫道小声打听新老师'],
    chat_wait_pavilion: ['日常 · 听雨亭', '把还没用过的钥匙放在膝盖上'],
    chat_bidwait_bao: ['日常 · 等公告', '「我当年把笼屉擦了三遍。」'],
    chat_result_phone: ['日常 · 校务群', '秦磷只发了张拍歪的回执'],
    chat_build_early: ['日常 · 施工前期', '塔吊刚立起来，吊钩还空着'],
    chat_build_mid: ['日常 · 施工中期', '「才三层！我数了！」'],
    chat_build_late: ['日常 · 施工后期', '告示牌翻到最后一格'],
    chat_done_stu: ['日常 · 新楼', '「我们把作业写完了！」']
  };

  function sceneById(id) {
    if (!id) return null;
    const m = {
      s1_intro: () => SC.intro(), s1_intro_again: () => SC.introAgain(),
      s1_offer_no: () => SC.offerNo(), s1_offer_yes: () => SC.offerYes(),
      s1_exam: () => SC.exam(), s1_exam_fail: () => SC.examFail(),
      s1_cert: () => SC.cert(), s2_class: () => SC.s2class(), s2_proposal: () => SC.proposal(),
      s2_league_intro: () => SC.leagueIntro(), s2_league_win: () => SC.leagueWin(),
      s2_league_lose: () => SC.leagueLose(), s2_bid: () => SC.bid(),
      s2_bid_submit: () => SC.bidSubmit(), s2_bid_result: () => SC.bidResult(),
      s2_build_done: () => SC.buildDone(), s2_epilogue: () => SC.epilogue(),
      s2_hall: () => SC.hall(), s2_smalltalk: () => SC.smalltalk(),
      s2_site: () => {
        const f = S(), done = Math.max(1, Math.min(30, St.d().day - f.buildStart));
        const k = done < 8 ? 'build_early' : done < 22 ? 'build_mid' : 'build_late';
        const c = CHAT[k](); c.id = 's2_site';
        c.chapter = '阶段二 · 施工 / 第 ' + done + ' 天';
        return c;
      }
    };
    if (m[id]) return m[id]();
    if (id.indexOf('s2_train_') === 0) return SC.train(Number(id.slice(9)) || 1);
    if (id.indexOf('chat_') === 0) { const k = id.slice(5); return CHAT[k] ? CHAT[k]() : null; }
    return null;
  }

  /* 「继续剧情」：被搁下的必看段落正常推进；「回看上一段」：只读重读 */
  function replay() {
    const f = S();
    if (f.cue) {
      const cfg = sceneById(f.cue);
      if (cfg) { play(cfg); return; }
    }
    const cfg = sceneById(f.lastCfg);
    if (cfg) { play(Object.assign(cfg, { readonly: true })); return; }
    openRecap();
  }

  function openRecap() {
    const box = $('storyRecap'); if (!box) return;
    const f = S(), list = $('recapList');
    const app = $('app'); if (app) app.classList.add('story-mode');
    box.classList.remove('hidden');
    const item = (id, extra) => {
      const r = RECAP[id]; if (!r) return '';
      return '<button class="st-recap-item' + (extra ? ' cue' : '') + '" data-id="' + esc(id) + '">' +
        esc(r[0]) + '<small>' + esc(extra || r[1]) + '</small></button>';
    };
    let h = '';
    if (f.cue && RECAP[f.cue]) h += '<div class="st-recap-group">未完成</div>' +
      item(f.cue, '未看完 · 点这里继续，会正常推进进度');
    const main = f.seen.filter(id => RECAP[id] && id.indexOf('chat_') !== 0 && id !== f.cue);
    const daily = f.seen.filter(id => RECAP[id] && id.indexOf('chat_') === 0 && id !== f.cue);
    if (main.length) h += '<div class="st-recap-group">主线 · ' + main.length + ' 段</div>' +
      main.map(id => item(id)).join('');
    if (daily.length) h += '<div class="st-recap-group">日常片段 · ' + daily.length + ' 段</div>' +
      daily.map(id => item(id)).join('');
    if (!h) h = '<div class="st-recap-empty">还没有可以回想的段落。<br>先去汾阳中学打几局球吧。</div>';
    list.innerHTML = h;
    list.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', () => {
      PC.Audio.sfx('click');
      const id = b.dataset.id, cfg = sceneById(id);
      box.classList.add('hidden');
      if (!cfg) { if (!isOpen()) { const a2 = $('app'); if (a2) a2.classList.remove('story-mode'); } return; }
      if (!(f.cue && f.cue === id)) cfg.readonly = true;
      play(cfg);
    }));
  }

  /* ---------------- 场景注入（幂等） ---------------- */
  function decorate(id, s) {
    const f = S(), T = PC.CFG.TILE, day = St.d().day;
    s.points = s.points.filter(p => !(p.id && p.id.indexOf('story_') === 0));
    s.npcs = s.npcs.filter(n => !(n.id && n.id.indexOf('story_') === 0));
    /* 剧情点自动避让：以前 story_class(12,6) 和操场看板、story_hong(11,20)
       和秦磷半场点坐标完全重合，nearest() 永远先抓到原有点，按 A 打不开剧情。
       这里对每个点做螺旋避让，保证与任何已有点至少隔 2.4 格且不落在墙里。 */
    const safe = (x, y) => {
      const MIN = T * 2.4;
      const cand = [[0,0],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0],[2,2],[-2,2],[2,-2],[-2,-2],
                    [0,3],[0,-3],[4,0],[-4,0],[3,2],[-3,2],[3,-2],[-3,-2],[0,4],[0,-4],[5,0],[-5,0]];
      for (const c of cand) {
        const nx = x + c[0] * T, ny = y + c[1] * T;
        const tx = Math.floor(nx / T), ty = Math.floor(ny / T);
        if (nx < T * 1.5 || ny < T * 1.5 || nx > (s.w - 2) * T || ny > (s.h - 2) * T) continue;
        if (s.solid[ty] && s.solid[ty][tx]) continue;
        if (s.points.some(p => Math.abs(p.x - nx) < MIN && Math.abs(p.y - ny) < MIN)) continue;
        return { x: nx, y: ny };
      }
      return { x: x, y: y };
    };
    const add = (pid, act, x, y, label, npc, opts) => {
      const q = safe(x, y);
      const pt = { id: 'story_' + pid, type: 'story', act: act, x: q.x, y: q.y, label: label };
      if (opts) Object.keys(opts).forEach(k => { pt[k] = opts[k]; });
      s.points.push(pt);
      if (npc) s.npcs.push({ name: '洪果校长', color: '#3b3b8f', skin: '#e8c39a', hair: '#c9c6b4',
        x: q.x, y: q.y, stationary: true, dir: 1, frame: 0, id: 'story_hong_npc' });
      return q;
    };
    /* 挂在一个必定可达的已有交互点旁边，避免落在墙里 */
    const near = (pid, dx, dy, fx, fy) => {
      const p = s.points.find(q => q.id === pid);
      return p ? { x: p.x + (dx || 0), y: p.y + (dy || 0) }
               : { x: (fx || 20) * T + 8, y: (fy || 30) * T + 8 };
    };
    const needHong = ['intro', 'offer', 'cert', 's2_proposal'].indexOf(f.stage) >= 0;

    if (id === 'campus') {
      /* 施工期：整块操场与四片球场封闭，塔吊进场 */
      if (f.stage === 's2_build') {
        if (!s._storyConstr) {
          s._storyConstr = true;
          s.props = s.props.filter(p => p.kind !== 'basketQuad' && p.kind !== 'track');
          s.props.push({ kind: 'storyConstruction', x: 2, y: 1, w: 20, h: 24,
            day: Math.max(1, Math.min(30, day - f.buildStart)), total: 30 });
          for (let ty = 1; ty < 25; ty++) for (let tx = 2; tx < 22; tx++)
            if (s.solid[ty] && s.solid[ty][tx] !== undefined) s.solid[ty][tx] = 1;
          s.points = s.points.filter(p => ['bballGame', 'basketball', 'track'].indexOf(p.id) < 0);
        }
        add('site', 'site', 22 * T, 14 * T, '🏗 看看体育综合楼工地进度');
      }
      /* 竣工后：四片球场 / 足球场原址立起五层体育综合楼，不再恢复球场 */
      const built = f.stage === 's2_ready_done' || f.stage === 's2_done';
      if (built && !s._storyHall) {
        s._storyHall = true;
        s.props = s.props.filter(p => p.kind !== 'basketQuad' && p.kind !== 'track' && p.kind !== 'storyConstruction');
        s.props.push({ kind: 'storySportsHall', x: 2, y: 1, w: 20, h: 24 });
        for (let ty = 1; ty < 25; ty++) for (let tx = 2; tx < 22; tx++)
          if (s.solid[ty] && s.solid[ty][tx] !== undefined) s.solid[ty][tx] = 1;
        s.points = s.points.filter(p => ['bballGame', 'basketball', 'track'].indexOf(p.id) < 0);
      }
      if (built) add('hall', 'hall', 22 * T, 14 * T, '🏛 汾阳中学 · 体育综合楼');
      if (needHong) {
        const q = near('bballGame', 0, 0, 15, 21);
        const lbl = f.stage === 's2_proposal' ? '🎓 洪果校长 · 聊聊体育综合楼'
                  : f.stage === 'cert' ? '🎓 洪果校长 · 把资格证交给他'
                  : '🎓 洪果校长 · 聊聊加入体育组的事';
        add('hong', 'hong', q.x, q.y, lbl, true);
      }
      if (f.stage === 's2_class') add('class', 'class', 12 * T, 6 * T, '🏀 上一节篮球课', false);
      if (f.stage === 's2_train') add('train', 'train', 12 * T, 6 * T, '🏃 带篮球队训练（' + f.train + '/3）', false);
      if (f.stage === 's2_league') add('league', 'league', 11 * T, 20 * T, '🏆 渊迂市青少年篮球联赛 · 决赛', false);

      /* 📖 常驻「开始剧情」入口：贴着秦磷的半场旁边，永远可见、永远可点 */
      const ep = storyEntry(f);
      const blocked = f.stage === 's2_build' || built;   // 围挡/新楼占住 x=2..22，换到场边空地
      const eq = blocked ? { x: 23 * T + 8, y: 18 * T + 8 } : near('bballGame', 4 * T, 3 * T, 15, 23);
      add('start', 'storyEntry', eq.x, eq.y, ep.label, false,
        { entry: true, ready: ep.ready });
    } else if (id === 'floor:1') {
      if (f.stage === 'exam_ready') {
        add('exam', 'exam', 25 * T, 7 * T + 8, '📝 中学教师资格证考试 · 1F 临时考场');
      }
    } else if (id === 'yulong') {
      if (f.stage === 's2_bid') {
        add('bid', 'bid', 84 * T, 28 * T, '📐 法院招标办 · 递交体育综合楼设计图');
      }
    } else if (id === 'beach') {
      /* 海滩线预留：本版不注入任何剧情点，先把场景交还给玩家自由逛。
         后续只要在这里 add('...', 'act', PC.Beach.ANCHORS.xxx.x, ..., '...')，
         锚点坐标与 id 都固定，decorate 每次进场景都会幂等重建。 */
    }

    /* ---- 日常片段：只在「断开的那几天」里出现，路过想聊才按 A ---- */
    const chats = [];
    switch (f.stage) {
      case 'exam_wait':
        if (id === 'campus') {
          chats.push(['exam_qin', 'bballGame', 46, 0, '💬 秦磷隔着场子喊你', 'chat:exam_qin']);
          chats.push(['exam_guard', 'exit', -70, -16, '💬 门卫老周 · 校门', 'chat:exam_guard']);
        }
        if (id === 'street') chats.push(['exam_bao', 'job_street', -62, 0, '💬 包子铺老板 · 老规矩？', 'chat:exam_bao']);
        break;
      case 's2_wait':
        if (id === 'campus') chats.push(['wait_stu', 'schoolBell', -54, 0, '💬 林荫道上两个学生在小声打听', 'chat:wait_stu']);
        if (id === 'floor:2') chats.push(['wait_pavilion', 'pavilionNote', 0, 44, '💬 听雨亭 · 坐一会儿', 'chat:wait_pavilion']);
        break;
      case 's2_bid_wait':
        if (id === 'street') chats.push(['bidwait_bao', 'job_street', -62, 0, '💬 包子铺老板 · 等公告', 'chat:bidwait_bao']);
        break;
      case 's2_bid_result':
        if (id === 'street') chats.push(['result_phone', 'questBoardS', -44, 0, '💬 手机震了一下 · 校务群', 'chat:result_phone']);
        break;
      case 's2_ready_done':
      case 's2_done':
        if (id === 'campus') {
          chats.push(['done_stu', 'schoolEnter', -34, 0, '💬 球馆门口的学生', 'chat:done_stu']);
          if (f.done && day > f.buildStart + 30)
            chats.push(['epilogue', 'exit', 0, -34, '📖 次日 7:40 · 一段尾声', 'epilogue']);
        }
        break;
      default: break;
    }
    chats.forEach(c => {
      const q = near(c[1], c[2], c[3], 20, 30);
      add(c[0], c[5], q.x, q.y, c[4], false, { chat: true });
    });
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    if (legacyNeverHadStory === null) legacyNeverHadStory = legacyScan();  // 兜底，仍早于任何 S()
    const ov = $('storyOverlay'); if (!ov) return;
    ov.addEventListener('click', e => {
      if (e.target.closest('button') || e.target.closest('.st-extra') || e.target.closest('#stIntertitle')) return;
      advance();
    });
    $('stClose').addEventListener('click', e => { e.stopPropagation(); PC.Audio.sfx('click'); close(); });
    $('storyQuest').addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      const f = S();
      if (b) {
        const a = b.dataset.act;
        if (a === 'fold') { f.hidden = true; save(); }
        else if (a === 'show' || a === 'hide') { f.hidden = (a === 'hide'); save(); }
        else if (a === 'goto') { goToQuest(); }
        else if (a === 'replay') { replay(); }
        else if (a === 'recap') { openRecap(); }
        return;
      }
      if (f.hidden) { f.hidden = false; save(); return; }
      $('storyQuest').classList.toggle('open');
      /* 索引展开详细进度时，任务小按钮往下让一让，别被长浮层压住 */
      const ap = $('app');
      if (ap) ap.classList.toggle('story-idx-open', $('storyQuest').classList.contains('open'));
    });
    const rc = $('storyRecap');
    if (rc) rc.addEventListener('click', e => {
      if (e.target.id === 'recapClose') {
        rc.classList.add('hidden'); PC.Audio.sfx('click');
        if (!isOpen()) { const a2 = $('app'); if (a2) a2.classList.remove('story-mode'); }
      }
      e.stopPropagation();
    });
    document.addEventListener('keydown', e => {
      if (!ui.open) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (e.key === 'Escape') { close(); return; }
        if ($('stExtra').classList.contains('on')) return;
        advance();
      }
    }, true);
    renderQuest();
    setTimeout(migrateLegacy, 0);     // 脚本全部就绪后立刻补判一次
  }

  /* v3.18.17 改名广播：剧情正在播放时，名牌与已显示的旁白当场跟着改口 */
  function refreshNameplate() {
    if (!ui.open) return;
    const ln = ui.lines[ui.idx]; if (!ln || !PC.Identity) return;
    if (ln.who === 'me') {
      const w = WHO.me, np = $('stNameplate');
      if (np) np.innerHTML = esc(PC.Identity.label(w.name)) + '<small>' + esc(roleOf('me')) + '</small>';
    }
    if (ln.who === 'narr' && PC.Identity.has()) {
      ui.full = PC.Identity.narr(ui.full);
      const t = $('stText');
      if (t) t.innerHTML = t.innerHTML.replace(/主角/g, esc(PC.Identity.name()));
    }
  }

  PC.Story = {
    init, S, play, close, isOpen, tick, onNewDay, onEnterScene, onFirstUnlock, migrateLegacy,
    decorate, handle, quest, renderQuest, replay, openRecap, sceneById, playChat, refreshNameplate,
    storyEligible, storyEntry, startFromPoint, gotoTarget, goToQuest,
    SC, CHAT, RECAP, QUIZ,
    get stage() { return S().stage; },
    /* 调试 / 回看用 */
    _setStage(v) { const f = S(); f.stage = v; save(); refreshDecor(); },
    _reset() { St.d().story = { fenyang: JSON.parse(JSON.stringify(DEF)) }; save(); refreshDecor(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
