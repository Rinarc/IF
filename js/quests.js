/* ================================================================
   quests.js —— 全局任务列表 / 当前任务按钮（v3.18.44 · 3.23）
   · 把万丈高楼起新帆、唱片店剧情、委托、每日挑战、街坊闲话、
     全街区逸闻/紧急/声望事件，收进一张「任务日志」
   · 渐进解锁：任务不预先摆出来；走近 📖 / 🎞 / 🗞 / 🚨 / ⭐ 标记
     触发剧情或事件之后，才把这一条记进任务列表
   · 左侧一颗「当前任务」按钮：点击切换正在追踪的任务与进度，不占页面
   · 旁边 ☰ 打开全局任务列表，可切任务 / 前往 / 继续剧情 / 展开原索引
   · 原 #storyQuest 与 #vlGuide 两块常驻浮层收编为按需展开
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const St = PC.State, U = PC.U, T = PC.CFG.TILE;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CAT = { story: '主线', vl: '主线', gig: '委托', daily: '日常', chat: '日常', fame: '声望',
    incident: '事件' };
  const PREFIX = { anecdote: '🗞', urgent: '🚨', fame: '⭐' };

  function ensure(d) {
    d = d || St.d();
    if (!d.quests || typeof d.quests !== 'object') d.quests = { pinned: '', cycles: 0, peek: 0 };
    const q = d.quests;
    if (!q.found || typeof q.found !== 'object') q.found = {};   // 已记入任务列表的 id
    if (!q.fresh || typeof q.fresh !== 'object') q.fresh = {};   // 刚记入、还没看过的 id
    if (!q.seen || typeof q.seen !== 'object') q.seen = {};      // 已触发过的锚点
    if (!q.archive || typeof q.archive !== 'object') q.archive = {}; // 已完成条目的快照
    return q;
  }

  /* ---------------- 汇总所有任务 ---------------- */
  function collect() {
    const out = [], d = St.d(); ensure(d);
    const push = q => { if (q) out.push(Object.assign({ pct: 0, actions: [] }, q)); };

    /* ① 万丈高楼起新帆 */
    try {
      if (PC.Story && PC.Story.quest) {
        const f = PC.Story.S(), q = PC.Story.quest(f);
        /* 做完的剧情就隐藏，不再在任务表里摆一条「完」 */
        if (f.done || f.stage === 's2_done') { /* 完结：不登记 */ }
        else if (q) {
          push({ id: 'story', cat: 'story', icon: '📖', title: '万丈高楼起新帆',
            goal: q.goal, where: q.where, eta: q.eta, hint: q.hint,
            sub: q.chapter, pct: f.stage === 's2_build' ? Math.min(1, (d.day - f.buildStart) / 30) : (f.stage === 's2_done' ? 1 : 0),
            actions: [
              { label: '📍 前往任务地点', run: () => PC.Story.goToQuest() },
              { label: '▸ 继续剧情', run: () => PC.Story.replay() },
              { label: '▸ 剧情回想', run: () => PC.Story.openRecap() }
            ] });
        } else {
          const e = PC.Story.storyEligible();
          push({ id: 'story', cat: 'story', icon: '📖', title: '万丈高楼起新帆',
            goal: e.ok ? '回汾阳中学篮球场开启剧情' : '再打 ' + e.left + ' 局篮球开启',
            where: '校园 · 四片球场边', eta: e.ok ? '可以开始了' : '当前 ' + e.games + ' / ' + e.need,
            hint: '篮球场旁的紫色 📖 标记，走近就会开演。', pct: e.ok ? 0 : e.games / Math.max(1, e.need),
            actions: [{ label: '📍 前往篮球场', run: () => goScene('campus', 12 * T, 28 * T) }] });
        }
      }
    } catch (e) {}

    /* ②《虚拟实体实非虚》唱片店剧情 */
    try {
      if (PC.VLStory && PC.VLStory.guide) {
        const g = PC.VLStory.guide();
        if (!g.done) {
          const f = PC.VLStory._state();
          push({ id: 'vl', cat: 'vl', icon: '🎞', title: '虚拟实体实非虚',
            goal: g.title, where: g.where, eta: '第 ' + (g.step + 1) + ' / 8 段',
            hint: g.how, sub: '唱片店线', pct: Math.min(1, (g.step || 0) / 7),
            actions: [
              { label: '📍 带我去', run: () => PC.VLStory.navigate() },
              { label: '▸ 剧情回想', run: () => PC.VLStory.openRecap() }
            ] });
        }
      }
    } catch (e) {}

    /* ③ 手上的委托 */
    try {
      const g = d.gigActive;
      if (g && PC.JobSystem) {
        const wp = PC.JobSystem.gigWaypoint(g);
        push({ id: 'gig', cat: 'gig', icon: '📋', title: g.title,
          goal: '送到 ' + (g.place || wp.place), where: wp.place, eta: '报酬 ' + U.money(g.pay),
          hint: wp.hint || '走到交付点按 A 交差', pct: .5,
          actions: [{ label: '📍 前往交付点', run: () => goScene(wp.scene, wp.x, wp.y) }] });
      }
    } catch (e) {}

    /* ④ 每日挑战 / 人生目标板 */
    try {
      if (PC.Play && PC.Play.ensure) {
        const p = PC.Play.ensure(d), n = (p.claimed || []).length, m = (p.challenges || []).length || 3;
        push({ id: 'daily', cat: 'daily', icon: '🎯', title: '每日挑战',
          goal: '今日已领 ' + n + ' / ' + m + ' 条', where: '任意街区 · 人生目标板',
          eta: n >= m ? '今天全领完了' : '还有 ' + (m - n) + ' 条', hint: '走路、买东西、触发事件都算进度。',
          pct: Math.min(1, n / m), actions: [{ label: '▸ 打开目标板', run: () => PC.UI.openPlay() }] });
      }
    } catch (e) {}

    /* ⑤ 落华城街坊闲话 */
    try {
      if (PC.NPCEvents) {
        const s = PC.NPCEvents.stats();
        push({ id: 'chat', cat: 'chat', icon: '🗞', title: '落华城街坊闲话',
          goal: '今天聊了 ' + s.today + ' / ' + s.goal + ' 桩', where: '落华城 · 找任意街坊按 A',
          eta: s.today >= s.goal ? '今日已聊够' : '还能聊 ' + (s.goal - s.today) + ' 桩',
          hint: '走近 NPC 选「🗞 街坊闲话」，每人每天一次；累计 ' + s.count + ' 桩。',
          pct: Math.min(1, s.today / s.goal),
          actions: [{ label: '📍 去落华城', run: () => goScene('luohua', 20 * T, 28 * T) }] });
      }
    } catch (e) {}

    /* ⑥ 声望等级 */
    try {
      if (PC.Fame) {
        const f = PC.Fame.progress(d);
        push({ id: 'fameLv', cat: 'fame', icon: '⭐', title: '声望 Lv.' + f.level,
          goal: f.maxed ? '已满级' : '升级还差 ' + Math.max(0, f.need - f.exp) + ' 点',
          where: '全街区 · 事件 / 街坊 / 委托', eta: '下一级奖励：' + f.nextReward,
          hint: '逸闻、紧急、声望三类事件与街坊闲话都会涨声望。', pct: f.pct,
          actions: [{ label: '▸ 声望详情', run: () => PC.UI.openFame && PC.UI.openFame() }] });
      }
    } catch (e) {}

    /* ⑦ 全街区逸闻 / 紧急 / 声望事件 */
    try {
      if (PC.Incidents) PC.Incidents.taskEntries().forEach(q => {
        const left = q.eta && q.eta.indexOf('还剩') >= 0 ? parseInt(q.eta.replace(/\D+/g, ''), 10) : 0;
        push({ id: q.id, cat: 'incident', kind: q.kind, icon: q.icon, title: q.title,
          goal: q.goal, where: q.where, eta: q.eta, hint: q.hint,
          sub: q.kind === 'urgent' ? '紧急 · 有时限' : CAT.incident,
          pct: q.kind === 'urgent' ? Math.max(.05, Math.min(1, left / 180)) : 0,
          actions: [{ label: '📍 前往告示', run: () => goScene(q.scene, (q.spot[0] + .5) * T, (q.spot[1] + 1.5) * T) }] });
      });
    } catch (e) {}
    return out;
  }

  function goScene(id, x, y) {
    try {
      PC.Main.setScene(id, { spawn: { x: x, y: y } });
      try { PC.UI.toast('📍 已带到任务点旁 · 按 A 交互'); } catch (e) {}
      try { PC.Audio.sfx('ok'); } catch (e) {}
    } catch (e) {}
  }

  /* ---------------- 渐进解锁 + 正在做的任务 ----------------
     任务系统栏本来就会显示正在做的任务：唱片店线上线就给玩家体验，
     万丈高楼起新帆开启后也一直在做，这两条不必等走近触发。
     其余条目仍按「走近 → 触发 → 才记进来」，没走到的地方不列名、不报数。 */
  function visible() {
    const q = ensure(), live = collect(), ids = {};
    live.forEach(x => { ids[x.id] = 1; });
    let changed = false;
    /* 正在做的剧情线自动在栏里 */
    ['vl', 'story'].forEach(id => {
      if (!ids[id] || q.found[id]) return;
      if (id === 'story') {
        let on = false;
        try { const f = PC.Story.S(); on = !!PC.Story.quest(f) && !f.done && f.stage !== 's2_done'; } catch (e) {}
        if (!on) return;
      }
      q.found[id] = 1; q.fresh[id] = 1; changed = true;
    });
    /* 做完的剧情 / 交掉的委托 / 当日做完的事件：从列表里收干净，不留残卡 */
    Object.keys(q.found).forEach(id => {
      if (ids[id]) return;
      delete q.found[id]; delete q.fresh[id]; delete q.archive[id];
      changed = true;
    });
    if (changed) St.save();
    return live.filter(x => q.found[x.id]);
  }
  function liveCount() { return collect().length; }
  function unlock(id, quiet) {
    if (!id) return false;
    const q = ensure();
    if (q.found[id]) return false;
    q.found[id] = 1; q.fresh[id] = 1;
    const t = collect().find(x => x.id === id);
    if (t) q.archive[id] = { id: t.id, cat: t.cat, kind: t.kind, icon: t.icon, title: t.title,
      goal: t.goal, where: t.where, eta: t.eta, hint: t.hint, sub: t.sub, pct: t.pct };
    St.logMsg('📌 新任务记入任务列表 · ' + (t ? t.title : id));
    St.save(); sig = ''; render();
    if (!quiet) {
      try { PC.UI.toast('📌 新任务 · ' + (t ? t.title : id) + '　按 ☰ 查看'); } catch (e) {}
      try { PC.Audio.sfx('ach'); } catch (e) {}
    }
    return true;
  }
  /* 靠近一个地方 → 触发剧情 / 事件 → 再记入任务 */
  const RADIUS = T * 1.9;
  function scan() {
    const app = $('app');
    if (!app || app.classList.contains('intro-hide') || app.classList.contains('opening-active') ||
        app.classList.contains('opening-fade')) return;
    /* 剧情层自动开演时，也把这条线记进任务日志 */
    try {
      if (PC.Story && PC.Story.isOpen && PC.Story.isOpen()) unlock('story', true);
      if (PC.VLStory && PC.VLStory.isOpen && PC.VLStory.isOpen()) unlock('vl', true);
      if (PC.UI && PC.UI.isOpen && PC.UI.isOpen()) return;
      if (PC.VLStory && PC.VLStory.isOpen && PC.VLStory.isOpen()) return;
      if (PC.Basketball && PC.Basketball.active) return;
      if (PC.Main && PC.Main.cine) return;
    } catch (e) { return; }
    const sc = PC.Main && PC.Main.scene, p = PC.Main && PC.Main.player;
    if (!sc || !p || !sc.points) return;
    const q = ensure(), d = St.d();
    const acts = PC.Incidents ? PC.Incidents.active(d) : [];
    /* 系统型任务也按「发生了才记」 */
    if (d.gigActive) unlock('gig', true);
    if ((d.fame || 0) > 0) unlock('fameLv', true);
    /* 刚开过一处先缓一缓，站在路口别连环弹窗 */
    const now = Date.now();
    if (q.lastAt && now - q.lastAt < 600) return null;
    let act = null;
    for (const pt of sc.points) {
      let tid = null, trigger = null, tag = '';
      if (pt.type === 'story') {
        tid = 'story'; tag = '📖 剧情';
        trigger = () => PC.Story.handle(pt.act);
      } else if (pt.type === 'vlStory') {
        tid = 'vl'; tag = '🎞 剧情';
        trigger = () => PC.VLStory.handle(pt);
      } else if (pt.type === 'incident' && PC.Incidents) {
        const a = acts.find(x => x.scene === sc.id && x.kind === pt.kind &&
          pt.spot && x.spot[0] === pt.spot[0] && x.spot[1] === pt.spot[1]) ||
          acts.find(x => x.scene === sc.id && x.kind === pt.kind);
        if (!a) continue;
        tid = 'incident:' + a.id; tag = PC.Incidents.K[a.kind] + '事件';
        trigger = () => PC.Incidents.handle(pt);
      } else if (pt.type === 'questboard') {
        if (U.dist(p.x, p.y, pt.x, pt.y) <= RADIUS) unlock('daily', true);
        continue;
      }
      if (!tid) continue;
      const key = sc.id + '|' + pt.id;
      if (q.seen[key]) continue;
      if (U.dist(p.x, p.y, pt.x, pt.y) > RADIUS) continue;
      q.seen[key] = 1; q.lastAt = now; St.save();
      /* 先触发剧情，再把任务记进列表 —— 顺序不能反 */
      try { if (trigger) trigger(); } catch (e) {}
      unlock(tid, true);
      try { PC.UI.toast(tag + '触发 · 已记入任务列表（☰）'); PC.Audio.sfx('event'); } catch (e) {}
      act = tid;
      break;   // 一次只开一处，免得站在路口连环弹窗
    }
    return act;
  }

  /* ---------------- 当前任务按钮 ----------------
     按钮只在「已触发的焦点任务」间切换：常驻任务 + 三类事件各一张汇总卡，
     全量 30 多条事件留给 ☰ 全局任务列表按分类筛选，避免轮播到手酸。 */
  function focusList() {
    const all = visible(), out = all.filter(x => x.cat !== 'incident' && !x.done);
    const NAME = { anecdote: '街区逸闻', urgent: '紧急事件', fame: '声望事件' };
    ['anecdote', 'urgent', 'fame'].forEach(k => {
      const items = all.filter(x => x.cat === 'incident' && x.kind === k && !x.done);
      if (!items.length) return;
      const first = items[0];
      const lefts = items.map(x => parseInt((x.eta || '').replace(/\D+/g, ''), 10)).filter(n => n > 0);
      const eta = k === 'urgent'
        ? (lefts.length ? '⏳ 最近一桩还剩 ' + Math.min.apply(null, lefts) + ' 分钟' : '有时限')
        : k === 'fame' ? '声望 Lv.' + (PC.Fame ? PC.Fame.level() : 1) : '今日可办';
      out.push({ id: 'focus:' + k, cat: 'incident', kind: k, icon: PREFIX[k],
        title: NAME[k], goal: '走近各街区告示就能触发',
        where: '各街区 · ' + NAME[k] + '告示',
        eta: eta, hint: '走近 🗞 / 🚨 / ⭐ 告示就会触发；做完后这处当天不再刷新。☰ 里可看每一桩。',
        sub: k === 'urgent' ? '紧急 · 有时限' : '事件',
        pct: k === 'urgent' && lefts.length ? Math.max(.05, Math.min(1, Math.min.apply(null, lefts) / 180)) : 0,
        actions: [{ label: '📍 前往最近告示', run: () => goScene(first.scene,
          (first.spot[0] + .5) * T, (first.spot[1] + 1.5) * T) }] });
    });
    return out;
  }
  function current() {
    const list = focusList(), q = ensure();
    let t = list.find(x => x.id === q.pinned);
    /* 没手动钉过就优先显示「正在做的」剧情线，别被事件汇总卡顶掉 */
    if (!t) t = list.find(x => x.id === 'story' || x.id === 'vl') || list[0];
    return { list, task: t, idx: t ? list.indexOf(t) : -1 };
  }
  function cycle() {
    const { list, idx } = current(), q = ensure();
    if (!list.length) return;
    const nx = list[(idx + 1) % list.length];
    q.pinned = nx.id; q.cycles++;
    St.save(); render();
    try {
      PC.UI.toast('📌 当前任务 → ' + nx.title);
      PC.Audio.sfx('ok');
    } catch (e) {}
  }
  function pin(id) {
    const q = ensure(); q.pinned = id; St.save(); render();
    try { PC.Audio.sfx('click'); } catch (e) {}
  }

  let sig = '';
  function render() {
    const btn = $('questBtn'); if (!btn) return;
    const { list, task, idx } = current();
    const s = [task && task.id, task && task.goal, task && task.eta, list.length, $('questList').classList.contains('hidden')].join('|');
    if (s === sig) return; sig = s;
    btn.querySelector('.qd-ico').textContent = task ? task.icon : '📌';
    btn.querySelector('.qd-title').textContent = task ? task.title : '暂无任务';
    btn.querySelector('.qd-goal').textContent = task ? task.goal : '走近 📖 / 🗞 标记，触发剧情后这里出现任务';
    /* 不显示一共多少个任务 */
    btn.querySelector('.qd-bar i').style.width = Math.round((task ? task.pct : 0) * 100) + '%';
    btn.classList.toggle('qd-bar-on', !!(task && task.pct > 0));
    btn.classList.toggle('qd-urgent', !!(task && task.sub && task.sub.indexOf('紧急') >= 0));
    if (!$('questList').classList.contains('hidden')) renderList();
  }
  function renderList() {
    const box = $('qlBody'); if (!box) return;
    const list = visible(), task = current().task, q = ensure();
    const cats = ['全部', '主线', '委托', '日常', '声望', '事件'];
    let h = '<div class="ql-tabs">' + cats.map(c =>
      '<button data-tab="' + c + '"' + (c === (q.tab || '全部') ? ' class="on"' : '') + '>' + c + '</button>').join('') + '</div>';
    const shown = list.filter(x => !q.tab || q.tab === '全部' || CAT[x.cat] === q.tab);
    /* 不显示共几条 / 还有几条线索未发现，任务栏只摆正在做的 */
    if (!shown.length) h += '<div class="ql-empty">这一类还没有正在做的任务。<br>走近街区里的 📖 / 🎞 / 🗞 / 🚨 / ⭐ 标记，剧情演完就会记进来。</div>';
    shown.forEach(x => {
      h += '<div class="ql-card' + (x.done ? ' done' : '') + (x.id === (task && task.id) ? ' pinned' : '') + (x.sub && x.sub.indexOf('紧急') >= 0 ? ' hot' : '') + '" data-id="' + esc(x.id) + '">' +
        '<div class="ql-c-head"><span class="ql-ico">' + x.icon + '</span><b>' + esc(x.title) + '</b>' +
        (x.done ? '<span class="ql-done">✅ 已完成</span>' : (q.fresh[x.id] ? '<span class="ql-new">NEW</span>' : '')) +
        '<span class="ql-cat">' + esc(CAT[x.cat] || x.cat) + '</span></div>' +
        '<div class="ql-goal">' + esc(x.goal) + '</div>' +
        '<div class="ql-meta">📍 ' + esc(x.where) + '　·　' + esc(x.eta) + '</div>' +
        '<div class="ql-bar"><i style="width:' + Math.round((x.pct || 0) * 100) + '%"></i></div>' +
        '<div class="ql-hint">💡 ' + esc(x.hint || '') + '</div>' +
        '<div class="ql-acts">' + x.actions.map((a, i) =>
          '<button data-act="' + i + '">' + esc(a.label) + '</button>').join('') +
        (x.id === (task && task.id) || (task && task.id === 'focus:' + x.kind && x.cat === 'incident') ? '' : '<button data-pin="1">📌 设为当前</button>') + '</div></div>';
    });
    h += '<div class="ql-foot-card">' +
      '<div>🗞 逸闻录 · 闲话簿</div>' +
      '<div class="ql-note">走近一个地方 → 触发剧情 → 任务才记进这张表</div>' +
      '<button data-peek="1">▸ 展开剧情指引（10 秒）</button></div>';
    box.innerHTML = h;
  }

  function openList() {
    const el = $('questList'); if (!el) return;
    try { if (PC.UI) { if (PC.UI.closeDialog) PC.UI.closeDialog(); if (PC.UI.closePanel) PC.UI.closePanel(); } } catch (e) {}
    el.classList.remove('hidden');
    const q = ensure(); q.fresh = {}; St.save();   // 打开列表即视为已读 NEW
    renderList(); render();
    try { PC.Audio.sfx('click'); } catch (e) {}
  }
  function closeList() { const el = $('questList'); if (el) el.classList.add('hidden'); sig = ''; render(); }
  function toggleList() { const el = $('questList'); if (!el) return; el.classList.contains('hidden') ? openList() : closeList(); }

  /* 原剧情索引 / 指引条临时展开（5 秒后自动收回，不常驻占屏） */
  function peek() {
    const app = $('app'); if (!app) return;
    app.classList.add('quest-peek');
    /* 只展开还没做完的剧情；通关的线依旧藏好，不会被 10 秒指引翻出来 */
    let sDone = true, vDone = true;
    try { const f = PC.Story.S(); sDone = !!(f.done || f.stage === 's2_done'); } catch (e) {}
    try { vDone = !!PC.VLStory.guide().done; } catch (e) {}
    if (!sDone) app.classList.add('quest-peek-story');
    if (!vDone) app.classList.add('quest-peek-vl');
    try { PC.UI.toast('📖 剧情指引已展开 10 秒'); } catch (e) {}
    setTimeout(() => {
      app.classList.remove('quest-peek', 'quest-peek-story', 'quest-peek-vl');
    }, 10000);
  }

  function init() {
    const app = $('app'); if (!app) return;
    /* DOM：左侧胶囊 + 任务列表面板 */
    const dock = document.createElement('div'); dock.id = 'questDock';
    dock.innerHTML = '<button id="questBtn" type="button" title="点击切换当前任务">' +
      '<span class="qd-ico">📌</span><span class="qd-txt"><b class="qd-title">当前任务</b>' +
      '<small class="qd-goal">读取中…</small><span class="qd-bar"><i></i></span></span>' +
      '</button>' +
      '<button id="questListBtn" type="button" title="全局任务列表（Q）">☰</button>';
    app.appendChild(dock);
    const list = document.createElement('div'); list.id = 'questList'; list.className = 'hidden';
    list.innerHTML = '<div class="ql-head"><span>🗂 全局任务列表</span><button id="qlClose" type="button">×</button></div>' +
      '<div class="ql-body" id="qlBody"></div>' +
      '<div class="ql-foot">点「当前任务」按钮切换追踪 · Q 键开合列表</div>';
    app.appendChild(list);
    app.classList.add('quest-hub');
    $('questBtn').addEventListener('click', e => {
      e.stopPropagation();
      /* 手机端是颗小按钮：点开 10 秒剧情指引；桌面端照旧切换当前任务 */
      if (window.matchMedia && window.matchMedia('(max-width:640px)').matches) peek();
      else cycle();
    });
    $('questListBtn').addEventListener('click', e => { e.stopPropagation(); toggleList(); });
    $('qlClose').addEventListener('click', e => { e.stopPropagation(); closeList(); });
    $('qlBody').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      e.stopPropagation();
      const card = b.closest('.ql-card');
      if (b.dataset.tab !== undefined) { const q = ensure(); q.tab = b.dataset.tab; St.save(); renderList(); return; }
      if (b.dataset.peek !== undefined) { peek(); return; }
      if (b.dataset.pin !== undefined && card) {
        const t = visible().find(x => x.id === card.dataset.id);
        pin(t && t.cat === 'incident' ? 'focus:' + t.kind : card.dataset.id); return;
      }
      if (b.dataset.act !== undefined && card) {
        const t = visible().find(x => x.id === card.dataset.id);
        const a = t && t.actions[Number(b.dataset.act)];
        closeList();
        if (a) { try { a.run(); } catch (err) {} }
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); toggleList(); }
    });
    list.addEventListener('click', e => e.stopPropagation());
    render();
    /* 短轮询：靠近锚点触发剧情 / 事件时限 / 任务进度，文本不变不写 DOM */
    setInterval(() => {
      try { if (PC.Incidents) PC.Incidents.update(); scan(); render(); } catch (e) {}
    }, 160);
  }

  PC.QuestHub = { init, ensure, collect, visible, unlock, scan, focusList, current, cycle, pin,
    render, renderList, openList, closeList, toggleList, peek, goScene, CAT };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
