/* ================================================================
   avatar-panel.js —— v3.18.0 · 形象界面层
   1) #avatarChoose：第一次进游戏选主角性别（男女各一张大立绘）
   2) #avatarOverlay：两套「能看到样式」的独立购买 / 换装界面
        · 霍尔德比衣柜：6 个槽位、56 件衣饰、像素小人实时试穿
        · 转角理发店：12 发型 / 12 发色、头部特写实时预览
        · 试衣间：同一个界面但只换已拥有的衣服
   列表里每一行都带单品缩略图，点一下大预览立刻变，确认才花钱、才落盘。
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const A = PC.Avatar, DATA = PC.AvatarData, St = PC.State, U = PC.U;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sfx = n => { try { PC.Audio.sfx(n); } catch (e) { } };
  const toast = m => { try { PC.UI.toast(m); } catch (e) { } };

  let ui = {
    open: false, mode: 'shop', tab: 'top', sel: '', temp: null, entry: null,
    zone: '', view: 'list', pendingStart: null, genderPreview: 'm'
  };

  /* ---------------- 性别选择 ---------------- */
  function chooseLayer(cb) {
    ui.pendingStart = cb || null;
    const el = $('avatarChoose'); if (!el) { if (cb) cb(); return; }
    el.classList.remove('hidden');
    ui.genderPreview = 'm';
    renderChoose();
  }
  function closeChoose() {
    const el = $('avatarChoose'); if (el) el.classList.add('hidden');
  }
  function renderChoose() {
    const box = $('avcCards'); if (!box) return;
    const cards = [
      { g: 'm', name: '男 · 曙光路工装夹克', sub: '短碎发 / 墨绿夹克 / 直筒牛仔裤 / 黑滑板鞋', tag: 'A' },
      { g: 'f', name: '女 · 樱色短外套', sub: '及肩长直发 / 樱色短外套 / 百褶裙 / 长靴', tag: 'B' }
    ];
    box.innerHTML = cards.map(c =>
      '<button class="avc-card' + (ui.genderPreview === c.g ? ' on' : '') + '" data-g="' + c.g + '">' +
      '<span class="avc-key">' + c.tag + '</span>' +
      '<canvas width="150" height="190" data-cv="' + c.g + '"></canvas>' +
      '<b>' + esc(c.name) + '</b><small>' + esc(c.sub) + '</small>' +
      '<span class="avc-pick">' + (ui.genderPreview === c.g ? '✓ 就是这位' : '选这个') + '</span></button>'
    ).join('');
    box.querySelectorAll('canvas[data-cv]').forEach(cv => {
      const g = cv.dataset.cv, def = DATA.DEFAULTS[g];
      const o = { gender: g, eq: Object.assign({ top: '', bottom: '', hat: '', shoes: '', belt: '', acc: '' }, def),
        skin: '#f2c39a' };
      A.drawPreview(cv, o, 0);
    });
    box.querySelectorAll('.avc-card').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      ui.genderPreview = b.dataset.g;
      renderChoose(); sfx('click');
    }));
    const ok = $('avcConfirm');
    if (ok) ok.textContent = '就以「' + (ui.genderPreview === 'f' ? '女' : '男') + '」主角进街区 ▸';
  }

  /* ---------------- 开关 ---------------- */
  function isOpen() {
    const a = $('avatarOverlay'), c = $('avatarChoose');
    return !!(a && !a.classList.contains('hidden')) || !!(c && !c.classList.contains('hidden')) || ui.open;
  }
  function open(mode, opt) {
    mode = mode || 'shop'; opt = opt || {};
    try { PC.UI.closeDialog(); PC.UI.closePanel(); } catch (e) { }
    ui.open = true; ui.mode = mode;
    ui.tab = opt.tab || (mode === 'salon' ? 'hair' : 'top');
    ui.zone = opt.zone || '';
    ui.view = opt.view === 'receipt' ? 'receipt' : 'list';
    ui.sel = ''; ui.entry = Object.assign({}, A.state().eq);
    ui.temp = Object.assign({}, A.state().eq);
    const ov = $('avatarOverlay'); if (ov) {
      ov.classList.remove('hidden');
      const w = ov.querySelector('.av-wrap');
      if (w) w.className = 'av-wrap mode-' + mode;   // 两套界面各自的配色
    }
    const app = $('app'); if (app) app.classList.add('avatar-ui-mode');
    render();
    sfx('bag');
  }
  function close() {
    ui.open = false; ui.temp = null; ui.pendingStart = null;
    ui.view = 'list'; ui.zone = '';
    const ov = $('avatarOverlay'); if (ov) ov.classList.add('hidden');
    const app = $('app'); if (app) app.classList.remove('avatar-ui-mode');
    try { PC.UI.updateHUD(); } catch (e) { }
    sfx('click');
  }

  /* ---------------- 渲染 ---------------- */
  function tabs() {
    if (ui.mode === 'salon') {
      return [{ id: 'hair', n: '✂ 发型' }, { id: 'hairColor', n: '🎨 发色' }];
    }
    return DATA.SLOTS.map(s => ({ id: s.id, n: s.icon + ' ' + s.name }));
  }
  function rows() {
    const a = A.state();
    if (ui.mode === 'salon') {
      return (ui.tab === 'hair' ? DATA.HAIRS : DATA.COLORS).map(x => {
        const key = ui.tab === 'hair' ? 'hairs' : 'colors';
        return { id: x.id, name: x.name, note: x.note, price: x.price,
          owned: a[key].indexOf(x.id) >= 0, worn: a.eq[ui.tab] === x.id, obj: x };
      });
    }
    return DATA.inSlot(ui.tab).map(it => ({
      id: it.id, name: it.name, note: it.note, price: it.price,
      owned: a.owned.indexOf(it.id) >= 0, worn: a.eq[ui.tab] === it.id, obj: it
    }));
  }
  function render() {
    if (!ui.open) return;
    const a = A.state(), d = St.d();
    const wrap = $('avatarOverlay');
    const rec = $('avReceipt'), body = wrap && wrap.querySelector('.av-body');
    if (rec && body) {
      rec.classList.toggle('hidden', ui.view !== 'receipt');
      body.style.display = ui.view === 'receipt' ? 'none' : '';
    }
    if (ui.view === 'receipt') {
      renderReceipt();
      return;
    }
    const salon = ui.mode === 'salon', fitting = ui.mode === 'fitting';
    const title = salon ? '转角理发店 · 发型册' : fitting ? '试衣间 · 换上今天这身' : '霍尔德比 · 形象衣柜';
    const sub = ui.zone
      ? '🛍 ' + ui.zone + ' · 这一排随便试，满意了再买，买下自动存档'
      : salon ? '点一款先看镜子，满意了再剪 / 再染'
        : fitting ? '这里只换你已经买下的衣服；想添新的去收银台'
          : '点一件先试穿，满意了再买 · 买下自动穿上、自动存档';
    const box = $('avatarOverlay'); if (!box) return;
    box.querySelector('.av-head h2').textContent = title;
    box.querySelector('.av-head small').textContent = sub;
    box.querySelector('.av-money').textContent = '余额 ' + U.money(d.money) + '　·　已购 ' + a.owned.length + ' 件';

    /* 分类 */
    const tb = $('avTabs');
    tb.innerHTML = tabs().map(t =>
      '<button class="av-tab' + (ui.tab === t.id ? ' on' : '') + '" data-tab="' + t.id + '">' + esc(t.n) +
      '<small>' + (t.id === 'hair' ? DATA.HAIRS.length + ' 款' : t.id === 'hairColor' ? DATA.COLORS.length + ' 色'
        : DATA.inSlot(t.id).length + ' 件') + '</small></button>').join('');
    tb.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); ui.tab = b.dataset.tab; ui.sel = ''; sfx('click'); render();
    }));

    /* 列表 */
    const list = $('avList');
    const listRows = rows().filter(r => !(fitting && !r.owned));
    list.innerHTML = listRows.length ? listRows.map(r =>
      '<button class="av-row' + (ui.sel === r.id ? ' sel' : '') + (r.worn ? ' worn' : '') + '" data-id="' + r.id + '">' +
      '<canvas width="30" height="38" data-icon="' + r.id + '"></canvas>' +
      '<span class="av-row-t"><b>' + esc(r.name) + '</b><small>' + esc(r.note) + '</small></span>' +
      '<span class="av-row-p">' + (r.worn ? '穿戴中' : r.owned ? '已拥有' : U.money(r.price)) + '</span></button>'
    ).join('') : '<div class="av-empty">这一格还空着。<br>去收银台挑一件吧。</div>';
    list.querySelectorAll('canvas[data-icon]').forEach(cv => {
      const r = listRows.find(q => q.id === cv.dataset.icon); if (!r) return;
      if (salon) {
        if (ui.tab === 'hair') A.drawHairIcon(cv, r.obj, a.eq.hairColor || 'hc_black');
        else A.drawColorIcon(cv, r.obj);
      } else A.drawItemIcon(cv, r.obj);
    });
    list.querySelectorAll('.av-row').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); ui.sel = b.dataset.id; sfx('click'); applyTemp(); render();
    }));

    /* 大预览 */
    const pv = $('avPreview');
    const o = { eq: ui.temp || a.eq, gender: a.gender || 'm', skin: '#f2c39a' };
    if (salon) A.drawHead(pv, o, 0); else A.drawPreview(pv, o, 0);
    const cur = rows().find(r => r.id === ui.sel) || null;
    $('avCur').innerHTML = cur
      ? '<b>' + esc(cur.name) + '</b><small>' + esc(cur.note) + '</small>' +
        '<span>' + (cur.worn ? '当前正穿着' : cur.owned ? '已拥有 · 点右边穿上' : '未购买 · 可先试穿看样式') + '</span>'
      : '<b>当前这身</b><small>' + esc(A.summary().desc || '还没挑衣服') + '</small><span>点左边任意一件，先看样式</span>';
    renderActions();
  }
  function applyTemp() {
    if (!ui.sel) return;
    const a = A.state();
    ui.temp = Object.assign({}, a.eq);
    if (ui.mode === 'salon') ui.temp[ui.tab] = ui.sel;
    else ui.temp[ui.tab] = ui.sel;
  }
  /* ---------------- 购物小票 ---------------- */
  function renderReceipt() {
    const rec = $('avReceipt'); if (!rec) return;
    const list = A.receipts(20), d = St.d();
    const total = list.reduce((s, r) => s + (r.price || 0), 0);
    const head = $('avatarOverlay').querySelector('.av-head');
    if (head) {
      head.querySelector('h2').textContent = '霍尔德比 · 购物小票';
      head.querySelector('small').textContent = '最近 ' + list.length + ' 笔 · 谢谢惠顾';
      head.querySelector('.av-money').textContent = '共 ' + list.length + ' 件 · 累计 ' + U.money(total);
    }
    let h = '<div class="rc-head"><b>HONER WARDROBE</b>' +
      '<small>迂龙路 · 两层玻璃卖场 · 收银台 RECEIPT</small>' +
      '<small>D' + d.day + ' · 自助挑选 · 买下即存档</small></div>';
    if (!list.length) {
      h += '<div class="rc-empty">这张小票还是空的。<br>去货架挑一件，买下就会打在这儿。</div>';
    } else {
      list.forEach(r => {
        const mt = Math.floor(r.minute || 0);
        const mm = String(Math.floor(mt / 60)).padStart(2, '0') + ':' +
          String(mt % 60).padStart(2, '0');
        h += '<div class="rc-row"><i>D' + r.day + ' ' + mm + '</i><span>' + esc(r.name) +
          '</span><b>' + U.money(r.price) + '</b></div>';
      });
    }
    h += '<div class="rc-total"><span>合计（最近 ' + list.length + ' 笔）</span><span>' + U.money(total) + '</span></div>';
    h += '<div class="rc-foot">＊ 已装进购物袋，衣服留在衣柜里随时能换回 ＊<br>欢迎再次光临 · HONER WARDROBE</div>';
    h += '<button class="rc-back" data-act="back">← 回到货架继续逛</button>';
    rec.innerHTML = h;
    const bk = rec.querySelector('[data-act="back"]');
    if (bk) bk.addEventListener('click', e => {
      e.stopPropagation(); ui.view = 'list'; sfx('click'); render();
    });
  }

  function renderActions() {
    const a = A.state(), salon = ui.mode === 'salon', fitting = ui.mode === 'fitting';
    const cur = rows().find(r => r.id === ui.sel) || null;
    const box = $('avActions'); if (!box) return;
    let h = '';
    if (cur) {
      if (salon) {
        const verb = ui.tab === 'hair' ? '剪这个发型' : '染这个发色';
        h += '<button class="av-btn main" data-act="do">' + verb +
          (cur.owned ? '（已会 · 换上）' : ' ' + U.money(cur.price)) + '</button>';
      } else if (!cur.owned && !fitting) {
        h += '<button class="av-btn main" data-act="buy">🛍 买下并穿上 · 装进购物袋 ' + U.money(cur.price) + '</button>';
      } else if (cur.owned) {
        h += '<button class="av-btn main" data-act="equip">' + (cur.worn ? '已经穿着' : '穿上这件') + '</button>';
      }
      if (!salon) h += '<button class="av-btn" data-act="off">脱下' + DATA.slotName(ui.tab) + '</button>';
    }
    h += '<div class="av-sep"></div>';
    if (!salon) {
      h += '<div class="av-label">搭配存档（自动保存，换设备也在）</div>';
      [0, 1, 2].forEach(i => {
        const p = a.presets[i];
        h += '<span class="av-preset"><button class="av-btn tiny" data-act="save" data-i="' + i + '" title="保存当前这身">存' + (i + 1) + '</button>' +
          '<button class="av-btn tiny" data-act="load" data-i="' + i + '"' + (p ? '' : ' disabled') + '>' +
          (p ? '读' + (i + 1) : '空') + '</button></span>';
      });
      h += '<button class="av-btn" data-act="random">🎲 从衣柜随手搭一套</button>';
      if (fitting) h += '<button class="av-btn" data-act="shop">去收银台添新衣服 →</button>';
      else h += '<button class="av-btn" data-act="oldshop">看看老货架（普通商品）</button>';
      h += '<button class="av-btn" data-act="receipt">🧾 购物小票 · 看看买过什么</button>';
      h += '<button class="av-btn" data-act="gender">↔ 改选主角性别（已买衣服都还在）</button>';
    } else {
      h += '<button class="av-btn" data-act="restore">恢复进店时的样子</button>';
      h += '<button class="av-btn" data-act="turn">▸ 转个方向看看后面</button>';
    }
    const doneTxt = salon ? '完成，合上发型册' : fitting ? '完成，走出试衣间' : '完成，收起衣柜';
    h += '<button class="av-btn ghost" data-act="done">' + doneTxt + '</button>';
    box.innerHTML = h;
    box.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); action(b.dataset.act, b.dataset.i);
    }));
  }
  let headDir = 0;
  function action(act, i) {
    const a = A.state(), salon = ui.mode === 'salon';
    const cur = rows().find(r => r.id === ui.sel) || null;
    let res = null;
    switch (act) {
      case 'buy': res = cur ? A.buy(cur.id) : null; break;
      case 'equip': res = cur ? A.equip(ui.tab, cur.id) : null; break;
      case 'do': res = cur ? (ui.tab === 'hair' ? A.cut(cur.id) : A.dye(cur.id)) : null; break;
      case 'off': res = A.unequip(ui.tab); break;
      case 'save': res = A.savePreset(i); break;
      case 'load': res = A.loadPreset(i); break;
      case 'random': res = A.randomOwned(); break;
      case 'restore': Object.assign(a.eq, ui.entry || {}); A.save(); res = { ok: true, msg: '恢复成进店时的样子' }; break;
      case 'turn': headDir = headDir ? 0 : 1; break;
      case 'shop': open('shop'); return;
      case 'receipt': ui.view = 'receipt'; sfx('bag'); render(); return;
      case 'back': ui.view = 'list'; sfx('click'); render(); return;
      case 'oldshop': close(); try { PC.UI.openShop('y_wardrobe'); } catch (e) { } return;
      case 'gender': {
        const back = ui.mode;
        close();
        chooseLayer(() => open(back));
        return;
      }
      case 'done': close(); return;
    }
    if (res) toast(res.msg);
    if (res && !res.ok) sfx('error'); else sfx('coin');
    /* 落盘后：预览同步真实穿戴，临时试穿态收回 */
    if (act !== 'turn') { ui.temp = Object.assign({}, A.state().eq); }
    else {
      const pv = $('avPreview');
      A.drawHead(pv, { eq: ui.temp, gender: a.gender }, headDir);
      return;
    }
    render();
  }

  /* ---------------- 事件绑定 ---------------- */
  function init() {
    const ch = $('avatarChoose');
    if (ch) {
      ch.addEventListener('click', e => { if (e.target === ch) e.stopPropagation(); });
      const ok = $('avcConfirm');
      if (ok) ok.addEventListener('click', e => {
        e.stopPropagation(); sfx('ok');
        A.choose(ui.genderPreview);
      });
      const m = $('avcCards');
      if (m) m.querySelectorAll('.avc-card').forEach(b => { /* renderChoose 里重绑 */ });
    }
    const ov = $('avatarOverlay');
    if (ov) {
      ov.addEventListener('click', e => { if (e.target === ov) close(); });
      const x = $('avClose'); if (x) x.addEventListener('click', e => { e.stopPropagation(); close(); });
    }
    document.addEventListener('keydown', e => {
      const choosing = ch && !ch.classList.contains('hidden');
      if (choosing) {
        if (e.key === '1' || e.key === 'm' || e.key === 'M') { e.preventDefault(); e.stopPropagation(); A.choose('m'); }
        else if (e.key === '2' || e.key === 'f' || e.key === 'F' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); A.choose(ui.genderPreview); }
        return;
      }
      if (ui.open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }, true);

    /* 让主界面的 A 键 / 摇杆在形象界面打开时不误触街区 */
    if (PC.UI && PC.UI.isOpen && !PC.UI._avWrapped) {
      PC.UI._avWrapped = true;
      const orig = PC.UI.isOpen;
      PC.UI.isOpen = function () { return isOpen() || orig.call(this); };
    }
  }

  PC.AvatarUI = {
    open, close, isOpen, chooseLayer, closeChoose, render, init,
    get ui() { return ui; },
    set _pendingStart(v) { ui.pendingStart = v; },
    get _pendingStart() { return ui.pendingStart; }
  };
  /* ---------------- v3.18.1 · 店里的三个购物入口 ---------------- */
  function openShelf(slot, floor) {
    const s = DATA.SLOTS.find(q => q.id === slot) || DATA.SLOTS[0];
    open('shop', {
      tab: s.id,
      zone: (Number(floor) === 2 ? '2F 精选 · ' : '1F ') + s.name + '区 · ' + s.icon
    });
  }
  function guide() {
    /* 店员从「还没买过的」里随机挑三件，按 A 直接去对应货架 */
    const a = A.state();
    const pool = DATA.ITEMS.filter(it => a.owned.indexOf(it.id) < 0);
    const picks = pool.slice().sort(() => Math.random() - .5).slice(0, 3);
    const text = picks.length
      ? '「今天刚上的几件，都还没进你衣柜呢。」\n店员把三件搭在手臂上：\n' +
        picks.map((it, i) => '　' + (i + 1) + '）' + it.name + '　' + U.money(it.price) +
          '　·　' + DATA.slotName(it.slot) + '区\n　　' + it.note).join('\n') +
        '\n试穿不收钱，满意了再拿去收银台。'
      : '「你衣柜里那几件挺会搭的。」\n店员笑着把新到的色卡收起来：今天没什么可推荐的了。';
    const opts = picks.map(it => ({
      label: '去看看「' + it.name + '」 →',
      note: DATA.slotName(it.slot) + '区 · ' + U.money(it.price),
      onPick: () => { openShelf(it.slot, 1); return '__close'; }
    }));
    opts.push({ label: '先自己逛逛', onPick: () => '__close' });
    try { PC.UI.showDialog({ title: '🧑‍✂️ 霍尔德比 · 店员推荐', text, options: opts }); } catch (e) { }
  }
  function receipt() { open('shop', { view: 'receipt' }); }

  PC.AvatarShop = {
    openShop: () => open('shop'), openFitting: () => open('fitting'),
    openSalon: () => open('salon'), openShelf, guide, receipt
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
