/* yulong-acw.js —— 迂龙路全面升级（v3.14）
   1. 底排店铺整体上移，最底下一条改成「ACW 机场联络线」高架车站：
      双线轨道 + 岛式站台 + 屏蔽门 + 雨棚 + 桥墩，列车按 26 秒一轮
      驶入 → 停站开门 → 关门驶出，到站屏跟着倒计时。
   2. 底排五家门面全部重画：迂龙路地铁站（到站 LED）、迂广地铁商务公司
      （投放广告 / 开商铺，真功能）、迂龙大排档（金龙红柱重檐）、
      星降电信（纯装饰不可进）、ACW 机场联络线（两格宽进站口）。
   3. ACW 内部：一层大厅（售票 / 闸机 / 线路图 / 左右自动扶梯），
      二层双岛式站台 S1（迂龙路方向）与 S2（落华城方向）。
   4. 图纸上的线路图、S1/S2 站台方向、广告招租、保安亭全部保留。
*/
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;

  const GOLD = '#ffcf3f', GOLD2 = '#ffe6a0', GOLDD = '#a8761a';
  const RED = '#b62026', RED2 = '#e2564d', INK = '#1b1c3a';
  const S1 = '#2f6fd0', S2 = '#d8412f', CYAN = '#7fe0c8';
  const PERIOD = 26, ARRIVE = 12, DWELL_END = 19, OUT_END = 24;
  const PLAT_CX = 48;                 // 高架站站台中心（tile）
  const TRAIN_W = 24;                 // 列车长（tile）

  /* ---------------- 基础绘制原语 ---------------- */
  function R(ctx, x, y, w, h, c) { D.rect(ctx, x, y, w, h, c); }
  function F(ctx, x, y, w, h, c, t) { D.frame(ctx, x, y, w, h, c, t || 1); }
  function X(ctx, s, x, y, z, c, a, b) { D.text(ctx, s, x, y, z, c, a, b); }
  function L(ctx, x1, y1, x2, y2, c, w) { D.line(ctx, x1, y1, x2, y2, c, w || 1); }
  function O(ctx, x, y, r, c) { D.circle(ctx, x, y, r, c); }
  function grad(ctx, x, y, w, h, c1, c2, vertical) {
    const g = ctx.createLinearGradient(x, y, vertical === false ? x + w : x, vertical === false ? y : y + h);
    g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function panel(ctx, x, y, w, h, fill, border, cut) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(8,10,24,.35)');
    R(ctx, x, y, w, h, border || INK);
    R(ctx, x + 2, y + 2, w - 4, h - 4, fill || '#f4f1e4');
    if (cut) { R(ctx, x + 2, y + 2, 6, 2, border || INK); R(ctx, x + w - 8, y + h - 4, 6, 2, border || INK); }
  }
  function scan(ctx, x, y, w, h, a) {
    for (let i = 0; i < h; i += 3) R(ctx, x, y + i, w, 1, 'rgba(140,220,255,' + (a || .05) + ')');
  }
  function dots(ctx, x, y, w, h, c, seed) {
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2)
      if (U.noise2(i + x, j + y, seed || 7) > .82) R(ctx, x + i, y + j, 1, 1, c);
  }
  function ad() {
    try { const b = PC.State.d().metroBiz; return b && b.ad && (b.adExpire || 0) >= (PC.State.d().day || 1) ? b.ad : ''; }
    catch (e) { return ''; }
  }
  function shopName() {
    try { const b = PC.State.d().metroBiz; return b && b.shop ? b.shop : ''; }
    catch (e) { return ''; }
  }
  function goods() {
    try { return !!(PC.State.d().flags || {}).acwTicket; } catch (e) { return false; }
  }
  function mmss(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return U.pad2(Math.floor(sec / 60)) + ':' + U.pad2(sec % 60);
  }

  /* ---------------- 列车时刻：全场景共用一台钟 ---------------- */
  function trainClock(tm, offset) {
    tm = (tm || 0) + (offset || 0);
    let ph = tm % PERIOD; if (ph < 0) ph += PERIOD;
    let cx, doors = 0, state;
    if (ph < 4) { cx = 112; state = 'wait'; }
    else if (ph < ARRIVE) {
      const k = (ph - 4) / (ARRIVE - 4);
      cx = 112 + (PLAT_CX - 112) * (1 - Math.pow(1 - k, 2)); state = 'in';
    }
    else if (ph < DWELL_END) {
      cx = PLAT_CX;
      doors = U.clamp(Math.min((ph - ARRIVE - .5) / .8, (DWELL_END - ph - .6) / .8), 0, 1);
      state = 'dwell';
    }
    else if (ph < OUT_END) {
      const k = (ph - DWELL_END) / (OUT_END - DWELL_END);
      cx = PLAT_CX + (-24 - PLAT_CX) * (k * k); state = 'out';
    } else { cx = -24; state = 'wait'; }
    const countdown = ph < ARRIVE ? ARRIVE - ph : PERIOD - ph + ARRIVE;
    const label = state === 'dwell' ? '列车停站中　DWELL'
      : state === 'in' ? '即将进站　ARRIVING'
        : state === 'out' ? '列车已离站　DEPARTED' : '候车　STANDBY';
    return { ph, cx, doors, state, countdown, label, night: false };
  }

  /* ---------------- LED 到站屏 / 广告屏 ---------------- */
  function led(ctx, x, y, w, h, t, opt) {
    opt = opt || {};
    const night = t.night || false;
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.45)');
    R(ctx, x, y, w, h, '#263043');
    R(ctx, x + 1, y + 1, w - 2, h - 2, '#050b16');
    F(ctx, x, y, w, h, opt.frame || '#4a6b8a', 1);
    if (opt.title) {
      R(ctx, x + 2, y + 2, w - 4, 9, '#0d2340');
      X(ctx, opt.title, x + 5, y + 3, 6, '#8fd8ff', 'left', true);
    }
    const ty = y + (opt.title ? 13 : 5);
    if (opt.big) X(ctx, opt.big, x + 5, ty, opt.bigSize || 11, opt.bigColor || GOLD, 'left', true);
    if (opt.sub) X(ctx, opt.sub, x + 5, ty + (opt.big ? 15 : 8), 6, '#7fe0c8');
    if (opt.right) X(ctx, opt.right, x + w - 5, y + 4, 6, '#ffcf8a', 'right', true);
    /* 滚动条：玩家广告优先，其次默认招商 */
    if (opt.scroll !== false && h > 30) {
      const yy = y + h - 10;
      const s = ad() ? '◆ 玩家投放　' + ad() + '　◆　' : '';
      const strip = s + '◆ ACW 机场联络线　下一站 龙川路　◆　广告位招租 AD SPACE　◆　迂龙路 YULONG ROAD　◆　';
      ctx.save(); ctx.beginPath(); ctx.rect(x + 3, yy - 1, w - 6, 9); ctx.clip();
      ctx.font = '7px "Courier New","WenQuanYi Micro Hei",monospace';
      const sw = Math.max(180, ctx.measureText(strip).width);
      const off = ((t.time || 0) * 24) % sw;
      X(ctx, strip, x + 4 - off, yy, 7, ad() ? GOLD : '#6fd8c0');
      X(ctx, strip, x + 4 - off + sw, yy, 7, ad() ? GOLD : '#6fd8c0');
      ctx.restore();
    }
    scan(ctx, x + 2, y + 2, w - 4, h - 4, night ? .10 : .055);
    /* 运行指示灯 */
    O(ctx, x + w - 7, y + h - 5, 1.6, Math.floor((t.time || 0) * 1.6) % 2 ? '#ff6a5a' : '#7fe0a0');
  }

  /* ---------------- 图纸上的 ACW 线路图 ---------------- */
  const STATIONS = ['迂龙南路', '迂龙路', '龙川路', '迂龙北', 'T1', 'T2'];
  function lineMap(ctx, x, y, w, h, opt) {
    opt = opt || {};
    R(ctx, x + 2, y + 3, w, h, 'rgba(8,10,24,.4)');
    R(ctx, x, y, w, h, '#e9eef6');
    F(ctx, x, y, w, h, '#254a78', 2);
    R(ctx, x + 2, y + 2, w - 4, 13, '#173a66');
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 13, y + 8, 11);
    X(ctx, opt.title || 'ACW 机场联络线 · 线路图 LINE MAP', x + 22, y + 4, 7, '#dff1ff', 'left', true);
    X(ctx, 'AIRPORT CONNECTING LINE', x + w - 6, y + 5, 6, '#8fd8ff', 'right');
    const compact = h < 90;
    const y1 = y + (compact ? 30 : 40), y2 = y1 + (compact ? 12 : 18);
    const lx = x + 20, rx = x + w - 20, seg = (rx - lx) / (STATIONS.length - 1);
    /* 共线主线（S1 蓝 / S2 红双线并排） */
    R(ctx, lx - 12, y1 - 3, rx - lx + 24, 3, S1);
    R(ctx, lx - 12, y2 - 3, rx - lx + 24, 3, S2);
    /* 左端 S1 迂龙路方向分叉 / 右端 S2 落华城方向分叉 */
    L(ctx, lx, y1 - 2, lx - 12, y1 - 12, S1, 2);
    L(ctx, lx, y2 - 2, lx - 12, y2 + 12, S2, 2);
    L(ctx, rx, y1 - 2, rx + 12, y1 - 12, S1, 2);
    L(ctx, rx, y2 - 2, rx + 12, y2 + 12, S2, 2);
    X(ctx, '◀ S1 迂龙路', lx - 12, y1 - 22, 6, S1, 'left', true);
    X(ctx, '◀ 曙光路', lx - 12, y2 + 14, 6, S2, 'left', true);
    X(ctx, 'T1 / T2 航站楼 ▶', rx + 10, y1 - 22, 6, S1, 'right', true);
    X(ctx, 'S2 落华城 换乘 ▶', rx + 10, y2 + 14, 6, S2, 'right', true);
    STATIONS.forEach((s, i) => {
      const sx = lx + i * seg, here = i === 1;
      R(ctx, sx - 3, y1 - 8, 6, 14, '#fff');
      F(ctx, sx - 3, y1 - 8, 6, 14, here ? GOLD : '#254a78', here ? 2 : 1);
      if (here) { O(ctx, sx, y1 - 1, 4, '#fff'); O(ctx, sx, y1 - 1, 2.4, RED); }
      L(ctx, sx, y1 + 6, sx, y2 - 6, '#9fb2c8', 1);
      X(ctx, s, sx, y2 + 5, 6, here ? RED : '#33445c', 'center', here);
      if (i >= 4) { /* 小飞机 */
        R(ctx, sx - 5, y1 - 21, 10, 2, '#8fb0d0'); R(ctx, sx - 1, y1 - 24, 2, 5, '#8fb0d0');
      }
    });
    X(ctx, '● 本站 迂龙路 YULONG ROAD　·　换乘 1/2 号线 · 迂龙有轨电车 1 号线', x + 6, y + h - (compact ? 11 : 20), 6, '#254a78');
    if (!compact) {
      R(ctx, x + 6, y + h - 14, w - 12, 1, '#b9c9dc');
      X(ctx, '票价 ¥2　·　首班 06:00　·　末班 23:30　·　机场 T1 / T2 航班接驳', x + 6, y + h - 11, 6, '#5a6d86');
      X(ctx, '换乘图：迂龙南路 → 迂龙路 → 龙川路 → 迂龙北 → 赶飞机 T1 航站楼', x + 6, y + h - 31, 6, '#5a6d86');
    }
    dots(ctx, x + 2, y + 15, w - 4, h - 17, 'rgba(60,100,150,.06)', 21);
  }

  /* ---------------- 列车（俯视，六节编组） ---------------- */
  function train(ctx, cxTile, y, line, t, doors, opt) {
    opt = opt || {};
    const w = TRAIN_W * T, h = opt.h || 22;
    const x = cxTile * T - w / 2, yy = y - h / 2;
    const col = line === 's1' ? S1 : S2, col2 = line === 's1' ? '#6fa8ef' : '#f08b6a';
    const night = t.night || false;
    if (x > 96 * T + 40 || x + w < -40) return;
    /* 轨上阴影 */
    R(ctx, x + 4, yy + h - 2, w - 8, 4, 'rgba(4,8,18,.35)');
    /* 车顶 / 车身 */
    R(ctx, x + 3, yy, w - 6, h, '#c8d2dc');
    R(ctx, x + 3, yy, w - 6, 3, '#eef4fa');
    R(ctx, x + 3, yy + h - 3, w - 6, 3, '#8896a4');
    R(ctx, x + 5, yy + 4, w - 10, h - 8, '#e9eef4');
    /* 色带 + 细金线 */
    R(ctx, x + 5, yy + 5, w - 10, 3, col);
    R(ctx, x + 5, yy + 8, w - 10, 1, col2);
    R(ctx, x + 5, yy + h - 6, w - 10, 1, '#b7c4d0');
    /* 车头车尾圆角（像素阶梯） */
    R(ctx, x, yy + 4, 5, h - 8, '#d5dee7'); R(ctx, x + 2, yy + 2, 4, h - 4, '#d5dee7');
    R(ctx, x + w - 5, yy + 4, 5, h - 8, '#d5dee7'); R(ctx, x + w - 6, yy + 2, 4, h - 4, '#d5dee7');
    /* 驾驶室窗 + 前灯 */
    R(ctx, x + 3, yy + 6, 7, h - 12, '#16273c');
    R(ctx, x + 4, yy + 7, 5, h - 15, night ? '#ffd98a' : '#4d7599');
    R(ctx, x + w - 10, yy + 6, 7, h - 12, '#16273c');
    O(ctx, x + 2, yy + h - 5, 1.6, '#fff3b0'); O(ctx, x + w - 2, yy + h - 5, 1.6, '#ff9a70');
    /* 目的地 LED */
    const dest = opt.dest || (line === 's1' ? 'T1 / T2 航站楼' : '落华城 LUOHUA');
    R(ctx, x + 11, yy + 3, 34, 6, '#0b1220');
    X(ctx, dest, x + 12, yy + 3.5, 5, '#ffcf6a');
    R(ctx, x + w - 45, yy + 3, 34, 6, '#0b1220');
    X(ctx, dest, x + w - 44, yy + 3.5, 5, '#ffcf6a');
    /* 六节车厢 */
    const carW = (w - 20) / 6;
    for (let c = 0; c < 6; c++) {
      const bx = x + 10 + c * carW;
      /* 连接处风挡 */
      if (c) { R(ctx, bx - 2, yy + 3, 3, h - 6, '#6f7d8a'); R(ctx, bx - 1, yy + 4, 1, h - 8, '#3f4b58'); }
      /* 车顶空调机组 */
      R(ctx, bx + carW * .22, yy + 1, carW * .4, 2, '#b4c0cc');
      R(ctx, bx + carW * .28, yy + 1, carW * .28, 1, '#dce6ee');
      /* 窗（带反光与乘客剪影） */
      for (let q = 0; q < 3; q++) {
        const wx = bx + 6 + q * (carW - 12) / 3, ww = (carW - 14) / 3;
        R(ctx, wx, yy + 10, ww, 7, '#1a2c42');
        R(ctx, wx + 1, yy + 11, ww - 2, 5, night ? '#f4d18a' : '#3a6288');
        R(ctx, wx + 1, yy + 11, 2, 5, 'rgba(190,230,255,.28)');
        if (U.noise2(c, q, 33) > .55) O(ctx, wx + ww / 2, yy + 14, 1.3, night ? '#8a5a30' : '#1b2b40');
      }
      /* 车门：两组双开滑门 */
      const dw = 7, dx = bx + carW / 2 - 9;
      for (let g = 0; g < 2; g++) {
        const gx = dx + g * 11;
        R(ctx, gx - 1, yy + 5, dw * 2 + 2, h - 8, '#c2ccd6');
        const open = doors * dw;
        R(ctx, gx, yy + 6, dw - open, h - 10, '#d9e3ea');
        R(ctx, gx + dw + open, yy + 6, dw - open, h - 10, '#d9e3ea');
        R(ctx, gx + dw - open, yy + 6, open * 2, h - 10, '#101a28');
        if (open > .8) R(ctx, gx + dw - open, yy + h - 8, open * 2, 2, GOLD);
        L(ctx, gx + dw, yy + 6, gx + dw, yy + h - 4, '#98a7b5', 1);
      }
      /* 车号 + 渊迂轨道交通标识 */
      X(ctx, opt.no || ('ACW ' + (line === 's1' ? '0742' : '0861')), bx + 3, yy + h - 6, 5, '#5d6c7a');
      if (PC.RailLogo && c % 2 === 0) PC.RailLogo.draw(ctx, bx + carW - 10, yy + h / 2, 12);
    }
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + w / 2, yy + h / 2, 14);
    /* 受电弓 / 车顶天线 */
    R(ctx, x + w / 2 - 8, yy - 2, 16, 2, '#8a97a4');
    L(ctx, x + w / 2 - 7, yy, x + w / 2 - 3, yy - 5, '#8a97a4', 1);
    L(ctx, x + w / 2 + 7, yy, x + w / 2 + 3, yy - 5, '#8a97a4', 1);
    L(ctx, x + w / 2 - 4, yy - 5, x + w / 2 + 4, yy - 5, '#aab6c1', 1);
    /* 行驶时的速度线 */
    if (opt.moving) {
      for (let i = 0; i < 6; i++) R(ctx, x - 8 - i * 5, yy + 4 + (i % 3) * 5, 5, 1, 'rgba(255,255,255,.45)');
    }
  }

  /* ---------------- 自动扶梯（俯视，台阶会动） ---------------- */
  function escalator(ctx, x, y, w, h, up, t, label) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.35)');
    R(ctx, x, y, w, h, '#2c3440');
    R(ctx, x + 3, y + 3, w - 6, h - 6, '#4a5462');
    /* 台阶横纹：随 time 滚动 */
    const step = 5, off = ((t.time || 0) * (up ? 16 : -16)) % step;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
    for (let i = -2; i < h / step + 2; i++) {
      const yy = y + i * step + (off < 0 ? off + step : off);
      R(ctx, x + 4, yy, w - 8, 2, '#6c7989');
      R(ctx, x + 4, yy + 2, w - 8, 1, '#252d38');
    }
    ctx.restore();
    /* 金色扶手两侧 */
    R(ctx, x, y, 3, h, GOLD); R(ctx, x + w - 3, y, 3, h, GOLD);
    R(ctx, x, y, 3, 2, GOLD2); R(ctx, x + w - 3, y + h - 2, 3, 2, GOLD2);
    /* 上下端平台与运行灯 */
    R(ctx, x + 2, y + (up ? h - 5 : 0), w - 4, 5, '#333d49');
    R(ctx, x + 2, y + (up ? 0 : h - 5), w - 4, 5, '#333d49');
    O(ctx, x + w / 2 - 6, y + (up ? 3 : h - 3), 1.6, Math.floor((t.time || 0) * 2) % 2 ? '#8fffc0' : '#3a7a58');
    X(ctx, up ? '▲' : '▼', x + w / 2, y + h / 2 - 5, 10, '#dff1ff', 'center', true);
    if (label) X(ctx, label, x + w / 2, y + h + 2, 6, '#cfe2f2', 'center', true);
  }

  /* ---------------- 中华风：盘龙红柱 / 灯笼 / 石狮 / 重檐 ---------------- */
  function dragonPillar(ctx, x, y, h, t, flip) {
    const w = 12;
    R(ctx, x + 2, y + 3, w, h, 'rgba(20,4,4,.4)');
    grad(ctx, x, y, w, h, '#e0554a', '#7c1116', false);
    R(ctx, x + 1, y, 2, h, '#ff8a72');
    R(ctx, x + w - 3, y, 2, h, '#5c0d12');
    /* 柱础 / 柱顶 */
    R(ctx, x - 2, y + h - 6, w + 4, 6, '#c9c2ad'); R(ctx, x - 2, y + h - 6, w + 4, 2, '#efe8d2');
    R(ctx, x - 2, y, w + 4, 5, '#b08a2e'); R(ctx, x - 2, y, w + 4, 2, GOLD2);
    /* 金龙：沿柱身绕 4 圈，用小方块勾出龙身 + 鳞 */
    const segs = 46;
    for (let i = 0; i < segs; i++) {
      const k = i / segs, yy = y + 6 + k * (h - 14);
      const xx = x + w / 2 + Math.sin(k * Math.PI * 4 + (flip ? 1.2 : 0)) * (w * .36);
      const c = i % 5 === 0 ? GOLD2 : (i % 2 ? GOLD : '#d29a22');
      R(ctx, xx - 1.5, yy, 3, 2, c);
      if (i % 4 === 0) R(ctx, xx + (i % 8 ? 2 : -4), yy + 1, 2, 1, '#a8761a');
    }
    /* 龙首（柱顶）：角 / 眼 / 须 / 张口 */
    const hx = x + w / 2 + (flip ? -3 : 3), hy = y + 8;
    R(ctx, hx - 3, hy - 3, 7, 5, GOLD); R(ctx, hx - 3, hy - 3, 7, 1, GOLD2);
    R(ctx, hx - 4, hy - 6, 2, 3, '#d29a22'); R(ctx, hx + 3, hy - 6, 2, 3, '#d29a22');
    O(ctx, hx - 1, hy - 1, .9, '#3a1a05'); O(ctx, hx + 2, hy - 1, .9, '#3a1a05');
    R(ctx, hx - 4, hy + 2, 9, 1, '#e8b64a');
    L(ctx, hx - 4, hy + 1, hx - 8, hy - 1, GOLD2, 1);
    L(ctx, hx + 5, hy + 1, hx + 9, hy + 3, GOLD2, 1);
    /* 龙爪 */
    for (let q = 0; q < 3; q++) {
      const yy = y + 20 + q * (h - 34) / 2;
      R(ctx, x - 3 + (q % 2 ? w + 1 : 0), yy, 4, 1, GOLD);
      R(ctx, x - 3 + (q % 2 ? w + 1 : 0), yy + 2, 3, 1, '#d29a22');
    }
  }
  function lantern(ctx, x, y, r, t, night, word) {
    if (night) O(ctx, x, y, r * 2.1, 'rgba(255,190,80,.10)');
    R(ctx, x - 1, y - r - 5, 2, 5, '#8a6a20');
    O(ctx, x, y, r + 2, '#a11a1e');
    O(ctx, x, y, r, '#d8322e');
    O(ctx, x - r * .3, y - r * .2, r * .45, 'rgba(255,190,140,.35)');
    R(ctx, x - r - 1, y - 2, 2 * r + 2, 1, GOLD); R(ctx, x - r - 1, y + 1, 2 * r + 2, 1, GOLD);
    R(ctx, x - 1, y - r - 1, 2, 2 * r + 2, 'rgba(255,207,63,.55)');
    X(ctx, word || '宴', x, y - 3, 6, GOLD2, 'center', true);
    R(ctx, x - 1, y + r, 2, 5, '#ffcf3f');
    for (let i = 0; i < 3; i++) L(ctx, x - 2 + i * 2, y + r + 4, x - 2 + i * 2 + Math.sin((t.time || 0) * 3 + i) * 1.5, y + r + 9, '#e8a83a', 1);
  }
  function lion(ctx, x, y, s) {
    s = s || 1;
    const g = '#b9bdc4', g2 = '#8f949d', g3 = '#dedfe2';
    R(ctx, x - 5 * s, y - 2 * s, 12 * s, 3 * s, g2);  /* 底座 */
    R(ctx, x - 5 * s, y - 3 * s, 12 * s, 1 * s, g3);
    R(ctx, x - 2 * s, y - 9 * s, 6 * s, 7 * s, g);    /* 身 */
    R(ctx, x - 3 * s, y - 14 * s, 7 * s, 6 * s, g);   /* 头 */
    R(ctx, x - 4 * s, y - 16 * s, 3 * s, 3 * s, g2); R(ctx, x + 2 * s, y - 16 * s, 3 * s, 3 * s, g2);
    for (let i = 0; i < 3; i++) O(ctx, x - 2 * s + i * 2 * s, y - 13 * s, 1.4 * s, g3);
    O(ctx, x - 1 * s, y - 12 * s, .9 * s, '#2b2b3a'); O(ctx, x + 2 * s, y - 12 * s, .9 * s, '#2b2b3a');
    R(ctx, x - 1 * s, y - 10 * s, 3 * s, 2 * s, g2);
    R(ctx, x - 3 * s, y - 3 * s, 3 * s, 2 * s, g3); R(ctx, x + 1 * s, y - 3 * s, 3 * s, 2 * s, g3);
    O(ctx, x + 5 * s, y - 5 * s, 2 * s, g3);           /* 绣球 */
    R(ctx, x + 4 * s, y - 6 * s, 2 * s, 1 * s, g2);
  }
  function tiledRoof(ctx, x, y, w, h, t) {
    /* 重檐：上檐 + 下檐，金色琉璃瓦一排排 */
    for (let layer = 0; layer < 2; layer++) {
      const ry = y + layer * (h / 2), rh = h / 2;
      R(ctx, x - 6, ry, w + 12, rh, '#8a5a12');
      grad(ctx, x - 6, ry, w + 12, rh, '#f6cf5a', '#b8801c', true);
      R(ctx, x - 6, ry, w + 12, 2, GOLD2);
      for (let i = 0; i < w + 12; i += 6) {
        R(ctx, x - 6 + i, ry + 3, 4, rh - 5, '#d8a52f');
        R(ctx, x - 6 + i + 1, ry + 3, 1, rh - 5, '#ffe6a0');
        O(ctx, x - 6 + i + 2, ry + rh - 4, 1.4, '#a8761a');
      }
      R(ctx, x - 6, ry + rh - 3, w + 12, 3, '#6d4210');
      /* 屋脊与鸱吻 */
      R(ctx, x - 8, ry - 2, w + 16, 3, '#8a5a12');
      R(ctx, x - 8, ry - 2, w + 16, 1, GOLD2);
      R(ctx, x - 10, ry - 5, 4, 5, GOLD); R(ctx, x + w + 6, ry - 5, 4, 5, GOLD);
      if (layer === 0) { /* 中央宝顶 */
        R(ctx, x + w / 2 - 2, ry - 8, 4, 6, GOLD); O(ctx, x + w / 2, ry - 9, 2.4, GOLD2);
      }
    }
    /* 檐下斗拱彩画 */
    for (let i = 0; i < w; i += 12) {
      R(ctx, x + i, y + h - 4, 8, 4, '#1f6b5e');
      R(ctx, x + i + 2, y + h - 3, 4, 2, '#2b4f8f');
      O(ctx, x + i + 4, y + h - 2, 1.2, GOLD);
    }
  }

  /* ================================================================
     一、主场景底排五家门面（覆盖在默认 building 之上）
     ================================================================ */
  function facadeMetro(ctx, x, y, w, h, t) {
    const c = trainClock(t.time);
    R(ctx, x, y, w, h, '#20406a');
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#2c5686');
    /* 玻璃雨棚（斜切钢架） */
    R(ctx, x - 2, y, w + 4, 16, '#173454');
    grad(ctx, x, y + 2, w - 4, 12, '#4e86b8', '#224c78', true);
    for (let i = 0; i < w; i += 12) L(ctx, x + i, y + 2, x + i + 8, y + 14, 'rgba(220,245,255,.22)', 1);
    F(ctx, x - 2, y, w + 4, 16, '#0d2642', 1);
    /* 到站 LED：用户要的「列车即将到的时间」 */
    led(ctx, x + 5, y + 3, w - 22, 27, t, {
      title: '列车到达 ARRIVAL / TRAIN',
      big: c.state === 'dwell' ? '00:00  停站中' : mmss(c.countdown) + '  即将到站',
      bigSize: 9, right: '1L'
    });
    /* 渊迂轨道交通主标（不再是随便一个 M 字牌） */
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + w - 10, y + 12, 26);
    /* 站名横牌 */
    R(ctx, x + 3, y + 31, w - 6, 13, '#12325c'); F(ctx, x + 3, y + 31, w - 6, 13, '#7fb4e0', 1);
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 14, y + 37, 18);
    X(ctx, '迂龙路站 · 北中 51  YULONG ROAD ST', x + w / 2 + 8, y + 33, 8, '#f0f8ff', 'center', true);
    X(ctx, '渊迂轨道交通 1号线　·　《谷园 晨楼东》', x + w / 2, y + 44, 6, '#a9cbe8', 'center');
    /* 下沉楼梯（斜线） */
    R(ctx, x + 6, y + 56, w - 12, h - 60, '#101f36');
    for (let i = 0; i < 9; i++) {
      const yy = y + 58 + i * ((h - 62) / 9);
      R(ctx, x + 8, yy, w - 16, 2, i % 2 ? '#2f5480' : '#3c6694');
      R(ctx, x + 8, yy + 2, w - 16, 1, '#0b1728');
    }
    R(ctx, x + w / 2 - 1, y + 56, 2, h - 60, 'rgba(255,207,63,.35)');
    /* 坑底三台闸机：明确这是进站口，不是一间店铺 */
    for (let i = 0; i < 3; i++) {
      const gx = x + 16 + i * (w - 38) / 3;
      R(ctx, gx, y + h - 24, 10, 9, '#1b3a5e'); F(ctx, gx, y + h - 24, 10, 9, '#4e86b8', 1);
      R(ctx, gx + 2, y + h - 22, 6, 2, i === 1 ? '#4caf7d' : '#7fa8cc');
    }
    X(ctx, '⬇ 1号线站台 / 换乘 ACW · 按 A 进站', x + w / 2, y + h - 11, 6, '#7fe0c8', 'center', true);
    /* 扶手、灯 */
    R(ctx, x + 4, y + 54, 3, h - 58, GOLD); R(ctx, x + w - 7, y + 54, 3, h - 58, GOLD);
    O(ctx, x + 8, y + 34, 1.5, '#fff3b0'); O(ctx, x + w - 8, y + 34, 1.5, '#fff3b0');
    /* 玩家投的广告，挂在出入口侧墙 */
    if (ad()) { R(ctx, x + 3, y + 47, w - 6, 8, '#0b1220'); X(ctx, '◆ ' + ad().slice(0, 16), x + 5, y + 48, 6, GOLD, 'left', true); }
  }

  function facadeBiz(ctx, x, y, w, h, t) {
    R(ctx, x, y, w, h, '#3a3c46');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#4a4f5c', '#242833', true);
    /* 玻璃幕墙竖框 */
    for (let i = 0; i < w; i += 14) {
      R(ctx, x + i, y + 2, 2, h - 4, '#8d95a4');
      R(ctx, x + i + 2, y + 3, 11, h - 6, 'rgba(120,170,205,.16)');
      L(ctx, x + i + 3, y + h - 8, x + i + 11, y + 6, 'rgba(220,240,255,.10)', 1);
    }
    /* 金色公司招牌 */
    R(ctx, x + 3, y + 3, w - 6, 22, '#1b2030'); F(ctx, x + 3, y + 3, w - 6, 22, GOLD, 1);
    R(ctx, x + 5, y + 5, w - 10, 18, '#20263a');
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 14, y + 14, 18);
    X(ctx, '迂广地铁商务公司', x + w / 2 + 9, y + 6, 9, GOLD2, 'center', true);
    X(ctx, 'YULONG METRO BUSINESS CO.', x + w / 2 + 9, y + 17, 6, '#c9b071', 'center');
    /* 滚动广告 LED（优先玩家广告） */
    led(ctx, x + 4, y + 28, w - 8, 22, t, { title: 'METRO AD / 广告位', scroll: true });
    /* 玻璃门 + 招商立牌 */
    R(ctx, x + 7, y + 54, w - 14, h - 58, '#101a2c');
    R(ctx, x + 9, y + 56, w - 18, h - 62, '#2f5273');
    L(ctx, x + 9, y + 56, x + w - 9, y + h - 6, 'rgba(220,245,255,.30)', 2);
    R(ctx, x + w / 2 - 1, y + 54, 2, h - 58, GOLD);
    R(ctx, x + 3, y + 51, w - 6, 3, GOLD);
    X(ctx, '地铁旺铺招商 · 广告投放 · 商铺经营', x + w / 2, y + h - 10, 6, '#ffe6a0', 'center', true);
    /* 门口立牌 */
    panel(ctx, x + 3, y + h - 26, 26, 22, '#f4f1e4', GOLD, true);
    X(ctx, '招租', x + 16, y + h - 24, 7, RED, 'center', true);
    X(ctx, 'LEASE', x + 16, y + h - 15, 6, '#5a4a20', 'center');
    if (shopName()) {
      R(ctx, x + w - 40, y + 28, 36, 12, '#7a1d1d');
      X(ctx, shopName().slice(0, 6), x + w - 22, y + 30, 7, GOLD2, 'center', true);
    }
  }

  function facadeDang(ctx, x, y, w, h, t) {
    const night = t.night || false;
    /* 朱红墙 */
    R(ctx, x, y, w, h, '#7c1518');
    grad(ctx, x + 2, y + 30, w - 4, h - 32, '#c02a24', '#8c1b1a', true);
    F(ctx, x, y, w, h, '#5d1013', 2);
    /* 重檐 */
    tiledRoof(ctx, x + 4, y, w - 8, 30, t);
    /* 匾额 */
    const bw = Math.min(w - 40, 104), bx = x + (w - bw) / 2;
    R(ctx, bx - 3, y + 32, bw + 6, 23, '#3a220c');
    F(ctx, bx - 3, y + 32, bw + 6, 23, GOLD, 2);
    R(ctx, bx, y + 35, bw, 17, '#171008');
    X(ctx, '迂 龙 大 排 档', bx + bw / 2, y + 37, 12, GOLD2, 'center', true);
    X(ctx, 'YULONG GRAND RESTAURANT · 始创 1997', bx + bw / 2, y + 50, 5, '#c9a650', 'center');
    /* 两根盘龙红柱 */
    dragonPillar(ctx, x + 5, y + 55, h - 60, t, false);
    dragonPillar(ctx, x + w - 17, y + 55, h - 60, t, true);
    /* 格扇大门 */
    const dw = Math.min(w - 48, 62), dx = x + (w - dw) / 2;
    R(ctx, dx - 3, y + 56, dw + 6, h - 60, '#4a100f');
    R(ctx, dx, y + 58, dw, h - 64, night ? '#8a4a1c' : '#a85a22');
    for (let q = 0; q < 4; q++) {
      const gx = dx + 2 + q * (dw - 4) / 4, gw = (dw - 4) / 4;
      R(ctx, gx, y + 60, gw - 2, h - 68, '#7a2418');
      R(ctx, gx + 1, y + 62, gw - 4, h - 72, '#3a160e');
      for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
        const cx = gx + 3 + i * (gw - 9), cy = y + 65 + j * 9;
        L(ctx, cx, cy, cx + (gw - 9) / 2, cy + 4, '#d8a94a', 1);
        L(ctx, cx + (gw - 9) / 2, cy + 4, cx + gw - 9, cy, '#d8a94a', 1);
      }
      O(ctx, gx + gw - 4, y + 84, 2, GOLD);
    }
    /* 门内暖光 / 蒸汽 */
    if (night) R(ctx, dx + 2, y + h - 10, dw - 4, 6, 'rgba(255,190,80,.28)');
    /* 灯笼 ×4 */
    [[x + 22, y + 44], [x + w - 22, y + 44], [x + 38, y + 45], [x + w - 38, y + 45]].forEach((q, i) =>
      lantern(ctx, q[0], q[1], 5, t, night, i % 2 ? '宴' : '福'));
    /* 石狮 */
    lion(ctx, x + 23, y + h - 6, 1); lion(ctx, x + w - 23, y + h - 6, 1);
    /* 台阶 + 红毯 */
    R(ctx, dx - 8, y + h - 6, dw + 16, 6, '#c9c2ad');
    R(ctx, dx - 4, y + h - 5, dw + 8, 2, '#8b1720');
    R(ctx, dx - 2, y + h - 4, dw + 4, 1, '#c23a34');
    /* 侧墙雕花窗 + 金字 */
    R(ctx, x + 20, y + 60, 18, 20, '#5d1414'); F(ctx, x + 20, y + 60, 18, 20, GOLDD, 1);
    R(ctx, x + w - 38, y + 60, 18, 20, '#5d1414'); F(ctx, x + w - 38, y + 60, 18, 20, GOLDD, 1);
    [x + 20, x + w - 38].forEach(px => {
      for (let i = 0; i < 4; i++) L(ctx, px + 2, y + 62 + i * 5, px + 16, y + 62 + i * 5, '#a8761a', 1);
      L(ctx, px + 9, y + 61, px + 9, y + 79, '#a8761a', 1);
    });
    X(ctx, '客栈里边请', x + 29, y + 82, 6, GOLD2, 'center', true);
    X(ctx, '客万里迎春', x + w - 29, y + 82, 6, GOLD2, 'center', true);
    /* 今日爆款立牌 + 动态蒸汽 */
    panel(ctx, x + w / 2 - 27, y + h - 24, 54, 20, '#f4e7c0', GOLDD, true);
    X(ctx, '今日爆款 · 迂龙三黄鸡', x + w / 2, y + h - 22, 6, RED, 'center', true);
    X(ctx, '¥32 / 份', x + w / 2, y + h - 13, 7, '#8a5a12', 'center', true);
    for (let i = 0; i < 5; i++) {
      const sy = y + 58 - ((t.time || 0) * 12 + i * 9) % 26;
      O(ctx, x + w / 2 - 14 + i * 7, sy, 1.6 + (i % 2), 'rgba(255,245,220,.22)');
    }
  }

  function facadeTelecom(ctx, x, y, w, h, t) {
    /* 纯装饰：不能进入，卷帘门半拉 + 橱窗 */
    R(ctx, x, y, w, h, '#1d4a4a');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#2d7a76', '#16413f', true);
    R(ctx, x + 2, y + 2, w - 4, 20, '#0e3636');
    F(ctx, x + 2, y + 2, w - 4, 20, '#7fe0c8', 1);
    X(ctx, '星 降 电 信', x + w / 2, y + 4, 10, '#eafff9', 'center', true);
    X(ctx, 'STAR TELECOM  ·  1F', x + w / 2, y + 15, 6, '#8fd8d0', 'center');
    /* 5G 圆标 */
    O(ctx, x + 10, y + 10, 6, '#0e3636'); X(ctx, '5G', x + 10, y + 6, 6, '#7fe0c8', 'center', true);
    /* 橱窗：手机模型 + 号码段海报 */
    R(ctx, x + 5, y + 25, w - 10, 40, '#0c2b2c');
    F(ctx, x + 5, y + 25, w - 10, 40, '#5faea5', 1);
    for (let i = 0; i < 5; i++) {
      const px = x + 9 + i * ((w - 20) / 5);
      R(ctx, px, y + 31, 8, 15, '#16283c'); R(ctx, px + 1, y + 32, 6, 12, i % 2 ? '#3a6a92' : '#4b8fb5');
      R(ctx, px + 3, y + 46, 2, 2, '#9fb8c8');
    }
    R(ctx, x + 8, y + 50, w - 16, 11, '#e9f5f0');
    X(ctx, '130 / 186 / 199 号段 · 办理手机号', x + w / 2, y + 52, 6, '#1d5b58', 'center', true);
    X(ctx, '更换电话卡 · 网络办理', x + w / 2, y + 59, 6, '#1d5b58', 'center');
    /* 半拉卷帘 + 不营业告示 */
    R(ctx, x + 4, y + 66, w - 8, h - 70, '#243a44');
    for (let i = 0; i < h - 70; i += 4) { R(ctx, x + 4, y + 66 + i, w - 8, 2, '#3b5560'); R(ctx, x + 4, y + 68 + i, w - 8, 1, '#152630'); }
    R(ctx, x + 6, y + 68, w - 12, 12, '#f4f1e4'); F(ctx, x + 6, y + 68, w - 12, 12, '#8b9aa2', 1);
    X(ctx, '仅展示 · 不受理业务', x + w / 2, y + 70, 7, '#b62026', 'center', true);
    O(ctx, x + w - 8, y + 24, 1.6, Math.floor((t.time || 0) * 1.4) % 2 ? '#7fe0c8' : '#1d4a4a');
  }

  function facadeGate(ctx, x, y, w, h, t) {
    const night = t.night || false;
    const c = trainClock(t.time);
    R(ctx, x, y, w, h, '#14283f');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#22456b', '#0e1e33', true);
    /* 钢结构斜雨棚 */
    for (let i = 0; i < w; i += 16) {
      R(ctx, x + i, y, 2, h, 'rgba(150,190,225,.26)');
      L(ctx, x + i, y, x + i + 12, y + 16, 'rgba(190,225,255,.18)', 1);
    }
    R(ctx, x, y, w, 4, '#0c1b2c'); R(ctx, x, y, w, 1, '#9fc2e2');
    /* 顶部大标 */
    R(ctx, x + 3, y + 4, w - 6, 22, '#0a1a2c'); F(ctx, x + 3, y + 4, w - 6, 22, S1, 1);
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 20, y + 15, 20);
    X(ctx, 'ACW 机场联络线  AIRPORT CONNECTING LINE', x + 40, y + 7, 9, '#eaf6ff', 'left', true);
    X(ctx, '迂龙路站 YULONG ROAD  ·  T1 / T2 航站楼  ·  高架二层双岛式站台', x + 40, y + 18, 6, '#8fd0ff');
    /* 飞机小图标 */
    R(ctx, x + w - 32, y + 9, 20, 3, '#9fd0ff'); R(ctx, x + w - 24, y + 6, 3, 9, '#9fd0ff');
    R(ctx, x + w - 34, y + 7, 4, 7, '#9fd0ff');
    const midY = y + 29, midH = h - 33;
    /* 左 / 右两部可见扶梯 */
    escalator(ctx, x + 5, midY, 24, midH - 12, true, t, '');
    escalator(ctx, x + w - 29, midY, 24, midH - 12, true, t, '');
    X(ctx, '↑ 2F S1', x + 17, y + h - 16, 6, '#9fe0ff', 'center', true);
    X(ctx, '↑ 2F S2', x + w - 17, y + h - 16, 6, '#ffc2a8', 'center', true);
    /* 左侧信息区：线路图 + 到站 LED（上下叠放，不压门） */
    lineMap(ctx, x + 33, midY, 96, 34, { title: 'ACW 线路图 / LINE MAP' });
    led(ctx, x + 33, midY + 37, 96, 22, t, {
      title: '下一班 / NEXT TRAIN',
      big: c.state === 'dwell' ? '停站中　00:00' : mmss(c.countdown) + '　即将到站',
      bigSize: 8, scroll: false
    });
    X(ctx, 'S1 迂龙路 / T1·T2　·　S2 落华城', x + 81, y + h - 15, 6, '#9fd0ff', 'center', true);
    /* 中央玻璃自动门 */
    const gw = 44, gx = x + (w - gw) / 2;
    R(ctx, gx - 3, midY - 2, gw + 6, midH + 2, '#0b1727');
    R(ctx, gx, midY, gw, midH - 4, '#22466e');
    const open = c.state === 'dwell' ? 5 : 0;
    R(ctx, gx + 2, midY + 2, gw / 2 - 2 - open, midH - 8, '#3b709c');
    R(ctx, gx + gw / 2 + open, midY + 2, gw / 2 - 2 - open, midH - 8, '#3b709c');
    L(ctx, gx + 3, midY + 2, gx + gw / 2 - 4 - open, midY + midH - 10, 'rgba(220,245,255,.35)', 1);
    R(ctx, gx - 3, midY - 2, gw + 6, 3, GOLD);
    X(ctx, 'ENTRANCE ↑', gx + gw / 2, y + h - 9, 7, '#ffe6a0', 'center', true);
    if (night) R(ctx, gx, y + h - 12, gw, 6, 'rgba(255,210,120,.18)');
    /* 右侧信息区：票价 / 方向 / 首末班 */
    panel(ctx, x + w - 125, midY, 92, 24, '#0a1a2c', S1, false);
    X(ctx, '票价 ¥2  ·  FARE', x + w - 79, midY + 3, 8, GOLD2, 'center', true);
    X(ctx, '首班 06:00　末班 23:30', x + w - 79, midY + 14, 6, '#9fd0ff', 'center');
    panel(ctx, x + w - 125, midY + 27, 92, 24, '#0a1a2c', S2, false);
    X(ctx, '① S1 → T1 / T2', x + w - 79, midY + 30, 7, '#dff1ff', 'center', true);
    X(ctx, '② S2 → 落华城（换乘）', x + w - 79, midY + 40, 6, '#ffd0b8', 'center');
    X(ctx, '换乘 1/2 号线 · 迂龙有轨电车 1 号线', x + w - 79, y + h - 15, 6, '#9fd0ff', 'center', true);
    /* 门口排队栏杆 */
    for (let i = 0; i < 3; i++) {
      R(ctx, gx - 12 + i * 4, y + h - 20, 2, 10, '#c8ced6');
      R(ctx, gx + gw + 4 + i * 4, y + h - 20, 2, 10, '#c8ced6');
    }
  }

  function plazaDeco(ctx, x, y, w, h, t) {
    /* 站前广场：图纸右下的 S1/S2 方向牌 / 广告招租 / 保安亭 / 站前钟 */
    R(ctx, x, y, w, h, '#c9c6b4');
    for (let i = 0; i < w; i += 16) for (let j = 0; j < h; j += 16) {
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#d5d1bd' : '#cbc8b6');
    }
    R(ctx, x, y + 8, w, 2, 'rgba(255,255,255,.35)');
    /* 方向指示大牌 */
    panel(ctx, x + 2, y + 2, w * .46, 26, '#12325c', '#6fa8d8', true);
    X(ctx, 'S1 线　迂龙路方向 / T1·T2', x + 5, y + 5, 8, '#dff1ff', 'left', true);
    X(ctx, 'S2 线　落华城方向', x + 5, y + 16, 8, '#ffd0b8', 'left', true);
    X(ctx, '← 站台 1　·　站台 2 →', x + 5, y + 24, 6, '#8fd0ff');
    /* 广告招租 / We are hiring（图纸原样） */
    panel(ctx, x + w * .48, y + 2, w * .30, 26, '#f4f1e4', '#b5503c', true);
    X(ctx, 'We are hiring!', x + w * .63, y + 5, 8, '#b62026', 'center', true);
    X(ctx, '公司招人 · 〈广告招租〉', x + w * .63, y + 16, 6, '#5a4a3a', 'center');
    /* 保安亭 POLICE */
    const px = x + w * .81;
    R(ctx, px + 2, y + 4, w * .17, h - 8, '#2b4a68');
    R(ctx, px + 4, y + 6, w * .17 - 4, 20, '#dfe9f2');
    X(ctx, 'POLICE', px + w * .085, y + 8, 8, '#1b4e86', 'center', true);
    X(ctx, '保安亭 · 为人民服务', px + w * .085, y + 18, 5, '#3a5a78', 'center');
    R(ctx, px + 7, y + 28, w * .17 - 14, 14, '#182e46');
    R(ctx, px + 8, y + 29, w * .17 - 16, 12, '#5b87ad');
    O(ctx, px + w * .085, y + 2, 2, Math.floor((t.time || 0) * 1.6) % 2 ? '#ff5a5a' : '#5b8fff');
    /* 站前钟 + 绿化 */
    O(ctx, x + 14, y + h - 22, 8, '#e9eef4'); O(ctx, x + 14, y + h - 22, 6, '#fff');
    L(ctx, x + 14, y + h - 22, x + 14, y + h - 27, INK, 1);
    L(ctx, x + 14, y + h - 22, x + 18, y + h - 20, INK, 1);
    for (let i = 0; i < 4; i++) {
      const tx = x + 34 + i * 34;
      O(ctx, tx, y + h - 20, 6, '#3e7a4a'); O(ctx, tx - 2, y + h - 24, 4, '#4d8f58');
      R(ctx, tx - 1, y + h - 14, 2, 6, '#6a4a2a');
    }
    /* 站前护栏与斑马导流 */
    for (let i = 0; i < w; i += 10) { R(ctx, x + i, y + 32, 1, 5, '#a8b4be'); O(ctx, x + i, y + 32, 1.5, '#dfe7ee'); }
    R(ctx, x, y + 37, w, 2, '#e8d25a');
  }

  /* ================================================================
     二、最底部：ACW 高架车站（双线 / 岛式站台 / 屏蔽门 / 列车）
     ================================================================ */
  function trackBed(ctx, x, y, w, h, line, t) {
    R(ctx, x, y, w, h, '#30363e');
    R(ctx, x, y, w, 2, '#1d232b'); R(ctx, x, y + h - 2, w, 2, '#1d232b');
    dots(ctx, x, y + 2, w, h - 4, 'rgba(190,200,210,.10)', 13);
    /* 轨枕 */
    for (let i = 0; i < w; i += 8) R(ctx, x + i, y + 3, 4, h - 6, '#4a4038');
    /* 两条钢轨 */
    R(ctx, x, y + 5, w, 2, '#9aa6b2'); R(ctx, x, y + 5, w, 1, '#d6dee6');
    R(ctx, x, y + h - 7, w, 2, '#9aa6b2'); R(ctx, x, y + h - 7, w, 1, '#d6dee6');
    /* 接触网 / 供电轨细线 */
    R(ctx, x, y + h / 2 - 1, w, 1, line === 's1' ? 'rgba(110,168,239,.35)' : 'rgba(240,139,106,.35)');
    /* 线路色标 */
    for (let i = 0; i < w; i += 48) {
      R(ctx, x + i + 4, y + 2, 12, 2, line === 's1' ? S1 : S2);
      X(ctx, line === 's1' ? 'S1' : 'S2', x + i + 5, y + 3, 5, '#fff');
    }
  }
  function platformStrip(ctx, x, y, w, h, line, t, c, side) {
    /* 岛式站台（俯视）：地砖 / 盲道 / 屏蔽门 / 座椅 / 柱 / 灯箱 / 站名牌 */
    R(ctx, x, y, w, h, '#d7d9d5');
    for (let i = 0; i < w; i += 16) for (let j = 0; j < h; j += 8) {
      if ((i / 16 + j / 8) % 2 === 0) R(ctx, x + i, y + j, 15, 7, '#dfe1dd');
    }
    R(ctx, x, y, w, 1, '#f2f4f0'); R(ctx, x, y + h - 1, w, 1, '#aab0b4');
    /* 盲道（上下各一条） */
    for (let i = 0; i < w; i += 6) {
      R(ctx, x + i, y + 5, 4, 2, '#e0b84a'); R(ctx, x + i, y + h - 7, 4, 2, '#e0b84a');
    }
    /* 屏蔽门：每 4 tile 一扇，停站时对应车门位置打开 */
    for (let i = 0; i < w; i += 64) {
      const gx = x + i + 4, gw = 56;
      R(ctx, gx - 1, y, gw + 2, 4, '#8d9aa6');
      R(ctx, gx, y + 1, gw, 2, '#5f7488');
      const open = c.state === 'dwell' && Math.abs((gx + gw / 2) / T - PLAT_CX) < TRAIN_W * T / 2 / T ? c.doors : 0;
      for (let q = 0; q < 3; q++) {
        const dx = gx + q * (gw / 3), dw = gw / 3 - 2;
        const o = open * dw * .42;
        R(ctx, dx, y + 1, dw - o, 2, '#a9c4d6');
        R(ctx, dx + dw + o, y + 1, dw - o, 2, '#a9c4d6');
        if (o > 1) { R(ctx, dx + dw - o, y + 1, o * 2, 2, '#16283c'); R(ctx, dx + dw - o, y + 2, o * 2, 1, GOLD); }
      }
      R(ctx, gx + gw / 2 - 1, y, 2, 4, '#65788a');
    }
    /* 安全线 */
    R(ctx, x, y + 4, w, 1, 'rgba(255,207,63,.55)');
    R(ctx, x, y + h - 8, w, 1, 'rgba(255,207,63,.45)');
    /* 雨棚立柱 / 站名吊牌 / 长椅 / 广告灯箱：每 15 tile 一组，留出干净的地砖 */
    for (let i = 0; i < w; i += 240) {
      const px = x + i + 14;
      R(ctx, px - 2, y + 8, 5, h - 16, '#8d9aa6');
      R(ctx, px - 2, y + 8, 2, h - 16, '#c2ccd4');
      if (PC.RailLogo) PC.RailLogo.draw(ctx, px, y + h / 2, 14);
      /* 站名 / 方向吊牌 */
      R(ctx, px + 6, y + h / 2 - 9, 62, 14, '#0a1a2c');
      F(ctx, px + 6, y + h / 2 - 9, 62, 14, line === 's1' ? S1 : S2, 1);
      X(ctx, '迂龙路 YULONG ROAD', px + 37, y + h / 2 - 7, 6, '#eaf6ff', 'center', true);
      X(ctx, line === 's1' ? 'S1 → T1 / T2 航站楼' : 'S2 → 落华城', px + 37, y + h / 2, 6, GOLD2, 'center');
      /* 长椅 */
      R(ctx, px + 58, y + h / 2 - 5, 18, 8, '#5b87ad');
      R(ctx, px + 58, y + h / 2 - 5, 18, 2, '#8fb8d8');
      R(ctx, px + 60, y + h / 2 + 3, 2, 3, '#39566e'); R(ctx, px + 72, y + h / 2 + 3, 2, 3, '#39566e');
      /* 广告灯箱（玩家广告优先） */
      const ax = px + 100;
      if (ax + 52 < x + w) {
        R(ctx, ax, y + 7, 50, h - 14, '#0a1a2c'); F(ctx, ax, y + 7, 50, h - 14, '#3a6b96', 1);
        if (ad()) { X(ctx, '◆ PLAYER AD', ax + 25, y + 10, 6, GOLD, 'center', true); X(ctx, ad().slice(0, 9), ax + 25, y + 18, 7, '#fff', 'center', true); }
        else { X(ctx, '〈广告招租〉', ax + 25, y + 12, 7, '#9fd0ff', 'center', true); X(ctx, 'AD SPACE', ax + 25, y + 21, 6, '#6f9ec0', 'center'); }
      }
      /* 吊顶灯 + 垃圾桶 + 站台编号地贴 */
      R(ctx, px + 52, y + 3, 20, 2, t.night ? '#fff3b0' : '#e8f2fa');
      R(ctx, px + 52, y + h - 5, 20, 2, t.night ? '#fff3b0' : '#e8f2fa');
      R(ctx, px + 76, y + h - 12, 8, 9, '#3f6b8f'); R(ctx, px + 76, y + h - 12, 8, 2, '#8fb8d8');
      X(ctx, '①', px + 160, y + h - 14, 11, 'rgba(47,111,208,.35)', 'center', true);
    }
    /* 扶梯口 ↓1F */
    const ex = x + w * .5;
    R(ctx, ex - 16, y + 8, 32, h - 16, '#2c3440');
    F(ctx, ex - 16, y + 8, 32, h - 16, GOLD, 1);
    escalator(ctx, ex - 12, y + 11, 24, h - 22, false, t, '');
    X(ctx, '↓ 1F 站厅', ex, y + h - 10, 6, '#dff1ff', 'center', true);
    /* 等车 / 上下客的人 */
    const crowd = c.state === 'dwell' ? 7 : 3;
    for (let i = 0; i < crowd; i++) {
      const qx = x + 24 + i * 47 + Math.sin((t.time || 0) + i) * 2;
      const qy = y + h / 2 - 2 + (i % 3) * 3;
      const col = ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d', '#c05b86', '#5b4fb3', '#3f6b8f'][i % 7];
      O(ctx, qx, qy - 4, 2, '#e8c9a0'); R(ctx, qx - 2, qy - 2, 4, 5, col);
      R(ctx, qx - 2, qy + 3, 1, 3, '#2a2a3a'); R(ctx, qx + 1, qy + 3, 1, 3, '#2a2a3a');
    }
  }
  function viaduct(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 96) * T;
    const c = trainClock(t.time), c2 = trainClock(t.time, 9);
    /* 桥面投影 / 高架感 */
    R(ctx, x, y - 2, w, 2, 'rgba(8,12,22,.30)');
    /* 站前护栏行 */
    R(ctx, x, y, w, 16, '#aab4bc');
    R(ctx, x, y, w, 3, '#dce4ea'); R(ctx, x, y + 14, w, 2, '#6f7c86');
    for (let i = 0; i < w; i += 12) { R(ctx, x + i, y + 3, 2, 11, '#8a98a4'); O(ctx, x + i + 1, y + 3, 1.6, '#e8eff4'); }
    /* 桥墩：俯视只在桥沿下方露出一截，不遮桥面 */
    for (let i = 0; i < w; i += 160) {
      R(ctx, x + i + 20, y + 112, 14, 10, '#5c6872');
      R(ctx, x + i + 18, y + 112, 18, 3, '#8d98a2');
      R(ctx, x + i + 22, y + 115, 3, 7, '#aab4bc');
    }
    /* S1 轨道带 */
    trackBed(ctx, x, y + 16, w, 32, 's1', t);
    /* 岛式站台 */
    platformStrip(ctx, x, y + 48, w, 32, 's1', t, c, 'up');
    /* S2 轨道带 */
    trackBed(ctx, x, y + 80, w, 32, 's2', t);
    /* 雨棚：半透明玻璃顶 + 钢梁，只压在站台与轨道边缘，列车画在其上 */
    for (let i = 0; i < w; i += 32) {
      L(ctx, x + i, y + 16, x + i + 16, y + 112, 'rgba(190,220,245,.16)', 1);
      R(ctx, x + i, y + 16, 1, 96, 'rgba(210,232,248,.18)');
    }
    R(ctx, x, y + 16, w, 2, 'rgba(220,240,255,.28)');
    R(ctx, x, y + 110, w, 2, 'rgba(220,240,255,.22)');
    /* 列车：S1 与 S2 错相位，经常有车来 */
    if (c.state !== 'wait') train(ctx, c.cx, y + 32, 's1', t, c.doors, { moving: c.state === 'in' || c.state === 'out', h: 22 });
    if (c2.state !== 'wait') train(ctx, c2.cx, y + 96, 's2', t, c2.doors, { moving: c2.state === 'in' || c2.state === 'out', h: 22 });
    /* 站前悬挂牌：全部压在护栏行内，不遮店铺、不遮列车 */
    led(ctx, x + 8, y + 1, 122, 14, t, {
      big: (c.state === 'dwell' ? '停站中 00:00' : 'NEXT ' + mmss(c.countdown)) + '　' + c.label,
      bigSize: 7, scroll: false
    });
    /* 迷你线路图：六站一排 */
    R(ctx, x + 136, y + 1, 158, 14, '#e9eef6'); F(ctx, x + 136, y + 1, 158, 14, '#254a78', 1);
    X(ctx, 'ACW 线路图', x + 139, y + 2, 5, '#254a78', 'left', true);
    for (let i = 0; i < STATIONS.length; i++) {
      const sx = x + 142 + i * 24;
      if (i) L(ctx, sx - 22, y + 9, sx - 2, y + 9, i < 2 ? S2 : S1, 1);
      O(ctx, sx, y + 9, i === 1 ? 3 : 2, i === 1 ? RED : '#fff');
      F(ctx, sx - 2, y + 7, 4, 4, '#254a78', 1);
      X(ctx, STATIONS[i], sx, y + 2, 5, i === 1 ? RED : '#33445c', 'center', i === 1);
    }
    panel(ctx, x + 300, y + 1, 96, 14, '#0a1a2c', S1, false);
    X(ctx, 'ACW 高架段 · 2面4线 · ↑2F 站台', x + 348, y + 3, 6, GOLD2, 'center', true);
    /* 桥沿阴影收尾 */
    R(ctx, x, y + 112, w, 8, '#3b444e');
    R(ctx, x, y + 112, w, 2, '#242c34');
    R(ctx, x, y + 120, w, 4, 'rgba(8,12,22,.35)');
    for (let i = 0; i < w; i += 48) R(ctx, x + i, y + 114, 22, 2, '#5c6872');
  }

  /* ================================================================
     三、ACW 室内：一层大厅 / 二层双岛式站台
     ================================================================ */
  function mkScene(id, w, h, label, floor) {
    const ground = [], solid = [];
    for (let yy = 0; yy < h; yy++) { ground.push(new Array(w).fill('pave')); solid.push(new Array(w).fill(0)); }
    for (let xx = 0; xx < w; xx++) { solid[0][xx] = 1; solid[h - 1][xx] = 1; }
    for (let yy = 0; yy < h; yy++) { solid[yy][0] = 1; solid[yy][w - 1] = 1; }
    return {
      id, w, h, ground, solid, buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: w * T / 2, y: (h - 4) * T }, label, shop: null, indoor: true, floorColor: floor || '#d8dce2'
    };
  }
  function P(s, id, type, tx, ty, label, extra) {
    const q = { id, type, x: tx * T + 8, y: ty * T + 8, label, taken: false };
    if (extra) Object.assign(q, extra);
    s.points.push(q);
  }
  function NPC(s, name, color, tx, ty, path) {
    s.npcs.push({ name, color, x: tx * T + 8, y: ty * T + 8,
      path: (path || [[tx, ty]]).map(q => ({ x: q[0] * T + 8, y: q[1] * T + 8 })),
      pi: 0, wait: 0, dir: 1, frame: 0, id: name + '_' + s.npcs.length, stationary: !path });
  }
  function fillSolid(s, r) { for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) if (s.solid[yy] && xx < s.w) s.solid[yy][xx] = 1; }

  function hall() {
    const s = mkScene('acw:hall', 64, 30, 'ACW 机场联络线 · 迂龙路站 · 一层站厅', '#cdd3da');
    s.spawn = { x: 32 * T, y: 25 * T };
    /* 全屏大理石地面 */
    s.props.push({ kind: 'acwFloor', x: 0, y: 0, w: 64, h: 30 });
    /* 后墙玻璃幕墙 + 站名带 */
    s.props.push({ kind: 'acwBackWall', x: 0, y: 0, w: 64, h: 3 });
    /* 吊顶灯 / 梁 */
    for (let i = 0; i < 6; i++) s.props.push({ kind: 'acwCeilLamp', x: 3 + i * 11, y: 3, w: 8, h: 1 });
    /* 售票：人工窗口 ×2 + 自动售票机 ×3 */
    s.props.push({ kind: 'acwTicketBooth', x: 3, y: 4, w: 20, h: 7 });
    fillSolid(s, { x: 3, y: 4, w: 20, h: 5 });
    /* 闸机排 */
    s.props.push({ kind: 'acwGates', x: 25, y: 12, w: 14, h: 3 });
    fillSolid(s, { x: 25, y: 12, w: 14, h: 2 });
    /* 线路图墙 */
    s.props.push({ kind: 'acwMapWall', x: 3, y: 12, w: 20, h: 11 });
    fillSolid(s, { x: 3, y: 12, w: 20, h: 1 });
    /* 左右自动扶梯 */
    s.props.push({ kind: 'acwEscL', x: 4, y: 22, w: 8, h: 6 });
    s.props.push({ kind: 'acwEscR', x: 52, y: 22, w: 8, h: 6 });
    fillSolid(s, { x: 4, y: 22, w: 8, h: 2 }); fillSolid(s, { x: 52, y: 22, w: 8, h: 2 });
    /* 站内设施 */
    s.props.push({ kind: 'acwClock', x: 50, y: 3, w: 4, h: 4 });
    s.props.push({ kind: 'acwBenchHall', x: 26, y: 20, w: 12, h: 2 });
    s.props.push({ kind: 'acwVendingHall', x: 56, y: 3, w: 4, h: 6 });
    fillSolid(s, { x: 56, y: 3, w: 4, h: 6 });
    s.props.push({ kind: 'acwShopHall', x: 46, y: 12, w: 15, h: 8 });
    fillSolid(s, { x: 46, y: 12, w: 15, h: 2 });
    s.props.push({ kind: 'acwDirection', x: 24, y: 16, w: 16, h: 3 });
    s.props.push({ kind: 'acwPillarHall', x: 22, y: 6, w: 2, h: 8 });
    s.props.push({ kind: 'acwPillarHall', x: 40, y: 20, w: 2, h: 6 });
    fillSolid(s, { x: 22, y: 6, w: 2, h: 8 }); fillSolid(s, { x: 40, y: 20, w: 2, h: 6 });
    /* 最后绘制：到站大屏 / 静态旅客与站内小件，保证不被其它家具盖住 */
    s.props.push({ kind: 'acwInfoLed', x: 27, y: 3, w: 22, h: 5 });
    s.props.push({ kind: 'acwPeopleHall', x: 0, y: 0, w: 64, h: 30 });
    /* 交互点 */
    P(s, 'acwTicket', 'acwTicket', 13, 10, '🎫 售票窗口 / 自动售票机 · 买票 ¥2');
    P(s, 'acwMap', 'acwMap', 12, 22, '🗺 ACW 机场联络线 · 线路图（看图纸上的站序）', { map: 'hall' });
    P(s, 'acwGateInfo', 'acwMap', 32, 14, '🚦 闸机 · 刷卡进站', { map: 'gate' });
    P(s, 'acwEscL', 'acwEscL', 8, 27, '🛗 左侧自动扶梯 ↑ 2F　S1 迂龙路方向站台');
    P(s, 'acwEscR', 'acwEscR', 56, 27, '🛗 右侧自动扶梯 ↑ 2F　S2 落华城方向站台');
    P(s, 'acwShopPt', 'acwMap', 53, 19, '🏪 地铁商铺 · 招商 / 经营状况', { map: 'shop' });
    P(s, 'acwExitHall', 'acwExit', 32, 28, '⬅ 出站 · 回到 迂龙路');
    /* 站内的人 */
    NPC(s, '站务员', '#2f6fd0', 23, 9, null);
    NPC(s, '赶飞机的旅客', '#e2564d', 30, 24, [[30, 24], [44, 24], [44, 18], [30, 18]]);
    NPC(s, '拖行李箱的旅客', '#d99b1f', 18, 26, [[18, 26], [8, 26], [8, 21]]);
    NPC(s, '看线路图的人', '#4caf7d', 14, 23, null);
    NPC(s, '保洁阿姨', '#4fb8a8', 48, 25, [[48, 25], [58, 25], [58, 21], [48, 21]]);
    return s;
  }
  function platform(n) {
    const line = n === 1 ? 's1' : 's2';
    const s = mkScene('acw:p' + n, 72, 28,
      'ACW 2F · ' + (n === 1 ? 'S1 迂龙路方向' : 'S2 落华城方向') + ' · 高架双岛式站台', '#cfd5dc');
    s.spawn = { x: 36 * T, y: 12 * T };
    s.props.push({ kind: 'acwPlatformFloor', x: 0, y: 0, w: 72, h: 28, line: line });
    /* 上轨道 / 下轨道 */
    s.props.push({ kind: 'acwTrackIn', x: 0, y: 2, w: 72, h: 5, line: line, side: 'up' });
    s.props.push({ kind: 'acwTrackIn', x: 0, y: 20, w: 72, h: 5, line: line === 's1' ? 's2' : 's1', side: 'down' });
    /* 岛式站台（中间一条 + 下边一条） */
    s.props.push({ kind: 'acwPlatformIn', x: 0, y: 7, w: 72, h: 13, line: line, side: 'mid' });
    s.props.push({ kind: 'acwPlatformIn', x: 0, y: 25, w: 72, h: 3, line: line === 's1' ? 's2' : 's1', side: 'low' });
    /* 屏蔽门（上下两侧） */
    s.props.push({ kind: 'acwScreenDoorIn', x: 0, y: 7, w: 72, h: 2, line: line, side: 'up' });
    s.props.push({ kind: 'acwScreenDoorIn', x: 0, y: 18, w: 72, h: 2, line: line === 's1' ? 's2' : 's1', side: 'down' });
    /* 雨棚柱 / 吊牌 / 座椅 / 灯 */
    for (let i = 0; i < 6; i++) s.props.push({ kind: 'acwPlatColumn', x: 4 + i * 12, y: 9, w: 2, h: 9, line: line, idx: i });
    s.props.push({ kind: 'acwPlatLed', x: 26, y: 9, w: 20, h: 4, line: line });
    s.props.push({ kind: 'acwPlatName', x: 47, y: 9, w: 20, h: 4, line: line });
    s.props.push({ kind: 'acwPlatMap', x: 4, y: 9, w: 17, h: 8, line: line });
    s.props.push({ kind: 'acwPlatBench', x: 24, y: 15, w: 10, h: 2 });
    s.props.push({ kind: 'acwPlatBench', x: 46, y: 15, w: 10, h: 2 });
    /* 扶梯口回一层 */
    s.props.push({ kind: 'acwDownEsc', x: 34, y: 17, w: 6, h: 3, line: line });
    /* 站内列车（与高架同一台钟） */
    s.props.push({ kind: 'acwTrainIn', x: 0, y: 2, w: 72, h: 5, line: line, offset: n === 1 ? 0 : 9 });
    s.props.push({ kind: 'acwTrainIn', x: 0, y: 20, w: 72, h: 5, line: line === 's1' ? 's2' : 's1', offset: n === 1 ? 9 : 0 });
    /* 最后：候车 / 上下客的人、站台编号、垃圾桶、吊灯 */
    s.props.push({ kind: 'acwPlatPeople', x: 0, y: 7, w: 72, h: 13, line: line });
    s.props.push({ kind: 'acwPlatBits', x: 0, y: 7, w: 72, h: 13, line: line });
    /* 交互点 */
    P(s, 'acwBoard', 'acwMap', 12, 13, '🗺 本方向线路图 · ' + (n === 1 ? 'S1 迂龙路' : 'S2 落华城'), { map: n === 1 ? 's1' : 's2' });
    P(s, 'acwLed', 'acwMap', 36, 11, '📺 到站信息屏', { map: 'led' });
    P(s, 'acwRide', 'acwRide', 62, 13, '🚆 刷票上车 · ' + (n === 1 ? 'S1 往迂龙路' : 'S2 往落华城'), { line: line });
    P(s, 'acwSwitch', 'acwSwitch', 6, 13, '⇄ 经站厅去对面方向站台', { to: n === 1 ? 2 : 1 });
    P(s, 'acwDown', 'acwDown', 37, 18, '🛗 下扶梯 · 回一层站厅');
    P(s, 'acwExitPlat', 'acwExit', 68, 13, '⬅ 出站 · 回到 迂龙路');
    /* 等车的人 */
    NPC(s, '等车的旅客', '#4b8fb5', 18, 13, null);
    NPC(s, '看手机的旅客', '#c05b86', 42, 13, null);
    NPC(s, '站务员', '#2f6fd0', 58, 16, [[58, 16], [66, 16], [66, 13], [58, 13]]);
    NPC(s, '带小孩的旅客', '#d99b1f', 30, 16, null);
    return s;
  }

  /* ---------------- 室内绘制 ---------------- */
  function hallFloor(ctx, x, y, w, h) {
    R(ctx, x, y, w, h, '#cfd5dc');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) {
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#d9dee4' : '#cbd1d8');
      R(ctx, x + i, y + j, 15, 1, 'rgba(255,255,255,.45)');
    }
    /* 导向线 / 盲道 */
    for (let i = 0; i < w; i += 10) R(ctx, x + i, y + 21 * 16, 6, 2, '#e0b84a');
    R(ctx, x, y + 11 * 16, w, 2, 'rgba(47,111,208,.18)');
    dots(ctx, x, y, w, h, 'rgba(70,90,110,.10)', 5);
  }
  function ticketBooth(ctx, x, y, w, h, t) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.3)');
    R(ctx, x, y, w, h, '#173a66');
    R(ctx, x + 2, y + 2, w - 4, 14, '#0d2748');
    X(ctx, '售票 / TICKETS　·　ACW 机场联络线', x + w / 2, y + 4, 8, '#dff1ff', 'center', true);
    /* 人工窗口 */
    for (let i = 0; i < 2; i++) {
      const wx = x + 6 + i * 72;
      R(ctx, wx, y + 20, 62, h - 24, '#e9eef4');
      R(ctx, wx + 3, y + 23, 56, 24, '#3b6d9c');
      for (let q = 0; q < 5; q++) R(ctx, wx + 4, y + 24 + q * 4, 54, 1, 'rgba(220,240,255,.22)');
      R(ctx, wx + 3, y + 23, 56, 2, '#8fb8d8');
      R(ctx, wx + 20, y + 47, 22, 8, '#0a1a2c');
      X(ctx, '¥2', wx + 31, y + 48, 6, GOLD2, 'center', true);
      O(ctx, wx + 47, y + 30, 2, '#ffd25a');
    }
    /* 自动售票机 ×3 */
    for (let i = 0; i < 3; i++) {
      const mx = x + w - 20 - i * 22;
      R(ctx, mx, y + 22, 16, 34, '#29496e');
      R(ctx, mx + 2, y + 25, 12, 12, '#0b1a2e');
      R(ctx, mx + 3, y + 26, 10, 10, '#2b6fa8');
      X(ctx, '¥2', mx + 8, y + 28, 6, '#dff1ff', 'center', true);
      R(ctx, mx + 3, y + 40, 10, 4, '#8fb8d8');
      O(ctx, mx + 12, y + 52, 1.4, Math.floor((t.time || 0) * 2 + i) % 2 ? '#7fffa8' : '#2a6a48');
    }
    R(ctx, x, y + h - 5, w, 5, '#0d2748');
  }
  function gates(ctx, x, y, w, h, t) {
    for (let i = 0; i < 6; i++) {
      const gx = x + i * (w / 6);
      R(ctx, gx, y, w / 6 - 3, h, '#9aa6b2');
      R(ctx, gx + 1, y + 1, w / 6 - 5, h - 2, '#c6d0d8');
      R(ctx, gx + 2, y + 3, w / 6 - 7, 3, '#4a5c6e');
      O(ctx, gx + (w / 6 - 3) / 2, y + 2, 2, goods() ? '#7fffa8' : '#ff6a5a');
      /* 扇门 */
      R(ctx, gx + 2, y + h / 2 - 3, (w / 6 - 6) / 2, 6, '#5f7b96');
      R(ctx, gx + w / 6 - 3 - (w / 6 - 6) / 2 - 1, y + h / 2 - 3, (w / 6 - 6) / 2, 6, '#5f7b96');
      X(ctx, '⇧', gx + (w / 6 - 3) / 2, y + h - 8, 7, '#3a5670', 'center', true);
    }
  }
  function mapWall(ctx, x, y, w, h) {
    lineMap(ctx, x, y, w, h - 2, { title: 'ACW 机场联络线 · 线路图 / LINE MAP' });
  }
  function infoLed(ctx, x, y, w, h, t) {
    const c = trainClock(t.time);
    led(ctx, x, y, w, h, t, {
      title: 'ACW 迂龙路站 · 列车信息 / NEXT TRAIN',
      big: c.state === 'dwell' ? '00:00　停站中' : mmss(c.countdown) + '　即将到站',
      sub: 'S1 → T1 / T2　·　S2 → 落华城　·　' + c.label, bigSize: 11
    });
  }
  function clock(ctx, x, y, w, h, t) {
    O(ctx, x + w / 2, y + h / 2, Math.min(w, h) / 2 - 1, '#e9eef4');
    O(ctx, x + w / 2, y + h / 2, Math.min(w, h) / 2 - 3, '#fff');
    const d = (t.time || 0) * .4;
    L(ctx, x + w / 2, y + h / 2, x + w / 2 + Math.sin(d) * (w / 3), y + h / 2 - Math.cos(d) * (w / 3), INK, 1);
    L(ctx, x + w / 2, y + h / 2, x + w / 2 + Math.sin(d / 12) * (w / 4), y + h / 2 - Math.cos(d / 12) * (w / 4), '#3a5670', 2);
    O(ctx, x + w / 2, y + h / 2, 1.5, RED);
    X(ctx, 'ACW', x + w / 2, y + h - 8, 5, '#5a6d86', 'center', true);
  }
  function bench(ctx, x, y, w, h) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.25)');
    R(ctx, x, y, w, h, '#4a6c8e'); R(ctx, x, y, w, 3, '#7fa6c8');
    for (let i = 0; i < w; i += 8) R(ctx, x + i, y + 3, 1, h - 3, '#35506e');
    R(ctx, x + 2, y + h, 2, 3, '#2a4058'); R(ctx, x + w - 4, y + h, 2, 3, '#2a4058');
  }
  function vending(ctx, x, y, w, h) {
    R(ctx, x + 1, y + 2, w, h, 'rgba(0,0,0,.3)');
    R(ctx, x, y, w, h, '#2b4a68'); F(ctx, x, y, w, h, '#8fb8d8', 1);
    R(ctx, x + 2, y + 2, w - 4, h * .6, '#12283e');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++)
      R(ctx, x + 4 + i * (w - 8) / 3, y + 4 + j * (h * .6 - 8) / 4, (w - 10) / 3 - 2, (h * .6 - 8) / 4 - 2,
        ['#e2564d', '#4fb8a8', '#ffd25a'][(i + j) % 3]);
    R(ctx, x + 2, y + h * .65, w - 4, 4, '#0a1a2c');
    X(ctx, 'DRINK', x + w / 2, y + h - 10, 6, '#dff1ff', 'center', true);
  }
  function shopHall(ctx, x, y, w, h, t) {
    const name = shopName();
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.28)');
    R(ctx, x, y, w, h, name ? '#7a1d1d' : '#3a4654');
    R(ctx, x + 2, y + 2, w - 4, 14, name ? '#4a1010' : '#22303e');
    X(ctx, name ? name.slice(0, 9) : '〈地铁商铺招租〉', x + w / 2, y + 4, 9, name ? GOLD2 : '#9fb8cc', 'center', true);
    X(ctx, name ? 'OWNED BY PLAYER · 经营中' : 'SHOP SPACE FOR LEASE', x + w / 2, y + 13, 5, name ? '#e8b0a0' : '#6f8aa2', 'center');
    R(ctx, x + 3, y + 19, w - 6, h - 22, '#0f2236');
    for (let i = 0; i < 4; i++) {
      R(ctx, x + 6 + i * (w - 14) / 4, y + 22, (w - 18) / 4, 12, '#2c5273');
      R(ctx, x + 7 + i * (w - 14) / 4, y + 23, (w - 18) / 4 - 2, 10, '#4d7ea6');
    }
    X(ctx, name ? '今日营业额结算中…' : '旺铺招租 · 广告位招租', x + w / 2, y + h - 10, 6, '#ffd9a0', 'center', true);
    if (name) O(ctx, x + w - 6, y + 6, 1.6, Math.floor((t.time || 0) * 2) % 2 ? '#7fffa8' : '#2a6a48');
  }
  function pillar(ctx, x, y, w, h) {
    R(ctx, x + 2, y + 2, w, h, 'rgba(0,0,0,.25)');
    R(ctx, x, y, w, h, '#d8dee4'); R(ctx, x, y, 3, h, '#f2f6f8');
    R(ctx, x + w - 3, y, 3, h, '#9aa6b2');
    R(ctx, x, y + h - 6, w, 6, '#254a78'); R(ctx, x, y + h - 6, w, 1, '#8fb8d8');
  }
  function direction(ctx, x, y, w, h) {
    R(ctx, x, y, w, h, '#0d2748'); F(ctx, x, y, w, h, S1, 1);
    X(ctx, '← 1F 售票 / 出入口', x + 4, y + 3, 7, '#dff1ff', 'left', true);
    X(ctx, '↑ 2F S1 / S2 站台 →', x + 4, y + h - 10, 7, GOLD2, 'left', true);
    X(ctx, 'T1 / T2 航站楼  AIRPORT', x + w - 4, y + 3, 6, '#8fd0ff', 'right');
  }
  function backWall(ctx, x, y, w, h) {
    R(ctx, x, y, w, h, '#1b3a5e');
    for (let i = 0; i < w; i += 16) {
      R(ctx, x + i, y + 2, 14, h - 4, '#2b5a86');
      L(ctx, x + i + 1, y + h - 3, x + i + 12, y + 3, 'rgba(200,235,255,.18)', 1);
      R(ctx, x + i + 15, y, 1, h, '#0d2748');
    }
    R(ctx, x, y + 3, w, 12, '#0a1a2c');
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 14, y + 9, 11);
    X(ctx, 'ACW 机场联络线　·　迂龙路站 1F 站厅　YULONG ROAD STATION CONCOURSE', x + w / 2 + 8, y + 6, 9, '#dff1ff', 'center', true);
  }
  function ceilLamp(ctx, x, y, w, h, t) {
    R(ctx, x, y, w, h, '#eef4f8'); R(ctx, x + 1, y, w - 2, 1, '#fff');
    R(ctx, x, y + h, w, 2, 'rgba(255,255,255,.10)');
    if (t.night) R(ctx, x - 2, y + 2, w + 4, 6, 'rgba(255,240,180,.08)');
  }
  function platformFloor(ctx, x, y, w, h, line) {
    R(ctx, x, y, w, h, '#c8ced4');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16)
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#d4d9de' : '#c3c9d0');
    /* 结构缝 */
    for (let i = 0; i < w; i += 48) R(ctx, x + i, y, 1, h, 'rgba(90,110,130,.25)');
  }
  function trackIn(ctx, x, y, w, h, line, t) {
    trackBed(ctx, x, y, w, h, line, t);
    /* 站台边缘警示 */
    R(ctx, x, y + h - 3, w, 2, '#e0b84a');
    for (let i = 0; i < w; i += 12) R(ctx, x + i, y + h - 3, 6, 2, '#8a6a18');
  }
  function platformIn(ctx, x, y, w, h, line, side, t) {
    R(ctx, x, y, w, h, '#d7d9d5');
    for (let j = 0; j < h; j += 8) for (let i = 0; i < w; i += 16)
      if ((i / 16 + j / 8) % 2 === 0) R(ctx, x + i, y + j, 15, 7, '#e0e2de');
    /* 盲道 */
    for (let i = 0; i < w; i += 6) R(ctx, x + i, y + 4, 4, 2, '#e0b84a');
    if (h > 6) for (let i = 0; i < w; i += 6) R(ctx, x + i, y + h - 6, 4, 2, '#e0b84a');
    /* 地面方向箭头 */
    for (let i = 0; i < w; i += 40) X(ctx, side === 'low' ? '◀' : '▶', x + i + 18, y + h / 2 - 4, 10, 'rgba(47,111,208,.30)', 'center', true);
    /* 候车小人 */
    if (h > 6) for (let i = 0; i < 7; i++) {
      const qx = x + 16 + i * 58, qy = y + h / 2 + (i % 2) * 4;
      R(ctx, qx - 2, qy, 4, 6, ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d'][i % 4]);
      O(ctx, qx, qy - 2, 2, '#e8c9a0');
    }
  }
  function screenDoorIn(ctx, x, y, w, h, line, side, t) {
    const c = trainClock(t.time, line === 's1' ? 0 : 9);
    for (let i = 0; i < w; i += 64) {
      const gx = x + i + 4, gw = 56;
      R(ctx, gx - 1, y, gw + 2, h, '#8d9aa6');
      R(ctx, gx, y + 1, gw, h - 2, '#5f7488');
      const open = c.state === 'dwell' ? c.doors : 0;
      for (let q = 0; q < 3; q++) {
        const dx = gx + q * (gw / 3), dw = gw / 3 - 2, o = open * dw * .42;
        R(ctx, dx, y + 2, dw - o, h - 4, '#a9c4d6');
        R(ctx, dx + dw + o, y + 2, dw - o, h - 4, '#a9c4d6');
        L(ctx, dx + dw, y + 2, dx + dw, y + h - 2, '#65788a', 1);
        if (o > 1) R(ctx, dx + dw - o, y + h - 4, o * 2, 2, GOLD);
      }
      R(ctx, gx + gw / 2 - 1, y, 2, h, '#65788a');
      X(ctx, line === 's1' ? 'S1' : 'S2', gx + 3, y + 2, 6, '#dff1ff');
    }
  }
  function platColumn(ctx, x, y, w, h, line, idx) {
    pillar(ctx, x, y, w, h);
    if (idx % 2 === 0) {
      R(ctx, x - 12, y + 2, 26, 12, '#0a1a2c'); F(ctx, x - 12, y + 2, 26, 12, line === 's1' ? S1 : S2, 1);
      X(ctx, '迂龙路', x + 1, y + 4, 7, '#eaf6ff', 'center', true);
      X(ctx, 'YULONG RD', x + 1, y + 10, 5, '#9fd0ff', 'center');
    }
    /* 吊顶灯 */
    R(ctx, x - 8, y - 2, 18, 2, '#f0f6fa');
  }
  function platLed(ctx, x, y, w, h, line, t) {
    const c = trainClock(t.time, line === 's1' ? 0 : 9);
    led(ctx, x, y, w, h, t, {
      title: line === 's1' ? 'S1 · T1 / T2 航站楼方向' : 'S2 · 落华城方向',
      big: c.state === 'dwell' ? '停站中　00:00' : mmss(c.countdown) + '　到站',
      sub: c.label, bigSize: 9, scroll: true
    });
  }
  function platName(ctx, x, y, w, h, line) {
    R(ctx, x, y, w, h, '#0a1a2c'); F(ctx, x, y, w, h, line === 's1' ? S1 : S2, 2);
    X(ctx, line === 's1' ? '① S1 站台' : '② S2 站台', x + w / 2, y + 3, 9, '#eaf6ff', 'center', true);
    X(ctx, line === 's1' ? '迂龙路方向' : '落华城方向（换乘 S1/1 号线）', x + w / 2, y + h - 10, 6, GOLD2, 'center');
  }
  function platMap(ctx, x, y, w, h, line) {
    lineMap(ctx, x, y, w, h, { title: line === 's1' ? 'S1 线路图' : 'S2 线路图' });
  }
  function downEsc(ctx, x, y, w, h, t) {
    escalator(ctx, x, y, w, h, false, t, '↓ 1F 站厅');
  }
  function trainIn(ctx, x, y, w, h, line, offset, t) {
    const c = trainClock(t.time, offset);
    if (c.state === 'wait') return;
    /* 室内站台中心对齐到场景中部（36 tile） */
    const cx = c.cx - PLAT_CX + 36;
    train(ctx, cx, y + h / 2, line, t, c.doors, { moving: c.state === 'in' || c.state === 'out', h: 28 });
  }

  /* 大厅旅客剪影 / 行李 / 盆栽 / 垃圾桶（纯装饰，实际 NPC 由主循环绘制） */
  function peopleHall(ctx, x, y, w, h, t) {
    const folks = [
      [10, 24, '#e2564d', 1], [17, 26, '#4b8fb5', 0], [30, 17, '#d99b1f', 1],
      [44, 24, '#4caf7d', 0], [57, 21, '#c05b86', 1], [36, 27, '#5b4fb3', 0],
      [8, 18, '#3f6b8f', 0], [52, 27, '#4fb8a8', 1]
    ];
    folks.forEach((q, i) => {
      const px = x + q[0] * T + 8 + Math.sin((t.time || 0) * 1.2 + i) * 1.5, py = y + q[1] * T + 8;
      R(ctx, px + 2, py + 9, 5, 2, 'rgba(10,16,30,.22)');
      O(ctx, px, py - 5, 2.4, '#e8c9a0');
      R(ctx, px - 2, py - 2, 5, 8, q[2]);
      R(ctx, px - 2, py + 6, 2, 4, '#2a2a3a'); R(ctx, px + 1, py + 6, 2, 4, '#2a2a3a');
      R(ctx, px - 4, py - 1, 2, 6, q[2]); R(ctx, px + 3, py - 1, 2, 6, q[2]);
      if (q[3]) { /* 行李箱 */
        R(ctx, px + 5, py + 2, 6, 8, '#2b4a68'); R(ctx, px + 6, py + 1, 4, 1, '#8fb8d8');
        R(ctx, px + 7, py - 2, 2, 3, '#5b6a78');
      }
    });
    /* 盆栽 */
    [[24, 19], [44, 19], [60, 24]].forEach(q => {
      const px = x + q[0] * T, py = y + q[1] * T;
      O(ctx, px + 8, py + 6, 6, '#3e7a4a'); O(ctx, px + 6, py + 3, 4, '#4d8f58');
      R(ctx, px + 4, py + 10, 9, 6, '#8a6540'); R(ctx, px + 4, py + 10, 9, 2, '#b08a5a');
    });
    /* 垃圾桶 / 消防柜 */
    [[24, 18], [62, 23]].forEach(q => {
      const px = x + q[0] * T, py = y + q[1] * T;
      R(ctx, px, py, 8, 10, '#3f6b8f'); R(ctx, px, py, 8, 2, '#8fb8d8');
      X(ctx, 'BIN', px + 4, py + 4, 5, '#dff1ff', 'center');
    });
  }
  /* 站台候车 / 上下客的人（最后画，不压屏蔽门） */
  function platPeople(ctx, x, y, w, h, line, t) {
    const c = trainClock(t.time, line === 's1' ? 0 : 9);
    const n = c.state === 'dwell' ? 10 : 6;
    for (let i = 0; i < n; i++) {
      const px = x + 30 + i * 106 + Math.sin((t.time || 0) * 1.1 + i) * 2;
      const py = y + h / 2 + (i % 3 - 1) * 9;
      const col = ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d', '#c05b86', '#5b4fb3', '#3f6b8f', '#4fb8a8'][i % 8];
      R(ctx, px + 2, py + 9, 6, 2, 'rgba(10,16,30,.20)');
      O(ctx, px, py - 5, 2.4, '#e8c9a0');
      R(ctx, px - 2, py - 2, 5, 8, col);
      R(ctx, px - 2, py + 6, 2, 4, '#2a2a3a'); R(ctx, px + 1, py + 6, 2, 4, '#2a2a3a');
      R(ctx, px - 4, py - 1, 2, 6, col); R(ctx, px + 3, py - 1, 2, 6, col);
      /* 停站时有人往车门走 */
      if (c.state === 'dwell' && i % 3 === 0) {
        R(ctx, px + 6, py + 2, 6, 7, '#2b4a68'); R(ctx, px + 7, py + 1, 4, 1, '#8fb8d8');
      }
    }
  }
  /* 站台小件：吊灯 / 垃圾桶 / 编号地贴 / 消防 / 广告灯箱 */
  function platBits(ctx, x, y, w, h, line, t) {
    for (let i = 0; i < w; i += 192) {
      const px = x + i + 40;
      /* 吊顶灯带 */
      R(ctx, px, y + 1, 34, 2, t.night ? '#fff3b0' : '#f0f6fa');
      R(ctx, px, y + h - 3, 34, 2, t.night ? '#fff3b0' : '#f0f6fa');
      /* 垃圾桶 */
      R(ctx, px + 40, y + h - 12, 8, 9, '#3f6b8f'); R(ctx, px + 40, y + h - 12, 8, 2, '#8fb8d8');
      /* 站台编号地贴 */
      X(ctx, line === 's1' ? '①' : '②', px + 74, y + h - 15, 13, 'rgba(47,111,208,.30)', 'center', true);
      /* 消防柜 */
      R(ctx, px + 96, y + 3, 10, 12, '#b62026'); R(ctx, px + 97, y + 4, 8, 10, '#e8eef4');
      X(ctx, 'FIRE', px + 101, y + 7, 5, '#b62026', 'center', true);
      /* 广告灯箱（玩家广告优先） */
      const ax = px + 116;
      if (ax + 46 < x + w) {
        R(ctx, ax, y + 4, 46, 20, '#0a1a2c'); F(ctx, ax, y + 4, 46, 20, '#3a6b96', 1);
        if (ad()) { X(ctx, '◆ PLAYER AD', ax + 23, y + 7, 5, GOLD, 'center', true); X(ctx, ad().slice(0, 8), ax + 23, y + 15, 7, '#fff', 'center', true); }
        else { X(ctx, '〈广告招租〉', ax + 23, y + 9, 7, '#9fd0ff', 'center', true); X(ctx, 'AD SPACE', ax + 23, y + 17, 6, '#6f9ec0', 'center'); }
      }
    }
    /* 引导地贴：请先下后上 */
    X(ctx, '请先下后上  ·  MIND THE GAP', x + w / 2, y + 3, 6, 'rgba(37,74,120,.55)', 'center', true);
  }

  /* ---------------- prop 分发 ---------------- */
  function prop(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    switch (p.kind) {
      /* 主场景 */
      case 'acwFacadeMetro': facadeMetro(ctx, x, y, w, h, t); break;
      case 'acwFacadeBiz': facadeBiz(ctx, x, y, w, h, t); break;
      case 'acwFacadeDang': facadeDang(ctx, x, y, w, h, t); break;
      case 'acwFacadeTelecom': facadeTelecom(ctx, x, y, w, h, t); break;
      case 'acwFacadeGate': facadeGate(ctx, x, y, w, h, t); break;
      case 'acwPlazaDeco': plazaDeco(ctx, x, y, w, h, t); break;
      case 'acwViaduct': viaduct(ctx, p, t); break;
      /* 一层大厅 */
      case 'acwFloor': hallFloor(ctx, x, y, w, h); break;
      case 'acwBackWall': backWall(ctx, x, y, w, h); break;
      case 'acwCeilLamp': ceilLamp(ctx, x, y, w, h, t); break;
      case 'acwTicketBooth': ticketBooth(ctx, x, y, w, h, t); break;
      case 'acwGates': gates(ctx, x, y, w, h, t); break;
      case 'acwMapWall': mapWall(ctx, x, y, w, h); break;
      case 'acwInfoLed': infoLed(ctx, x, y, w, h, t); break;
      case 'acwClock': clock(ctx, x, y, w, h, t); break;
      case 'acwBenchHall': bench(ctx, x, y, w, h); break;
      case 'acwVendingHall': vending(ctx, x, y, w, h); break;
      case 'acwShopHall': shopHall(ctx, x, y, w, h, t); break;
      case 'acwPillarHall': pillar(ctx, x, y, w, h); break;
      case 'acwDirection': direction(ctx, x, y, w, h); break;
      case 'acwPeopleHall': peopleHall(ctx, x, y, w, h, t); break;
      case 'acwEscL': escalator(ctx, x, y, w, h, true, t, '↑ 2F ① S1 站台'); break;
      case 'acwEscR': escalator(ctx, x, y, w, h, true, t, '↑ 2F ② S2 站台'); break;
      /* 二层站台 */
      case 'acwPlatformFloor': platformFloor(ctx, x, y, w, h, p.line); break;
      case 'acwTrackIn': trackIn(ctx, x, y, w, h, p.line, t); break;
      case 'acwPlatformIn': platformIn(ctx, x, y, w, h, p.line, p.side, t); break;
      case 'acwScreenDoorIn': screenDoorIn(ctx, x, y, w, h, p.line, p.side, t); break;
      case 'acwPlatColumn': platColumn(ctx, x, y, w, h, p.line, p.idx || 0); break;
      case 'acwPlatLed': platLed(ctx, x, y, w, h, p.line, t); break;
      case 'acwPlatName': platName(ctx, x, y, w, h, p.line); break;
      case 'acwPlatMap': platMap(ctx, x, y, w, h, p.line); break;
      case 'acwPlatBench': bench(ctx, x, y, w, h); break;
      case 'acwDownEsc': downEsc(ctx, x, y, w, h, t); break;
      case 'acwTrainIn': trainIn(ctx, x, y, w, h, p.line, p.offset || 0, t); break;
      case 'acwPlatPeople': platPeople(ctx, x, y, w, h, p.line, t); break;
      case 'acwPlatBits': platBits(ctx, x, y, w, h, p.line, t); break;
      /* 地铁场景内的广告 / 玩家商铺 */
      case 'acwAdPanel': led(ctx, x, y, w, h, t, { title: 'METRO AD / 地铁广告', scroll: true, big: ad() ? ad().slice(0, 14) : '〈广告位招租〉', bigSize: 9 }); break;
      case 'acwPlayerShop': shopHall(ctx, x, y, w, h, t); break;
      default: break;
    }
  }

  /* ---------------- 场景构建 ---------------- */
  function build(id) {
    if (id === 'acw:hall') return hall();
    if (id === 'acw:p1' || id === 'acw:p2') return platform(id === 'acw:p1' ? 1 : 2);
    return hall();
  }

  /* ================================================================
     四、玩法：商务公司 / 买票 / 扶梯 / 线路图 / 上车 / 出站
     ================================================================ */
  function biz() {
    const d = PC.State.d();
    if (!d.metroBiz) d.metroBiz = { ad: '', adExpire: 0, shop: '', lastDay: d.day || 1, earned: 0 };
    return d.metroBiz;
  }
  function metroBiz() {
    const St = PC.State, UI = PC.UI, d = St.d(), b = biz();
    const days = Math.max(0, (d.day || 1) - (b.lastDay || 1));
    const pending = days * 52;
    let html = '<div class="section-t">迂广地铁商务公司 · METRO BUSINESS</div>';
    html += '<p style="margin:.2em 0 .6em">地铁灯箱广告位 / 地铁站商铺招商。投放的广告会真的出现在迂龙路高架站、一层站厅、二层站台与地铁车厢的滚动屏上；商铺每天产生租金收益。</p>';
    html += '<div class="row"><div><span class="name">当前广告</span><span class="desc">' + U.escape(b.ad || '（空位招租）') + '</span></div>' +
      '<span class="price">' + (b.ad && b.adExpire >= d.day ? '剩 ' + (b.adExpire - d.day + 1) + ' 天' : '未投放') + '</span></div>';
    html += '<div class="row"><div><span class="name">名下地铁商铺</span><span class="desc">' + U.escape(b.shop || '（尚未承租）') + '</span></div>' +
      '<span class="price">待结 ' + U.money(pending) + '</span></div>';
    html += '<div class="section-t">投放你自己的广告　¥88 / 7 天</div>';
    html += '<p><input id="mbAdText" maxlength="24" placeholder="写一句你想让全地铁看到的话" value="' + U.escape(b.ad || '') + '" style="width:100%;box-sizing:border-box;padding:.5em;font:inherit"></p>';
    html += '<p><button class="mini" id="mbAdGo">投放广告　¥88</button> <button class="mini" id="mbAdClear">撤下广告</button></p>';
    html += '<div class="section-t">在地铁站开一间自己的商铺　¥680</div>';
    html += '<p><input id="mbShopText" maxlength="12" placeholder="给你的小店起个名字" value="' + U.escape(b.shop || '') + '" style="width:100%;box-sizing:border-box;padding:.5em;font:inherit"></p>';
    html += '<p><button class="mini" id="mbShopGo">' + (b.shop ? '改店名 / 续约　¥0' : '承租开铺　¥680') + '</button> ' +
      '<button class="mini" id="mbCollect">结领今日租金 +' + U.money(pending) + '</button></p>';
    html += '<p style="color:#8b87c0;font-size:.85em">店员：「总部在落华城，网站也行——不过你在这儿签，全线的屏都归你用。」</p>';
    UI.openPanel('🏢 迂广地铁商务公司', html, '<span>余额 <b>' + U.money(d.money) + '</b></span><span>ESC 关闭</span>');
    const byId = id => document.getElementById(id);
    byId('mbAdGo').onclick = () => {
      const txt = (byId('mbAdText').value || '').trim().slice(0, 24);
      if (!txt) { UI.toast('先写一句广告词'); return; }
      if (d.money < 88) { UI.toast('余额不足 ¥88'); PC.Audio.sfx('error'); return; }
      d.money -= 88; b.ad = txt; b.adExpire = (d.day || 1) + 7;
      St.change('fame', 2); St.logMsg('迂广地铁商务公司：投放广告「' + txt + '」7 天');
      PC.Audio.sfx('cash'); St.save(); UI.updateHUD(); UI.toast('✅ 广告已上线 · 全站台 LED 开始滚动');
      metroBiz();
    };
    byId('mbAdClear').onclick = () => { b.ad = ''; b.adExpire = 0; St.save(); UI.toast('广告已撤下'); metroBiz(); };
    byId('mbShopGo').onclick = () => {
      const nm = (byId('mbShopText').value || '').trim().slice(0, 12);
      if (!b.shop && d.money < 680) { UI.toast('承租需要 ¥680，先去赚一点'); PC.Audio.sfx('error'); return; }
      if (!nm) { UI.toast('先给小店起个名字'); return; }
      if (!b.shop) { d.money -= 680; b.lastDay = d.day || 1; St.change('fame', 5); PC.Audio.sfx('cash'); St.logMsg('迂广地铁商务公司：承租地铁商铺「' + nm + '」'); }
      b.shop = nm; St.save(); UI.updateHUD(); UI.toast('🏪 「' + nm + '」开张了 · 每天 ¥52 租金');
      metroBiz();
    };
    byId('mbCollect').onclick = () => {
      if (!b.shop) { UI.toast('还没有承租商铺'); return; }
      const dd = Math.max(0, (d.day || 1) - (b.lastDay || 1)), gain = dd * 52;
      if (gain <= 0) { UI.toast('今天的租金还没结出来，明天再来'); return; }
      d.money += gain; b.earned = (b.earned || 0) + gain; b.lastDay = d.day || 1;
      St.change('mood', 2); PC.Audio.sfx('cash'); St.save(); UI.updateHUD();
      UI.toast('💰 收到 ' + U.money(gain) + ' 商铺租金'); St.logMsg('地铁商铺「' + b.shop + '」结算租金 ' + U.money(gain));
      metroBiz();
    };
  }
  function enterHall() {
    const Main = PC.Main, St = PC.State;
    Main.setScene('acw:hall');
    St.logMsg('走进 ACW 机场联络线 · 迂龙路站 1F 站厅');
    PC.UI.toast('🛫 ACW 一层站厅 · 先去售票窗口买票，再走左右扶梯上 2F');
    PC.Audio.sfx('doorBell');
  }
  function ticket() {
    const St = PC.State, UI = PC.UI, d = St.d();
    UI.showDialog({
      title: '🎫 ACW 自动售票机 · 票价 ¥2',
      text: '机场联络线单程票 ¥2。\n买票后闸机转绿，左右两部自动扶梯都可以上二层：\n左 → 2F ① S1 迂龙路方向站台\n右 → 2F ② S2 落华城方向站台\n当前：' + (goods() ? '✓ 已持票' : '未购票') + '　·　现金 ' + U.money(d.money),
      options: [
        { label: '买一张单程票 ¥2', onPick: () => {
          if (d.money < 2) return '零钱不够，机器亮了一下又灭了。';
          d.money -= 2; d.flags.acwTicket = true; St.save(); UI.updateHUD();
          PC.Audio.sfx('cash'); St.logMsg('ACW 机场联络线：购买单程票 ¥2');
          return '🎫 出票了。闸机变绿，去左右扶梯上二层站台吧。';
        } },
        { label: '看看线路图', onPick: () => { setTimeout(() => showMap('hall'), 30); return '__close'; } },
        { label: '先不买', onPick: () => '__close' }
      ]
    });
  }
  function up(id) {
    const St = PC.State, UI = PC.UI, Main = PC.Main;
    if (!goods()) { UI.toast('闸机亮红灯 · 先到售票窗口买票（¥2）'); PC.Audio.sfx('error'); ticket(); return; }
    Main.setScene(id);
    St.logMsg('乘自动扶梯上 2F · ' + (id === 'acw:p1' ? '① S1 迂龙路方向' : '② S2 落华城方向'));
    UI.toast(id === 'acw:p1' ? '🛗 2F ① S1 站台 · 迂龙路方向' : '🛗 2F ② S2 站台 · 落华城方向');
    PC.Audio.sfx('scene');
  }
  function down() {
    PC.Main.setScene('acw:hall');
    PC.UI.toast('🛗 下扶梯，回到一层站厅');
    PC.Audio.sfx('scene');
  }
  function exit() {
    PC.Main.goDistrict('yulong', { x: 56 * T, y: 48 * T + 8 });
    PC.UI.toast('出站 · 回到迂龙路 · 抬头就是 ACW 高架站');
    PC.Audio.sfx('exit'); PC.State.save();
  }
  function switchPlat(pt) {
    const to = pt && pt.to === 2 ? 'acw:p2' : 'acw:p1';
    PC.Main.setScene(to);
    PC.UI.toast('经站厅换到 ' + (to === 'acw:p1' ? '① S1 站台' : '② S2 站台'));
    PC.Audio.sfx('scene');
  }
  const MAP_TEXT = {
    hall: 'ACW 机场联络线 · 线路图（照手绘稿）\n\n' +
      '【共线主线】迂龙南路 → ●迂龙路（本站） → 龙川路 → 迂龙北 → T1 航站楼 → T2 航站楼\n\n' +
      '【S1 线】◀ 迂龙路方向　/　▶ T1 · T2 航站楼（机场接驳）\n' +
      '【S2 线】◀ 迂龙路方向　/　▶ 落华城（换乘 S1 / 1 号线）\n\n' +
      '换乘图：迂龙南路 → 迂龙路 → 龙川路 → 迂龙北 → 赶飞机 T1 航站楼\n' +
      '票价 ¥2　·　首班 06:00　·　末班 23:30　·　本站为高架二层双岛式车站（2 面 4 线）\n' +
      '一层站厅买票 → 左右扶梯分别上 S1 / S2 方向站台。',
    gate: '闸机 / AFC\n\n未购票：扇门关闭、红灯。\n购票后：扇门开放、绿灯，左右两部扶梯都能上 2F。\n单程票 ¥2，出站回收。',
    shop: '地铁商铺 / 广告位\n\n在「迂广地铁商务公司」承租一间属于自己的小店，\n店名会出现在站厅的商铺门头上，每天结算租金；\n投放的广告会在高架站、站厅、二层站台与车厢滚动屏上播出。',
    led: '到站信息屏 / NEXT TRAIN\n\n倒计时与高架站的列车完全同步：\n驶入 → 停站开门 → 关门驶出，26 秒一轮，S1 / S2 错开 9 秒。',
    s1: 'S1 线 · ① 站台（迂龙路方向）\n\n' +
      '曙光路 ─ 迂龙南路 ─ ●迂龙路 ─ 龙川路 ─ 迂龙北 ─ T1 ─ T2\n' +
      '去迂龙路 / 机场请上这一侧；去落华城请经站厅换到 ② 站台。',
    s2: 'S2 线 · ② 站台（落华城方向）\n\n' +
      '迂龙路 ─ 迂龙南路 ─ 落华城（换乘 S1 / 1 号线）\n' +
      '去机场 T1 / T2 请经站厅换到 ① 站台。'
  };
  function showMap(kind) {
    PC.UI.showDialog({
      title: '🗺 ' + ({ hall: 'ACW 线路图', gate: '闸机', shop: '地铁商铺', led: '到站信息屏', s1: 'S1 方向', s2: 'S2 方向' }[kind] || '线路图'),
      text: MAP_TEXT[kind] || MAP_TEXT.hall,
      options: [{ label: '收好，继续逛', onPick: () => '__close' }]
    });
  }
  function ride(pt) {
    const St = PC.State, UI = PC.UI, d = St.d(), line = (pt && pt.line) || 's1';
    UI.showDialog({
      title: '🚆 ' + (line === 's1' ? 'S1 · 往 T1 / T2 航站楼' : 'S2 · 往落华城') + ' · 刷票上车',
      text: '屏蔽门正在打开，车厢空调风有点凉。\n' +
        (goods() ? '✓ 持票 · 可以上车' : '未持票 · 需回一层站厅补票') + '\n' +
        '线路：迂龙路 → 龙川路 → 迂龙北 → ' + (line === 's1' ? 'T1 / T2 航站楼' : '落华城（换乘）'),
      options: [
        { label: line === 's2' ? '刷票上车 · 去落华城' : '刷票上车，坐一站', onPick: () => {
          if (!goods()) return '闸机没反应，先回一层买张票吧。';
          d.flags.acwTicket = false; St.change('mood', 2); St.save();
          PC.Audio.sfx('coin');
          St.logMsg('搭乘 ACW ' + line.toUpperCase() + ' 线 · 迂龙路 → ' + (line === 's1' ? 'T1 / T2 航站楼' : '落华城'));
          /* 3.3 大版本：S2 方向这班车真的开到落华城，出站就是古风庙会 */
          PC.Main.setScene('train', { name: 'ACW 机场联络线 · ' + line.toUpperCase(), en: 'AIRPORT CONNECTING LINE',
            car: line === 's1' ? S1 : S2, to: line === 's2' ? 'luohua' : 'yulong', mins: 8,
            note: line === 's2' ? '高架双岛式 · 下一站 落华城 LUOHUA CITY' : '高架双岛式 · 下一站 龙川路' });
          PC.Main.forceArrive();
          UI.toast(line === 's2' ? '🚆 列车关门驶出高架站 · 落华城到了按 A 下车' : '🚆 列车关门驶出高架站 · 到站后按 A 下车');
          return '__close';
        } },
        { label: '再看看列车', onPick: () => '__close' }
      ]
    });
  }

  PC.YulongACW = {
    prop, build, metroBiz, enterHall, ticket, up, down, exit, switchPlat, showMap, ride,
    trainClock, lineMap, ad, shopName, biz, STATIONS,
    /* v3.15.5：曙光路站复用同一列车画法，不再另画一台「宽地铁」 */
    drawTrain: train
  };
})();
