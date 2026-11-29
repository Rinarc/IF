/* ================================================================
   job-games.js —— 打工系统重做：每个岗位都是一场真正的小游戏
   · 黑屏换场 → 进入岗位现场（480×270 逻辑画布，等比缩放）
   · 专属游戏：齐阵理货 / 蒸汽烤肉 / 麦妃咖啡 / 麦芬配货 /
                无限起程代币台 / 消遣书屋找书
   · 其余全部店铺与场景走「班次速答」：收银找零 / 清点 / 场景题，
     题目直接读 PC.ITEMS 的真实价格，打工顺便熟悉物价
   · 结算 grade(0~1) → PC.JobSystem.doJobMini() 发工钱
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const $ = id => document.getElementById(id);
  const W = 480, H = 270;

  let active = false, S = null, raf = 0, last = 0, host = null, play = null;
  const REG = Object.create(null);

  /* ---------------- 小工具 ---------------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = ri(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function sfx(n) { try { PC.Audio.sfx(n); } catch (e) {} }

  /* ---------------- 游戏定义注册表 ---------------- */
  function reg(ctx, def) { REG[ctx] = def; }
  function defOf(ctx) { return REG[ctx] || REG.__generic; }
  function meta(ctx) {
    const d = defOf(ctx), shop = PC.SHOP_BY_ID[ctx];
    return {
      key: d.id, icon: d.icon, name: d.name, brief: d.brief, sec: d.sec, target: d.target,
      exclusive: !!REG[ctx], shop: shop ? shop.name : null,
      goalText: d.goalText || ('目标 ' + d.target + ' 分')
    };
  }

  /* ---------------- 对外 API（给每个游戏用） ---------------- */
  function makeApi() {
    return {
      get t() { return S.t; },
      get left() { return S.sec - S.t; },
      get score() { return S.score; },
      get combo() { return S.combo; },
      get state() { return S.g; },
      set state(v) { S.g = v; },
      get ctx() { return S.ctx; },
      get meta() { return S.meta; },
      host, play,
      q(sel) { return host.querySelector(sel); },
      qa(sel) { return Array.prototype.slice.call(host.querySelectorAll(sel)); },
      rnd, ri, pick, clamp, shuffle, el, sfx,
      add(n, x, y, color) {
        S.score = Math.max(0, S.score + n);
        if (n > 0) { S.combo++; S.best = Math.max(S.best, S.combo); }
        else if (n < 0) S.combo = 0;
        if (x != null) floatText((n > 0 ? '+' : '') + n, x, y, color || (n > 0 ? '#7fe0c8' : '#ff8a7a'));
        if (n > 0 && S.combo >= 3) sfx('coin');
        updateHead();
      },
      setCombo(v) { S.combo = v; updateHead(); },
      flash(text, color) {
        const f = $('jgFlash'); if (!f) return;
        f.textContent = text; f.style.color = color || '#fff3c4';
        f.classList.add('on');
        clearTimeout(S.flashT);
        S.flashT = setTimeout(() => f.classList.remove('on'), 620);
      },
      finish,
      key(k) { return S.def.key ? S.def.key(this, k) : false; },
      /* 点选 / 拖放通用辅助 */
      pos(e) {
        const r = play.getBoundingClientRect(), sc = r.width / W;
        return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc, sc };
      }
    };
  }
  function floatText(t, x, y, c) {
    const e = el('div', 'jg-fx', t);
    e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.color = c;
    host.appendChild(e);
    let k = 0;
    const iv = setInterval(() => {
      k++; e.style.top = (y - k * 2) + 'px'; e.style.opacity = String(1 - k / 22);
      if (k >= 22) { clearInterval(iv); e.remove(); }
    }, 22);
  }
  function updateHead() {
    const tm = $('jgTime'), sc = $('jgScore');
    if (tm) { tm.textContent = Math.max(0, Math.ceil(S.sec - S.t)).toFixed(0) + 's'; tm.classList.toggle('low', S.sec - S.t < 8); }
    if (sc) sc.textContent = Math.round(S.score) + '/' + S.meta.target;
  }

  /* ================================================================
     ① 齐阵 · 30 秒传送带理货（拖到货架 / 点选再点 / 数字键）
     ================================================================ */
  reg('mart', {
    id: 'sort', icon: '📦', name: '齐阵 · 夜班理货间', sec: 30, target: 150,
    brief: '传送带一件件来货，拖到对应标签的货架上，别让货掉出传送带。',
    goalText: '30 秒 · 分对 15 件',
    build(a) {
      const CATS = [
        { k: 'drink', name: '🥤 饮料', ic: '🥤', color: '#4fb8a8' },
        { k: 'food', name: '🍙 食品', ic: '🍙', color: '#ffb347' },
        { k: 'read', name: '📰 读物', ic: '📰', color: '#c05b86' },
        { k: 'daily', name: '🧰 日用', ic: '🧰', color: '#8fb8ff' }
      ];
      const GOODS = {
        drink: [['🥤', '苏打'], ['🧃', '果汁'], ['🍼', '牛奶'], ['☕', '罐咖']],
        food: [['🍙', '饭团'], ['🍜', '泡面'], ['🍞', '面包'], ['🍫', '巧克力']],
        read: [['📰', '早报'], ['📖', '漫画'], ['📕', '手册'], ['✉️', '明信片']],
        daily: [['☂️', '折叠伞'], ['🧴', '洗发水'], ['🔋', '电池'], ['🧻', '纸巾']]
      };
      host.innerHTML =
        '<div class="jg-belt"><div class="jg-belt-stripes" id="jgStripes"></div>' +
        '<div class="jg-belt-in">▶</div><div class="jg-belt-label">入库口 →</div></div>' +
        '<div class="jg-shelves" id="jgShelves">' + CATS.map((c, i) =>
          '<div class="jg-shelf" data-shelf="' + i + '" style="--c:' + c.color + '">' +
          '<div class="sh-label" style="background:' + c.color + ';color:#10122b">' + c.name + '</div>' +
          '<div class="sh-ic">' + c.ic + '</div><div class="sh-key">按 ' + (i + 1) + '</div></div>').join('') + '</div>' +
        '<div class="jg-combo" id="jgCombo"></div>';
      a.state = { items: [], spawnT: .45, sel: null, drag: null, id: 0, cats: CATS, goods: GOODS, stripes: 0 };

      function shelfAt(cx, cy) {
        let hit = -1;
        a.qa('.jg-shelf').forEach(sh => {
          const r = sh.getBoundingClientRect();
          if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) hit = +sh.dataset.shelf;
        });
        return hit;
      }
      function spawn() {
        const g = a.state, cat = pick(g.cats).k, pair = pick(g.goods[cat]);
        const d = el('div', 'jg-item', pair[0] + '<small>' + pair[1] + '</small>');
        const o = { id: ++g.id, cat, el: d, x: 486, y: 36 + ri(0, 10), v: rnd(108, 138) };
        d.style.left = o.x + 'px'; d.style.top = o.y + 'px'; d.dataset.item = o.id;
        host.appendChild(d); g.items.push(o);
      }
      function remove(o) { o.el.remove(); const g = a.state; g.items = g.items.filter(q => q !== o); if (g.sel === o) g.sel = null; }
      function place(o, idx) {
        if (!o) return;
        const g = a.state, cat = g.cats[idx].k, ok = o.cat === cat;
        const bonus = clamp(1 + (S.combo * .12), 1, 2);
        a.add(ok ? Math.round(10 * bonus) : -6, o.x + 20, o.y, ok ? '#7fe0c8' : '#ff8a7a');
        a.flash(ok ? '✓ ' + g.cats[idx].name : '✗ 放错货架', ok ? '#7fe0c8' : '#ff8a7a');
        sfx(ok ? 'ok' : 'error');
        const sh = a.q('[data-shelf="' + idx + '"]');
        sh.classList.add(ok ? 'ok' : 'bad'); setTimeout(() => sh.classList.remove('ok', 'bad'), 260);
        remove(o);
      }
      a.state.place = place; a.state.remove = remove; a.state.spawn = spawn;

      /* 拖放 */
      host.addEventListener('pointerdown', e => {
        const t = e.target.closest('[data-item]'); if (!t) return;
        const g = a.state, o = g.items.find(q => q.id === +t.dataset.item); if (!o) return;
        g.drag = { o, sx: a.pos(e).x, sy: a.pos(e).y, ox: o.x, oy: o.y, moved: false };
        o.el.style.pointerEvents = 'none';
        try { host.setPointerCapture(e.pointerId); } catch (err) {}
      });
      host.addEventListener('pointermove', e => {
        const g = a.state; if (!g.drag) return;
        const p = a.pos(e), d = g.drag;
        if (Math.abs(p.x - d.sx) + Math.abs(p.y - d.sy) > 6) d.moved = true;
        if (!d.moved) return;
        d.o.el.classList.add('drag');
        d.o.x = p.x - 21; d.o.y = p.y - 21;
        d.o.el.style.left = d.o.x + 'px'; d.o.el.style.top = d.o.y + 'px';
        a.qa('.jg-shelf').forEach(sh => sh.classList.remove('hot'));
        const hi = shelfAt(e.clientX, e.clientY);
        if (hi >= 0) a.q('[data-shelf="' + hi + '"]').classList.add('hot');
      });
      host.addEventListener('pointerup', e => {
        const g = a.state; if (!g.drag) return;
        const d = g.drag; g.drag = null;
        const hi = shelfAt(e.clientX, e.clientY);   // 先判落点，再恢复 pointerEvents
        d.o.el.style.pointerEvents = '';
        d.o.el.classList.remove('drag');
        a.qa('.jg-shelf').forEach(sh => sh.classList.remove('hot'));
        if (d.moved) {
          if (hi >= 0) { place(d.o, hi); return; }
          // 拖到空处：回到带上
          d.o.x = clamp(d.o.x, 0, 440); d.o.y = 36 + ri(0, 10);
          d.o.el.style.left = d.o.x + 'px'; d.o.el.style.top = d.o.y + 'px';
        } else {
          // 点选：再点货架
          g.items.forEach(q => q.el.classList.remove('sel'));
          g.sel = d.o; d.o.el.classList.add('sel');
          a.flash('已拿住「' + d.o.el.querySelector('small').textContent + '」· 点下方货架', '#ffd25a');
        }
      });
      a.q('#jgShelves').addEventListener('click', e => {
        const sh = e.target.closest('[data-shelf]'); if (!sh) return;
        const g = a.state;
        if (g.sel) { place(g.sel, +sh.dataset.shelf); return; }
        const front = g.items.slice().sort((x, y) => x.x - y.x)[0];
        if (front) place(front, +sh.dataset.shelf);
      });
    },
    tick(a, dt) {
      const g = a.state;
      g.stripes += dt * 26; a.q('#jgStripes').style.backgroundPosition = g.stripes + 'px 0';
      g.spawnT -= dt;
      if (g.spawnT <= 0) { g.spawn(); g.spawnT = Math.max(.58, 1.22 - S.t * .020); }
      const speedUp = 1 + S.t * .012;
      for (const o of g.items.slice()) {
        if (g.drag && g.drag.o === o) continue;
        o.x -= o.v * speedUp * dt;
        if (o.x < -46) { a.add(-4, 10, 60, '#ff8a7a'); a.flash('漏了一件！', '#ff8a7a'); g.remove(o); sfx('error'); continue; }
        o.el.style.left = o.x + 'px';
      }
      const cm = a.q('#jgCombo'); if (cm) cm.textContent = S.combo >= 2 ? '🔥 连击 ×' + S.combo : '';
    },
    key(a, k) {
      const i = '1234'.indexOf(k);
      if (i < 0) return false;
      const g = a.state, front = (g.sel || g.items.slice().sort((x, y) => x.x - y.x)[0]);
      if (front) g.place(front, i);
      return true;
    }
  });

  /* ================================================================
     ② 蒸汽烤肉 · 双烤架（左架 A 桌 / 右架 B 桌，各 5 格）
        生肉自动上架，恰熟时点下送桌，烤过头只能清理
     ================================================================ */
  reg('bbq', {
    id: 'grill', icon: '🔥', name: '蒸汽烤肉 · 后厨烤架', sec: 40, target: 120,
    brief: '两个烤架各 5 格，左架供 A 桌、右架供 B 桌。肉在金圈亮起时点下，别烤焦。',
    goalText: '40 秒 · 两桌都要顾上',
    build(a) {
      host.innerHTML =
        '<div class="jg-tables" id="jgTables">' +
        ['A 桌', 'B 桌'].map((n, i) => '<div class="jg-table" data-table="' + i + '"><b>' + n + '</b>　还差 <span class="need">' + 4 + '</span> 块' +
          '<div class="pat"><i style="width:100%"></i></div></div>').join('') + '</div>' +
        '<div class="jg-grills" id="jgGrills">' +
        [0, 1].map(i => '<div class="jg-grill" data-grill="' + i + '"><div class="g-name">烤架 ' + (i + 1) + ' → ' + 'AB'[i] + ' 桌 · 5 格</div>' +
          '<div class="jg-slots">' + [0, 1, 2, 3, 4].map(j => '<div class="jg-slot" data-g="' + i + '" data-s="' + j + '"></div>').join('') + '</div></div>').join('') + '</div>' +
        '<div class="jg-tray">🥩 生肉盘会自动上肉　·　金圈＝刚好</div>' +
        '<div class="jg-fire">🔥🔥🔥</div>';
      a.state = {
        slots: [[null, null, null, null, null], [null, null, null, null, null]],
        tables: [{ need: 4, pat: 1 }, { need: 4, pat: 1 }],
        autoT: .5, smokeT: 0
      };
      a.q('#jgGrills').addEventListener('click', e => {
        const sl = e.target.closest('[data-s]'); if (!sl) return;
        const gi = +sl.dataset.g, si = +sl.dataset.s, g = a.state, m = g.slots[gi][si];
        if (!m) return;
        const box = sl.querySelector('.jg-meat');
        const px = 40 + gi * 240 + si * 44, py = 110;
        if (m.st === 'perfect') {
          a.add(12, px, py); a.flash('✓ 刚好！送到 ' + 'AB'[gi] + ' 桌', '#7fe0c8'); sfx('ok');
          const t = g.tables[gi]; t.need--; t.pat = clamp(t.pat + .22, 0, 1);
          if (t.need <= 0) { a.add(18, px, py - 24); a.flash('🎉 ' + 'AB'[gi] + ' 桌这单齐了！', '#ffd25a'); t.need = 3 + ri(0, 2); t.pat = 1; sfx('coin'); }
          g.slots[gi][si] = null; sl.innerHTML = '';
        } else if (m.st === 'burnt') {
          a.add(-5, px, py); a.flash('焦了，扔掉', '#ff8a7a'); sfx('error');
          g.slots[gi][si] = null; sl.innerHTML = '';
        } else if (m.st === 'over') {
          a.add(2, px, py); a.flash('有点过火，勉强收下', '#ffb347');
          const t = g.tables[gi]; t.need = Math.max(0, t.need - 1);
          g.slots[gi][si] = null; sl.innerHTML = '';
        } else {
          a.add(-3, px, py); a.flash(m.st === 'raw' ? '还是生的！' : '再等一下…', '#ff8a7a');
          g.slots[gi][si] = null; sl.innerHTML = '';
        }
        a.state.render && a.state.render();
      });
      a.state.render = function () {
        const g = a.state;
        a.qa('[data-table]').forEach((t, i) => {
          t.querySelector('.need').textContent = g.tables[i].need;
          const bar = t.querySelector('.pat i'); bar.style.width = (g.tables[i].pat * 100) + '%';
          bar.classList.toggle('low', g.tables[i].pat < .3);
        });
      };
    },
    tick(a, dt) {
      const g = a.state;
      // 自动上生肉
      g.autoT -= dt;
      if (g.autoT <= 0) {
        const empties = [];
        g.slots.forEach((row, gi) => row.forEach((m, si) => { if (!m) empties.push([gi, si]); }));
        if (empties.length) {
          const [gi, si] = pick(empties);
          g.slots[gi][si] = { t: 0, st: 'raw' };
          const sl = a.q('[data-g="' + gi + '"][data-s="' + si + '"]');
          sl.innerHTML = '<div class="jg-meat raw">🥩</div>';
        }
        g.autoT = Math.max(.62, 1.25 - S.t * .012);
      }
      // 熟度推进
      g.slots.forEach((row, gi) => row.forEach((m, si) => {
        if (!m) return;
        m.t += dt;
        const st = m.t < 1.7 ? 'raw' : m.t < 3.2 ? 'cooking' : m.t < 5.5 ? 'perfect'
          : m.t < 7.4 ? 'over' : 'burnt';
        const sl = a.q('[data-g="' + gi + '"][data-s="' + si + '"]'), box = sl.querySelector('.jg-meat');
        if (!box) return;
        if (st !== m.st) {
          m.st = st; box.className = 'jg-meat ' + st;
          box.textContent = st === 'burnt' ? '⬛' : st === 'over' ? '🍖' : '🥩';
          if (st === 'perfect') sfx('coin');
        }
        if (st === 'burnt' && m.t > 10.5) { // 焦太久自动清走，避免堵死格子
          a.add(-3, 40 + gi * 240 + si * 44, 110); sl.innerHTML = ''; g.slots[gi][si] = null;
        }
      }));
      // 顾客耐心
      g.tables.forEach((t, i) => {
        t.pat -= dt / 15;
        if (t.pat <= 0) { a.add(-10, 60 + i * 240, 30, '#ff8a7a'); a.flash('AB'[i] + ' 桌等急了！', '#ff8a7a'); t.pat = 1; t.need++; sfx('error'); }
      });
      // 烟
      g.smokeT -= dt;
      if (g.smokeT <= 0) {
        g.smokeT = .16;
        const s = el('div', 'jg-smoke', '💨');
        s.style.left = ri(30, 440) + 'px'; s.style.top = '150px'; host.appendChild(s);
        let k = 0; const iv = setInterval(() => { k++; s.style.top = (150 - k * 3) + 'px'; s.style.opacity = String(.7 - k / 22); if (k > 22) { clearInterval(iv); s.remove(); } }, 30);
      }
      g.render();
    },
    key(a, k) {
      const map = { q: 0, w: 1, e: 2, r: 3, t: 4, a: 5, s: 6, d: 7, f: 8, g: 9 };
      if (!(k in map)) return false;
      const i = map[k], gi = Math.floor(i / 5), si = i % 5;
      const sl = a.q('[data-g="' + gi + '"][data-s="' + si + '"]'); if (sl) sl.click();
      return true;
    }
  });

  /* ================================================================
     ③ 麦妃咖啡 · 按订单顺序调制，出杯
     ================================================================ */
  reg('mloffe', {
    id: 'coffee', icon: '☕', name: 'M-Coffee · 吧台', sec: 35, target: 75,
    brief: '按订单从左到右点四步：杯型 → 基底 → 奶 → 糖，再按「出杯」。',
    goalText: '35 秒 · 出 5 杯',
    build(a) {
      const GROUPS = [
        { n: '杯型', opts: [['小杯', '🥛'], ['中杯', '🥤'], ['大杯', '🍵']] },
        { n: '基底', opts: [['蓝草', '🌿'], ['浓缩', '☕'], ['美式', '💧']] },
        { n: '加奶', opts: [['不加', '🚫'], ['牛奶', '🥛'], ['燕麦', '🌾']] },
        { n: '糖', opts: [['无糖', '0'], ['少糖', '½'], ['多糖', '🍬']] }
      ];
      host.innerHTML =
        '<div class="jg-order"><div class="o-title">🧾 当前订单 · 按顺序做</div><div class="o-steps" id="jgSteps"></div></div>' +
        '<div class="jg-cupbar"><span class="jg-cup-cur" id="jgCup">🥤</span>' +
        '<div class="jg-cup-progress"><i id="jgCupBar"></i></div><span class="jg-pill" id="jgPat">耐心</span></div>' +
        '<div class="jg-cols" id="jgCols">' + GROUPS.map((g, gi) =>
          '<div class="jg-col"><div class="c-name">' + g.n + '</div>' + g.opts.map((o, oi) =>
            '<button class="jg-opt" data-c="' + gi + '" data-o="' + oi + '">' + o[1] + ' ' + o[0] + '</button>').join('') + '</div>').join('') + '</div>' +
        '<button class="jg-serve" id="jgServe" disabled>☕ 出 杯</button>';
      a.state = { groups: GROUPS, order: null, idx: 0, pat: 14, done: 0 };
      function newOrder() {
        const g = a.state;
        g.order = GROUPS.map(gr => ri(0, gr.opts.length - 1));
        g.idx = 0; g.pat = 14; g.done++;
        a.q('#jgSteps').innerHTML = GROUPS.map((gr, i) =>
          '<div class="jg-o-step" data-step="' + i + '">' + gr.opts[g.order[i]][1] +
          '<small>' + gr.opts[g.order[i]][0] + '</small></div>').join('');
        a.q('#jgServe').disabled = true;
        a.q('#jgCup').textContent = '🥤';
        render();
      }
      function render() {
        const g = a.state;
        a.qa('[data-step]').forEach((e, i) => { e.classList.toggle('done', i < g.idx); e.classList.toggle('cur', i === g.idx); });
        a.qa('.jg-opt').forEach(b => { b.classList.toggle('need', +b.dataset.c === g.idx); });
        a.q('#jgCupBar').style.width = (g.idx / 4 * 100) + '%';
        a.q('#jgPat').textContent = '耐心 ' + Math.max(0, Math.ceil(g.pat)) + 's';
        a.q('#jgServe').disabled = g.idx < 4;
      }
      a.state.render = render; a.state.newOrder = newOrder;
      a.q('#jgCols').addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const g = a.state, c = +b.dataset.c, o = +b.dataset.o;
        if (c !== g.idx) { a.add(-3, 240, 90); a.flash('顺序不对，先做第 ' + (g.idx + 1) + ' 步', '#ff8a7a'); b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 260); sfx('error'); return; }
        if (o !== g.order[c]) { a.add(-4, 240, 90); a.flash('放错了：' + GROUPS[c].opts[g.order[c]][0], '#ff8a7a'); b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 260); sfx('error'); return; }
        b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 260);
        g.idx++; a.add(2, 240, 60); a.flash('✓ ' + GROUPS[c].opts[o][0], '#7fe0c8'); sfx('ok');
        render();
        if (g.idx === 4) a.flash('做好了 · 按「出杯」', '#ffd25a');
      });
      a.q('#jgServe').addEventListener('click', () => {
        const g = a.state; if (g.idx < 4) return;
        a.add(15, 240, 60); a.flash('☕ 出杯！', '#ffd25a'); sfx('coin');
        newOrder();
      });
      newOrder();
    },
    tick(a, dt) {
      const g = a.state;
      g.pat -= dt;
      if (g.pat <= 0) { a.add(-8, 240, 45, '#ff8a7a'); a.flash('这单等太久，换一位客人', '#ff8a7a'); sfx('error'); g.newOrder(); }
      else if (Math.floor(g.pat) !== Math.floor(g.pat + dt)) g.render();
    },
    key(a, k) {
      const i = '123'.indexOf(k); if (i < 0) return false;
      const b = a.q('[data-c="' + a.state.idx + '"][data-o="' + i + '"]'); if (b) b.click();
      if (k === ' ' || k === 'Enter') { const s = a.q('#jgServe'); if (s) s.click(); }
      return true;
    }
  });

  /* ================================================================
     ④ 麦芬文具 · 按清单配货打包
     ================================================================ */
  reg('myworld', {
    id: 'pack', icon: '✏️', name: 'MY WORLD · 配货台', sec: 30, target: 72,
    brief: '看清单把文具一件件装进袋子，数量对了再点「打包交付」。',
    goalText: '30 秒 · 配完 4 单',
    build(a) {
      const GOODS = [
        ['paper', '📘', '模拟卷'], ['pen', '🖊️', '钢笔'], ['charm', '🧧', '护身符'],
        ['ruler', '📐', '尺子'], ['crayon', '🖍️', '彩笔'], ['book', '📗', '笔记本'],
        ['eraser', '🧽', '橡皮'], ['clip', '📎', '回形针']
      ];
      host.innerHTML =
        '<div class="jg-pick-order"><div class="t">🧾 配货清单</div><div id="jgPickList"></div></div>' +
        '<div class="jg-grid" id="jgPickGrid">' + GOODS.map(g =>
          '<div class="jg-cell" data-g="' + g[0] + '">' + g[1] + '<small>' + g[2] + '</small></div>').join('') + '</div>' +
        '<div class="jg-bag" id="jgBag"></div>' +
        '<button class="jg-clear" id="jgClear">倒空</button><button class="jg-pack" id="jgPack">📦 打包交付</button>';
      a.state = { goods: GOODS, order: null, bag: [], done: 0, left: 9 };
      const byId = Object.create(null); GOODS.forEach(g => byId[g[0]] = g);
      function newOrder() {
        const g = a.state;
        const n = ri(2, 4), list = [];
        for (let i = 0; i < n; i++) list.push(pick(GOODS)[0]);
        g.order = list; g.bag = []; g.done++; g.left = 9;
        render();
      }
      function render() {
        const g = a.state, need = Object.create(null);
        g.order.forEach(k => need[k] = (need[k] || 0) + 1);
        a.q('#jgPickList').innerHTML = Object.keys(need).map(k =>
          '<div class="jg-pick-line">' + byId[k][1] + ' ' + byId[k][2] + ' ×<i>' + need[k] + '</i></div>').join('');
        a.q('#jgBag').innerHTML = g.bag.length
          ? g.bag.map((k, i) => '<span class="jg-bag-item" data-b="' + i + '">' + byId[k][1] + ' ' + byId[k][2] + ' ✕</span>').join('')
          : '<span class="jg-bag-empty">袋子还是空的 · 点右边货架装货</span>';
        a.qa('.jg-cell').forEach(c => c.classList.toggle('hit', g.order.indexOf(c.dataset.g) >= 0));
      }
      a.state.render = render; a.state.newOrder = newOrder;
      a.q('#jgPickGrid').addEventListener('click', e => {
        const c = e.target.closest('[data-g]'); if (!c) return;
        a.state.bag.push(c.dataset.g); c.classList.add('hit'); sfx('pickup'); render();
      });
      a.q('#jgBag').addEventListener('click', e => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        a.state.bag.splice(+b.dataset.b, 1); render();
      });
      a.q('#jgClear').addEventListener('click', () => { a.state.bag = []; render(); });
      a.q('#jgPack').addEventListener('click', () => {
        const g = a.state, need = Object.create(null), got = Object.create(null);
        g.order.forEach(k => need[k] = (need[k] || 0) + 1);
        g.bag.forEach(k => got[k] = (got[k] || 0) + 1);
        const ok = Object.keys(need).every(k => (got[k] || 0) === need[k]) && Object.keys(got).every(k => (need[k] || 0) === (got[k] || 0));
        if (ok) { a.add(18, 300, 160); a.flash('📦 配齐了，交货！', '#7fe0c8'); sfx('coin'); newOrder(); }
        else { a.add(-4, 300, 160); a.flash('清单对不上，再点点', '#ff8a7a'); sfx('error'); }
      });
      newOrder();
    },
    tick(a, dt) {
      const g = a.state; g.left -= dt;
      if (g.left <= 0) { a.add(-3, 300, 150, '#ff8a7a'); a.flash('这单等太久，换一张清单', '#ff8a7a'); g.newOrder(); }
    },
    key(a, k) {
      if (k === 'Enter' || k === ' ') { a.q('#jgPack').click(); return true; }
      const i = '12345678'.indexOf(k); if (i >= 0) { const c = a.qa('.jg-cell')[i]; if (c) c.click(); return true; }
      return false;
    }
  });

  /* ================================================================
     ⑤ 无限起程 · 代币台（三条轨道接币，避开假币）
     ================================================================ */
  reg('arcade', {
    id: 'token', icon: '🪙', name: '无限起程 · 代币台', sec: 30, target: 120,
    brief: '币落到接币口时按 1/2/3 或点底部接住；金边稀有币分高，红边假币别接。',
    goalText: '30 秒 · 接满 120 分',
    build(a) {
      host.innerHTML =
        '<div class="jg-lanes" id="jgLanes">' + [0, 1, 2].map(i =>
          '<div class="jg-lane" data-l="' + i + '"><div class="lglow"></div></div>').join('') + '</div>' +
        '<div class="jg-catcher" id="jgCatch">' + [0, 1, 2].map(i =>
          '<button class="jg-catch" data-c="' + i + '">▽ 接币 ' + (i + 1) + '</button>').join('') + '</div>' +
        '<div class="jg-combo" id="jgCombo"></div>';
      a.state = { coins: [], spawnT: .4, id: 0 };
      function spawn() {
        const g = a.state, lane = ri(0, 2), roll = Math.random();
        const type = roll < .12 ? 'rare' : roll < .34 ? 'fake' : 'real';
        const d = el('div', 'jg-coin ' + (type === 'fake' ? 'fake' : type === 'rare' ? 'rare' : ''),
          type === 'fake' ? '⛔' : type === 'rare' ? '🎟️' : '🪙');
        const o = { id: ++g.id, lane, type, y: -34, v: rnd(95, 148), el: d, caught: false };
        a.q('[data-l="' + lane + '"]').appendChild(d); d.style.top = o.y + 'px';
        g.coins.push(o);
      }
      function catchLane(i) {
        const g = a.state;
        const c = g.coins.filter(o => o.lane === i && !o.caught && o.y > 160).sort((x, y) => y.y - x.y)[0];
        const btn = a.q('[data-c="' + i + '"]'); btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), 130);
        const lane = a.q('[data-l="' + i + '"]'); lane.classList.add('hit'); setTimeout(() => lane.classList.remove('hit'), 160);
        if (!c) { a.flash('空挥', '#8b87c0'); return; }
        c.caught = true; c.el.remove(); g.coins = g.coins.filter(o => o !== c);
        if (c.type === 'fake') { a.add(-6, 60 + i * 130, 190); a.flash('假币！', '#ff8a7a'); sfx('error'); }
        else {
          const v = c.type === 'rare' ? 14 : 8;
          a.add(Math.round(v * clamp(1 + S.combo * .1, 1, 1.8)), 60 + i * 130, 190);
          a.flash(c.type === 'rare' ? '🎟️ 稀有代币！' : '✓ 接住了', c.type === 'rare' ? '#ffd25a' : '#7fe0c8');
          sfx('coin');
        }
      }
      a.state.catchLane = catchLane; a.state.spawn = spawn;
      a.q('#jgCatch').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) catchLane(+b.dataset.c); });
    },
    tick(a, dt) {
      const g = a.state;
      g.spawnT -= dt;
      if (g.spawnT <= 0) { g.spawn(); g.spawnT = Math.max(.32, .92 - S.t * .012); }
      for (const c of g.coins.slice()) {
        c.y += c.v * dt * (1 + S.t * .006); c.el.style.top = c.y + 'px';
        if (c.y > 220) {
          c.el.remove(); g.coins = g.coins.filter(o => o !== c);
          if (c.type !== 'fake') { a.add(-4, 60 + c.lane * 130, 210, '#ff8a7a'); a.flash('漏了一枚', '#ff8a7a'); }
        }
      }
      const cm = a.q('#jgCombo'); if (cm) cm.textContent = S.combo >= 3 ? '🔥 连击 ×' + S.combo : '';
    },
    key(a, k) { const i = '123'.indexOf(k); if (i < 0) return false; a.state.catchLane(i); return true; }
  });

  /* ================================================================
     ⑥ 消遣书屋 · 按编号找书（每次重排）
     ================================================================ */
  reg('book', {
    id: 'find', icon: '📚', name: '消遣书屋 · 找书', sec: 35, target: 84,
    brief: '客人报一个编号和书脊颜色，在 16 格里点出来；每单之后书架会重新洗牌。',
    goalText: '35 秒 · 找对 7 本',
    build(a) {
      host.innerHTML =
        '<div class="jg-find-order"><span class="big" id="jgFindCode">B7</span>' +
        '<span class="sub" id="jgFindSub">蓝色书脊 · 请点它</span>' +
        '<span class="jg-spacer" style="flex:1"></span><span class="jg-pill" id="jgFindCnt">第 1 单</span></div>' +
        '<div class="jg-books" id="jgBooks"></div>';
      const COLORS = [
        ['#5b4fb3', '紫'], ['#4fb8a8', '青'], ['#e2564d', '红'], ['#d99b1f', '黄'],
        ['#3f6b8f', '蓝'], ['#4caf7d', '绿'], ['#c05b86', '粉'], ['#8a5b3b', '棕']
      ];
      const NAMES = ['地图册', '漫画', '备考书', '明信片', '旅行手册', '街区早报', '小说', '钢笔字帖'];
      a.state = { colors: COLORS, names: NAMES, books: [], target: null, n: 0, left: 7 };
      function shuffleBooks() {
        const g = a.state, codes = [];
        'ABCD'.split('').forEach(L => { for (let i = 1; i <= 4; i++) codes.push(L + i); });
        g.books = shuffle(codes).map(code => ({ code, col: pick(COLORS), nm: pick(NAMES) }));
        a.q('#jgBooks').innerHTML = g.books.map((b, i) =>
          '<div class="jg-book" data-b="' + i + '" style="background:' + b.col[0] + '">' +
          '<span class="code">' + b.code + '</span><span class="nm">' + b.nm + '</span></div>').join('');
      }
      function newOrder() {
        const g = a.state; shuffleBooks();
        g.target = pick(g.books); g.n++; g.left = 7;
        a.q('#jgFindCode').textContent = g.target.code;
        a.q('#jgFindSub').textContent = g.target.col[1] + '色书脊 · 《' + g.target.nm + '》';
        a.q('#jgFindCnt').textContent = '第 ' + g.n + ' 单';
      }
      a.state.newOrder = newOrder;
      a.q('#jgBooks').addEventListener('click', e => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        const g = a.state, hit = g.books[+b.dataset.b];
        if (hit === g.target) { a.add(12, 240, 120); a.flash('✓ 找到了 · ' + hit.code, '#7fe0c8'); sfx('coin'); newOrder(); }
        else { a.add(-5, 240, 120); a.flash('不是这本，再看看', '#ff8a7a'); sfx('error'); b.classList.add('jg-dim'); setTimeout(() => b.classList.remove('jg-dim'), 350); }
      });
      newOrder();
    },
    tick(a, dt) {
      const g = a.state; g.left -= dt;
      if (g.left <= 0) { a.add(-3, 240, 120, '#ff8a7a'); a.flash('这单超时', '#ff8a7a'); g.newOrder(); }
    },
    key(a, k) {
      if (k === ' ' || k === 'Enter') { a.add(-3, 240, 120, '#ff8a7a'); a.state.newOrder(); return true; }
      return false;
    }
  });

  /* ================================================================
     ⑦ 通用班次速答（其余所有店铺 / 场景）
        店铺题：收银找零、清点件数、合计金额 —— 直接读真实物价
        场景题：复用设计稿岗位小考
     ================================================================ */
  reg('__generic', {
    id: 'quiz', icon: '🧾', name: '班次速答', sec: 30, target: 80,
    brief: '限时答班次题：收银找零、清点货品，或这一带的常识。',
    goalText: '30 秒 · 答对 8 题',
    build(a) {
      host.innerHTML =
        '<div class="jg-quiz"><div class="jg-q-head"><span id="jgQNo">第 1 题</span><span id="jgQKind">收银</span></div>' +
        '<div class="jg-q-title" id="jgQTitle"></div>' +
        '<div class="jg-q-body" id="jgQBody"></div>' +
        '<div class="jg-q-bar"><i id="jgQBar"></i></div>' +
        '<div class="jg-q-opts" id="jgQOpts"></div></div>';
      a.state = { q: null, left: 8, n: 0 };
      a.q('#jgQOpts').addEventListener('click', e => {
        const b = e.target.closest('[data-o]'); if (!b || !a.state.q) return;
        const g = a.state, ok = +b.dataset.o === g.q.ok;
        b.classList.add(ok ? 'ok' : 'bad');
        if (ok) { a.add(Math.round(10 * clamp(1 + S.combo * .1, 1, 1.7)), 240, 80); a.flash('✓ 答对了', '#7fe0c8'); sfx('ok'); }
        else { a.add(-4, 240, 80); a.flash('✗ 是 ' + g.q.opts[g.q.ok], '#ff8a7a'); sfx('error'); }
        setTimeout(() => newQ(), 260);
      });
      function shopItems() {
        const shop = PC.SHOP_BY_ID[a.ctx];
        if (!shop || !shop.items) return [];
        return shop.items.map(id => ({ id, it: PC.ITEMS[id] })).filter(x => x.it && x.it.price < 200 && x.it.tag !== 'luxury');
      }
      function makeQ() {
        const list = shopItems(), g = a.state;
        if (list.length && Math.random() < .72) {
          const x = pick(list), p = x.it.price;
          if (Math.random() < .55) {
            // 找零
            const paid = Math.ceil((p + ri(3, 24)) / 10) * 10, change = paid - p;
            const opts = shuffle([change, change + 10, Math.max(0, change - 5), change + 3]);
            return { kind: '收银 · 找零', title: '「' + x.it.name + '」' + U.money(p) + '，客人付了 ' + U.money(paid) + '，该找多少？',
              body: '<span class="q-item">🧾</span><span class="q-price">' + U.money(p) + '</span><span>→</span><span class="q-price">' + U.money(paid) + '</span>',
              opts: opts.map(v => U.money(v)), ok: opts.indexOf(change) };
          }
          // 清点
          const n = ri(2, 5), items = [];
          for (let i = 0; i < n; i++) items.push(pick(list));
          if (Math.random() < .5) {
            const opts = shuffle([n, n + 1, Math.max(1, n - 1), n + 2]);
            return { kind: '清点 · 件数', title: '柜台上这一排一共几件货？',
              body: items.map(x => '<span class="q-item">' + (x.it.tag === 'food' ? '🍱' : x.it.tag === 'read' ? '📚' : x.it.tag === 'card' ? '🎫' : '📦') + '</span>').join(''),
              opts: opts.map(v => v + ' 件'), ok: opts.indexOf(n) };
          }
          const sum = items.reduce((s, x) => s + x.it.price, 0);
          const opts = shuffle([sum, sum + 5, sum - 3, sum + 12]);
          return { kind: '清点 · 合计', title: '这几件加一起多少钱？',
            body: items.map(x => '<span class="q-item" title="' + U.escape(x.it.name) + '">' + (x.it.tag === 'food' ? '🍱' : '📦') + '</span><span class="q-price">' + x.it.price + '</span>').join(''),
            opts: opts.map(v => U.money(v)), ok: opts.indexOf(sum) };
        }
        // 场景常识题：复用该岗位的小考
        const jobs = PC.JOBS[a.ctx] || [];
        const withQuiz = jobs.filter(j => j.quiz && j.quiz.opts && j.quiz.opts.length >= 3);
        if (withQuiz.length) {
          const j = pick(withQuiz), q = j.quiz;
          const opts = shuffle(q.opts.slice()), ok = opts.indexOf(q.opts[q.ok]);
          return { kind: '岗位常识', title: q.q, body: '<span class="q-item">🏪</span>', opts, ok };
        }
        const opts = shuffle(['曙光路', '迂龙路', '林景园', '汾阳中学']);
        return { kind: '街区常识', title: '这条街现在叫什么？', body: '<span class="q-item">🗺️</span>', opts, ok: opts.indexOf('曙光路') };
      }
      function newQ() {
        const g = a.state; g.q = makeQ(); g.n++; g.left = 8;
        a.q('#jgQNo').textContent = '第 ' + g.n + ' 题';
        a.q('#jgQKind').textContent = g.q.kind;
        a.q('#jgQTitle').textContent = g.q.title;
        a.q('#jgQBody').innerHTML = g.q.body;
        a.q('#jgQOpts').innerHTML = g.q.opts.map((o, i) =>
          '<button class="jg-q-opt" data-o="' + i + '">' + U.escape(o) + '</button>').join('');
        a.q('#jgQBar').style.width = '100%';
      }
      a.state.newQ = newQ;
      newQ();
    },
    tick(a, dt) {
      const g = a.state;
      g.left -= dt;
      a.q('#jgQBar').style.width = clamp(g.left / 8 * 100, 0, 100) + '%';
      if (g.left <= 0) { a.add(-3, 240, 80); a.flash('超时', '#ff8a7a'); g.newQ(); }
    },
    key(a, k) {
      const i = '1234'.indexOf(k); if (i < 0) return false;
      const b = a.q('[data-o="' + i + '"]'); if (b) b.click(); return true;
    }
  });

  /* ================================================================
     主流程：黑屏换场 → 游戏 → 结算 → 收工
     ================================================================ */
  function start(ctx, jobId, opts) {
    opts = opts || {};
    if (active) return;
    const ov = $('jobOverlay'); if (!ov) return;
    /* 每一次上工（含「再打一班」）都在这里占用当日名额，绕不过去 */
    if (PC.JobSystem && PC.JobSystem.beginWork) {
      const bw = PC.JobSystem.beginWork(ctx, jobId);
      if (!bw.ok) {
        try { PC.UI.toast(bw.msg); PC.Audio.sfx('error'); } catch (e) {}
        return;
      }
    }
    const def = defOf(ctx), m = meta(ctx);
    const job = (PC.JOBS[ctx] || []).find(j => j.id === jobId) || null;
    active = true;
    ov.classList.remove('hidden');
    ov.querySelector('.jg-head').innerHTML =
      '<b>' + m.icon + ' ' + U.escape(m.name) + '</b>' +
      '<span class="jg-sub">' + U.escape(job ? job.title : (m.shop || '岗位')) + '</span>' +
      '<span class="jg-spacer"></span><span class="jg-score" id="jgScore">0/' + m.target + '</span>' +
      '<span class="jg-time" id="jgTime">' + m.sec + 's</span>';
    ov.querySelector('.jg-foot').innerHTML =
      '<span class="jg-tip" id="jgTip">' + U.escape(m.brief) + '</span>' +
      '<button id="jgQuit">⏹ 收工 Esc</button>';
    const res = ov.querySelector('.jg-result'); res.classList.add('hidden');
    res.innerHTML = '';
    ov.querySelector('.jg-flash').className = 'jg-flash';

    // 等比缩放逻辑画布
    const wrap = ov.querySelector('.jg-wrap');
    play = ov.querySelector('.jg-play');
    host = play;
    host.innerHTML = '';
    function fit() {
      const maxW = Math.min(560, window.innerWidth * .94) - 4;
      const sc = Math.min(1.35, maxW / W);
      wrap.style.width = (W * sc) + 'px'; wrap.style.height = (H * sc) + 'px';
      play.style.transform = 'scale(' + sc + ')';
    }
    fit(); window.addEventListener('resize', fit);
    S = {
      ctx, jobId, def, meta: m, sec: m.sec, t: 0, score: 0, combo: 0, best: 0,
      g: null, flashT: 0, done: false, onDone: opts.onDone, fit
    };
    const a = makeApi();
    try { def.build(a); } catch (e) { console.error('job game build', e); }
    updateHead();

    // 黑屏淡入（玩家视角真的「换场」到岗位现场）
    const black = ov.querySelector('.jg-black');
    black.classList.remove('on'); black.style.transition = 'none'; black.style.opacity = '1';
    requestAnimationFrame(() => {
      black.style.transition = 'opacity .42s ease'; black.style.opacity = '0';
      a.flash('🔔 上工 · ' + m.name, '#ffd25a');
    });
    sfx('bag');

    $('jgQuit').onclick = () => finish('quit');
    const onKey = e => {
      if (!active) return;
      if (e.key === 'Escape') { e.preventDefault(); finish('quit'); return; }
      if (S.done) return;
      if (a.key(e.key)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey, { capture: true });
    S.onKey = onKey;

    last = performance.now();
    cancelAnimationFrame(raf);
    const loop = now => {
      if (!active) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!S.done) {
        S.t += dt;
        try { if (def.tick) def.tick(a, dt); } catch (e) { console.error('job game tick', e); }
        updateHead();
        if (S.t >= S.sec) finish('time');
      }
      if (active) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function finish(reason) {
    if (!active || !S || S.done) return;
    S.done = true;
    cancelAnimationFrame(raf);
    clearTimeout(S.flashT);
    const m = S.meta;
    const grade = clamp(S.score / m.target, 0, 1);
    // 立刻结算写盘，结果页只是展示，避免刷新丢工钱
    const r = PC.JobSystem.doJobMini(S.ctx, S.jobId, grade, {
      score: Math.round(S.score), target: m.target, combo: S.best,
      reason: reason, game: m.key
    });
    const stars = Math.round(grade * 5);
    const title = grade >= .95 ? 'S' : grade >= .78 ? 'A' : grade >= .58 ? 'B' : grade >= .36 ? 'C' : 'D';
    const color = grade >= .78 ? '#7fe0c8' : grade >= .5 ? '#ffd25a' : '#ff8a7a';
    const res = $('jobOverlay').querySelector('.jg-result');
    res.innerHTML =
      '<div class="grade" style="color:' + color + '">' + title + '</div>' +
      '<div class="r-name">' + U.escape(m.name) + ' · 收工</div>' +
      '<div class="r-bars">' + [0, 1, 2, 3, 4].map(i => '<i class="' + (i < stars ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<div class="r-line">表现 ' + Math.round(S.score) + ' / ' + m.target + ' 分　·　最高连击 ×' + S.best +
        (reason === 'quit' ? '　·　提前收工' : '') + '</div>' +
      '<div class="r-pay">' + (r && r.ok ? U.money(r.pay) : U.money(0)) + '</div>' +
      '<div class="r-line">' + U.escape((r && r.msg) || '今天的活干完了') + '</div>' +
      '<div class="r-btns"><button id="jgBack">✅ 收工回街上</button>' +
      '<button class="ghost" id="jgAgain">↻ 再打一班</button></div>';
    res.classList.remove('hidden');
    sfx(grade >= .6 ? 'ach' : 'ok');
    $('jgBack').onclick = () => close(true);
    $('jgAgain').onclick = () => {
      /* 先只读预检，避免名额已满时把结果页关掉却进不去下一班 */
      if (PC.JobSystem && PC.JobSystem.workLeft && PC.JobSystem.workLeft(St.d()) <= 0) {
        try { PC.UI.toast(PC.JobSystem.workBlock(St.d()) || '今天打满了'); PC.Audio.sfx('error'); } catch (e) {}
        return;
      }
      const ctx = S.ctx, jobId = S.jobId, onDone = S.onDone;
      close(false, true);
      setTimeout(() => start(ctx, jobId, { onDone }), 60);
    };
  }

  function close(callDone, instant) {
    const ov = $('jobOverlay'); if (!ov) return;
    const black = ov.querySelector('.jg-black');
    const done = () => {
      active = false;
      cancelAnimationFrame(raf);
      if (S && S.onKey) document.removeEventListener('keydown', S.onKey, { capture: true });
      if (S && S.fit) window.removeEventListener('resize', S.fit);
      ov.classList.add('hidden');
      if (host) host.innerHTML = '';
      const cb = S && callDone ? S.onDone : null;
      S = null; host = null; play = null;
      if (cb) { try { cb(); } catch (e) {} }
    };
    if (instant) { done(); return; }
    black.style.transition = 'opacity .38s ease'; black.style.opacity = '1';
    setTimeout(done, 390);
  }

  /* ---------------- 对外 ---------------- */
  PC.JobGames = {
    has(ctx) { return true; },                 // 所有岗位都有小游戏（专属或通用）
    meta,
    list: () => Object.keys(REG).filter(k => k !== '__generic'),
    start,
    stop: () => { if (active) finish('quit'); },
    get active() { return active; },
    /* 回归脚本用 */
    _debug: () => S ? { ctx: S.ctx, t: S.t, score: S.score, target: S.meta.target, done: S.done, game: S.meta.key } : null,
    _add: n => { if (S) { S.score += n; updateHead(); } },
    _finish: () => finish('debug'),
    _state: () => S
  };
})();
