/* ================================================================
   virtualland-story.js —— v3.18.11 ·《虚拟实体实非虚》剧情层
   · 独立 Galgame 引擎：不共用「万丈高楼起新帆」的 #storyOverlay / 任务索引 / 存档字段
   · 剧本按用户原文分段：排队 → 整曲 → 搜歌 → 林老板 → 小满 → 阿弦 → 打烊 Demo → 清晨
   · 两处 A/B 选项（凑热闹 / 社恐；不过是程序 / 又哼一遍 → 心态 -5 + 隐藏思绪）
   · 三段特殊演出：整曲播完（可选真 mp3）、手机搜歌结果页、二十年前的 Demo
   · 「稍后再看」留 cue 续播；「剧情回想」可只读重读任意章节
   · v3.18.11：常驻「下一步去哪」指引条 + 场景内紫色 📖 标点 + 带我去
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const St = PC.State, U = PC.U, A = PC.Art;
  const $ = id => document.getElementById(id);
  const TITLE = '虚拟实体实非虚';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function toast(m) { try { PC.UI.toast(m); } catch (e) { } }
  function sfx(n) { try { PC.Audio.sfx(n); } catch (e) { } }
  function F() { return PC.VL.ensure(St.d()); }
  function D() { try { return 'D' + St.d().day + ' ' + St.timeStr(); } catch (e) { return 'D1 午后'; } }
  function seen(id) { return F().seen.indexOf(id) >= 0; }
  function mark(id) { const f = F(); if (f.seen.indexOf(id) < 0) { f.seen.push(id); if (f.seen.length > 80) f.seen.shift(); } St.save(); }
  function setStep(n) { const f = F(); if (n > f.step) f.step = n; St.save(); }

  /* ---------------- 说话人 ---------------- */
  const WHO = {
    narr:  { name: '', role: '', col: '#c3bfff', narr: true, speed: 22 },
    me:    { name: '我', role: '路过的人', col: '#4fb8a8', hair: '#2a2a3e', body: '#4fb8a8', skin: '#f2c39a', speed: 25 },
    fan1:  { name: '粉丝 1', role: 'Virtualland 门口 · 排队中', col: '#c05b86', hair: '#3a2438', body: '#c05b86', skin: '#f2c39a', speed: 21 },
    fan2:  { name: '粉丝 2', role: 'Virtualland 门口 · 排队中', col: '#d99b1f', hair: '#2a2130', body: '#d99b1f', skin: '#f2c39a', speed: 19 },
    fan3:  { name: '粉丝 3', role: 'Virtualland 门口 · 排队中', col: '#4fb8a8', hair: '#3a2c3e', body: '#4fb8a8', skin: '#e8c39a', speed: 22 },
    uncle: { name: '大爷', role: '路过', col: '#8f92b5', hair: '#c9c6b4', body: '#8a8fa8', skin: '#e8c39a', glass: true, speed: 27 },
    lin:   { name: '林老板', role: 'Virtualland 店主 · 唱了二十年', col: '#c9a97e', hair: '#3a2c26', body: '#8a6a3e', skin: '#e8c39a', tea: true, speed: 27 },
    man:   { name: '小满', role: '高中生 · 店里的常客', col: '#7fe0c8', hair: '#191922', body: '#4fb8a8', skin: '#f2c39a', speed: 22 },
    axian: { name: '阿弦', role: '地下 Livehouse · 人类歌手', col: '#e2564d', hair: '#191922', body: '#b5503c', skin: '#e8c39a', speed: 24 },
    dou:   { name: '豆沙包先生', role: '虚拟歌手 · AI', col: '#ffd25a', hamster: true, speed: 23 }
  };

  /* ---------------- 像素立绘 ---------------- */
  function drawPortrait(who, expr) {
    const c = $('vlPortrait'), ctx = c.getContext('2d');
    const w = WHO[who] || WHO.narr;
    ctx.clearRect(0, 0, c.width, c.height);
    if (w.narr) return;
    /* 背光 */
    ctx.save(); ctx.globalAlpha = .13; ctx.fillStyle = w.col;
    ctx.beginPath(); ctx.arc(90, 100, 78, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (w.hamster) {
      const cx = 90, cy = 96, r = 52;
      ctx.fillStyle = '#f4e6cf';
      [[cx - r * .62, cy - r * .62], [cx + r * .62, cy - r * .62]].forEach(q => {
        ctx.beginPath(); ctx.arc(q[0], q[1], r * .38, 0, Math.PI * 2); ctx.fill();
      });
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1c3a';
      ctx.fillRect(cx - 21, cy - 8, 8, 8); ctx.fillRect(cx + 13, cy - 8, 8, 8);
      ctx.fillStyle = '#d98a8a'; ctx.fillRect(cx - 5, cy + 8, 10, 5);
      ctx.fillStyle = 'rgba(226,86,77,.40)';
      ctx.fillRect(cx - 40, cy + 10, 14, 9); ctx.fillRect(cx + 26, cy + 10, 14, 9);
      ctx.strokeStyle = '#1b1c3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 9, cy + 22); ctx.lineTo(cx + 9, cy + 22); ctx.stroke();
      return;
    }
    /* 复用街区里的像素小人，放大 5 倍当立绘 */
    try {
      A.person(ctx, 30, 38, 0, expr === 'surprise' ? 1 : 0,
        { body: w.body, hair: w.hair, skin: w.skin, badge: '#ffd25a' }, 5);
    } catch (e) { }
    const X = 30, Y = 38, S = 5;
    const R = (dx, dy, ww, hh, col) => { ctx.fillStyle = col; ctx.fillRect(X + dx * S, Y + dy * S, ww * S, hh * S); };
    if (w.glass) {                       /* 大爷的老花镜 */
      R(2, 3, 3, 2, 'rgba(200,230,255,.30)'); R(7, 3, 3, 2, 'rgba(200,230,255,.30)');
      R(5, 3.6, 2, .4, '#e9e6d8');
    }
    if (w.tea) {                         /* 林老板手里那杯茶 */
      R(10, 9, 2, 2, '#e9e6d8'); R(10.4, 9.4, 1.2, 1.2, '#8a6a3e');
    }
    if (expr === 'sweat') R(9, 1, 1, 2, 'rgba(140,220,255,.85)');
    if (expr === 'think') { R(1, -1, 1, 1, '#c3bfff'); R(3, -2, 1, 1, '#c3bfff'); R(5, -2, 1, 1, '#c3bfff'); }
    if (expr === 'smile') R(5, 5, 2, .5, '#b56a5a');
  }

  /* ---------------- 引擎状态 ---------------- */
  const ui = {
    open: false, cfg: null, lines: [], idx: 0, full: '', chars: 0, typing: false,
    timer: null, options: null, onEnd: null, readonly: false, lastWho: '',
    beatActive: false, beatShown: false, beatFinish: null, beatTimers: [], audio: null,
    bgmPaused: false, bgmState: null, interTimer: null, interCb: null
  };
  let curRo = false;

  function clearTimers() {
    clearTimeout(ui.timer); clearTimeout(ui.interTimer);
    ui.beatTimers.forEach(clearTimeout); ui.beatTimers = [];
  }
  function pauseBgm() {
    if (ui.bgmPaused) return;
    const M = PC.Music; if (!M || !M.audio) return;
    const a = M.audio;
    ui.bgmState = { paused: a.paused, t: a.currentTime || 0 };
    if (!a.paused) { try { a.pause(); } catch (e) { } }
    ui.bgmPaused = true;
  }
  function resumeBgm() {
    if (!ui.bgmPaused) return;
    ui.bgmPaused = false;
    const M = PC.Music; if (!M || !M.audio) return;
    const wasPaused = ui.bgmState && ui.bgmState.paused;
    ui.bgmState = null;
    if (wasPaused) return;                       // 本来就没在放，不用恢复
    try {
      if (M.isManual && M.isManual() && M.manualKey && M.request) {
        M.request(M.manualKey());                // 手动点播的歌重新接管
      } else {
        M.currentKey = null; M.currentSrc = null;   // 强制 update 重新 _apply
        const s = (PC.Main && PC.Main.scene && PC.Main.scene.id) || 'street';
        M.update(s, St.isNight(), St.weather().id);
      }
    } catch (e) { }
  }
  function stopBeat() {
    ui.beatActive = false; ui.beatFinish = null;
    ui.beatTimers.forEach(clearTimeout); ui.beatTimers = [];
    if (ui.audio) { try { ui.audio.pause(); ui.audio.src = ''; } catch (e) { } ui.audio = null; }
    resumeBgm();
    const sp = $('vlSpecial'); if (sp) { sp.classList.add('hidden'); sp.innerHTML = ''; }
  }
  function close() {
    clearTimers(); stopBeat();
    ui.open = false; ui.typing = false; ui.cfg = null; ui.options = null; ui.onEnd = null;
    $('vlOverlay').classList.add('hidden');
    $('vlIntertitle').classList.add('hidden');
    const app = $('app'); if (app) app.classList.remove('vl-story-mode');
    try { PC.UI.updateHUD(); } catch (e) { }
  }
  function updateMind() {
    const el = $('vlMind'); if (el) el.innerHTML = '心态 <b>' + F().mind + '</b> / 70';
  }

  /* ---------------- 过场字幕 ---------------- */
  function showIntertitle(big, sub, cb) {
    const el = $('vlIntertitle');
    el.classList.remove('hidden');
    el.querySelector('b').textContent = big;
    el.querySelector('span').textContent = sub || '';
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    ui.interCb = cb || null;
    clearTimeout(ui.interTimer);
    ui.interTimer = setTimeout(skipInter, 2150);
  }
  function skipInter() {
    const el = $('vlIntertitle');
    if (el.classList.contains('hidden')) return;
    clearTimeout(ui.interTimer); el.classList.add('hidden');
    const cb = ui.interCb; ui.interCb = null; if (cb) cb();
  }

  /* ---------------- 播放一段 ---------------- */
  function play(cfg, opts) {
    opts = opts || {};
    if (!cfg || !cfg.lines || !cfg.lines.length) return;
    clearTimers(); stopBeat();
    try { PC.UI.closeDialog(); PC.UI.closePanel(); } catch (e) { }
    /* 两条剧情线不叠着开 */
    if (PC.Story && PC.Story.isOpen && PC.Story.isOpen()) { try { PC.Story.close(); } catch (e) { } }
    const ro = !!opts.readonly; curRo = ro;
    ui.open = true; ui.cfg = cfg; ui.lines = cfg.lines; ui.options = cfg.options || null;
    ui.onEnd = cfg.onEnd || null; ui.readonly = ro; ui.lastWho = '';
    ui.beatShown = false; ui.beatActive = false;
    if (!ro && cfg.id) { const f = F(); f.cue = cfg.id; f.autoResume = true; St.save(); }
    const app = $('app'); if (app) app.classList.add('vl-story-mode');
    $('vlOverlay').classList.remove('hidden');
    const ch = $('vlChapter');
    ch.innerHTML = esc(TITLE + ' · ' + (cfg.chapter || '') + (ro ? ' · 回想' : '')) +
      '<small>' + esc(cfg.place || D()) + '</small>';
    $('vlOpts').classList.add('hidden'); $('vlOpts').innerHTML = '';
    updateMind();
    if (cfg.intertitle && !opts.noInter) {
      showIntertitle(cfg.intertitle[0], cfg.intertitle[1], () => { if (ui.open && ui.cfg === cfg) showLine(0); });
    } else showLine(0);
  }

  function showLine(i) {
    ui.idx = i;
    const ln = ui.lines[i], w = WHO[ln.who] || WHO.narr;
    const pw = $('vlPortraitWrap'), np = $('vlNameplate'), box = $('vlBox');
    box.classList.toggle('vl-narr', !!w.narr);
    box.style.setProperty('--who', w.col);
    if (w.narr) {
      pw.classList.add('off'); np.classList.add('hidden');
    } else {
      const changed = ui.lastWho !== ln.who;
      drawPortrait(ln.who, ln.expr);
      if (changed) {
        pw.classList.remove('enter'); void pw.offsetWidth; pw.classList.add('enter');
        sfx('click');
      }
      pw.classList.remove('off'); np.classList.remove('hidden');
      np.style.setProperty('--who', w.col);
      const nm = (ln.who === 'me' && PC.Identity) ? PC.Identity.label(w.name) : w.name;
      np.innerHTML = esc(nm) + '<small>' + esc(ln.role || w.role) + '</small>';
    }
    ui.lastWho = ln.who;
    if (ln.place) { const sm = $('vlChapter').querySelector('small'); if (sm) sm.textContent = ln.place; }
    ui.full = (ln.who === 'narr' && PC.Identity) ? PC.Identity.narr(ln.text || '') : (ln.text || '');
    ui.chars = 0; ui.typing = true;
    ui.stepMs = w.speed || 25;
    $('vlText').innerHTML = '<span class="cur">▍</span>';
    $('vlHint').classList.add('hidden');
    $('vlOpts').classList.add('hidden'); $('vlOpts').innerHTML = '';
    typeNext();
  }
  function typeNext() {
    if (!ui.open) return;
    if (ui.chars >= ui.full.length) { ui.typing = false; finishType(); return; }
    ui.chars++;
    $('vlText').innerHTML = esc(ui.full.slice(0, ui.chars)) + '<span class="cur">▍</span>';
    const ch = ui.full.charAt(ui.chars - 1);
    let ms = ui.stepMs;
    if (ch === '…') ms = 285;
    else if ('。！？'.indexOf(ch) >= 0) ms = 210;
    else if ('，、；：'.indexOf(ch) >= 0) ms = 145;
    else if (ch === '\n') ms = 130;
    ui.timer = setTimeout(typeNext, ms);
  }
  function finishType() {
    $('vlText').innerHTML = esc(ui.full);
    const last = ui.idx === ui.lines.length - 1;
    const box = $('vlOpts'); box.innerHTML = '';
    if (last && ui.options && ui.options.length) {
      $('vlHint').classList.add('hidden');
      ui.options.forEach((o, i) => {
        const b = document.createElement('button'); b.className = 'vl-opt';
        b.innerHTML = '<span class="idx">' + (i + 1) + '</span>' +
          '<span class="vl-opt-main">' + esc(o.label) + '</span>' +
          (o.note ? '<small class="vl-opt-note">' + esc(o.note) + '</small>' : '');
        b.addEventListener('click', e => { e.stopPropagation(); sfx('click'); choose(o); });
        box.appendChild(b);
      });
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
      $('vlHint').classList.remove('hidden');
      $('vlHint').textContent = last ? '▾ 点击 / 空格 结束' : '▾ 点击 / 空格 继续';
    }
  }
  function choose(o) {
    const ro = ui.readonly, run = o.run, nxt = o.next ? o.next() : null;
    if (nxt) {
      play(nxt, { readonly: ro });
      if (!ro && run) { try { run(); } catch (e) { } }
    } else {
      finishScene();
      if (!ro && run) { try { run(); } catch (e) { } }
    }
  }
  function finishScene() {
    if (!ui.open) return;
    const cfg = ui.cfg, cb = ui.onEnd, ro = ui.readonly;
    if (!ro && cfg && cfg.id) {
      mark(cfg.id);
      const f = F(); if (f.cue === cfg.id) f.cue = ''; f.autoResume = false;
      St.save();
    }
    close();
    if (!ro && cb) { try { cb(); } catch (e) { } }
    updateMind();
  }
  function putAside() {
    if (!ui.open) return;
    const cfg = ui.cfg;
    if (!ui.readonly && cfg && cfg.id) {
      const f = F(); f.cue = cfg.id; f.autoResume = false; St.save();
    }
    close();
    toast('📖 已放进剧情回想 · 点门口「继续剧情」接着看');
  }
  function advance() {
    if (!ui.open) return;
    if (!$('vlIntertitle').classList.contains('hidden')) { skipInter(); return; }
    if (ui.beatActive) return;
    if (ui.typing) {
      clearTimeout(ui.timer); ui.chars = ui.full.length; ui.typing = false; finishType(); return;
    }
    if (ui.idx < ui.lines.length - 1) { showLine(ui.idx + 1); return; }
    if (ui.options && ui.options.length) return;
    if (ui.cfg.beat && !ui.beatShown) {
      ui.beatShown = true;
      showBeat(ui.cfg.beat, ui.cfg.after);
      return;
    }
    finishScene();
  }

  /* ---------------- 三段特殊演出 ---------------- */
  function showBeat(kind, after) {
    const sp = $('vlSpecial');
    sp.classList.remove('hidden');
    ui.beatActive = true; ui.beatTimers = [];
    const T = (fn, ms) => { const id = setTimeout(fn, ms); ui.beatTimers.push(id); return id; };
    const done = () => {
      if (!ui.beatActive) return;
      const ro = ui.readonly;
      stopBeat();
      if (after) play(after(), { readonly: ro });
    };
    ui.beatFinish = done;
    const doneBtn = '<div class="vl-sp-foot"><button class="vl-btn" id="vlBeatSkip">跳过</button>' +
      '<button class="vl-btn main" id="vlBeatNext">继续 ▸</button></div>';
    const bind = () => {
      const a = $('vlBeatSkip'), b = $('vlBeatNext');
      if (a) a.addEventListener('click', e => { e.stopPropagation(); done(); });
      if (b) b.addEventListener('click', e => { e.stopPropagation(); done(); });
    };

    if (kind === 'song') {
      const L = ['噔噔噔，噔噔噔噔', '噔噔噔噔，噔噔噔噔',
        '我是一只小仓鼠，钻在木屑堆里住', '白天睡觉晚上跑，滚轮转呀转不停步', '……'];
      sp.innerHTML =
        '<div class="vl-sp-head"><span>▶ 整曲播完 ·《我是一只小仓鼠》</span><small>Virtualland 的那台老式唱片机</small></div>' +
        '<div class="vl-song"><div class="vl-disc"></div><div class="vl-lyrics" id="vlLyrics">' +
        L.map((q, i) => '<div data-i="' + i + '">' + esc(q) + '</div>').join('') + '</div></div>' +
        '<div class="vl-prog"><i id="vlProg"></i></div>' +
        '<div class="vl-song-note" id="vlSongNote">♪ 唱片机在转 · 整曲播完才继续（放上音源会同步整曲播放）</div>' +
        '<div class="vl-sp-foot"><button class="vl-btn" id="vlBeatSkip">跳过</button>' +
        '<button class="vl-btn main" id="vlBeatNext">整曲播完 ▸</button></div>';
      bind();
      let audioOk = false, li = 0;
      try {
        const M = PC.Music;
        /* 通关前剧情演出只走剧本自带的音源，不碰曲库槽位：
           那首「可随时点播的单曲」要到结局才存在。通关后回想重听，
           才允许用玩家在曲库里填过的链接。 */
        const unlocked = !!(PC.VL && PC.VL.hasReward && PC.VL.hasReward());
        const src = (unlocked && M && M.srcFor && M.srcFor(PC.VL.MUSIC.key)) || PC.VL.MUSIC.hamster;
        const a = new Audio(src);
        a.loop = false; a.preload = 'auto';
        a.volume = M && typeof M.volume === 'number' ? M.volume : .55;
        a.addEventListener('canplaythrough', () => {
          audioOk = true;
          pauseBgm();
          const pr = a.play(); if (pr && pr.catch) pr.catch(() => { });
          const note = $('vlSongNote');
          if (note) note.textContent = '♪ 正在同步播放整曲　·　播完后继续';
        }, { once: true });
        a.addEventListener('ended', () => { if (ui.beatActive) done(); }, { once: true });
        a.addEventListener('error', () => { audioOk = false; }, { once: true });
        ui.audio = a;
      } catch (e) { }
      const step = () => {
        if (!ui.beatActive) return;
        const box = $('vlLyrics');
        if (box) Array.prototype.forEach.call(box.children, (el, i) => el.classList.toggle('on', i <= li));
        const pr = $('vlProg'); if (pr) pr.style.width = Math.round((li + 1) / L.length * 100) + '%';
        li++;
        if (li < L.length) T(step, 2200);
        else T(() => { if (ui.beatActive && !audioOk) done(); }, 1900);
      };
      T(step, 420);
      T(() => { if (!audioOk) { const n = $('vlSongNote'); if (n) n.textContent = '（音源未配置 · 按剧本静默把这一曲走完；放上 mp3 后会同步整曲播放）'; } }, 2600);
      T(() => { if (ui.beatActive) done(); }, 90000);   // 真 mp3 很长时的兜底

    } else if (kind === 'search') {
      sp.innerHTML =
        '<div class="vl-sp-head"><span>📱 ' +
        esc(PC.Identity ? PC.Identity.label('主角') : '主角') +
        '掏出手机，上网搜这首歌</span><small>搜索结果页缓缓加载</small></div>' +
        '<div class="vl-browser"><div class="vl-browser-bar"><span><i></i>極刻搜索</span><span>17°C · 迂龙路</span></div>' +
        '<div class="vl-browser-body">' +
        '<div class="vl-search-q">🔍 我是一只小仓鼠</div>' +
        '<div id="vlLoading" class="vl-result"><small>正在加载…</small></div>' +
        '<div id="vlResult" class="hidden">' +
        '<div class="vl-result"><b>《我是一只小仓鼠》</b><span class="vl-vip">VIP</span><br>' +
        '<small>作词：大飞鱼　｜　编曲：豆沙包　｜　演唱：豆沙包</small><br>' +
        '<small>发行方：Virtualland Records</small></div>' +
        '<div class="vl-result"><b>歌手主页：[豆沙包先生]</b><br>' +
        '<small>虚拟歌手 · 已发布 217 首单曲</small></div>' +
        '<div id="vlPageExtra" class="vl-page-extra hidden">' +
        '虚拟形象由 AI 生成、声库由 AI 训练。<br>新歌完整试听需开通 Virtualland VIP。</div>' +
        '</div></div>' +
        '<div class="vl-browser-foot"><button class="vl-btn" id="vlOpenPage">点进歌手主页</button></div></div>' +
        doneBtn;
      bind();
      T(() => {
        const l = $('vlLoading'), r = $('vlResult');
        if (l) l.classList.add('hidden');
        if (r) r.classList.remove('hidden');
      }, 700);
      const op = $('vlOpenPage');
      if (op) op.addEventListener('click', e => {
        e.stopPropagation(); sfx('click');
        const x = $('vlPageExtra'); if (x) x.classList.remove('hidden');
        e.currentTarget.textContent = '已看过主页 ✓'; e.currentTarget.disabled = true;
      });

    } else if (kind === 'demo') {
      const L = ['（沙沙的底噪，一个年轻、微哑、会跑调的声音）', '「……我是一只小仓鼠，钻在木屑堆里住……」'];
      sp.innerHTML =
        '<div class="vl-sp-head"><span>▶ 二十年前的 Demo</span><small>林老板 · 对着空无一人的店</small></div>' +
        '<div class="vl-tape"><div class="vl-tape-label">DEMO TAPE · 非卖品 · 199?</div>' +
        L.map((q, i) => '<div class="vl-tape-line" data-i="' + i + '">' + esc(q) + '</div>').join('') +
        '</div><div class="vl-song-note">沙沙的底噪、微哑、会跑调。这一版没有 VIP，也没有 AI。</div>' +
        '<div class="vl-sp-foot"><button class="vl-btn" id="vlBeatSkip">跳过</button>' +
        '<button class="vl-btn main" id="vlBeatNext">继续 ▸</button></div>';
      bind();
      let i = 0;
      const step = () => {
        if (!ui.beatActive) return;
        Array.prototype.forEach.call(document.querySelectorAll('#vlSpecial .vl-tape-line'),
          (el, k) => el.classList.toggle('on', k <= i));
        i++;
        if (i < L.length) T(step, 2400);
        else T(() => { if (ui.beatActive) done(); }, 2000);
      };
      T(step, 420);
    }
  }

  /* ================================================================
     剧本（按用户原文分段）
     ================================================================ */
  const SC = {};

  /* ---- 第一幕 · 排队的人 ---- */
  SC.intro = function () {
    return {
      id: 'intro', chapter: '第一幕 · 排队的人', place: D() + ' · 迂龙路 · 午后，阳光很好，人很多',
      lines: [
        { who: 'narr', text: '（一堆喧闹的人声）\n顺着声音望去，人群围着一家新开的店，门口排着长长的队。' },
        { who: 'narr', text: '招牌上写着 VIRTUALLAND。砖墙还是原来那面砖墙，只是被刷成了深紫色。' },
        { who: 'me', text: '（什么东西这么吵）' }
      ],
      options: [
        { label: '走过去看看。', note: '凑热闹 · ' +
          (PC.Identity ? PC.Identity.label('主角') : '主角') + '会挤到队尾',
          run: () => { F().choices.approach = 'A'; St.save(); }, next: () => SC.introAfter('A') },
        { label: '算了，站远点看。', note: '社恐发作 · 无论选哪个，剧情都会推进',
          run: () => { F().choices.approach = 'B'; St.save(); }, next: () => SC.introAfter('B') }
      ]
    };
  };
  SC.introAfter = function (ch) {
    const first = ch === 'B'
      ? { who: 'me', text: '（退到路牌边上）……站这儿也能看清，反正我不排。' }
      : { who: 'me', text: '（挤到队尾，探头往里看）……这家店什么时候开的？' };
    return {
      id: 'intro_after', chapter: '第一幕 · 排队的人', place: D() + ' · Virtualland 门口',
      lines: [
        first,
        { who: 'fan1', text: '马上就能买到专辑了好期待啊。' },
        { who: 'fan2', text: '啊啊啊好激动，马上能听到偶像的新歌了！' },
        { who: 'fan3', text: '听说这次连实体碟都出了，收藏党狂喜。' },
        { who: 'fan1', text: '对啊，虚拟歌手出实体专辑，还挺新鲜。' },
        { who: 'uncle', expr: 'think', text: '小姑娘，你们在排什么队啊？这是什么店啊，是家新店吗？' },
        { who: 'fan1', text: '对啊大爷，这是新开的 Virtualland，虚拟歌手音乐店。' },
        { who: 'fan2', text: '我们在等豆沙包先生的新专辑呢！' },
        { who: 'uncle', expr: 'surprise', text: '？什么？你们现在还买实体专辑？还是……虚拟歌手的？' },
        { who: 'fan3', text: '大爷，这你可就落后了。我们排着队，就为买豆沙包先生的新歌——《我是一只小仓鼠》。' },
        { who: 'uncle', text: '这又是什么奇怪的歌名？？' },
        { who: 'narr', text: '（大爷摇摇头，走了。）' },
        { who: 'me', expr: 'think', text: '豆沙包？小仓鼠？现在的歌手取名字都这么随意了吗？' },
        { who: 'narr', text: '队伍往前挪了一格。开售铃挂在门边，还没响。\n进去看看吧。' }
      ],
      onEnd: () => {
        setStep(1);
        toast('🎧 进 Virtualland 店里 · 开售铃马上响');
      }
    };
  };

  /* ---- 第二幕 · 老式唱片机 / 整曲 / 搜歌 ---- */
  SC.store = function () {
    return {
      id: 'store', chapter: '第二幕 · 老式唱片机', place: D() + ' · Virtualland 店内',
      lines: [
        { who: 'narr', text: '开售的铃声响了。队伍向前移动。有人刚拿到专辑，就迫不及待地在旁边的唱片机上放了起来。' },
        { who: 'me', text: '说起来，现在谁还用唱片机啊。\n可这家店，偏偏就摆了一台。' }
      ],
      beat: 'song', after: () => SC.storeAfterSong()
    };
  };
  SC.storeAfterSong = function () {
    return {
      id: 'store_song', chapter: '第二幕 · 老式唱片机', place: D() + ' · Virtualland 店内 · 整曲播完',
      lines: [
        { who: 'me', text: '……奇怪。\n明明歌词幼稚得要命，旋律简单得过分。\n可它听完，竟有一点点洗脑。\n脑子里那句「我是一只小仓鼠」怎么甩都甩不掉。' },
        { who: 'me', expr: 'sweat', text: '根本就没有这样的歌。\n或者说——你只是怕了。' },
        { who: 'narr', text: '主角掏出手机，上网搜这首歌。' }
      ],
      beat: 'search', after: () => SC.searchResult()
    };
  };
  SC.searchResult = function () {
    return {
      id: 'store_search', chapter: '第二幕 · 搜一首歌', place: D() + ' · 手机 · 搜索结果页',
      lines: [
        { who: 'me', expr: 'think', text: '大飞鱼？豆沙包？\n这应该不是真人名吧。\n也不像是艺名。还要 VIP……' },
        { who: 'narr', text: '（点进歌手主页，看到「虚拟形象由 AI 生成、声库由 AI 训练」）' },
        { who: 'me', text: '哦。\n是虚拟歌手啊。\n现在的虚拟歌手，这么厉害了吗？' }
      ],
      options: [
        { label: '关掉手机，告诉自己「不过是程序」。', note: '什么都没变，只是把屏幕按灭了',
          run: () => { F().choices.search = 'A'; St.save(); }, next: () => SC.afterSearch('A') },
        { label: '把那句副歌又哼了一遍。', note: '心态 -5 · 解锁隐藏思绪「我是不是也喜欢它了」',
          run: () => {
            const f = F();
            f.choices.search = 'B'; f.mind -= 5; f.likedIt = true;
            St.change('mood', -5); St.save();
            toast('心态 -5 · 解锁隐藏思绪「我是不是也喜欢它了」');
            sfx('bag');
          }, next: () => SC.afterSearch('B') }
      ]
    };
  };
  SC.afterSearch = function (ch) {
    const a = ch === 'B'
      ? [
        { who: 'me', expr: 'sweat', text: '「我是一只小仓鼠，钻在木屑堆里住……」\n（哼完自己愣了一下。）' },
        { who: 'narr', text: '脑子里那句副歌，比刚才更结实了一点。' }
      ] : [
        { who: 'me', text: '不过是程序。\n（屏幕按灭，玻璃上映出自己的脸。）' },
        { who: 'narr', text: '可那句副歌，还是没走。' }
      ];
    return {
      id: 'store_after', chapter: '第二幕 · 搜一首歌', place: D() + ' · Virtualland 店内',
      lines: a.concat([
        { who: 'narr', text: '柜台后面，林老板端着一杯茶看了你一眼。\n高中生小满抱着一摞豆沙包周边从门口挤进来。' }
      ]),
      onEnd: () => {
        setStep(2);
        toast('💬 找林老板聊聊 / 和小满说话（店里两个聊天点）');
      }
    };
  };

  /* ---- 第三幕 · 林老板 ---- */
  SC.boss = function () {
    return {
      id: 'boss', chapter: '第三幕 · 唱了二十年的人', place: D() + ' · Virtualland 木质柜台',
      lines: [
        { who: 'lin', expr: 'smile', text: '小伙子，第一次听豆沙包的歌？' },
        { who: 'me', text: '……老板你怎么知道。' },
        { who: 'lin', text: '每个第一次听的人，都是这个表情。像是被偷了点什么，又说不出丢了什么。' },
        { who: 'me', text: '老板你以前也做音乐？' },
        { who: 'lin', text: '（笑）很久以前了。那时候，唱一首歌要练三个月，录音棚一小时就要八百块，唱错一个音就要整段重来。' },
        { who: 'me', text: '现在呢？' },
        { who: 'lin', text: '现在啊——豆沙包先生一晚上能出三张专辑，从不出错，从不变声，从不喊累。' },
        { who: 'me', text: '那不是挺好？' },
        { who: 'lin', expr: 'think', text: '是挺好。（停顿）好得让我这个唱了二十年的人，有点不知道自己还能干嘛。' },
        { who: 'narr', text: '林老板把茶杯转了半圈，没再说话。' },
        { who: 'me', expr: 'think', text: '原来这家店，是一个「过气人类歌手」开的。\n卖的却是取代了他的东西。\n他为什么要这么做？' }
      ],
      onEnd: () => {
        setStep(3);
        toast('💬 小满还抱着一摞周边站在货架旁边');
      }
    };
  };

  /* ---- 第四幕 · 小满 ---- */
  SC.man = function () {
    return {
      id: 'man', chapter: '第四幕 · 陪伴这件事是真的', place: D() + ' · Virtualland 海报墙',
      lines: [
        { who: 'narr', text: '店里常客高中生小满，抱着一摞豆沙包周边进来。' },
        { who: 'man', text: '老板！豆沙包先生的海报能不能帮我留一张？' },
        { who: 'lin', expr: 'smile', text: '（笑）又来了。你上个月不是还说要攒钱买吉他，学自己写歌吗？' },
        { who: 'man', text: '吉他我还在学呀！但是豆沙包先生的歌真的很好听嘛，而且……他从来不会让人失望。' },
        { who: 'me', text: '（忍不住）「从来不会让人失望」，这是优点吗？' },
        { who: 'man', text: '当然是优点！人类偶像会塌房、会跑调、会状态不好，可豆沙包先生不会。他永远是那个最元气、最完美的样子。' },
        { who: 'me', text: '可他……也不是「活的」啊。' },
        { who: 'man', expr: 'think', text: '（愣了一下，认真地说）那又怎样？我难过的时候，是他的歌陪着我。陪伴这件事，是真的。管他是人是代码呢。' },
        { who: 'narr', text: '小满把海报抱紧了一点，跑去柜台付钱。' },
        { who: 'me', expr: 'think', text: '小满说得好像也没错。\n被一首歌打动的时候，谁会先去查「演唱者是不是人类」？\n可我为什么，还是觉得哪里不对劲？' }
      ],
      onEnd: () => {
        setStep(4);
        toast('🎤 地下小吃街街尾新开了一家 Livehouse，去听场现场');
      }
    };
  };

  /* ---- 第五幕 · 阿弦的地下 Livehouse ---- */
  SC.axian = function () {
    return {
      id: 'axian', chapter: '第五幕 · 那个破音', place: D() + ' · 阿弦的地下 Livehouse',
      intertitle: ['…… 散场后', '昏暗、闷热、满身汗味，音响有点破'],
      lines: [
        { who: 'narr', text: '林老板带主角去阿弦的地下 Livehouse。昏暗、闷热、满身汗味，音响有点破，阿弦唱得声嘶力竭，中间破了一个音。' },
        { who: 'axian', expr: 'sweat', text: '（擦汗，对林老板）老林，你那家店，还招人吗？' },
        { who: 'lin', text: '你又开始说胡话了。' },
        { who: 'axian', text: '不是胡话。现在谁还来听我这种破锣嗓子？观众都去听豆沙包这些虚拟歌手了，音准满分，还不用买票。' },
        { who: 'me', text: '可现场……现场有它不一样的地方吧？' },
        { who: 'axian', text: '（看你一眼）小伙子，你今天在 Virtualland 待过吧。' },
        { who: 'me', expr: 'sweat', text: '……你怎么知道。' },
        { who: 'axian', expr: 'smile', text: '因为你身上那股「被洗脑又不敢承认」的味儿，我太熟了。' },
        { who: 'narr', text: '（三个人都笑了。）' },
        { who: 'axian', text: '虚拟的歌是好。我不否认。可你知道现场最珍贵的是什么吗？是那个破音。是他唱错之后，自己也笑场，台下也笑，然后一起把这一句唱过去。' },
        { who: 'axian', text: '完美不需要被原谅，所以也不会被记住。会心动的，永远是不完美里的那点真。' },
        { who: 'me', expr: 'think', text: '那天的破音，我到现在都记得。\n倒是豆沙包先生那一百多首完美单曲，我一句歌词都想不起来。\n可如果我根本没听过现场……\n我会不会，就觉得豆沙包已经是全部了？' }
      ],
      onEnd: () => {
        setStep(5);
        toast('🌙 打烊以后再回 Virtualland 找林老板');
      }
    };
  };

  /* ---- 第六幕 · 打烊后的 Demo ---- */
  SC.closing = function () {
    return {
      id: 'closing', chapter: '第六幕 · 那天夜里', place: D() + ' · Virtualland 打烊后',
      lines: [
        { who: 'narr', text: 'Virtualland 打烊后的店内。林老板把老唱片机擦了又擦。' },
        { who: 'me', text: '老板，你为什么卖它们？' },
        { who: 'lin', text: '因为我不想假装它们不存在。它们来了，很优秀，我不装看不见。' },
        { who: 'me', text: '那你为什么不……也变一个「虚拟的你」？' },
        { who: 'lin', expr: 'smile', text: '（笑）变一个不会老、不会破音、永远微笑的我？' },
        { who: 'me', text: '嗯。' },
        { who: 'lin', text: '那样的话，台上那个「我」，就不会有脾气、不会有低谷、不会在某天突然不想唱了。' },
        { who: 'lin', text: '可我啊，恰恰是那个「某天突然不想唱了、又咬牙爬起来唱完」的人，才是我。' },
        { who: 'lin', expr: 'think', text: '把最真实的自己删掉，换一个完美的壳——那不叫被取代，那叫自杀。' },
        { who: 'narr', text: '（那天夜里，林老板对着空无一人的店，把老唱片机放上自己二十年前的 Demo，轻轻按下了播放。）' }
      ],
      beat: 'demo', after: () => SC.closingAfter()
    };
  };
  SC.closingAfter = function () {
    return {
      id: 'closing_demo', chapter: '第六幕 · 那天夜里', place: D() + ' · 二十年前的 Demo',
      lines: [
        { who: 'me', expr: 'surprise', text: '原来豆沙包先生的那首《小仓鼠》，是这一首的翻唱。\n只是翻得，太完美了。\n完美到我第一次听，以为它是原创。' },
        { who: 'me', expr: 'think', text: '虚拟实体实非虚。\n歌声是虚拟的，可打动你的那一下，是实的。\n那——被取代的，到底是谁？' },
        { who: 'narr', text: '卷帘门拉下来一半。林老板没关那台唱片机。' }
      ],
      onEnd: () => {
        const f = F(); f.demoHeard = true; St.save();
        setStep(6);
        toast('🌅 清晨再回一趟迂龙路');
      }
    };
  };

  /* ---- 终章 · 清晨 ---- */
  SC.ending = function () {
    return {
      id: 'ending', chapter: '终章 · 清晨的迂龙路', place: D() + ' · 清晨',
      intertitle: ['…… 第二天清晨', 'Virtualland 照常开门'],
      lines: [
        { who: 'narr', text: '清晨的迂龙路。Virtualland 照常开门，豆沙包先生的新专辑照常热卖。\n主角站在门口，看着排队的粉丝，也看着店里的林老板。' },
        { who: 'me', expr: 'think', text: '豆沙包先生不会消失，他只会越来越多、越来越好。\n人类歌手也不会消失，他只会越来越……值得被珍惜。\n当「完美」变得唾手可得，「真实」反倒成了稀缺品。\n也许未来，那些会破音、会疲惫、会老去的歌声，会被叫做「复古」。\n就像现在，我们把黑胶叫做「情怀」。' },
        { who: 'narr', text: '结局｜获得奖励：我是一只小仓鼠 单曲，可在手机内随时播放' }
      ],
      options: [
        { label: '打开手机曲库听一听', note: '通关这一刻才解锁 · 手机「音乐」App「剧情」分组',
          run: () => { PC.VL.playHamster(); if (PC.Phone) PC.Phone.open('music'); } },
        { label: '先收着，回头再听', note: '一样收进曲库，想听的时候再点',
          run: () => toast('🎧 已收进背包 · 手机「音乐」里随时能放') }
      ],
      onEnd: () => {
        const f = F(); f.done = true; St.save();
        setStep(7);
        try { PC.VL.grantReward(); } catch (e) { }
        sfx('ach');
        toast('🎧 获得奖励：我是一只小仓鼠 单曲 · 可在手机内随时播放');
      }
    };
  };

  /* 续播点：cue id → 场景 */
  const BY_ID = {
    intro: () => SC.intro(),
    intro_after: () => SC.introAfter(F().choices.approach || 'A'),
    store: () => SC.store(),
    store_song: () => SC.storeAfterSong(),
    store_search: () => SC.searchResult(),
    store_after: () => SC.afterSearch(F().choices.search || 'A'),
    boss: () => SC.boss(),
    man: () => SC.man(),
    axian: () => SC.axian(),
    closing: () => SC.closing(),
    closing_demo: () => SC.closingAfter(),
    ending: () => SC.ending()
  };
  const CHAPTERS = [
    { n: 1, id: 'intro', t: '第一幕 · 排队的人', sub: '凑热闹 / 社恐 · 大爷问话' },
    { n: 2, id: 'store', t: '第二幕 · 老式唱片机', sub: '整曲播完 · 搜歌 · 心态 -5' },
    { n: 3, id: 'boss', t: '第三幕 · 林老板', sub: '唱了二十年的人' },
    { n: 4, id: 'man', t: '第四幕 · 小满', sub: '陪伴这件事，是真的' },
    { n: 5, id: 'axian', t: '第五幕 · 那个破音', sub: '会心动的，是不完美里的那点真' },
    { n: 6, id: 'closing', t: '第六幕 · 打烊后的 Demo', sub: '虚拟实体实非虚' },
    { n: 7, id: 'ending', t: '终章 · 清晨', sub: '结局 · 单曲奖励' }
  ];

  /* ---------------- 剧情回想 ---------------- */
  function closeRecap() { $('vlRecap').classList.add('hidden'); }
  function openRecap() {
    const f = F(), box = $('vlRecapBody');
    let h = '<div class="vl-recap-stat">进度 <b>' + f.step + ' / 7</b>　·　心态 <b>' + f.mind +
      '</b> / 70　·　看过 ' + f.seen.length + ' 段</div>';
    if (f.likedIt) h += '<div class="vl-thought">🔓 隐藏思绪：「我是不是也喜欢它了」<br><small>搜歌那一步选了「把副歌又哼了一遍」</small></div>';
    else h += '<div class="vl-thought locked">🔒 隐藏思绪：还没解锁（搜歌那一步选 B）</div>';
    const g = guide();
    if (f.cue) h += '<div class="vl-thought">📖 有段剧情搁着：<button class="vl-btn" id="vlResume">继续剧情</button></div>';
    if (!f.done) h += '<div class="vl-guide-card">' +
      '<div class="vl-guide-t">🧭 下一步去哪 · ' + esc(g.title) + '</div>' +
      '<div class="vl-guide-w">📍 ' + esc(g.where) + '</div>' +
      '<div class="vl-guide-h">' + esc(g.how) + '</div>' +
      '<div class="vl-guide-btns"><button class="vl-btn main" id="vlRecapGo">带我去 →</button>' +
      '<span>看场景里紫色 📖 标点</span></div></div>';
    h += '<div class="vl-recap-group">章节 · 点任意一段重读</div>';
    CHAPTERS.forEach(ch => {
      const ok = f.step >= ch.n;
      h += '<button class="vl-recap-item' + (ok ? '' : ' lock') + (f.cue === ch.id ? ' cue' : '') +
        '" data-ch="' + ch.id + '"' + (ok ? '' : ' disabled') + '>' +
        (ok ? '▸ ' : '🔒 ') + esc(ch.t) + '<small>' + esc(ok ? ch.sub : '还没看到这一段') + '</small></button>';
    });
    /* 通关前连「结局奖励」这一栏都不渲染：歌名、播放按钮一概不提前出现 */
    const unlocked = !!(PC.VL && PC.VL.hasReward && PC.VL.hasReward());
    if (unlocked) {
      h += '<div class="vl-recap-group">结局奖励</div>' +
        '<button class="vl-recap-item" id="vlPlaySong">♪ 播放《我是一只小仓鼠》' +
        '<small>手机曲库「剧情」分组里也能随时点播</small></button>';
    }
    box.innerHTML = h;
    $('vlRecap').classList.remove('hidden');
    const rs = $('vlResume');
    if (rs) rs.addEventListener('click', e => { e.stopPropagation(); closeRecap(); resume(); });
    const gg = $('vlRecapGo');
    if (gg) gg.addEventListener('click', e => { e.stopPropagation(); navigate(); });
    const ps = $('vlPlaySong');
    if (ps) ps.addEventListener('click', e => {
      e.stopPropagation(); closeRecap();
      try { PC.VL.playHamster(); } catch (err) { }
      if (PC.Phone) PC.Phone.open('music');
    });
    box.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.disabled) return;
      closeRecap();
      const fn = BY_ID[b.dataset.ch];
      if (fn) { play(fn(), { readonly: true }); toast('（剧情回想 · 只重读，不改动进度）'); }
    }));
  }
  function resume() {
    if (ui.open) return;
    const f = F(), id = f.cue;
    if (!id) { toast('没有搁下的剧情'); openRecap(); return; }
    const fn = BY_ID[id];
    if (!fn) { f.cue = ''; f.autoResume = false; St.save(); toast('这段续播点已失效，从回想里挑一段吧'); openRecap(); return; }
    f.cue = ''; f.autoResume = false; St.save();
    play(fn(), {});
  }

  /* ---------------- v3.18.3 · 退出重开后的自动续播 ---------------- */
  const CUE_SCENE = {
    intro: 'yulong', intro_after: 'yulong',
    store: 'shop:y_virtualland', store_song: 'shop:y_virtualland',
    store_search: 'shop:y_virtualland', store_after: 'shop:y_virtualland',
    boss: 'shop:y_virtualland', man: 'shop:y_virtualland',
    closing: 'shop:y_virtualland', closing_demo: 'shop:y_virtualland',
    axian: 'livehouse', ending: 'yulong'
  };
  /* v3.18.11：每一步都有可执行的「去哪 / 在哪 / 怎么点」，不再只给一句话 */
  const STEP_GUIDE = {
    0: { title: '第一幕 · 排队的人', where: '迂龙路 · 北排 x42~51 紫色门面 VIRTUALLAND 唱片店',
      how: '走到店门口排队人群旁自动开场；也可按 A 点紫色 📖「继续剧情」标点',
      scene: 'yulong', point: 'vlCue', door: 'door_y_virtualland' },
    1: { title: '第二幕 · 老式唱片机', where: '迂龙路 x42~51 · 店门在 x46 y15（紫色 📖 路牌上方）',
      how: '在店门口按 A 进 Virtualland，进店后第二幕自动接着播',
      scene: 'yulong', point: 'door_y_virtualland' },
    2: { title: '第三幕 · 林老板', where: 'Virtualland 店内 · 木质柜台旁 x20 y10',
      how: '进店看紫色 📖 标点「💬 和林老板聊聊」，走近按 A',
      scene: 'shop:y_virtualland', point: 'vlBoss' },
    3: { title: '第四幕 · 小满', where: 'Virtualland 店内 · CD 墙前 x12 y9',
      how: '进店看紫色 📖 标点「💬 和小满说话」，走近按 A',
      scene: 'shop:y_virtualland', point: 'vlMan' },
    4: { title: '第五幕 · 那个破音', where: '迂龙地下街街尾 · Livehouse 舞台 x18 y12',
      how: '从地下通道下去到街尾，进 Livehouse 看 📖「和阿弦聊聊」标点，走近按 A',
      scene: 'livehouse', point: 'vlAxian' },
    5: { title: '第六幕 · 打烊后的 Demo', where: 'Virtualland 店内 · 柜台后 x24 y15',
      how: '回唱片店看 🌙 📖「打烊以后」标点，走近按 A（可选等店打烊）',
      scene: 'shop:y_virtualland', point: 'vlClosing' },
    6: { title: '终章 · 清晨', where: '迂龙路 · 唱片店门口 x51 y21 一带',
      how: '清晨回迂龙路，剧情自动开场；也可点 📖「继续剧情 / 回想」',
      scene: 'yulong', point: 'vlCue' },
    7: null
  };
  const STEP_HINT = {
    0: '📖《虚拟实体实非虚》第一幕 · 去迂龙路 x42~51 的 VIRTUALLAND 紫色门面',
    1: '📖 第二幕 · 到迂龙路 x46 y15 的店门按 A 进 Virtualland 店里',
    2: '📖 第三幕 · 进 Virtualland，看紫色 📖 标点找林老板（x20 y10）',
    3: '📖 第四幕 · 进 Virtualland，看紫色 📖 标点找小满（x12 y9）',
    4: '📖 第五幕 · 去地下街街尾的 Livehouse，看 📖 标点找阿弦（x18 y12）',
    5: '📖 第六幕 · 打烊后回 Virtualland，看 🌙 📖 标点再找林老板（x24 y15）',
    6: '📖 终章 · 清晨回迂龙路唱片店门口（x51 y21 一带）',
    7: ''
  };
  /* 当前该去哪：cue 优先（接着看没播完的那段），否则按 step */
  const CUE_POINT = {
    intro: 'vlCue', intro_after: 'vlCue', store: 'door_y_virtualland',
    store_song: 'vlCueV', store_search: 'vlCueV', store_after: 'vlCueV',
    boss: 'vlBoss', man: 'vlMan', closing: 'vlClosing', closing_demo: 'vlCueV',
    axian: 'vlAxian', ending: 'vlCue'
  };
  function guide() {
    const f = F();
    if (f.done) return { done: true, title: '已通关', where: '', how: '', scene: '', point: '', step: 7 };
    if (f.cue) {
      const g = STEP_GUIDE[Math.min(6, f.step)] || STEP_GUIDE[0];
      return { done: false, cue: f.cue, step: f.step,
        title: '接着看 ·《' + TITLE + '》', where: g.where,
        how: '按 A 点紫色 📖「继续剧情」标点，或打开剧情回想点「继续剧情」',
        scene: CUE_SCENE[f.cue] || g.scene, point: CUE_POINT[f.cue] || g.point };
    }
    const g = STEP_GUIDE[Math.min(6, f.step)] || STEP_GUIDE[0];
    return { done: false, cue: '', step: f.step, title: g.title, where: g.where,
      how: g.how, scene: g.scene, point: g.point, door: g.door };
  }
  /* 当前点是不是「该去的那一个」：world.render 每帧问一次，缓存场景也能实时高亮 */
  function isHot(id) {
    if (!id) return false;
    const g = guide();
    return g.point === id || g.door === id;
  }
  /* 「带我去」：切到目标场景并站到标点旁边 */
  function navigate() {
    const g = guide();
    if (g.done || !g.scene) { toast('剧情已通关，随时可以在回想里重读'); return; }
    closeRecap();
    try { PC.UI.closeDialog(); } catch (e) { }
    try {
      if (PC.Main && PC.Main.scene && PC.Main.scene.id !== g.scene) {
        if (g.scene === 'yulong' && PC.Main.goDistrict) PC.Main.goDistrict('yulong');
        else PC.Main.setScene(g.scene);
      }
      const q = PC.Main && PC.Main.scene &&
        PC.Main.scene.points.find(z => z.id === g.point);
      if (q && PC.Main.player) { PC.Main.player.x = q.x; PC.Main.player.y = q.y + 12; }
    } catch (e) { }
    toast('📖 已带到：' + (g.where || g.scene) + ' · 看紫色 📖 标点按 A');
  }
  let restored = false, suppress = false, autoResuming = false;

  /* 重开后自动把没播完的那段接上（restore 与 onEnterScene 共用，带锁防重复） */
  function autoResumeCue() {
    const f = F();
    if (ui.open || autoResuming || !f.cue || !f.autoResume || !BY_ID[f.cue]) return;
    autoResuming = true;
    setTimeout(() => {
      autoResuming = false;
      if (ui.open) return;
      const g = F();
      if (!g.cue || !g.autoResume || !BY_ID[g.cue]) return;
      toast('📖 上次看到一半，接着来');
      resume();
    }, 300);
  }

  /* 开场走完、性别选完、没有别的面板时，由 main.js 调用一次；
     init() 里另有兜底轮询，覆盖手动跳过开场的场景。 */
  function restore() {
    if (restored || !PC.Main || !PC.Main.scene) return;
    const intro = PC.Main.intro;
    if (!intro || intro.phase !== 'play') return;
    if (PC.Avatar && PC.Avatar.needChoose && PC.Avatar.needChoose()) return;
    if (PC.UI && PC.UI.isOpen && PC.UI.isOpen()) return;
    restored = true;
    const f = F();
    if (f.done) return;
    if (f.cue && f.autoResume) {
      const target = CUE_SCENE[f.cue];
      if (target && PC.Main.scene.id !== target) {
        /* 回到这段剧情该发生的地点，再接着播 */
        suppress = true;
        try { PC.Main.setScene(target); } catch (e) { }
        suppress = false;
      }
      autoResumeCue();
      return;
    }
    if (f.cue) { toast('📖 上次搁下的剧情还在 · 按 A 点「继续剧情」，或打开剧情回想'); return; }
    const hint = STEP_HINT[Math.min(7, f.step)] || '';
    if (hint) toast(hint);
    if (f.step >= 6 && !f.done && PC.Main.scene.id === 'yulong') {
      setTimeout(() => { if (!ui.open) play(SC.ending()); }, 600);
    }
  }

  /* ---------------- 触发 / 场景装饰 / 交互 ---------------- */
  function onEnterScene(id) {
    if (suppress) return;                 // restore 正在切场景，别重复触发
    const f = F();
    if (f.done && id !== 'yulong') return;
    if (ui.open) return;
    if (PC.UI && PC.UI.isOpen && PC.UI.isOpen()) return;
    const later = (fn) => setTimeout(() => {
      if (ui.open || !PC.Main || !PC.Main.scene || PC.Main.scene.id !== id) return;
      if (PC.UI && PC.UI.isOpen && PC.UI.isOpen()) return;
      fn();
    }, 340);
    if (f.cue) {
      /* 游戏退出时没播完 → 自动接着播；玩家主动「稍后再看」→ 只给明确指引 */
      if (f.autoResume) { autoResumeCue(); return; }
      toast('📖 有段剧情还没看完 · 按 A 点「继续剧情」，或打开剧情回想'); return;
    }
    if (id === 'yulong') {
      if (f.step === 0) { later(() => play(SC.intro())); return; }
      if (f.step >= 6 && !f.done) { later(() => play(SC.ending())); return; }
    } else if (id === 'shop:y_virtualland') {
      if (f.step >= 1 && f.step < 2) { later(() => play(SC.store())); return; }
    } else if (id === 'livehouse') {
      if (f.step >= 4 && f.step < 5) { later(() => play(SC.axian())); return; }
      if (f.step < 4) toast('🎤 先去 Virtualland 和林老板、小满聊聊，再回来听现场');
    }
  }

  function add(s, id, act, tx, ty, label, tag) {
    s.points = s.points.filter(q => q.id !== id);
    s.points.push({ id, type: 'vlStory', act, x: tx * 16 + 8, y: ty * 16 + 8,
      label, tag: tag || label.replace(/^[^\s]+\s*/, '').slice(0, 8), taken: false });
  }
  function decorate(id, s) {
    if (!s || !s.points) return;
    const f = F();
    ['vlBoss', 'vlMan', 'vlClosing', 'vlRecap', 'vlCue', 'vlAxian',
     'vlRecapY', 'vlRecapL', 'vlCueV', 'vlCueL'].forEach(k => {
      s.points = s.points.filter(q => q.id !== k);
    });
    /* 点常驻：缓存场景只 decorate 一次，条件显隐会导致后开的点永远不出现。
       进度门槛统一放在 handle() 里判断，没到就给一句提示，不静默。 */
    if (id === 'shop:y_virtualland') {
      add(s, 'vlBoss', 'boss', 20, 10, '💬 和林老板聊聊 · 他以前也做音乐', '林老板');
      add(s, 'vlMan', 'man', 12, 9, '💬 和小满说话 · 她抱着一摞周边', '小满');
      add(s, 'vlClosing', 'closing', 24, 15, '🌙 打烊以后 · 再找林老板聊聊', '打烊后');
      add(s, 'vlRecap', 'recap', 2, 16, '📖 剧情回想 · 虚拟实体实非虚', '剧情回想');
      /* v3.18.3：搁下的剧情在店里也能按 A 接着看，不必绕回街上的点 */
      add(s, 'vlCueV', 'cue', 6, 14, '📖 继续剧情 · 虚拟实体实非虚', '继续剧情');
    } else if (id === 'yulong') {
      add(s, 'vlCue', 'cue', 51, 21, '📖 继续剧情 / 回想 · 虚拟实体实非虚', '继续剧情');
      add(s, 'vlRecapY', 'recap', 54, 21, '📖 剧情回想 · 虚拟实体实非虚', '剧情回想');
    } else if (id === 'livehouse') {
      add(s, 'vlAxian', 'axian', 18, 12, '🎤 散场后 · 和阿弦、林老板聊聊', '阿弦 · 现场');
      add(s, 'vlRecapL', 'recap', 3, 16, '📖 剧情回想 · 虚拟实体实非虚', '剧情回想');
      add(s, 'vlCueL', 'cue', 7, 12, '📖 继续剧情 · 虚拟实体实非虚', '继续剧情');
    }
  }
  function handle(pt) {
    const act = pt && pt.act, f = F();
    if (act === 'recap') { openRecap(); return; }
    if (act === 'cue') { resume(); return; }
    if (act === 'boss') {
      if (f.step < 2) { toast('先把那首《小仓鼠》听完、搜完歌，再来找老板聊'); return; }
      if (seen('boss')) { play(SC.boss(), { readonly: true }); toast('（回想 · 只重读）'); }
      else play(SC.boss());
      return;
    }
    if (act === 'man') {
      if (f.step < 2) { toast('先把那首《小仓鼠》听完、搜完歌，再来找小满聊'); return; }
      if (seen('man')) { play(SC.man(), { readonly: true }); toast('（回想 · 只重读）'); }
      else play(SC.man());
      return;
    }
    if (act === 'axian') {
      if (f.step < 4) { toast('先去 Virtualland 和林老板、小满聊聊，再回来听现场'); return; }
      if (seen('axian') || f.step >= 5) { play(SC.axian(), { readonly: true }); toast('（回想 · 只重读）'); }
      else play(SC.axian());
      return;
    }
    if (act === 'closing') {
      if (f.step < 5) { toast('先去地下街街尾听一场现场，再回来找老板'); return; }
      if (seen('closing')) { play(SC.closing(), { readonly: true }); toast('（回想 · 只重读）'); return; }
      if (!St.isNight()) {
        PC.UI.showDialog({
          title: 'Virtualland · 打烊以后',
          text: '店里还亮着灯，卷帘门没拉下来。\n剧本上写的是「打烊后」，要等一会儿吗？',
          options: [
            { label: '等店打烊（推到 21:30）', onPick: () => {
              St.d().minute = 21 * 60 + 30; St.save(); PC.UI.closeDialog();
              setTimeout(() => play(SC.closing()), 180); return '__keep';
            } },
            { label: '现在就聊', onPick: () => {
              PC.UI.closeDialog(); setTimeout(() => play(SC.closing()), 180); return '__keep';
            } },
            { label: '走开', onPick: () => null }
          ]
        });
        return;
      }
      play(SC.closing());
      return;
    }
  }

  /* ---------------- v3.18.11 · 常驻「下一步去哪」指引条 ---------------- */
  let guideCache = '', guideTick = 0;
  function updateGuide() {
    const bar = $('vlGuide'); if (!bar) return;
    const f = F(), g = guide();
    /* 剧情播放中 / 回想开着 / 通关后都不挂指引条 */
    const hide = f.done || ui.open || !$('vlRecap').classList.contains('hidden') ||
      !!(PC.UI && PC.UI.isOpen && PC.UI.isOpen()) ||
      /* 3.7：逛落华城各家店内时收起「下一步去哪」，别把别条街的指引带进屋里 */
      !!(PC.Main && PC.Main.scene && PC.Main.scene.indoor);
    if (hide) { if (!bar.classList.contains('hidden')) bar.classList.add('hidden'); return; }
    const key = g.title + '|' + g.where + '|' + g.how + '|' + g.point;
    if (key !== guideCache) {
      guideCache = key;
      $('vlGuideTitle').textContent = '📖 ' + TITLE + ' · 下一步：' + g.title;
      $('vlGuideMain').textContent = '📍 ' + g.where;
      $('vlGuideSub').textContent = g.how;
    }
    bar.classList.remove('hidden');
    /* 呼吸小灯 */
    if (++guideTick % 2 === 0) bar.classList.toggle('vlg-pulse');
  }

  /* ---------------- DOM 事件 ---------------- */
  function init() {
    const ov = $('vlOverlay'); if (!ov) return;
    /* 已通关的老存档：进游戏时把奖励槽位补回曲库（幂等，未通关不做任何事） */
    try { if (PC.VL && PC.VL.revealHamster) PC.VL.revealHamster(); } catch (e) { }
    $('vlClose').addEventListener('click', e => { e.stopPropagation(); putAside(); });
    $('vlIntertitle').addEventListener('click', e => { e.stopPropagation(); skipInter(); });
    $('vlRecapClose').addEventListener('click', e => { e.stopPropagation(); closeRecap(); });
    $('vlRecap').addEventListener('click', e => e.stopPropagation());
    const gb = $('vlGuide');
    if (gb) {
      gb.addEventListener('click', e => {
        e.stopPropagation();
        if (e.target.id === 'vlGuideGo') navigate(); else openRecap();
      });
      /* 轻量轮询：进度 / 场景 / 弹窗状态变了就刷新，文本不变不写 DOM */
      (function loop() { updateGuide(); setTimeout(loop, 320); })();
    }
    ov.addEventListener('click', e => {
      if (e.target.closest('button')) return;
      if (!$('vlIntertitle').classList.contains('hidden')) { skipInter(); return; }
      if (ui.beatActive) return;
      advance();
    });
    document.addEventListener('keydown', e => {
      const recapOpen = !$('vlRecap').classList.contains('hidden');
      if (!ui.open && !recapOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (recapOpen) closeRecap(); else putAside();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'a' || e.key === 'A') {
        e.preventDefault(); e.stopPropagation();
        if (ui.open) advance();
      }
    }, true);

    /* v3.18.3：兜底轮询 —— 万一开场被跳过 / main.js 钩子没走到，
       只要进入可玩状态就把没播完的剧情接回来。幂等，restore 自己判条件。 */
    let tries = 0;
    (function poll() {
      if (restored || tries++ > 600) return;
      restore();
      if (!restored) setTimeout(poll, 250);
    })();
  }

  /* v3.18.17 改名广播：唱片店剧情正在播放时，名牌与旁白当场改口 */
  function refreshNameplate() {
    if (!ui.open || !PC.Identity) return;
    const ln = ui.lines[ui.idx]; if (!ln) return;
    if (ln.who === 'me') {
      const np = $('vlNameplate');
      if (np) np.innerHTML = esc(PC.Identity.label(WHO.me.name)) +
        '<small>' + esc(ln.role || WHO.me.role) + '</small>';
    }
    if (ln.who === 'narr' && PC.Identity.has()) {
      ui.full = PC.Identity.narr(ui.full);
      const t = $('vlText');
      if (t) t.innerHTML = t.innerHTML.replace(/主角/g, esc(PC.Identity.name()));
    }
  }

  PC.VLStory = {
    play, close, isOpen: () => !!ui.open, onEnterScene, decorate, handle,
    openRecap, closeRecap, resume, putAside, advance, restore,
    CUE_SCENE, STEP_GUIDE, STEP_HINT, autoResumeCue,
    guide, isHot, navigate, updateGuide,
    SC, BY_ID, CHAPTERS, refreshNameplate,
    get ui() { return ui; },
    /* 测试 / 调试用 */
    _state: () => F(),
    _setStep: n => { setStep(n); },
    _reset: () => { const d = St.d(); delete d.story.vl; St.save(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
