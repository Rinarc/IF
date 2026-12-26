/* ==================================================================
   luohua-expansion.js —— 3.12 · 落华城扩图（新增区域）
   依据新版《无限极设计图》：图是抽象符号稿，蓝色块＝湖、绿三角＝山、
   灰条＝码头、彩色矩形＝店、橙块＝下沉广场、白条＝一排仅外售小吃店。
   本文件只画「新增区域」，已完成的老街区一个坐标都不改。
   地图由 96×64 扩到 132×88，老坐标 0..95 / 0..63 原封不动，
   新区接在东边与南边，靠打通的两处旧边界走过去。
   3.21：东岸码头按璃月港意象扩成「云津港」，仍是同一块新区的升级。

   符号 → 合适的样子：
     南洋湖      青碧大湖 / 波纹 / 荷灯 / 乌篷船 / 湖心石舫 / 灯影
     瞭望塔      六层楼阁式高塔 / 飞檐翘角 / 西侧旋梯 / 塔顶观景台（可登顶看景）
     云津港      璃月港式层叠港埠 / 金瓦朱柱三重港楼 / 三桅朱帆大商船 / 三泊位石阶栈桥 / 货栈商行 / 候船亭
     洛华客栈    湖景别院两层朱楼 / 飞檐 / 露台 / 宫灯（可进入）
     落英造物    紫金主题文创店 / 盲盒墙 / 霓虹 / 核心打卡店（可进入）
     华酥斋      朱红中式糕点铺 / 金字匾 / 蒸笼橱窗（可进入）
     莲台乐舞场  八方莲瓣台阶 / 宝相花藻井 / 敦煌飞天伎乐 / 散花
     小吃店排    白墙黛瓦连排骑楼，仅窗口外售、无室内
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = 16;
  const $ = id => document.getElementById(id);
  const SIN = Math.sin, N = (x, y, s) => U.noise2(x, y, s || 7);

  /* 与老街区同一套唐人街 × 江南水乡色板 */
  const C = {
    wood: '#8a3b2f', wood2: '#5d2a22', wood3: '#a5713f', roof: '#3f4f52', roof2: '#223033',
    gold: '#d9b45b', goldLite: '#f2dc9e', stone: '#9a978a', stoneLite: '#c6c1b0',
    stoneDark: '#6f6c60', moss: '#5d6f4a', lantern: '#c8443a', plum: '#d4678f',
    bamboo: '#3f6b4a', wall: '#eae3d3', wall2: '#c9c1ac', brick: '#8c887b',
    water: '#2f6a72', water2: '#245257', waterLite: '#79b6b0', ink: '#241f2e',
    paper: '#f7efd8', red: '#b62026', purple: '#6b3fa0', purple2: '#8f63c8',
    hill: '#4e6f52', hill2: '#3d5b48', hill3: '#62805c', hillStone: '#8b9480',
    dockWood: '#9b7550', dockWood2: '#6f5336', sunken: '#b4703a', sunken2: '#8a512c'
  };
  let c = null, NIGHT = false;
  function R(x, y, w, h, col) { D.rect(c, x, y, w, h, col); }
  const U_clamp01 = u => u < 0 ? 0 : u > 1 ? 1 : u;
  function L(x1, y1, x2, y2, col, t) { D.line(c, x1, y1, x2, y2, col, t || 1); }
  function CIRC(x, y, r, col) { D.circle(c, x, y, r, col); }
  function FR(x, y, w, h, col, t) { D.frame(c, x, y, w, h, col, t || 1); }
  function TXT(s, x, y, z, col, a, b) { D.text(c, s, x, y, z, col, a, b); }
  function grit(x, y, w, h, col, amt, seed) { if (D.dither) D.dither(c, x, y, w, h, col, amt, seed === undefined ? x + y : seed); }
  /* 只画相机看得见的部分：大湖区/山体也只在屏内补细节 */
  function vis() {
    const tr = c.getTransform(), sx = tr.a || 1, sy = tr.d || 1;
    return { x0: -tr.e / sx - 40, y0: -tr.f / sy - 40,
      x1: (c.canvas.width - tr.e) / sx + 40, y1: (c.canvas.height - tr.f) / sy + 40 };
  }
  const inView = (v, x, y, pad) => x > v.x0 - (pad || 0) && x < v.x1 + (pad || 0) && y > v.y0 - (pad || 0) && y < v.y1 + (pad || 0);

  /* ---------------- 共用小构件 ---------------- */
  function lantern(x, y, r, time, col) {
    col = col || C.lantern;
    const sw = SIN(time * 1.6 + x * .07) * 1.2;
    L(x, y - 6, x + sw, y - 1, C.gold, 1);
    R(x - r + sw, y - 1, r * 2, r * 2 + 2, col);
    R(x - r + sw + 1, y, r * 2 - 2, r * 2, '#e05a45');
    L(x - r / 2 + sw, y, x - r / 2 + sw, y + r * 2, 'rgba(90,30,25,.28)');
    L(x + r / 2 + sw, y, x + r / 2 + sw, y + r * 2, 'rgba(90,30,25,.28)');
    R(x - 2 + sw, y - 2, 4, 2, C.gold); R(x - 2 + sw, y + r * 2 + 1, 4, 3, C.gold);
    L(x + sw, y + r * 2 + 3, x + sw, y + r * 2 + 7, C.gold, 1);
    if (NIGHT) {
      CIRC(x + sw, y + r, r * 3.4, 'rgba(255,190,105,.055)');
      CIRC(x + sw, y + r, r * 1.8, 'rgba(255,205,120,.10)');
    }
  }
  function pine(x, y, s, time) {
    s = s || 1;
    R(x - 2 * s, y - 8 * s, 4 * s, 9 * s, C.wood2);
    for (let k = 0; k < 3; k++) {
      const w = (11 - k * 2.6) * s, yy = y - (10 + k * 6) * s;
      R(x - w, yy, w * 2, 3 * s, C.bamboo);
      R(x - w + 2 * s, yy - 2 * s, w * 2 - 4 * s, 2 * s, '#4d7d55');
      for (let i = 0; i < 3; i++) R(x - w + (i * 7 + 2) * s, yy + 3 * s, 2 * s, 3 * s, C.bamboo);
    }
  }
  function bamboo(x, y, s) {
    s = s || 1;
    for (let k = 0; k < 3; k++) {
      const bx = x + (k - 1) * 4 * s, h = (16 + (k % 2) * 5) * s;
      R(bx, y - h, 2 * s, h, '#4d7d55');
      for (let j = 1; j < 4; j++) R(bx - s, y - h + j * h / 4, 4 * s, s, '#8aaa6a');
      R(bx - 5 * s, y - h + 2 * s, 5 * s, s, C.bamboo);
      R(bx + 2 * s, y - h + 6 * s, 5 * s, s, C.bamboo);
    }
  }
  function person(x, y, col, time, hair) {
    const bob = SIN(time * 2.2 + x * .13) * .7;
    R(x - 3, y - 13 + bob, 6, 8, col);
    CIRC(x, y - 16 + bob, 3, '#e8c9a8');
    R(x - 3, y - 18 + bob, 6, 2, hair || '#3b3b5e');
    R(x - 3, y - 5, 2, 5, '#3c3a52'); R(x + 1, y - 5, 2, 5, '#3c3a52');
  }
  function stoneLamp(x, y, time) {
    R(x - 3, y - 12, 6, 12, C.stone); R(x - 6, y - 15, 12, 4, C.stoneLite);
    R(x - 4, y - 13, 8, 5, NIGHT ? '#ffd98a' : '#c9c2ae');
    R(x - 6, y, 12, 2, C.stoneDark);
    if (NIGHT) CIRC(x, y - 11, 13, 'rgba(255,205,120,.075)');
  }
  function roofEave(x, y, w, col, gold) {
    col = col || C.roof;
    R(x, y, w, 8, col); R(x, y + 6, w, 2, C.roof2);
    for (let i = 3; i < w - 2; i += 6) L(x + i, y + 1, x + i, y + 6, 'rgba(0,0,0,.20)');
    R(x - 7, y + 6, 7, 3, col); R(x + w, y + 6, 7, 3, col);
    R(x - 4, y + 8, 4, 2, C.gold); R(x + w, y + 8, 4, 2, C.gold);
    if (gold !== false) { R(x + w / 2 - 10, y - 3, 20, 3, C.gold); CIRC(x + w / 2, y - 4, 2, C.goldLite); }
  }
  function plaque(x, y, w, h, text, size) {
    R(x, y, w, h, C.wood2); FR(x + 2, y + 2, w - 4, h - 4, C.gold, 1);
    for (let i = 0; i < 4; i++) CIRC(x + 4 + (i % 2) * (w - 8), y + 4 + (i >> 1) * (h - 8), 1, C.goldLite);
    TXT(text, x + w / 2, y + 5, size || 9, C.goldLite, 'center', true);
  }
  function woodenBoat(x, y, time, dir) {
    /* 3.15：画舫泥金舷线与莲纹，不是渔家乌篷 */
    dir = dir || 1;
    const sway = SIN(time * 1.1 + x * .03) * 1.2;
    const yy = y + sway;
    R(x - 22, yy, 44, 7, C.dockWood2); R(x - 19, yy + 1, 38, 5, C.dockWood);
    R(x - 24, yy + 1, 3, 5, C.wood2); R(x + 21, yy + 1, 3, 5, C.wood2);
    R(x - 8, yy - 7, 18, 8, '#3c4650'); R(x - 6, yy - 8, 14, 2, C.roof2);
    for (let i = 0; i < 3; i++) L(x - 5 + i * 5, yy - 6, x - 5 + i * 5, yy + 1, 'rgba(255,255,255,.12)');
    L(x + 12 * dir, yy - 2, x + 20 * dir, yy + 16, C.wood3, 1);
    person(x - 14, yy - 1, '#7a6a9c', time);
    R(x - 24, yy + 7, 48, 2, 'rgba(20,50,52,.28)');
    if (NIGHT) CIRC(x - 1, yy - 3, 13, 'rgba(255,205,120,.07)');
  }

  /* ==================================================================
     以下全部立面 / 地貌都调用 PC.LuohuaArt —— 与已完成老街同一支笔：
     黛瓦飞檐、金边中英匾、木格玻璃窗、石望柱护栏、宫灯、店员、
     马头墙、霓虹竖招、玻璃橱窗、石灯梅枝。色板也直接取 K.CT。
     ================================================================== */
  const K = () => PC.LuohuaArt;
  function art() { const k = PC.LuohuaArt; return k; }

  /* ==================================================================
     3.15 国风共用构件：敦煌 / 盛唐语汇
     泥金、赭红、石青、石绿、藕白；藻井莲花、卷草忍冬、联珠纹、
     流云幢幡、莲花灯、天衣飘带、宝相花。取代上一版的红灯彩旗竹棚。
     ================================================================== */
  const GF = {
    gold: '#d9b45b', goldLite: '#f2dc9e', ochre: '#9e3b32', vermilion: '#c05b4e',
    blue: '#2f6b7a', green: '#4b8f7a', lapis: '#3a5a8c', ivory: '#f2e6cf',
    ink: '#2a2320', rouge: '#c05b6e', clay: '#b9773f'
  };
  /* 联珠纹：沿一条边等距金珠 */
  function bead(x, y, len, horizontal, col) {
    for (let i = 0; i <= len; i += 9) {
      CIRC(horizontal ? x + i : x, horizontal ? y : y + i, 1.3, col || GF.goldLite);
      if (i % 18 === 0) CIRC(horizontal ? x + i : x, horizontal ? y : y + i, 2.1, GF.gold);
    }
  }
  /* 卷草 / 忍冬纹：一段连续小涡卷 */
  function scroll(x, y, len, col) {
    for (let i = 0; i < len; i += 16) {
      L(x + i, y, x + i + 8, y - 4, col || 'rgba(217,180,91,.55)');
      L(x + i + 8, y - 4, x + i + 14, y, col || 'rgba(217,180,91,.55)');
      CIRC(x + i + 11, y - 3, 1.6, GF.goldLite);
    }
  }
  /* 流云幢幡：长条垂幡 + 泥金云头，不是三角彩旗 */
  function streamer(x, y, h, time, i, col) {
    const sway = SIN(time * .9 + i) * 2;
    L(x - 2, y - 6, x + 2, y - 6, GF.gold);
    R(x - 5 + sway, y, 10, h, col || (i % 2 ? GF.blue : GF.ochre));
    FR(x - 4 + sway, y + 2, 8, h - 4, GF.gold, 1);
    scroll(x - 3 + sway, y + 8, 6, 'rgba(242,220,158,.75)');
    for (let q = 0; q < 3; q++) {
      const yy = y + 12 + q * 13;
      L(x - 3 + sway, yy, x + 3 + sway, yy - 4, GF.goldLite);
      L(x + 3 + sway, yy - 4, x - 1 + sway, yy + 3, GF.goldLite);
    }
    R(x - 6 + sway, y + h, 12, 3, GF.gold);
    R(x - 1 + sway, y + h + 3, 2, 7, GF.gold);
    CIRC(x + sway, y + h + 11, 2, GF.rouge);
  }
  /* 莲花灯：六瓣石莲托一盏泥金灯，取代大红灯笼 */
  function lotusLamp(x, y, time, big) {
    const r = big ? 6 : 4;
    R(x - 2, y + r, 4, big ? 13 : 9, GF.ink);
    R(x - 5, y + r + (big ? 13 : 9), 10, 3, GF.clay);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      CIRC(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r * .55), r * .8, i % 2 ? GF.ivory : GF.goldLite);
    }
    CIRC(x, y - 1, r * .7, GF.gold);
    CIRC(x, y - 1, r * 1.9, NIGHT ? 'rgba(255,214,130,.16)' : 'rgba(255,214,130,.07)');
    if (NIGHT) CIRC(x, y - 2, 1.4, '#fff3cf');
  }
  /* 宝相花 / 藻井莲心 */
  function caisson(cx, cy, rad, time) {
    for (let ring = 3; ring >= 1; ring--) {
      CIRC(cx, cy, rad * ring / 3, ring % 2 ? 'rgba(158,59,50,.30)' : 'rgba(217,180,91,.22)');
      FR(cx - rad * ring / 3, cy - rad * ring / 3, rad * 2 * ring / 3, rad * 2 * ring / 3, GF.gold, 1);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const px = cx + Math.cos(a) * rad * .62, py = cy + Math.sin(a) * rad * .62;
      CIRC(px, py, rad * .22, i % 2 ? GF.ivory : GF.goldLite);
      CIRC(px, py, rad * .10, GF.ochre);
      L(cx, cy, px, py, 'rgba(217,180,91,.45)');
    }
    CIRC(cx, cy, rad * .24, GF.gold); CIRC(cx, cy, rad * .13, GF.ivory);
  }
  /* 天衣飘带：正弦多段曲线，双层描边 */
  function ribbon(x, y, len, amp, phase, time, col) {
    let px = x, py = y;
    for (let i = 1; i <= 22; i++) {
      const u = i / 22, nx = x + len * u,
        ny = y + Math.sin(u * 6.1 + phase + time * 1.3) * amp - u * 14;
      L(px, py, nx, ny, col || GF.goldLite, 2);
      L(px, py - 3, nx, ny - 3, 'rgba(242,230,207,.45)', 1);
      px = nx; py = ny;
    }
    CIRC(px, py, 2, GF.rouge);
  }

  /* ---------------- 南洋湖：蓝色符号 → 一片真湖 ---------------- */
  function lake(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    const k = art(); const CT_ = k ? k.CT : C;
    /* 3.26：南扩带补回来的湖面复用同一套水景，但不画石舫（石舫只在北湖） */
    const south = !!p.south;
    /* 深浅水带 */
    for (let i = 0; i < 4; i++) {
      const yy = y + i * h / 4;
      if (inView(v, x + w / 2, yy, w)) R(x, yy, w, h / 4 - 1, i % 2 ? 'rgba(20,60,66,.07)' : 'rgba(150,205,196,.035)');
    }
    /* 三层流动波纹 */
    for (let layer = 0; layer < 3; layer++) {
      const spd = 5 + layer * 4, off = (time * spd + layer * 31) % 34;
      for (let yy = y + 5 + layer * 5; yy < y + h; yy += 11) {
        if (yy < v.y0 - 4 || yy > v.y1 + 4) continue;
        for (let xx = x + 4; xx < x + w; xx += 26) {
          const px = xx + ((off + (xx / T | 0) * 7 + (yy / T | 0) * 5 + layer * 11) % 18);
          if (px < v.x0 || px > v.x1) continue;
          R(px, yy, 7 + layer * 3, 1, 'rgba(170,220,212,' + (.16 - layer * .035).toFixed(2) + ')');
          R(px + 11, yy + 3, 4, 1, 'rgba(16,48,52,.22)');
        }
      }
    }
    /* 贴岸荷叶 / 芦苇 / 浮萍 */
    for (let xx = x + 8; xx < x + w - 8; xx += 19) {
      if (!inView(v, xx, y + 10, 14)) continue;
      const n = N(xx, 11, 3);
      if (n > .40) { CIRC(xx, y + 9, 4.5, 'rgba(76,122,74,.44)'); R(xx, y + 6, 1, 3, CT_.moss); }
      if (n < .18) { L(xx + 3, y + 12, xx + 5, y + 2, '#6fa05a'); R(xx + 4, y + 3, 2, 5, '#d9b45b'); }
    }
    /* 锦鲤：贴着波纹慢慢游 */
    for (let i = 0; i < 8; i++) {
      const px = x + 30 + ((i * 137 + time * 7) % (w - 60)), py = y + 24 + (i * 31) % (h - 48);
      if (!inView(v, px, py, 20)) continue;
      R(px, py, 6, 2, i % 2 ? 'rgba(232,120,90,.42)' : 'rgba(242,220,158,.40)');
      R(px + 5, py - 1, 3, 4, 'rgba(240,200,160,.35)');
    }
    /* 荷灯：固定灯位，夜里亮 */
    const lamps = south
      ? [[.09, .20], [.24, .74], [.38, .28], [.52, .82], [.66, .18], [.80, .66], [.91, .36], [.45, .52]]
          .map(q => [p.x + p.w * q[0], p.y + p.h * q[1]])
      : [[100, 4], [106, 9], [112, 5], [118, 10], [98, 11], [110, 12], [120, 3], [102, 13]];
    lamps.forEach(q => {
      const px = q[0] * T + 8 + SIN(time * .7 + q[0]) * 2, py = q[1] * T + 8;
      if (!inView(v, px, py, 20)) return;
      for (let q = 0; q < 6; q++) {
        const a = q * Math.PI / 3;
        CIRC(px + Math.cos(a) * 4, py - 2 + Math.sin(a) * 2, 2.2, q % 2 ? GF.ivory : GF.goldLite);
      }
      CIRC(px, py - 3, 2.4, NIGHT ? '#ffd98a' : '#f0d2a0');
      R(px - 1, py - 6, 2, 2, GF.gold);
      if (NIGHT) { CIRC(px, py - 3, 12, 'rgba(255,190,105,.08)'); R(px - 2, py + 2, 4, 10, 'rgba(255,190,105,.07)'); }
    });
    /* 两艘乌篷船 */
    const b1 = x + w * .32 + SIN(time * .12) * 46, b2 = x + w * .68 - SIN(time * .09) * 38;
    if (inView(v, b1, y + h * .42, 60)) woodenBoat(b1, y + h * .42, time, 1);
    if (inView(v, b2, y + h * .70, 60)) woodenBoat(b2, y + h * .70, time + 2, -1);
    /* 湖心石舫小岛：老区同款飞檐 / 匾 / 望柱 / 石灯 / 梅竹（只北湖有） */
    const ix = 106 * T, iy = 5 * T, iw = 8 * T, ih = 5 * T;
    if (!south && inView(v, ix + iw / 2, iy + ih / 2, 180)) {
      R(ix - 5, iy + ih - 6, iw + 10, 8, 'rgba(16,48,52,.30)');
      R(ix, iy + 10, iw, ih - 12, CT_.stone); R(ix + 3, iy + 6, iw - 6, 8, CT_.stoneLite);
      for (let q = 0; q < 6; q++) L(ix + 4 + q * (iw - 8) / 6, iy + 8, ix + 4 + q * (iw - 8) / 6, iy + ih - 4, 'rgba(80,76,64,.22)');
      if (k) {
        k.ctRail(ix - 2, iy + 6, iw + 4, false, time);
        k.ctEave(ix + 12, iy - 30, iw - 24, 11, time);
        k.ctPlaque(ix + iw / 2, iy - 36, 62, 14, '石舫', 'STONE BOAT', time);
        k.dougong(ix + 24, iy - 18, 16); k.dougong(ix + iw - 24, iy - 18, 16);
        k.ctWindow(ix + 22, iy - 12, 26, 20, time);
        k.ctWindow(ix + iw - 48, iy - 12, 26, 20, time);
        k.pillar(ix + 16, iy - 18, 34, CT_.wood);
        k.pillar(ix + iw - 16, iy - 18, 34, CT_.wood);
        k.ctStoneLamp(ix + 12, iy + 28); k.ctStoneLamp(ix + iw - 12, iy + 28);
        k.ctPlum(ix + 4, iy + 30, time);
        k.tree(ix + iw - 8, iy + 30, 'bamboo', 3, time);
        for (let i = 0; i < 4; i++) lotusLamp(ix + 20 + i * (iw - 40) / 3, iy - 26, time);
        scroll(ix + 16, iy + ih - 8, iw - 32);
        bead(ix + 10, iy + 12, iw - 20, true);
      }
      person(ix + 48, iy + 32, '#4b5680', time);
    }
    /* 夜里岸灯在水里的竖向倒影 */
    if (NIGHT) {
      for (let i = 0; i < 9; i++) {
        const px = x + 40 + i * 46;
        if (!inView(v, px, y + 30, 20)) continue;
        for (let j = 0; j < 5; j++) R(px + SIN(time + j) * 2, y + 18 + j * 9, 3, 5, 'rgba(255,190,105,' + (.10 - j * .015).toFixed(2) + ')');
      }
    }
  }

  /* ---------------- 瞭望塔：六层楼阁式高塔（3.20 起取代山） ----------------
     用户：山不要了，改成瞭望塔，登顶可以看景色。
     prop kind 仍是历史名 'lheHill'，但这里画的是一座塔：塔基 → 六层逐层
     收窄的塔身 → 飞檐翘角 / 窗格 / 回廊栏杆 → 塔刹与塔顶观景台。
     受光面 / 背光面 + 檐下投影做 2D 里的立体感；西侧旋梯对应登塔通道。 */
  function tower(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    const k = art(); const CT_ = k ? k.CT : C;
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h) * 1.3)) return;

    const CX = x + w * .48, TY = y + 1.6 * T, BY = y + h - 3.2 * T;
    const FLOORS = 6, FH = (BY - TY) / FLOORS;
    const LIT = ['#d6bd92', '#9c7c56'], SHADE = ['#7a5540', '#3a2b28'];
    const EAVE_DARK = '#26383a', EAVE_LITE = '#40565a';
    const bw = i => (13 - i * 1.7) * T;                 /* 层宽逐层收窄 */
    const hex2rgb = c => { const q = c.replace('#', '');
      return [parseInt(q.slice(0, 2), 16), parseInt(q.slice(2, 4), 16), parseInt(q.slice(4, 6), 16)]; };
    const lerpC = (c1, c2, u) => { const A = hex2rgb(c1), B = hex2rgb(c2);
      return 'rgb(' + A.map((q, i) => Math.round(q + (B[i] - q) * u)).join(',') + ')'; };

    /* ① 塔基投影：不透明暗带，塔像落在青石广场上 */
    for (let i = 0; i < 6; i++)
      R(CX - 7.4 * T + i * 6, BY + 12 + i * 3, 14.8 * T - i * 12, 3,
        ['#3f463c', '#454c40', '#4b5244', '#515847', '#575e4a', '#5d644d'][i]);

    /* ② 六层塔身：从底层往塔顶画，每层飞檐 / 明暗两面 / 窗格 / 回廊 */
    for (let i = 0; i < FLOORS; i++) {
      const W = bw(i), lx = CX - W / 2, rx = CX + W / 2;
      const ey = BY - (i + 1) * FH, fy = BY - i * FH;      /* 层顶 / 层底 */
      if (rx < v.x0 - 60 || lx > v.x1 + 60) continue;
      const u = i / (FLOORS - 1);

      /* 塔身：左受光面 / 右背光面 / 中棱线 / 角柱 */
      const bodyY = ey + 11, bodyH = fy - bodyY - 3;
      R(lx, bodyY, W / 2, bodyH, lerpC(LIT[0], LIT[1], u));
      R(lx + W / 2, bodyY, W / 2, bodyH, lerpC(SHADE[0], SHADE[1], u));
      R(CX - 2, bodyY, 3, bodyH, 'rgba(255,246,214,' + (.34 - u * .12).toFixed(2) + ')');
      R(CX + 1, bodyY, 2, bodyH, 'rgba(20,14,12,.40)');
      R(lx, bodyY, 5, bodyH, CT_.wood); R(rx - 5, bodyY, 5, bodyH, C.wood2);
      /* 砖缝 / 木纹：横向细线，越上层越细 */
      for (let q = 1; q < 4; q++)
        R(lx + 4, bodyY + q * bodyH / 4, W - 8, 1, 'rgba(60,40,30,.18)');

      /* 窗格：每层三扇，纸窗 + 木棂 */
      const ww = Math.max(12, (W - 30) / 3);
      for (let q = 0; q < 3; q++) {
        const wx = lx + 15 + q * (W - 30) / 3;
        R(wx, bodyY + 8, ww, bodyH - 18, C.paper);
        FR(wx, bodyY + 8, ww, bodyH - 18, CT_.wood, 1);
        for (let j = 1; j < 3; j++) L(wx + j * ww / 3, bodyY + 8, wx + j * ww / 3, bodyY + bodyH - 10, C.wood2, 1);
        L(wx, bodyY + bodyH / 2, wx + ww, bodyY + bodyH / 2, C.wood2, 1);
        if (NIGHT) R(wx + 2, bodyY + 10, ww - 4, 3, 'rgba(255,214,140,.42)');
      }
      /* 回廊栏杆 + 望柱 */
      R(lx - 6, fy - 9, W + 12, 4, C.stone); R(lx - 6, fy - 11, W + 12, 2, C.stoneLite);
      for (let q = 0; q <= 6; q++) {
        const px = lx - 4 + q * (W + 8) / 6;
        R(px, fy - 17, 3, 9, C.stone); CIRC(px + 1.5, fy - 18, 1.6, C.gold);
      }
      /* 飞檐：深色瓦脊 + 泥金边 + 两端翘角 + 檐下投影 */
      const ew = W + 2.6 * T;
      R(CX - ew / 2, ey + 4, ew, 7, EAVE_DARK);
      R(CX - ew / 2, ey + 4, ew, 2, EAVE_LITE);
      R(CX - ew / 2 + 4, ey + 2, ew - 8, 2, C.gold);
      R(CX - ew / 2 - 5, ey - 3, 10, 8, CT_.wood); R(CX + ew / 2 - 5, ey - 3, 10, 8, CT_.wood);
      R(CX - ew / 2 - 7, ey - 6, 6, 4, C.gold); R(CX + ew / 2 + 1, ey - 6, 6, 4, C.gold);
      R(CX - ew / 2, ey + 11, ew, 5, 'rgba(12,20,20,.42)');
      if (k) {
        k.dougong(CX - ew / 2 + 12, ey + 9, 16); k.dougong(CX + ew / 2 - 28, ey + 9, 16);
      }
      /* 檐角灯笼：夜里亮 */
      lantern(CX - ew / 2 + 9, ey + 12, 3, time + i);
      lantern(CX + ew / 2 - 9, ey + 12, 3, time + i + 1);
      /* 层间泥金联珠与卷草 */
      bead(lx - 4, fy - 5, W + 8, true);
      scroll(lx + 8, fy - 3, W - 16);
    }

    /* ③ 塔刹：宝顶 / 相轮 / 泥金脊钉 / 两侧幢幡 */
    const sp = TY - 30;
    if (inView(v, CX, sp, 90)) {
      R(CX - 3, sp, 6, 34, C.gold);
      for (let i = 0; i < 4; i++) R(CX - 9 + i, sp + 4 + i * 6, 18 - i * 2, 3, i % 2 ? GF.ochre : C.goldLite);
      CIRC(CX, sp - 5, 6, C.gold); CIRC(CX, sp - 5, 11, 'rgba(217,180,91,.22)');
      CIRC(CX, sp - 7, 2.5, '#fff3c4');
      for (let i = 0; i < 2; i++) streamer(CX - 46 + i * 92, sp + 6, 20, time, i + 1, i % 2 ? GF.blue : GF.ochre);
    }

    /* ④ 塔顶观景台：石栏围出的平台 + 匾 + 莲灯 + 石灯（登顶看景的地方） */
    const vx = CX - 3.2 * T, vy = TY + 3;
    if (inView(v, vx + 3.2 * T, vy + 2 * T, 160)) {
      R(vx - 6, vy + 3.4 * T, 6.4 * T + 12, 5, 'rgba(10,26,22,.30)');
      R(vx, vy + 1.6 * T, 6.4 * T, 1.8 * T, C.stone);
      FR(vx + 2, vy + 1.6 * T + 2, 6.4 * T - 4, 1.8 * T - 4, C.stoneLite, 1);
      bead(vx + 4, vy + 1.6 * T + 3, 6.4 * T - 8, true);
      if (k) {
        k.ctRail(vx - 6, vy + 1.6 * T, 6.4 * T + 12, false, time);
        k.ctRail(vx - 6, vy - 10, 6.4 * T + 12, false, time);
        k.ctStoneLamp(vx - 10, vy + 2.6 * T); k.ctStoneLamp(vx + 6.4 * T + 10, vy + 2.6 * T);
        k.ctEave(vx + 1.6 * T, vy - 32, 3.2 * T, 10, time);
        k.ctPlaque(CX, vy - 42, 62, 14, '瞭望塔', 'WATCH TOWER', time);
        for (let i = 0; i < 5; i++) lotusLamp(vx + 10 + i * (6.4 * T - 20) / 4, vy - 14, time);
      }
      person(vx + 2 * T, vy + 2.6 * T, '#8f63c8', time);
      person(vx + 4.6 * T, vy + 3 * T, '#c05b6e', time + 2);
    }

    /* ⑤ 西侧旋梯：塔门(99,41) → 中层回廊(104,32) → 塔顶(114,18)，级宽收窄 */
    const STEPS = [[99, 41], [104, 32], [114, 18]];
    for (let seg = 0; seg < STEPS.length - 1; seg++) {
      const [x0, y0] = STEPS[seg], [x1, y1] = STEPS[seg + 1];
      const n = 22;
      for (let i = 0; i <= n; i++) {
        const u = i / n, gx = (x0 + (x1 - x0) * u) * T + 8;
        const gy = (y0 + (y1 - y0) * u) * T + 8;
        const sw = 22 - (seg * 22 + i) / (2 * n) * 10;
        if (!inView(v, gx, gy, 26)) continue;
        R(gx - sw / 2 - 2, gy + 1, sw + 4, 8, 'rgba(24,38,34,.38)');
        R(gx - sw / 2, gy, sw, 6, C.stone); R(gx - sw / 2 + 1, gy, sw - 2, 2, C.stoneLite);
        if (i % 4 === 0) { R(gx - sw / 2 - 3, gy - 4, 3, 10, C.stone); CIRC(gx - sw / 2 - 1.5, gy - 5, 1.5, C.gold); }
        if (i % 8 === 0) lotusLamp(gx + sw / 2 + 6, gy - 8, time);
      }
    }

    /* ⑥ 塔基与塔门牌坊：石台 / 台阶 / 石狮 / 幢幡 / 金字匾 */
    const gx = x + 1 * T, gy = y + h - 3.4 * T;
    if (inView(v, gx, gy, 190)) {
      R(CX - 7 * T, BY + 4, 14 * T, 12, C.stone);
      R(CX - 7 * T + 4, BY + 4, 14 * T - 8, 3, C.stoneLite);
      for (let i = 0; i < 4; i++) R(CX - 7 * T + 8, BY + 16 + i * 4, 14 * T - 16, 3, i % 2 ? C.stone : C.stoneDark);
      for (let i = 0; i < 4; i++) R(gx - 10 - i * 4, gy + 34 + i * 5, 148 + i * 8, 5, i % 2 ? C.stone : C.stoneLite);
      R(gx - 4, gy + 2, 12, 40, CT_.wood); R(gx + 116, gy + 2, 12, 40, CT_.wood);
      R(gx + 8, gy + 12, 112, 8, C.wood2);
      if (k) {
        k.ctEave(gx - 16, gy - 14, 160, 13, time);
        k.ctPlaque(gx + 64, gy - 8, 68, 17, '登塔', 'CLIMB', time);
        k.dougong(gx + 20, gy + 6, 16); k.dougong(gx + 100, gy + 6, 16);
        k.lion(gx - 20, gy + 30); k.lion(gx + 132, gy + 30, true);
        k.ctStoneLamp(gx - 30, gy + 26); k.ctStoneLamp(gx + 146, gy + 26);
        k.tree(gx + 150, gy + 40, 'pine', 7, time);
        for (let i = 0; i < 5; i++) lotusLamp(gx + 10 + i * 26, gy + 14, time);
        for (let i = 0; i < 4; i++) streamer(gx + 16 + i * 34, gy - 26, 14, time, i + 1, i % 2 ? GF.blue : GF.ochre);
        bead(gx, gy + 44, 128, true); scroll(gx + 12, gy + 40, 100);
      }
      person(gx + 64, gy + 42, '#4b5680', time);
    }
  }

  /* ---------------- 三桅朱帆商船：港里的主力大舶 ----------------
     3.21 璃月港意象：朱红硬帆、泥金云纹、三层船楼、锚链与船灯。 */
  function greatJunk(cx, cy, time, sc) {
    sc = sc || 1;
    const sway = SIN(time * .9 + cx * .02) * 1.4;
    const y = cy + sway, W = 96 * sc, H = 15 * sc;
    const lx = cx - W / 2, rx = cx + W / 2;
    /* 船影与船身：不透明，压在水面上 */
    R(lx - 6, y + H, W + 12, 5, 'rgba(14,44,46,.34)');
    R(lx, y, W, H, C.dockWood2);
    R(lx + 3, y + 2, W - 6, H - 5, C.dockWood);
    R(lx - 5, y + 1, 5, H - 2, C.wood2); R(rx, y + 1, 6, H - 2, C.wood2);
    /* 泥金舷线、莲纹与船钉 */
    R(lx + 2, y + 3, W - 4, 2, C.gold); R(lx + 2, y + H - 5, W - 4, 1, GF.goldLite);
    for (let i = 0; i < 9; i++) {
      const qx = lx + 8 + i * (W - 16) / 8;
      CIRC(qx, y + H - 3, 1.4, GF.gold);
      if (i % 2 === 0) { CIRC(qx, y + 7, 2.2, 'rgba(217,180,91,.55)'); CIRC(qx, y + 7, 4, 'rgba(217,180,91,.16)'); }
    }
    R(lx + 6, y - 6, W - 12, 7, C.wood2);             /* 舷墙 */
    for (let i = 0; i < 6; i++) R(lx + 12 + i * (W - 24) / 6, y - 5, 3, 6, C.wood);
    /* 三层船楼（船尾抬高） */
    const bx = rx - 34 * sc, by = y - 24 * sc;
    for (let f = 0; f < 3; f++) {
      const bw = (30 - f * 5) * sc, bh = 9 * sc;
      const fx = bx - f * 3 * sc, fy = by - f * bh;
      R(fx, fy, bw, bh, f % 2 ? C.wood2 : C.wood);
      R(fx + 2, fy + 2, bw - 4, 3, C.gold);
      for (let i = 0; i < 3; i++) R(fx + 4 + i * (bw - 8) / 3, fy + 4, 2, bh - 5, 'rgba(255,235,190,.28)');
      R(fx - 4, fy - 3, bw + 8, 4, C.roof2); R(fx - 2, fy - 3, bw + 4, 1, C.gold);
    }
    /* 三桅与朱红硬帆 */
    for (let m = 0; m < 3; m++) {
      const mx = lx + (16 + m * 30) * sc, mh = (70 - Math.abs(m - 1) * 14) * sc;
      R(mx - 1, y - mh, 3, mh + 2, C.wood2);
      const fw = (24 - Math.abs(m - 1) * 4) * sc, fh = (40 - Math.abs(m - 1) * 7) * sc;
      const fy = y - mh + 7 * sc;
      R(mx - fw / 2, fy, fw, fh, GF.ochre);                 /* 朱帆 */
      R(mx - fw / 2 + 2, fy + 2, fw - 4, fh - 4, GF.vermilion);
      for (let j = 0; j < 5; j++) L(mx - fw / 2 + 2, fy + 4 + j * (fh - 8) / 4, mx + fw / 2 - 2, fy + 4 + j * (fh - 8) / 4, 'rgba(90,30,25,.32)');
      /* 帆上泥金云纹与联珠边 */
      for (let j = 0; j < 3; j++) {
        const qy = fy + 6 + j * (fh - 12) / 2;
        CIRC(mx, qy, 3.2 * sc, 'rgba(242,220,158,.62)');
        L(mx - 5 * sc, qy + 3 * sc, mx + 5 * sc, qy + 3 * sc, 'rgba(242,220,158,.44)');
      }
      bead(mx - fw / 2 + 1, fy + 1, fw - 2, true, GF.goldLite);
      CIRC(mx, y - mh - 3, 2.4 * sc, C.gold);
    }
    /* 船头翘角、船名泥金竖幡与锚链缆绳 */
    R(lx - 9, y - 4, 9, 4, C.gold); R(lx - 12, y - 8, 6, 4, C.wood2);
    R(lx + 2, y - 70 * sc + 8, 10, 26, GF.ochre);
    TXT('舶', lx + 7, y - 70 * sc + 20, 8, GF.goldLite, 'center', true);
    L(lx - 2, y + 4, lx - 14, y + 22, C.gold, 1);
    for (let i = 0; i < 4; i++) CIRC(lx - 5 - i * 3, y + 7 + i * 4, 1.6, 'rgba(217,180,91,.72)');
    L(rx + 2, y + 5, rx + 20, y + 18, 'rgba(155,117,80,.75)', 1);
    lantern(lx + 6, y - 8, 3, time); lantern(rx - 6, y - 8, 3, time + 1);
    if (NIGHT) {
      CIRC(cx, y - 20 * sc, 26 * sc, 'rgba(255,190,105,.07)');
      for (let i = 0; i < 6; i++) R(lx + 10 + i * (W - 20) / 6, y + H + 6 + (i % 2) * 4, 3, 9, 'rgba(255,195,105,.10)');
    }
    person(lx + 18 * sc, y - 4, '#4b5680', time);
    person(rx - 8 * sc, y - 4, '#d99b1f', time + 2);
  }

  /* ---------------- 云津港：璃月港式层叠港埠（3.21 大升级） ----------------
     参考「依山临水、金瓦朱柱层叠、大舶停港、商贾云集」的港城意象：
     东岸三级台地石港 + 三泊位栈桥 + 三重港楼群 + 三桅朱帆大商船 +
     货栈竹筐 / 商行竖招 / 幢幡灯笼串 / 搬运工与候船亭。
     绘制层在 lheLake 之后，不透明石台与船身压住水面，港才像立在湖上。 */
  function dock(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    const k = art(); const CT_ = k ? k.CT : C;
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h) * 1.6)) return;

    const EAST = 120 * T, SHORE = 120 * T;         /* 港台西沿 */
    const PORT_W = (132 - 120) * T, PORT_H = 18 * T;

    /* ① 三级台地石港：不透明条石错缝，一层层从水边抬到东岸 */
    for (let tier = 0; tier < 3; tier++) {
      const tx = EAST + tier * 4 * T, tw = PORT_W - tier * 4 * T;
      const ty = tier * 3, th = PORT_H - tier * 6;
      R(tx, ty, tw, th, tier % 2 ? CT_.stone : C.stoneLite);
      grit(tx, ty, tw, th, 'rgba(70,66,56,.16)', .2, 41 + tier);
      for (let yy = ty + 12; yy < ty + th; yy += 22) {
        L(tx + 4, yy, tx + tw - 4, yy, 'rgba(70,66,56,.26)');
        for (let xx = tx + 8 + ((yy / 22 | 0) % 2) * 18; xx < tx + tw - 6; xx += 36)
          L(xx, yy, xx, yy + 22, 'rgba(70,66,56,.18)');
      }
      /* 台地边一道金联珠与石栏 */
      R(tx, ty, tw, 3, C.stoneDark); R(tx, ty, tw, 1, GF.goldLite);
      bead(tx + 6, ty + 5, tw - 12, true);
      if (k) k.ctRail(tx + 2, ty + 8, tw - 4, false, time);
    }
    /* 临水石阶：从港台往湖里下三级，配望柱与缆桩 */
    for (let st = 0; st < 3; st++) {
      const sy = (2 + st * 4) * T;
      R(EAST - 10 - st * 4, sy, 10 + st * 4, 14, st % 2 ? C.stone : C.stoneLite);
      L(EAST - 10 - st * 4, sy + 14, EAST, sy + 14, 'rgba(40,44,38,.40)');
      R(EAST - 12 - st * 4, sy - 6, 3, 8, C.stone); CIRC(EAST - 10.5 - st * 4, sy - 7, 1.8, C.gold);
    }
    for (let xx = EAST + 6; xx < x + w - 10; xx += 26) {
      if (!inView(v, xx, 30, 20)) continue;
      R(xx - 2, 8, 4, 15, C.stoneLite); CIRC(xx, 6, 3, C.stoneLite);
      if ((xx / 26 | 0) % 3 === 0) { R(xx + 3, 12, 8, 5, C.dockWood2); L(xx + 11, 14, xx + 26, 26, C.gold, 1); }
    }

    /* 台地挡土墙：x=124 / x=128 两道石墙贯穿港台，把三级台地读出来 */
    [124, 128].forEach((gx, gi) => {
      const wx = gx * T;
      if (!inView(v, wx, 144, 220)) return;
      R(wx - 3, 0, 6, PORT_H, gi ? '#8d8879' : '#9a978a');
      R(wx - 3, 0, 2, PORT_H, '#c6c1b0'); R(wx + 3, 0, 2, PORT_H, 'rgba(60,56,46,.32)');
      for (let yy = 10; yy < PORT_H; yy += 22) {
        L(wx - 3, yy, wx + 3, yy, 'rgba(60,56,46,.26)');
        CIRC(wx, yy + 11, 1.4, GF.goldLite);
      }
      bead(wx - 3, 4, 0, false, GF.goldLite);
      for (let yy = 6; yy < PORT_H; yy += 9) CIRC(wx - 4, yy, 1.2, GF.gold);
    });

    /* ② 三重港楼群：金琉璃瓦、朱柱、格窗、露台、飞檐翘角，依岸叠高 */
    const HALLS = [
      { x: 126, y: 1, w: 6, h: 6, f: 3, cn: '万舶楼', en: 'MYRIAD SHIPS', col: '#9e3b32' },
      { x: 124, y: 8, w: 5, h: 5, f: 2, cn: '云津阁', en: 'YUNJIN PAVILION', col: '#8a3b2f' },
      { x: 127, y: 13, w: 4, h: 4, f: 2, cn: '潮声斋', en: 'TIDE HOUSE', col: '#a5713f' }
    ];
    HALLS.forEach((H, hi) => {
      const hx = H.x * T, hy = H.y * T, hw = H.w * T, hh = H.h * T;
      if (!inView(v, hx + hw / 2, hy + hh / 2, 140)) return;
      /* 台基与投影 */
      R(hx - 8, hy + hh - 6, hw + 16, 8, 'rgba(30,26,20,.30)');
      R(hx - 5, hy + hh - 10, hw + 10, 8, C.stone); R(hx - 3, hy + hh - 10, hw + 6, 2, C.stoneLite);
      for (let fl = 0; fl < H.f; fl++) {
        const fh = (hh - 12) / H.f, fy = hy + hh - 12 - (fl + 1) * fh;
        const inset = fl * 4, fx = hx + inset, fw = hw - inset * 2;
        /* 每层：粉墙 + 朱柱 + 格窗 + 木栏 */
        R(fx, fy + 6, fw, fh - 6, fl % 2 ? C.wall2 : C.wall);
        R(fx + 2, fy + 8, fw - 4, 3, C.wood2);
        for (let i = 0; i < 4; i++) R(fx + 3 + i * (fw - 6) / 4, fy + 6, 4, fh - 8, CT_.wood);
        if (k) for (let i = 0; i < 3; i++) k.ctWindow(fx + 8 + i * (fw - 16) / 3, fy + 14, (fw - 20) / 3, Math.max(10, fh - 22), time);
        R(fx - 4, fy + fh - 8, fw + 8, 5, C.wood2);
        for (let i = 0; i < 7; i++) R(fx + 2 + i * (fw - 4) / 7, fy + fh - 12, 2, 5, C.wood3);
        /* 金瓦飞檐 + 翘角 + 斗拱 + 檐下投影 */
        const ew = fw + 20;
        R(hx + inset - 10, fy - 2, ew, 8, '#3f4f52');
        R(hx + inset - 10, fy - 2, ew, 2, '#5d7370');
        R(hx + inset - 6, fy - 4, ew - 8, 2, C.gold);
        R(hx + inset - 14, fy - 7, 10, 8, CT_.wood); R(hx + inset + ew - 6, fy - 7, 10, 8, CT_.wood);
        R(hx + inset - 16, fy - 10, 6, 4, C.gold); R(hx + inset + ew + 0, fy - 10, 6, 4, C.gold);
        R(hx + inset - 10, fy + 6, ew, 4, 'rgba(16,24,26,.38)');
        if (k) { k.dougong(hx + inset + 4, fy + 5, 15); k.dougong(hx + inset + ew - 20, fy + 5, 15); }
        /* 檐角灯笼与泥金联珠 */
        lantern(hx + inset - 6, fy + 8, 3, time + hi + fl);
        lantern(hx + inset + ew - 4, fy + 8, 3, time + hi + fl + 1);
        bead(fx - 2, fy + fh - 6, fw + 4, true);
      }
      if (k) {
        k.ctPlaque(hx + hw / 2, hy + hh - 18, Math.min(hw - 12, 86), 15, H.cn, H.en, time);
        k.ctStoneLamp(hx - 12, hy + hh - 8); k.ctStoneLamp(hx + hw + 12, hy + hh - 8);
        k.lion(hx - 6, hy + hh - 2); k.lion(hx + hw - 2, hy + hh - 2, true);
        k.ctGable(hx - 6, hy + 2, 22, 14);
        scroll(hx + 4, hy + hh - 3, hw - 8);
      }
      /* 幢幡与商行竖招 */
      for (let i = 0; i < 3; i++) streamer(hx + 6 + i * (hw - 12) / 2, hy - 14 - (i % 2) * 10, 16, time, hi * 3 + i, i % 2 ? GF.lapis : GF.vermilion);
      if (NIGHT) for (let i = 0; i < 3; i++) R(hx + 10 + i * (hw - 20) / 2, hy + 20, 8, 3, 'rgba(255,214,140,.42)');
    });

    /* ③ 港市牌坊：金瓦三重檐、泥金匾、石狮、幢幡，立在岸口 */
    const gx = 121 * T, gy = 15 * T;
    if (inView(v, gx, gy, 170)) {
      for (let i = 0; i < 4; i++) R(gx - 8 - i * 3, gy + 52 + i * 4, 122 + i * 6, 4, i % 2 ? C.stone : C.stoneLite);
      R(gx, gy + 4, 10, 50, CT_.wood); R(gx + 96, gy + 4, 10, 50, CT_.wood);
      R(gx + 10, gy + 14, 86, 8, C.wood2);
      if (k) {
        k.ctEave(gx - 12, gy - 12, 130, 12, time);
        k.ctPlaque(gx + 53, gy - 2, 62, 16, '云津港', 'YUNJIN HARBOR', time);
        k.dougong(gx + 16, gy + 8, 15); k.dougong(gx + 80, gy + 8, 15);
        k.lion(gx - 18, gy + 46); k.lion(gx + 118, gy + 46, true);
        k.ctStoneLamp(gx - 24, gy + 40); k.ctStoneLamp(gx + 124, gy + 40);
        for (let i = 0; i < 4; i++) streamer(gx + 12 + i * 26, gy - 24, 18, time, 21 + i, i % 2 ? GF.green : GF.ochre);
        bead(gx, gy + 58, 106, true); scroll(gx + 10, gy + 54, 86);
      }
      person(gx + 53, gy + 56, '#4b5680', time);
    }

    /* ④ 三泊位栈桥群：木石混构、望柱、石灯、缆绳与泊位标 */
    const PIERS = [
      { x: 114, y: 3, w: 6, h: 2, n: '一' },
      { x: 112, y: 6, w: 12, h: 3, n: '二' },
      { x: 114, y: 10, w: 6, h: 2, n: '三' }
    ];
    PIERS.forEach((Q, qi) => {
      const dx = Q.x * T, dy = Q.y * T, dw = Q.w * T, dh = Q.h * T;
      if (!inView(v, dx + dw / 2, dy + dh / 2, 100)) return;
      R(dx - 6, dy + 3, dw + 12, dh + 3, 'rgba(20,48,50,.26)');
      /* 桥桩：水面里的一排短桩，桥才像架在湖上 */
      for (let px = dx + 8; px < dx + dw; px += 26)
        R(px, dy + dh, 4, 9, 'rgba(70,50,32,.46)');
      R(dx, dy, dw, dh, '#b0906a');
      for (let xx = dx; xx < dx + dw; xx += 8) {
        L(xx, dy, xx, dy + dh, 'rgba(80,54,32,.30)');
        R(xx + 1, dy + 1, 6, 1, 'rgba(255,232,190,.24)');
      }
      R(dx, dy, dw, 2, '#8a6a48'); R(dx, dy + dh - 2, dw, 2, '#8a6a48');
      R(dx, dy + 2, dw, 1, 'rgba(255,238,200,.22)');
      for (let xx = dx + 6; xx < dx + dw - 4; xx += 22) {
        R(xx, dy - 8, 12, 4, C.dockWood2); R(xx, dy + dh + 4, 12, 4, C.dockWood2);
        L(xx, dy - 8, xx, dy + dh + 8, 'rgba(230,205,160,.36)');
        CIRC(xx, dy - 9, 1.8, C.gold);
      }
      stoneLamp(dx - 10, dy + dh / 2, time);
      stoneLamp(dx + dw + 10, dy + dh / 2, time);
      /* 缆绳连到岸上缆桩 */
      L(dx + dw - 6, dy + dh - 3, dx + dw + 26, dy + dh + 12, 'rgba(155,117,80,.70)', 1);
      TXT('泊位 ' + Q.n, dx + 8, dy + dh - 7, 6, 'rgba(60,52,40,.72)', 'left');
      if (k) for (let i = 0; i < 3; i++) lotusLamp(dx + 14 + i * (dw - 28) / 2, dy - 12, time);
    });

    /* ⑤ 三桅朱帆大商船 + 两艘画舫：港里有船，港才成立 */
    if (inView(v, 108 * T, 11 * T, 300)) greatJunk(109 * T, 11.4 * T, time, 1);
    if (inView(v, 103 * T, 3 * T, 220)) greatJunk(103 * T, 3.4 * T, time + 3, .62);
    woodenBoat(117 * T, 8.4 * T + 34, time, -1);
    woodenBoat(101 * T, 12.8 * T, time + 2, 1);

    /* ⑥ 港市：货栈竹筐 / 商行竖招 / 遮阳棚 / 搬运工 / 候船亭 */
    const CARGO = [[123, 2], [125, 3], [122, 7], [129, 10], [123, 12], [130, 14], [121, 6], [128, 6]];
    CARGO.forEach((q, i) => {
      const cx = q[0] * T + 8, cy = q[1] * T + 10;
      if (!inView(v, cx, cy, 24)) return;
      CIRC(cx, cy, 10, i % 2 ? C.dockWood : '#c2a26c'); CIRC(cx, cy, 7, '#d6b98a');
      for (let j = 0; j < 4; j++) L(cx - 6, cy - 5 + j * 3, cx + 6, cy - 5 + j * 3, 'rgba(90,60,30,.25)');
      if (i % 3 === 0) { R(cx - 8, cy - 18, 16, 12, C.dockWood); FR(cx - 7, cy - 17, 14, 10, C.dockWood2, 1); }
    });
    /* 商行竖招：绸 / 盐 / 茶 / 舶 */
    if (k) ['绸', '盐', '茶', '舶'].forEach((ch, i) => {
      const sx = (122 + i * 3) * T, sy = (1 + i * 4) * T;
      if (!inView(v, sx, sy, 40)) return;
      R(sx, sy, 14, 40, i % 2 ? C.wood2 : GF.ochre);
      FR(sx + 1, sy + 1, 12, 38, C.gold, 1);
      TXT(ch, sx + 7, sy + 14, 9, GF.goldLite, 'center', true);
      TXT(['SILK', 'SALT', 'TEA', 'SHIP'][i], sx + 7, sy + 30, 5, GF.ivory, 'center', true);
    });
    /* 遮阳棚与货案 */
    R(125 * T, 11 * T, 76, 6, C.red);
    for (let i = 0; i < 6; i++) R(125 * T + 4 + i * 12, 11 * T + 6, 9, 5, i % 2 ? C.wall : C.red);
    R(125 * T + 4, 11 * T + 12, 4, 28, C.wood3); R(125 * T + 70, 11 * T + 12, 4, 28, C.wood3);
    R(125 * T + 10, 11 * T + 34, 56, 8, C.dockWood);
    /* 候船亭：摆渡 ¥2 的牌子与船家照旧 */
    const hx = 122 * T + 12, hy = 30;
    R(hx, hy + 40, 74, 7, C.stoneLite);
    R(hx + 5, hy + 8, 6, 34, CT_.wood); R(hx + 63, hy + 8, 6, 34, CT_.wood);
    if (k) {
      k.ctEave(hx - 8, hy - 4, 90, 11, time);
      k.ctPlaque(hx + 37, hy + 8, 44, 13, '候船', 'FERRY', time);
      k.dougong(hx + 12, hy + 4, 14); k.dougong(hx + 62, hy + 4, 14);
      k.signbox(hx + 14, hy + 30, 46, 12, '摆渡 ¥2', CT_.metro, CT_.goldLite, 7, time, true);
      k.clerk(hx + 10, hy + 44, '#4b8fb5', time);
      k.signbox(x + w - 62, y + 6, 52, 18, '云津港', CT_.wood2, CT_.goldLite, 9, time, true);
    }
    R(hx + 16, hy + 30, 42, 10, C.dockWood); R(hx + 16, hy + 26, 42, 4, C.dockWood2);
    person(hx + 64, hy + 44, '#c05b86', time + 2);
    /* 港里的人：搬运工扛箱、商贾、看船的、挑灯的 */
    [[123, 9, '#4b5680'], [127, 4, '#c05b86'], [129, 12, '#d99b1f'], [121, 13, '#4fb8d8'],
     [116, 7, '#8f63c8'], [119, 4, '#c05b6e'], [126, 16, '#4b8fb5']].forEach((q, i) => {
      const px = q[0] * T + 8, py = q[1] * T + 12;
      if (!inView(v, px, py, 20)) return;
      person(px, py, q[2], time + i);
      if (i % 3 === 0) { R(px - 7, py - 16, 14, 9, C.dockWood); FR(px - 6, py - 15, 12, 7, C.dockWood2, 1); }
    });
    /* 灯笼串：从牌坊到港楼再到栈桥，夜里连成一条金线 */
    for (let i = 0; i < 14; i++) {
      const lx = 120 * T + 10 + i * (12 * T - 20) / 13, ly = 12 + Math.abs(SIN(i * .7)) * 14;
      if (!inView(v, lx, ly, 18)) continue;
      L(lx, ly - 8, lx, ly - 2, C.gold, 1); lantern(lx, ly, 2.5, time + i * .4);
    }
    if (NIGHT) {
      /* 港楼窗光、船灯与水面金色倒影 */
      HALLS.forEach(H => { const hx = H.x * T, hy = H.y * T, hw = H.w * T;
        for (let i = 0; i < 3; i++) R(hx + 10 + i * (hw - 20) / 3, hy + 26, 8, 4, 'rgba(255,214,140,.34)'); });
      for (let i = 0; i < 12; i++) {
        const rx = 98 * T + i * 34;
        for (let j = 0; j < 4; j++) R(rx + SIN(time + j) * 2, 10 * T + j * 9, 3, 6, 'rgba(255,195,105,' + (.09 - j * .015).toFixed(2) + ')');
      }
    }
  }

  /* ---------------- 洛华客栈 · 湖景别院 ---------------- */
  function innEast(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h))) return;
    const k = art(); const CT_ = k ? k.CT : C;
    /* 院落青石地 + 白墙粉线 + 马头墙 */
    R(x, y, w, h, CT_.wall2); grit(x, y, w, h, 'rgba(120,100,80,.16)', .22, 61);
    FR(x + 4, y + 4, w - 8, h - 8, CT_.stone, 2);
    for (let j = 8; j < w - 8; j += 14) L(x + j, y + 6, x + j, y + h - 6, 'rgba(120,100,80,.10)');
    if (k) { k.ctGable(x + 4, y + 4, 38, 24); k.ctGable(x + w - 42, y + 4, 38, 24); }
    /* 两层朱楼 */
    const bx = x + 24, by = y + 16, bw = w - 48, bh = h - 58;
    R(bx, by + 22, bw, bh - 18, CT_.wall);
    R(bx + 4, by + 24, bw - 8, 7, C.wood2); R(bx + 4, by + bh - 22, bw - 8, 7, C.wood2);
    for (let i = 0; i < 7; i++) R(bx + 4 + i * (bw - 10) / 6, by + 30, 5, bh - 52, CT_.wood);
    /* 一层：老区同款木格玻璃窗 */
    if (k) for (let i = 0; i < 5; i++) k.ctWindow(bx + 14 + i * (bw - 28) / 5, by + 44, (bw - 40) / 6, 28, time);
    /* 二层：木栏杆 + 木格窗 */
    R(bx - 6, by + 24, bw + 12, 7, C.wood2);
    for (let i = 0; i < 9; i++) R(bx + 6 + i * (bw - 12) / 9, by + 12, 3, 14, C.wood3);
    if (k) for (let i = 0; i < 4; i++) k.ctWindow(bx + 18 + i * (bw - 36) / 4, by - 4, 28, 16, time);
    if (k) {
      k.ctEave(bx - 16, by - 18, bw + 32, 12, time);
      k.dougong(bx + 20, by - 6, 18); k.dougong(bx + bw / 2, by - 6, 18); k.dougong(bx + bw - 20, by - 6, 18);
      k.ctPlaque(bx + bw / 2, by + 27, 120, 18, '洛华客栈 · 湖景别院', 'LUOHUA INN · LAKE WING', time);
      k.signbox(bx + 8, by + bh - 22, 54, 11, 'LUOHUA INN', CT_.dark, CT_.goldLite, 6, time, true);
      for (let i = 0; i < 6; i++) lotusLamp(bx + 10 + i * (bw - 20) / 5, by + 24, time);
      scroll(bx + 10, by + bh - 12, bw - 20); bead(bx + 8, by + 20, bw - 16, true);
      k.lion(bx + 10, by + bh + 4); k.lion(bx + bw - 18, by + bh + 4, true);
      k.ctStoneLamp(x + 12, y + h - 12); k.ctStoneLamp(x + w - 12, y + h - 12);
      k.ctPlum(x + w - 14, y + h - 20, time);
      k.tree(x + 10, y + h - 14, 'bamboo', 7, time);
      k.tree(x + w - 10, y + h - 14, 'bamboo', 9, time);
      k.clerk(bx + 20, by + bh - 6, '#c8443a', time);
    }
    /* 露台茶座 */
    for (let i = 0; i < 3; i++) {
      const tx = x + 34 + i * 74;
      CIRC(tx, y + h - 22, 11, C.dockWood); CIRC(tx, y + h - 22, 8, C.dockWood2);
      R(tx - 2, y + h - 20, 4, 10, C.wood2);
      R(tx - 5, y + h - 26, 10, 3, C.paper);
      person(tx + 14, y + h - 12, ['#4b5680', '#d4678f', '#7a6a9c'][i], time + i);
    }
    TXT('◈ LUOHUA INN · LAKE WING', x + w / 2, y + 8, 6, CT_.stoneDark, 'center');
  }

  /* ---------------- 落英造物：主题文创（核心打卡店） ---------------- */
  function blindBox(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h))) return;
    const k = art(); const CT_ = k ? k.CT : C;
    /* 紫金立面 */
    R(x, y, w, h - 18, C.purple); FR(x + 3, y + 3, w - 6, h - 24, C.gold, 2);
    grit(x + 4, y + 4, w - 8, h - 26, 'rgba(30,12,60,.22)', .22, 71);
    R(x, y + h - 18, w, 18, C.purple2);
    for (let i = 0; i < 7; i++) R(x + 6 + i * (w - 12) / 7, y + h - 18, 2, 18, 'rgba(255,225,160,.20)');
    if (k) {
      k.ctEave(x - 6, y - 10, w + 12, 11, time);
      k.ctPlaque(x + w / 2, y + 4, w - 40, 16, '落英造物', 'LUOYING WORKSHOP', time);
      k.ctNeon(x + w - 18, y + 16, 14, h - 46, '落英造物', 'BLIND BOX', time, '#8f63c8');
      k.clerk(x + 20, y + h - 8, '#8f63c8', time);
      k.ctStoneLamp(x + 10, y + h - 6);
    }
    /* 橱窗里的盲盒墙：每盒封条 / 铜钉 / 摇一摇标 */
    R(x + 10, y + 22, w - 36, h - 56, '#2a2140');
    const cols = ['#e2564d', '#4fb8a8', '#ffd25a', '#d4678f', '#8fb8c8', '#a5713f'];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const bx = x + 16 + i * (w - 48) / 5, by = y + 26 + row * 20;
      R(bx, by, 13, 13, cols[(row * 5 + i) % 6]);
      R(bx + 1, by + 1, 11, 2, 'rgba(255,255,255,.35)');
      FR(bx + 1, by + 1, 11, 11, 'rgba(255,230,170,.28)');
      CIRC(bx + 6.5, by + 9, 2, '#f7efd8');
      R(bx + 4, by - 2, 5, 2, C.gold);
    }
    /* 门牌、地贴与落英花瓣 */
    if (k) k.signbox(x + w / 2 - 28, y + h - 16, 56, 12, '核心打卡店', '#6b3fa0', CT_.goldLite, 7, time, true);
    for (let i = 0; i < 12; i++) {
      const px = x + ((i * 37 + time * 9) % (w + 40)) - 20, py = y + ((time * 6 + i * 23) % (h + 20));
      if (inView(v, px, py, 10)) R(px, py, 3, 2, i % 2 ? '#f2b8d0' : '#ffd6e4');
    }
    caisson(x + w / 2, y + h - 6, 12, time);
    scroll(x + 8, y + 6, w - 16); bead(x + 8, y + h - 6, w - 16, true);
    if (NIGHT) CIRC(x + w / 2, y + 30, 60, 'rgba(190,150,255,.05)');
  }

  /* ---------------- 华酥斋：中式传统糕点 ---------------- */
  function pastry(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h))) return;
    const k = art(); const CT_ = k ? k.CT : C;
    R(x, y, w, h - 16, C.red); FR(x + 3, y + 3, w - 6, h - 22, C.gold, 2);
    grit(x + 4, y + 4, w - 8, h - 24, 'rgba(90,20,20,.22)', .20, 81);
    if (k) {
      k.ctEave(x - 5, y - 9, w + 10, 11, time);
      k.ctPlaque(x + w / 2, y + 5, w - 20, 18, '华酥斋', 'HUASU PASTRY', time);
      k.dougong(x + 18, y + 14, 14); k.dougong(x + w - 18, y + 14, 14);
      for (let i = 0; i < 5; i++) lotusLamp(x + 12 + i * (w - 24) / 4, y + 18, time);
      bead(x + 6, y + 20, w - 12, true); scroll(x + 10, y + h - 22, w - 20);
      k.clerk(x + 18, y + h - 6, '#4b8fb5', time);
      k.clerk(x + w - 18, y + h - 6, '#d4678f', time + 1);
      k.ctStoneLamp(x + 8, y + h - 4);
      k.ctPlum(x + w - 10, y + h - 8, time);
      k.signbox(x + 4, y + h - 18, 40, 12, '中式糕点', CT_.dark, CT_.goldLite, 6, time, true);
    }
    /* 三层竹蒸笼与糕点陈列 */
    R(x + 10, y + 28, w - 20, h - 48, '#4a2a22');
    for (let row = 0; row < 3; row++) {
      const sy = y + 32 + row * 18;
      R(x + 14, sy, w - 28, 12, C.dockWood);
      FR(x + 15, sy + 1, w - 30, 10, C.dockWood2);
      for (let q = 2; q < w - 30; q += 8) L(x + 14 + q, sy + 1, x + 14 + q, sy + 11, 'rgba(60,40,24,.30)');
      for (let i = 0; i < 6; i++) {
        const px = x + 20 + i * (w - 40) / 6;
        CIRC(px, sy + 4, 4, ['#f2dc9e', '#e8b7a0', '#d9c07a', '#f7efd8'][(i + row) % 4]);
        CIRC(px, sy + 3, 1.5, C.red);
        R(px - 1, sy + 1, 2, 1, 'rgba(255,255,255,.35)');
      }
    }
    for (let i = 0; i < 4; i++) {
      const px = x + 22 + i * (w - 44) / 4, py = y + 30 + SIN(time * 1.4 + i) * 3;
      R(px, py - 8, 2, 6, 'rgba(255,245,225,.28)'); R(px + 3, py - 12, 2, 5, 'rgba(255,245,225,.18)');
    }
    R(x + w / 2 - 12, y + h - 14, 24, 12, C.wood2);
  }

  /* ---------------- 一排仅外售小吃店 → 盛唐国风食肆 ---------------- */
  function snackRow(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h))) return;
    const k = art(); const CT_ = k ? k.CT : C;
    const names = ['湖鲜炸串', '桂花糖藕', '梨汤小铺', '蟹粉酥', '青团摊'];
    const ens = ['LAKE SKEWER', 'OSMANTHUS LOTUS', 'PEAR SOUP', 'CRAB PASTRY', 'QINGTUAN'];
    const n = 5, cw = w / n;
    for (let i = 0; i < n; i++) {
      const sx = x + i * cw;
      if (!inView(v, sx + cw / 2, y + h / 2, cw)) continue;
      /* 赭红木构 + 藕白粉墙 + 泥金匾，不见竹棚红布 */
      R(sx + 8, y + 8, cw - 16, h - 20, GF.ivory);
      FR(sx + 9, y + 9, cw - 18, h - 22, GF.clay, 1);
      R(sx + 8, y + 8, cw - 16, 7, GF.ochre);
      R(sx + 8, y + h - 14, cw - 16, 4, GF.clay);
      bead(sx + 10, y + 15, cw - 20, true);
      scroll(sx + 12, y + h - 17, cw - 24);
      if (k) {
        k.ctEave(sx + 6, y + 2, cw - 12, 9, time);
        k.ctPlaque(sx + cw / 2, y + 12, Math.min(50, cw - 18), 12, names[i], ens[i], time);
        k.dougong(sx + 14, y + 12, 10); k.dougong(sx + cw - 14, y + 12, 10);
        k.signbox(sx + cw / 2 - 16, y + h - 20, 32, 9, '仅窗口外售', GF.ochre, GF.goldLite, 5, time, true);
        k.clerk(sx + cw / 2 - 10, y + h - 4, [GF.blue, GF.lapis, GF.green][i % 3], time + i);
      }
      R(sx + 4, y + h - 14, cw - 8, 4, CT_.stoneLite);
      /* 胡风帘幕 + 青瓷漆盘陈列窗 */
      R(sx + 8, y + 20, cw - 16, h - 38, GF.ink);
      R(sx + 11, y + 23, cw - 22, h - 44, '#3b2b30');
      if (k) k.glassPane(sx + 13, y + 25, cw - 26, 14, '#4b3a3a', time);
      for (let q = 0; q < 7; q++) {
        const lx = sx + 13 + q * (cw - 26) / 7;
        L(lx, y + 39, lx, y + h - 34, 'rgba(242,230,207,.20)');
        R(lx + 1, y + 39, 3, 6, q % 2 ? GF.gold : GF.rouge);
      }
      R(sx + 12, y + h - 34, cw - 24, 3, GF.gold);
      /* 五样吃食摆在漆盘 / 青瓷碗 / 琉璃盏里 */
      for (let j = 0; j < 3; j++) {
        const px = sx + 15 + j * (cw - 30) / 3, py = y + h - 30;
        CIRC(px, py + 4, 8, '#e7dcc4'); CIRC(px, py + 4, 6, GF.ivory);
        if (i === 0) { /* 湖鲜炸串 */
          R(px - 5, py - 6, 2, 12, GF.gold); CIRC(px - 4, py, 3, '#d9a05a'); CIRC(px - 4, py + 5, 3, '#c9803c');
        } else if (i === 1) { /* 桂花糖藕 */
          CIRC(px, py + 2, 5, '#e8c9a8'); for (let q = 0; q < 4; q++) CIRC(px - 2 + (q % 2) * 3, py + (q >> 1) * 3, 1, '#8b5a3c');
          R(px - 5, py + 8, 10, 2, GF.gold);
        } else if (i === 2) { /* 梨汤 */
          CIRC(px, py + 3, 6, GF.blue); CIRC(px, py + 2, 4, '#e8c9a8'); R(px - 4, py - 4, 8, 2, GF.green);
        } else if (i === 3) { /* 蟹粉酥 */
          CIRC(px, py + 2, 5, '#f2dc9e'); CIRC(px, py + 2, 2, GF.ochre); R(px - 4, py + 8, 8, 2, GF.gold);
        } else { /* 青团 */
          CIRC(px, py + 2, 5, GF.green); CIRC(px - 1, py + 1, 1.5, '#a8c98a'); R(px - 4, py + 8, 8, 2, GF.ivory);
        }
      }
      if (k) {
        k.signbox(sx + cw / 2 - 13, y + h - 32, 26, 9, '¥' + [12, 10, 8, 14, 6][i], GF.lapis, GF.goldLite, 6, time, false);
        k.ctStoneLamp(sx + 6, y + h - 4);
      }
      lotusLamp(sx + 12, y + 14, time);
      lotusLamp(sx + cw - 12, y + 14, time);
      person(sx + cw / 2 + 12, y + h - 2, [GF.lapis, GF.rouge, GF.gold][i % 3], time + i * 2);
    }
    /* 檐下不是红灯串，是泥金流云幢幡 + 莲花灯列 */
    for (let i = 0; i < 10; i++) streamer(x + 20 + i * (w - 40) / 9, y + 10, 15, time, i);
    for (let i = 0; i < 6; i++) lotusLamp(x + 24 + i * (w - 48) / 5, y + h - 12, time);
  }

  /* ---------------- 下沉式广场 → 敦煌飞天乐舞 ---------------- */
  function sunken(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    if (!inView(v, x + w / 2, y + h / 2, Math.max(w, h))) return;
    const k = art(); const CT_ = k ? k.CT : C;
    const cx = x + w / 2, cy = y + h / 2;

    /* 八方莲瓣下沉台阶：联珠纹压边、卷草纹铺圈、赭红与泥金交替 */
    for (let i = 4; i >= 0; i--) {
      const rx = x + i * 15, ry = y + i * 11, rw = w - i * 30, rh = h - i * 22;
      R(rx, ry, rw, rh, i % 2 ? '#a86240' : '#b9773f');
      FR(rx, ry, rw, rh, GF.gold, 2);
      FR(rx + 3, ry + 3, rw - 6, rh - 6, 'rgba(242,220,158,.35)', 1);
      bead(rx + 4, ry + 4, rw - 8, true); bead(rx + 4, ry + rh - 4, rw - 8, true);
      bead(rx + 4, ry + 4, rh - 8, false); bead(rx + rw - 4, ry + 4, rh - 8, false);
      scroll(rx + 8, ry + rh / 2, rw - 16, 'rgba(242,220,158,.32)');
      /* 每圈八瓣莲 */
      for (let q = 0; q < 8; q++) {
        const a = q * Math.PI / 4, px = cx + Math.cos(a) * (rw / 2 - 9), py = cy + Math.sin(a) * (rh / 2 - 7);
        CIRC(px, py, 3.4, q % 2 ? GF.ivory : GF.goldLite);
        CIRC(px, py, 1.6, GF.ochre);
      }
    }
    /* 中央藻井舞池：宝相花莲心 */
    R(x + 62, y + 46, w - 124, h - 92, '#8f4536');
    FR(x + 64, y + 48, w - 128, h - 96, GF.gold, 1);
    caisson(cx, cy, 34, time);
    TXT('飞天乐舞', cx, cy + 46, 7, GF.goldLite, 'center', true);

    /* 三位伎乐天：S 形三道弯、天衣长飘带、反弹琵琶 / 击腰鼓 / 吹横笛 */
    const apsaras = (fx, fy, kind, ph) => {
      const body = [GF.ochre, GF.blue, GF.green][kind];
      const sway = SIN(time * 1.6 + ph) * 2;
      /* 裙裾与三道弯 */
      R(fx - 4, fy - 12 + sway, 8, 15, body);
      R(fx - 6, fy + 2 + sway, 12, 5, GF.gold);
      L(fx - 5, fy + 7 + sway, fx - 9, fy + 16 + sway, body, 3);
      L(fx + 5, fy + 7 + sway, fx + 10, fy + 14 + sway, body, 3);
      /* 头、高髻、宝冠、项圈 */
      CIRC(fx, fy - 17 + sway, 4, '#f0d8b8');
      CIRC(fx, fy - 22 + sway, 3, GF.ink);
      R(fx - 4, fy - 24 + sway, 8, 2, GF.gold);
      CIRC(fx, fy - 26 + sway, 1.6, GF.rouge);
      L(fx - 4, fy - 12 + sway, fx + 4, fy - 12 + sway, GF.goldLite, 1);
      /* 手臂 */
      L(fx - 3, fy - 9 + sway, fx - 9, fy - 3 + sway, '#f0d8b8', 2);
      L(fx + 3, fy - 9 + sway, fx + 9, fy - 4 + sway, '#f0d8b8', 2);
      /* 天衣飘带：一条上扬、一条回卷 */
      ribbon(fx - 6, fy - 6 + sway, -34, 7, ph, time, GF.goldLite);
      ribbon(fx + 6, fy - 4 + sway, 40, 9, ph + 1.8, time, GF.ivory);
      ribbon(fx - 4, fy + 2 + sway, -26, 5, ph + 3.1, time, GF.vermilion);
      /* 乐器 */
      if (kind === 0) { /* 反弹琵琶 */
        CIRC(fx + 11, fy - 8 + sway, 5, '#8a5a3c');
        CIRC(fx + 11, fy - 8 + sway, 3.4, GF.gold);
        R(fx + 14, fy - 22 + sway, 2, 14, '#8a5a3c');
        for (let q = 0; q < 4; q++) L(fx + 9, fy - 11 + q * 2 + sway, fx + 13, fy - 11 + q * 2 + sway, GF.goldLite, 1);
      } else if (kind === 1) { /* 细腰鼓 */
        R(fx - 12, fy - 6 + sway, 24, 7, GF.clay);
        CIRC(fx - 12, fy - 2 + sway, 5, GF.ivory); CIRC(fx + 12, fy - 2 + sway, 5, GF.ivory);
        R(fx - 3, fy - 6 + sway, 6, 7, GF.gold);
      } else { /* 横笛 */
        L(fx - 13, fy - 8 + sway, fx + 13, fy - 3 + sway, GF.goldLite, 2);
        for (let q = 0; q < 5; q++) CIRC(fx - 8 + q * 5, fy - 7 + q + sway, 1, GF.ink);
      }
    };
    apsaras(cx - 34, cy + 2, 0, .4);
    apsaras(cx, cy - 6, 1, 2.1);
    apsaras(cx + 34, cy + 2, 2, 3.8);
    /* 散花：曼陀罗花瓣从藻井上方飘落 */
    for (let i = 0; i < 18; i++) {
      const px = x + 30 + ((i * 71 + time * 7) % (w - 60)),
        py = y + 20 + ((time * 9 + i * 37) % (h - 40));
      if (!inView(v, px, py, 8)) continue;
      CIRC(px, py, 2, i % 3 ? GF.ivory : GF.rouge);
      CIRC(px + 2, py - 1, 1.2, GF.goldLite);
    }
    /* 台阶望柱仍用老街同款石材，但柱头换莲珠 */
    if (k) {
      k.ctRail(x + 8, y + 6, w - 16, false, time);
      k.ctRail(x + 8, y + h - 20, w - 16, false, time);
    }
    /* 四角石幢 + 莲花灯，不挂红灯笼 */
    [[x + 14, y + 12], [x + w - 14, y + 12], [x + 14, y + h - 10], [x + w - 14, y + h - 10]].forEach((q, i) => {
      R(q[0] - 5, q[1] - 2, 10, 16, CT_.stone);
      R(q[0] - 7, q[1] - 6, 14, 4, CT_.stoneLite);
      FR(q[0] - 3, q[1] + 2, 6, 9, GF.gold, 1);
      lotusLamp(q[0], q[1] - 12, time, true);
      scroll(q[0] - 6, q[1] + 18, 12);
    });
    /* 围观者坐在莲瓣台阶上，衣色雅致 */
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI * 2 / 10;
      const px = cx + Math.cos(a) * (w / 2 - 22), py = cy + Math.sin(a) * (h / 2 - 18);
      if (inView(v, px, py, 12)) person(px, py, [GF.lapis, GF.rouge, GF.blue, GF.gold][i % 4], time + i);
    }
    /* 檐外一排幢幡，把广场框成窟前乐舞场 */
    for (let i = 0; i < 6; i++) streamer(x + 20 + i * (w - 40) / 5, y - 4, 13, time, i + 7, i % 2 ? GF.blue : GF.ochre);
  }

  /* ---------------- 山脚林地 / 南岸柳岸（国风收边） ---------------- */
  function shore(p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, v = vis();
    const k = art();
    for (let i = 0; i < Math.floor(w / 58); i++) {
      const px = x + 20 + i * 58, py = y + h - 12;
      if (!inView(v, px, py, 30)) continue;
      if (k) {
        if (i % 3 === 0) { k.tree(px, py, 'plum', i * 2, time); k.ctPlum(px + 18, py, time); }
        else if (i % 3 === 1) k.tree(px, py, 'bamboo', i, time);
        else k.ctStoneLamp(px, py);
      } else if (i % 3 === 0) pine(px, py, .8, time);
      else if (i % 3 === 1) bamboo(px, py, .9);
      else stoneLamp(px, py, time);
      if (i % 2 === 0) {
        R(px + 14, py - 6, 22, 5, GF.clay); FR(px + 15, py - 5, 20, 3, GF.gold, 1);
        R(px + 16, py - 1, 3, 6, GF.ink); R(px + 31, py - 1, 3, 6, GF.ink);
      }
      if (i % 4 === 0 && k) k.ctRail(px + 22, py - 16, 46, false, time);
      lotusLamp(px + 6, py - 16, time);
      if (i % 3 === 0) streamer(px + 30, py - 34, 12, time, i + 21, GF.blue);
      bead(px + 12, py + 2, 34, true, GF.goldLite);
    }
  }

  /* ---------------- 夜间叠加：新区的灯也要亮 ---------------- */
  function night(ctx, cam, t, z, scene) {
    if (!scene || scene.id !== 'luohua') return;
    const spots = [
      [100, 3], [106, 5], [120, 2], [113, 4],                /* 最北：南洋湖莲灯 / 石舫（避开绝壁遮挡区） */
      [126, 8], [113, 6], [116, 4], [116, 11],              /* 云津港 / 三泊位栈桥 */
      [128, 3], [126, 10], [129, 14], [109, 11],             /* 三重港楼与三桅朱帆大舶 */
      [99, 41], [104, 32], [114, 18],                        /* 瞭望塔：塔门 / 中层回廊 / 塔顶 */
      [103, 44], [114, 44], [125, 44],                       /* 上排店前主街 */
      [103, 55], [114, 55], [125, 55],                       /* 两排之间横街 */
      [99, 65], [108, 65], [117, 65], [126, 65],             /* 盛唐食肆檐下 */
      [104, 82], [60, 84], [30, 84]                          /* 莲台乐舞场 / 柳岸 */
    ];
    const tm = t.time || 0, zz = z || 1;
    const VW = (PC.CFG && PC.CFG.VIEW_W) || 640, VH = (PC.CFG && PC.CFG.VIEW_H) || 360;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    spots.forEach(q => {
      const px = ((q[0] + .5) * T - cam.x) * zz, py = ((q[1] + .5) * T - cam.y) * zz;
      if (px < -60 || px > VW + 60 || py < -60 || py > VH + 60) return;
      const br = .86 + SIN(tm * 1.7 + q[0] * .13) * .14;
      [[3.2, .035], [1.9, .065], [1, .10]].forEach(L2 => {
        ctx.fillStyle = 'rgba(255,195,105,' + (L2[1] * br).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, 9 * L2[0], 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,242,205,.36)';
      ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  /* ---------------- prop 分发 ---------------- */
  const PAINT = {
    lheLake: lake, lheHill: tower, lheTower: tower, lheDock: dock, lheInnEast: innEast,
    lheBlindBox: blindBox, lhePastry: pastry, lheSnackRow: snackRow,
    lheSunken: sunken, lheShore: shore
  };
  function handles(k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(PAINT, k); }
  function prop(ctx, p, t) {
    c = ctx; NIGHT = !!(t && t.night);
    /* 与老街区共用同一支笔：构件画到当前这块画布 */
    if (PC.LuohuaArt) { PC.LuohuaArt.useCtx(ctx); PC.LuohuaArt.setNight(NIGHT); }
    const f = PAINT[p.kind];
    if (f) f(p, (t && t.time) || 0);
  }

  /* ==================================================================
     新区域落地：只写 x≥96 / y≥64 的格子，老街区一个坐标都不改
     ================================================================== */
  function F(s, r, v) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      if (s.ground[y] && x >= 0 && x < s.w) s.ground[y][x] = v;
  }
  function S(s, r, v) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      if (s.solid[y] && x >= 0 && x < s.w) s.solid[y][x] = v;
  }
  function P(s, a) {
    s.points.push(Object.assign({ taken: false, x: (a.tx + .5) * T, y: (a.ty + .5) * T }, a));
  }
  function PR(s, a) { s.props.push(a); }
  function NPC(s, name, col, tx, ty, path) {
    s.npcs.push({
      name, color: col, x: (tx + .5) * T, y: (ty + .5) * T,
      path: (path || []).map(q => ({ x: (q[0] + .5) * T, y: (q[1] + .5) * T })),
      pi: 0, wait: 0, dir: 0, frame: 0, id: 'lheNpc' + s.npcs.length
    });
  }

  /* ---- 说明牌 / 打卡 / 台词 / 外售 / 委托 / 店内 ---- */
  const NEW_SIGNS = {
    lheLakeSign: { t: '南洋湖 · 全图最北的大湖', body: '图纸最北那一大块蓝，落到街上就是这片湖，往西收成老城北沿那道水湾。\n莲灯等天擦黑才放，画舫过来时水面碎成一片金；撑船的说，日落后这一趟撑得最慢。' },
    lheHillSign: { t: '瞭望塔 · 可登顶', body: '图纸上那个绿三角，最后没有做成山，改成了一座六层瞭望塔。\n塔门在湖南岸，西侧旋梯折着上到中层回廊，再往上是塔顶观景台。登顶按 A 能往北看整片南洋湖、往南看落华城连排的飞檐与灯火。' },
    lheDockSign: { t: '云津港 · 璃月港式层叠港埠', body: '图纸上的灰条落成了整片港：东岸三级台地石阶一层层抬上去，金瓦朱柱的万舶楼、云津阁、潮声斋依岸叠高。\n三条石木栈桥各占一个泊位，港里停着三桅朱帆大商船，绸盐茶舶的竖招、货箱竹筐、搬运工与幢幡灯笼串挤在岸边。\n候船亭还是赭红木构、泥金联珠纹，檐下几盏莲花灯；船家认「摆渡 ¥2」的纸票，也认一句「去石舫」。' },
    lheInnSign: { t: '洛华客栈 · 湖景别院', body: '粉块是客栈新开的一进院：两层朱楼、飞檐瓦当、藕白粉墙与泥金卷草，临湖露台摆着青瓷茶具。\n推门进去能逛；门口两只石狮和老城那家是一个师傅刻的。' },
    lheBlindSign: { t: '落英造物 · 主题文创', body: '紫块是核心打卡店：整面盲盒墙、周边架与印章台，地上嵌着宝相花藻井纹。\n檐下那行小字写着「落英时节，带一件走」，霓虹竖招入夜才亮。' },
    lhePastrySign: { t: '华酥斋', body: '红块是中式糕点铺：赭红木构、泥金匾、三层竹蒸笼，酥点一层层码在青瓷盘里。\n白气把琉璃窗熏出薄薄一层雾，排队的人从门口拐了个弯。' },
    lheSunkenSign: { t: '莲台乐舞场 · 敦煌飞天', body: '橙块不是戏台，是一圈圈往下收的八方莲瓣台阶，中央嵌着宝相花藻井。\n一天演几场飞天乐舞：反弹琵琶、细腰鼓与横笛，天衣飘带甩开时，莲瓣上坐满了人。' },
    lheSnackSign: { t: '国风食肆 · 仅窗口外售', body: '白条不是空地，是一排赭红木构、藕白粉墙的盛唐食肆，泥金匾下悬着流云幢幡与莲花灯。\n都没做店内，只在窗口外售：湖鲜炸串、桂花糖藕、梨汤、蟹粉酥、青团，盛在漆盘与青瓷碗里。' }
  };
  const NEW_BOOTHS = {
    '湖鲜炸串': { name: '湖鲜炸串', en: 'LAKE SKEWER', sign: '串', goods: 'skewer', cloth: '#d99b1f',
      blurb: '无室内，仅窗口外售。现炸的湖虾串，竹签上还挂着一点热油。', price: 12, item: '湖鲜炸串', eff: { mood: 6, stamina: 8 } },
    '桂花糖藕': { name: '桂花糖藕', en: 'OSMANTHUS LOTUS', sign: '藕', goods: 'bowl', soup: '#d9a05a', cloth: '#e888a8',
      blurb: '无室内，仅窗口外售。糯米塞得实，浇一勺桂花糖，切得厚薄一样。', price: 10, item: '桂花糖藕', eff: { mood: 6, stamina: 6 } },
    '梨汤小铺': { name: '梨汤小铺', en: 'PEAR SOUP', sign: '汤', goods: 'bowl', soup: '#e8c9a8', cloth: '#4fb8d8',
      blurb: '无室内，仅窗口外售。铜壶一直温着，碗沿搭了片薄荷叶。', price: 8, item: '热梨汤', eff: { mood: 4, stamina: 9 } },
    '蟹粉酥': { name: '蟹粉酥', en: 'CRAB PASTRY', sign: '酥', goods: 'bun', cloth: '#c05b86',
      blurb: '无室内，仅窗口外售。酥皮一碰就掉渣，油纸包上印着小小的落华城。', price: 14, item: '蟹粉酥两只', eff: { mood: 7, stamina: 7 } }
  };
  const NEW_LINES = {
    '登塔的游客': ['「旋梯数到第二百级，回头就看得见湖了。」', '「塔顶往南那一片，才是整座落华城。」'],
    '船家': ['「去石舫还是南岸？都是两块。」', '「莲花灯点起来那一趟，撑得最慢。」'],
    '看舞蹈的人': ['「第三圈莲瓣最好，不挤也看得清。」', '「反弹琵琶那一下飘带甩开，我每回都等。」'],
    '买盲盒的姑娘': ['「就想要那盏小荷灯的那款。」', '「印章台在里头，别忘了盖一个。」'],
    '提灯的游客乙': ['「湖景别院的露台能坐一晚上。」', '「灯从牌坊那头一盏盏亮过来。」'],
    '扛相机的学生': ['「湖、塔、大舶能拍进一张。」', '「等帆转过来再按快门。」'],
    '卖糕点的伙计': ['「蟹粉酥刚出炉，掉渣别怪我。」', '「三层蒸笼，最上面那层最软。」'],
    '南岸写生的': ['「湖面太亮，得等云过来。」', '「石舫那棵松画了三回。」']
  };
  const NEW_PHOTOS = {
    nanyang_lake: '南洋湖 · 莲灯与画舫', beihua_hill: '瞭望塔 · 塔顶远眺',
    luohua_dock: '云津港 · 三桅朱帆与三泊位栈桥', luoying_blindbox: '落英造物 · 核心打卡店',
    sunken_plaza: '莲台乐舞场 · 敦煌飞天', inn_lakewing: '洛华客栈 · 湖景别院'
  };
  const A = (l, k, v, s, m) => ({ l, k, v, s: s || 'bag', m });
  const NEW_KITS = {
    blindbox: {
      name: '落英造物 · 主题文创', en: 'LUOYING WORKSHOP', w: 24, h: 16, accent: '#8f63c8',
      amb: '紫金配色的一间小店，整面盲盒墙按色排开，周边架上摆着城门与三座桥的小摆件。',
      clerk: ['那盏荷灯款今天刚补的。', '印章台在窗边，自己盖。', '落英时节，带一件走。'],
      spots: [
        { label: '盲盒墙', title: '按色排开的整面盒子', text: '六列三排，红、金、青、紫一路排过去；盒子封着一样的纸，摇一摇声音却各不相同。',
          acts: [A('摇一摇最边上那只', 'mood', 4, 'click', '里头轻轻一响，没猜出来'), A('数一数颜色', 'knowledge', 3, 'screen', '六种色，每列都差一枚'), A('把歪的扶正', 'stamina', 2, 'bag', '整面墙看着齐了')] },
        { label: '周边架', title: '城门与三座桥的小摆件', text: '树脂做的小城门、绝江桥与人定桥摆在一排，桥洞只有指甲盖大，栏杆却一根不缺。',
          acts: [A('拿起小桥看', 'knowledge', 4, 'screen', '桥底刻着「落华城」三个字'), A('摆回原位', 'mood', 3, 'click', '和旁边那座对齐了'), A('擦一下灰', 'stamina', 2, 'bag', '瓦当又亮了')] },
        { label: '印章台', title: '核心打卡店的六枚印', text: '六枚铜木印章刻着湖、山、码头、盲盒、荷灯与一句「落英造物」，红印泥盒敞着。',
          acts: [A('盖一个在纸角', 'mood', 5, 'click', '盖了枚荷灯，朱红很正'), A('辨印文', 'knowledge', 3, 'screen', '认出最末一枚是行书'), A('擦干净印面', 'stamina', 2, 'bag', '印面蹭得发亮')] }
      ]
    },
    pastry: {
      name: '华酥斋', en: 'HUASU PASTRY', w: 24, h: 16, accent: '#d9a05a',
      amb: '朱红门面里是三层竹蒸笼与一排酥点模子，白气把木格窗熏出一层雾，甜味压不住。',
      clerk: ['蟹粉酥刚出炉，掉渣别怪我。', '最上面那层蒸笼最软。', '油纸包上印着城门，别扔了。'],
      spots: [
        { label: '蒸笼柜', title: '三层竹蒸笼', text: '竹篾编得密，三层摞在柜台上，掀开一角，白气先出来，再是糯米的甜。',
          acts: [A('掀开一角', 'mood', 4, 'click', '白气扑了一脸'), A('数层数', 'knowledge', 2, 'screen', '三层，最上层是青团'), A('帮忙端一层', 'stamina', 3, 'bag', '竹篾烫手，换了个姿势')] },
        { label: '酥点模子', title: '一排老木模', text: '枣木模子刻着莲、鲤、灯笼与「华酥」两字，边角被手磨得发亮。',
          acts: [A('认花样', 'knowledge', 4, 'screen', '认出鲤与灯笼两款'), A('按一个面团', 'mood', 4, 'click', '压出一条小鱼'), A('把模子码齐', 'stamina', 2, 'bag', '一排放得整整齐齐')] },
        { label: '老账台', title: '油纸包与旧账本', text: '账台角上摊着账本，写着今日出炉几屉；旁边一叠油纸包，每个都印了小小的城门。',
          acts: [A('翻一页', 'knowledge', 3, 'screen', '上一页写着去年今日，也是三层'), A('折个油纸角', 'mood', 3, 'click', '折得很齐'), A('替店员记账', 'stamina', 2, 'bag', '添了一行小字')] }
      ]
    },
    innEast: {
      name: '洛华客栈 · 湖景别院', en: 'LUOHUA INN · LAKE WING', w: 24, h: 16, accent: '#c8443a',
      amb: '两层朱楼的新一进院：临湖木格窗、露台茶座与客房的木格门，宫灯从檐下一路挂进来。',
      clerk: ['露台能坐一晚上，茶自己续。', '靠湖那间今日空着。', '灯从牌坊那头一盏盏亮过来。'],
      spots: [
        { label: '临湖窗', title: '一整排木格窗', text: '窗棂卸了半扇，湖风直接进来；远处码头栈桥的灯，正好落在第二格窗上。',
          acts: [A('推开半扇', 'mood', 5, 'click', '风把帘子掀起一角'), A('看栈桥的灯', 'knowledge', 3, 'screen', '数出七盏，最远那盏最暗'), A('擦一下窗台', 'stamina', 2, 'bag', '石窗台凉得舒服')] },
        { label: '露台茶座', title: '三张临湖小桌', text: '小圆桌、竹椅与温着的铜壶，桌面上有人用茶水画过半座桥，还没干。',
          acts: [A('坐一会儿', 'mood', 6, 'click', '湖面比刚才暗了一层'), A('续一壶水', 'stamina', 2, 'bag', '铜壶不轻'), A('认那半座桥', 'knowledge', 3, 'screen', '像是人定桥')] },
        { label: '客房木格', title: '客房门上的铜环', text: '木格门半掩，铜环被摸得发亮，门牌上写着「望湖」；里头被褥叠成很方的一块。',
          acts: [A('叩一下铜环', 'mood', 3, 'click', '声音闷闷的，很稳'), A('读门牌', 'knowledge', 2, 'screen', '「望湖」两字是描金的'), A('把门带正', 'stamina', 2, 'bag', '门缝刚好一指宽')] }
      ]
    }
  };
  const NEW_GIGS = [
    { id: 'g13', title: '把登塔杖送到瞭望塔塔门', desc: '塔门下那位游客等着。', pay: 40, sta: -8,
      target: 'lheHike', scene: 'luohua', from: '华城文创', place: '落华城 · 瞭望塔塔门',
      hint: '从新街往北走到湖南岸，塔门牌坊下就是登塔旋梯的起点',
      story: { intro: '华城文创的店主递来一根竹杖：「塔门下那位游客，说数到第二百级才肯往上走。」\n杖头包了布，握着不硌手。',
        onway: '石阶一级级数上去，牌坊的朱红柱子比街上看着还新。',
        end: '游客接过竹杖，先在旋梯上顿了顿：「正好。」\n他往上走了几级又回头，说中层回廊的风比街上凉。',
        quit: '竹杖靠回柜台。店主说那位香客明天也会来数石阶。' } },
    { id: 'g14', title: '给船家送一叠纸票', desc: '候船亭的牌子写着摆渡 ¥2。', pay: 36, sta: -7,
      target: 'lheFerry', scene: 'luohua', from: '街区管理处', place: '云津港 · 第二泊位栈桥端点',
      hint: '全图最北那片南洋湖东岸的云津港，沿第二泊位木栈桥往湖里走，端点石灯旁就是画舫',
      story: { intro: '管理处的人把纸票数了三遍：「船家认这张，别用订书钉钉角。」\n票面上印着一艘很小的乌篷船。',
        onway: '木板一路响到湖心，两边的荷灯慢慢往后退。',
        end: '船家把纸票压在桨架下：「刚要用完。」\n他没急着撑船，先让你在船头站了一会儿看湖。',
        quit: '纸票收回窗口。那人说船家自己拿铅笔画几张也能凑合一天。' } },
    { id: 'g15', title: '把乐舞谱送到莲台乐舞场', desc: '细腰鼓一起就要用。', pay: 44, sta: -9,
      target: 'lheDance', scene: 'luohua', from: '华城书房', place: '南岸 · 莲台乐舞场藻井',
      hint: '过南洋湖到南岸，找一圈圈往下收的莲瓣台阶，中央宝相花藻井就是乐舞场',
      story: { intro: '书房的人从戏台抽屉里抽出薄薄一册：「今天演的是飞天伎乐，细腰鼓一起就要用。」\n封皮上描着一条反弹琵琶的飘带，泥金还没完全干。',
        onway: '莲瓣台阶一圈圈往下，箜篌与横笛的调子从藻井底下浮上来。',
        end: '领舞的翻了两页就合上：「这段正好。」\n飘带甩开时，第三圈莲瓣上有人跟着哼了一个音。',
        quit: '乐舞谱夹回戏台抽屉。莲台上的人说今天还照旧演老的那段。' } },
    { id: 'g16', title: '给湖景别院送新灯笼', desc: '六盏，别磕了纸边。', pay: 42, sta: -8,
      target: 'lheInnSign', scene: 'luohua', from: '荷灯摊', place: '洛华客栈 · 湖景别院门口',
      hint: '湖山新街上排，客栈院墙外两只石狮中间那块说明牌',
      story: { intro: '荷灯摊的姑娘把六盏叠进竹篮：「别院露台要挂，磕了纸边就点不着。」\n最上面那盏写了「望湖」，墨还没干透。',
        onway: '朱楼的飞檐先露出来，再是檐下一排旧灯笼。',
        end: '小二接过篮子先数了一遍：「六盏，不多不少。」\n他当场换了一盏，露台的桌面上立刻多出一圈暖光。',
        quit: '竹篮放回摊上。姑娘把写着「望湖」的那盏摆到最上面。' } }
  ];

  /* ---- 新店内的定制家具（复用老店内系统的 PAINT 表） ---- */
  const INDOOR_PAINT = {
    blindbox(g, t) {
      c = PC.LuohuaIndoor.getCtx();   /* 复用老店内系统的画布上下文 */
      const { x, y, w } = g;
      /* 盲盒墙 */
      R(x + 20, y + 40, 108, 58, '#3a2a55'); FR(x + 22, y + 42, 104, 54, C.gold, 1);
      const cols = ['#e2564d', '#4fb8a8', '#ffd25a', '#d4678f', '#8fb8c8', '#a5713f'];
      for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) {
        R(x + 28 + k * 16, y + 46 + row * 17, 12, 12, cols[(row * 6 + k) % 6]);
        CIRC(x + 34 + k * 16, y + 52 + row * 17, 2, '#f7efd8');
      }
      /* 周边架 + 印章台 */
      R(x + w - 112, y + 44, 92, 10, C.wood3); R(x + w - 112, y + 82, 92, 10, C.wood3);
      for (let k = 0; k < 5; k++) {
        R(x + w - 106 + k * 18, y + 58, 12, 20, ['#c9a4ff', '#ffd25a', '#9fb9b5'][k % 3]);
        R(x + w - 106 + k * 18, y + 96, 12, 16, C.wall2);
      }
      R(x + 26, y + 116, 64, 12, C.wood2); R(x + 32, y + 108, 52, 8, C.red);
      TXT('落英造物', x + 58, y + 118, 7, C.goldLite, 'center', true);
    },
    pastry(g, t) {
      c = PC.LuohuaIndoor.getCtx();   /* 复用老店内系统的画布上下文 */
      const { x, y, w } = g;
      /* 三层蒸笼 */
      for (let k = 0; k < 3; k++) {
        R(x + 24, y + 44 + k * 20, 74, 16, C.dockWood);
        FR(x + 26, y + 46 + k * 20, 70, 12, C.dockWood2, 1);
        for (let j = 0; j < 5; j++) CIRC(x + 34 + j * 14, y + 52 + k * 20, 3, ['#f2dc9e', '#e8b7a0'][j % 2]);
        for (let q = 0; q < 3; q++) R(x + 30 + q * 22, y + 38 + k * 20 + SIN(t * 1.3 + q) * 2, 2, 6, 'rgba(255,245,225,.25)');
      }
      /* 木模架与账台 */
      R(x + w - 116, y + 48, 96, 10, C.wood3);
      for (let k = 0; k < 6; k++) { CIRC(x + w - 108 + k * 16, y + 72, 6, C.wood3); CIRC(x + w - 108 + k * 16, y + 72, 3, C.wood2); }
      R(x + 28, y + 120, 90, 12, C.wood2); R(x + 34, y + 112, 30, 8, C.paper);
      TXT('华酥斋', x + 49, y + 114, 6, C.wood2, 'center', true);
    },
    innEast(g, t) {
      c = PC.LuohuaIndoor.getCtx();   /* 复用老店内系统的画布上下文 */
      const { x, y, w } = g;
      /* 临湖木格窗 */
      for (let k = 0; k < 4; k++) {
        const wx = x + 28 + k * 34;
        R(wx, y + 36, 28, 34, '#9fb9b5'); FR(wx - 2, y + 34, 32, 38, C.wood2, 2);
        for (let j = 1; j < 3; j++) L(wx + j * 9, y + 36, wx + j * 9, y + 70, C.wood, 1);
        L(wx, y + 52, wx + 28, y + 52, C.wood, 1);
      }
      /* 露台茶座：三张小圆桌 */
      for (let k = 0; k < 3; k++) {
        const tx = x + 54 + k * 54;
        CIRC(tx, y + 104 + (k % 2) * 10, 11, C.dockWood); CIRC(tx, y + 104 + (k % 2) * 10, 8, C.dockWood2);
        R(tx - 1, y + 106 + (k % 2) * 10, 3, 12, C.wood2);
        R(tx - 6, y + 98 + (k % 2) * 10, 5, 4, C.paper);
      }
      /* 客房木格门 */
      R(x + w - 88, y + 96, 52, 54, C.wood); FR(x + w - 86, y + 98, 48, 50, C.wood3, 1);
      for (let j = 1; j < 4; j++) L(x + w - 88 + j * 13, y + 98, x + w - 88 + j * 13, y + 146, C.wood2, 1);
      CIRC(x + w - 66, y + 126, 3, C.gold);
      plaque(x + w - 92, y + 84, 60, 13, '望湖', 7);
      lantern(x + 24, y + 82, 3, t); lantern(x + w - 24, y + 82, 3, t + 1);
    }
  };

  /* ---- 三个新玩法：登塔 / 摆渡 / 看舞 ---- */
  function dialog(title, text, opts) { if (PC.UI && PC.UI.showDialog) PC.UI.showDialog({ title, text, options: opts }); }
  function go(x, y) {
    const M = PC.Main;
    if (M && M.teleport) M.teleport(x * T + 8, y * T + 8);
    else if (M && M.goDistrict) M.goDistrict('luohua', { x: x * T + 8, y: y * T + 8 });
  }
  /* ---- 3.20：登顶看景不画明信片，直接交给镜头全景演出 ---- */
  function vista(dir) {
    if (PC.Main && PC.Main.beginPanorama) return PC.Main.beginPanorama(dir, 5);
    return false;
  }

  /* ---- 分段登塔：塔门 → 中层回廊 → 塔顶观景台 ---- */
  function hike() {
    const St = PC.State;
    dialog('🗼 瞭望塔 · 登塔',
      '六层飞檐一层层收上去，塔刹指着天。塔门西侧的旋梯折着往上，中层有回廊，再往上就是塔顶观景台。',
      [{ label: '沿旋梯上塔', onPick: () => {
        St.change('mood', 3); St.change('stamina', -3);
        St.logMsg('从瞭望塔塔门沿西侧旋梯往上走');
        go(104, 32); return '旋梯一级级数上去，风从湖那头过来。心情 +3，体力 -3';
      } },
      { label: '只在塔基站一会儿', onPick: () => { St.change('mood', 3); return '塔影压在青石广场上。心情 +3'; } }]);
  }
  function midHill() {
    const St = PC.State;
    dialog('🏯 瞭望塔 · 中层回廊',
      '回廊栏杆上泥金卷草还没褪色，窗里透出纸光。往上是塔顶观景台，旋梯从檐角折过去；往下就是塔门广场。',
      [{ label: '继续上到塔顶', onPick: () => {
        St.change('mood', 4); St.change('stamina', -3);
        St.logMsg('从瞭望塔中层回廊继续上到塔顶观景台');
        go(114, 18); return '旋梯数到头，湖在北、城在南。心情 +4，体力 -3';
      } },
      { label: '在回廊坐一会儿', onPick: () => { St.change('mood', 3); return '檐角灯笼轻轻晃。心情 +3'; } },
      { label: '下塔回城', onPick: () => { go(99, 41); return '顺着旋梯下来，塔门还在原处。'; } }]);
  }
  function peak() {
    const St = PC.State;
    dialog('🗼 瞭望塔 · 塔顶',
      '石栏围出的观景台，泥金联珠压边。往北是整片南洋湖，往南是落华城连排的飞檐与灯火。',
      [{ label: '往北看 · 南洋湖全景', onPick: () => { if (PC.UI.closeDialog) PC.UI.closeDialog();
        if (PC.Main && PC.Main.beginPanorama) PC.Main.beginPanorama('north', 5); else vista('north'); return '__close'; } },
       { label: '往南看 · 落华城全景', onPick: () => { if (PC.UI.closeDialog) PC.UI.closeDialog();
        if (PC.Main && PC.Main.beginPanorama) PC.Main.beginPanorama('south', 5); else vista('south'); return '__close'; } },
       { label: '顺旋梯下塔', onPick: () => { go(104, 32); return '下到中层回廊，再折回塔门。'; } }]);
  }
  function ferry() {
    const St = PC.State, d = St.d();
    dialog('🛶 南洋湖 · 乌篷摆渡',
      '船家把竹篙横在膝上：「去石舫还是南岸？都是两块。」\n候船亭的牌子上写着摆渡 ¥2，纸票压在桨架下。',
      [{ label: '去湖心石舫 · ¥2', onPick: () => {
        if (d.money < 2) return '摸遍口袋，差两块。船家说下次再说';
        d.money -= 2; St.change('mood', 5); St.logMsg('坐乌篷船到南洋湖心石舫');
        go(109, 7); return '船从荷灯边上慢慢撑过去。心情 +5，现金 -2';
      } },
      { label: '去南岸广场 · ¥2', onPick: () => {
        if (d.money < 2) return '摸遍口袋，差两块。船家说下次再说';
        d.money -= 2; St.change('mood', 4); St.logMsg('坐乌篷船到南洋湖南岸');
        go(100, 15); return '靠南岸时，塔门的幢幡刚好被风掀起。心情 +4，现金 -2';
      } },
      { label: '回云津港', onPick: () => { go(126, 8); return '船家顺手把你送回东岸条石岸，抬头就是万舶楼的金瓦。'; } }]);
  }
  function dance() {
    const St = PC.State;
    dialog('🪷 莲台乐舞场 · 敦煌飞天乐舞',
      '八方莲瓣一圈圈往下收，中央嵌着宝相花藻井。细腰鼓一起，三位伎乐天的天衣飘带同时甩开：一位反弹琵琶，一位击鼓，一位吹横笛，莲瓣上坐满了人。',
      [{ label: '站着看完整段', onPick: () => {
        St.change('mood', 6); St.change('knowledge', 2); St.logMsg('在莲台乐舞场看完一段敦煌飞天乐舞');
        return '飘带落下时，第三圈莲瓣上有人跟着哼了一个音。心情 +6，学识 +2';
      } },
      { label: '坐到第三圈莲瓣', onPick: () => { St.change('mood', 4); return '不挤，也看得清。心情 +4'; } }]);
  }

  /* ---- 注册进各系统（都在已有对象上追加，不改老数据） ---- */
  function register() {
    if (PC.SIGNS) Object.assign(PC.SIGNS, NEW_SIGNS);
    if (PC.NPC_LINES) Object.assign(PC.NPC_LINES, NEW_LINES);
    if (PC.LuohuaCity && PC.LuohuaCity.BOOTHS) Object.assign(PC.LuohuaCity.BOOTHS, NEW_BOOTHS);
    if (PC.Play && PC.Play.PHOTO_SPOTS) Object.assign(PC.Play.PHOTO_SPOTS, NEW_PHOTOS);
    if (PC.GIGS && !PC.GIGS.some(g => g.id === 'g13')) NEW_GIGS.forEach(g => PC.GIGS.push(g));
    if (PC.LuohuaIndoor) {
      Object.assign(PC.LuohuaIndoor.KITS, NEW_KITS);
      if (PC.LuohuaIndoor.PAINT) Object.assign(PC.LuohuaIndoor.PAINT, INDOOR_PAINT);
      Object.assign(PC.LuohuaIndoor.EXIT_POS, { blindbox: [114, 56], pastry: [125, 56], innEast: [103, 56] });
    }
  }

  /* ---------------- 3.22 空气墙重部署 ----------------
     原则：只有「有实体的视觉块 / 水域 / 地图外边界」才该挡路。
     扩图时补的两条旧边界长墙（x=95 / y=63）与散落的无实体 solid 格全是
     「看着是青石板、走过去却被弹回来」的奇怪空气墙，这里整体拆掉。
     交互点与 NPC 路径所在格一律放行；放行后若形成孤岛则撤销；
     再给 3×3 邻域仍全被墙围住的点挖一格门口（不穿水域与边界）。
     只拆不加，连通性只增不减；地面与绘制层一格不动。             */
  function deployWalls(s) {
    const W = 132, H = 88, T = 16, key = (x, y) => x + ',' + y;
    const ENTITY = new Set(), OPEN = new Set();
    const band = (x, y, w, h, set) => {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
        if (i >= 0 && j >= 0 && i < W && j < H) set.add(key(i, j));
    };
    /* ① 有实体的视觉块：立面 / 店 / 戏台 / 雕像 / 庙门 / 牌坊 / 塔身 / 港楼 / 挡土墙 / 货箱 */
    const FACE = ['lhFacade', 'lhStall', 'lheInnEast', 'lheBlindBox', 'lhePastry', 'lheSnackRow',
                  'lhStatue', 'lhStage', 'lhWallSeg', 'lhSideGate', 'lhPaifang', 'lhWishDock'];
    s.props.forEach(q => { if (FACE.indexOf(q.kind) >= 0) band(q.x, q.y, q.w || 1, q.h || 1, ENTITY); });
    band(106, 18, 15, 23, ENTITY);                                       /* 瞭望塔塔身 */
    [[126, 1, 6, 6], [124, 8, 5, 5], [127, 13, 4, 4]]
      .forEach(q => band(q[0], q[1], q[2], q[3], ENTITY));              /* 云津港三栋港楼 */
    band(121, 15, 7, 3, ENTITY);                                        /* 云津港牌坊 */
    band(124, 0, 1, 18, ENTITY); band(128, 0, 1, 18, ENTITY);           /* 台地挡土墙 */
    [[123, 2], [125, 3], [122, 7], [129, 10], [123, 12], [130, 14], [121, 6], [128, 6]]
      .forEach(q => band(q[0], q[1], 1, 1, ENTITY));                     /* 货箱竹筐 */
    /* ② 水域与外边界 */
    const isWater = (x, y) => x >= 0 && y >= 0 && x < W && y < H &&
      (s.ground[y][x] === 'lhWater' || s.ground[y][x] === 'lhLake');
    const isBorder = (x, y) => x === 0 || y === 0 || x === W - 1 || y === H - 1;
    /* ③ 交互点与 NPC 路径所在格：一律放行（水域格豁免，说明牌在岸边水面上） */
    s.points.forEach(q => OPEN.add(key(Math.floor(q.x / T), Math.floor(q.y / T))));
    s.npcs.forEach(n => n.path.forEach(q => OPEN.add(key(Math.floor(q.x / T), Math.floor(q.y / T)))));
    /* ④ 拆无实体墙 */
    let removed = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (s.solid[y][x] && !ENTITY.has(key(x, y)) && !isWater(x, y) && !isBorder(x, y)) {
        s.solid[y][x] = 0; removed++;
      }
    }
    /* ⑤ 放行点 / NPC 格（非水域） */
    const freed = [];
    OPEN.forEach(k => {
      const [x, y] = k.split(',').map(Number);
      if (x < 0 || y < 0 || x >= W || y >= H || isWater(x, y)) return;
      if (s.solid[y][x]) { s.solid[y][x] = 0; freed.push([x, y]); }
    });
    /* ⑥ 撤销放行后仍与主街区断开的孤岛格 */
    const reach = () => {
      const pass = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !s.solid[y][x];
      const Q = [[20, 28]], seen = { [key(20, 28)]: 1 };
      for (let i = 0; i < Q.length; i++) {
        const [x, y] = Q[i];
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const a = x + dx, c = y + dy, k = key(a, c);
          if (pass(a, c) && !seen[k]) { seen[k] = 1; Q.push([a, c]); }
        });
      }
      return seen;
    };
    let seen = reach(), undone = 0;
    freed.forEach(q => { if (!seen[key(q[0], q[1])]) { s.solid[q[1]][q[0]] = 1; undone++; } });
    /* ⑦ 给 3×3 邻域仍全被墙围住的点挖一格门口 */
    let carved = 0;
    s.points.forEach(q => {
      const tx = Math.floor(q.x / T), ty = Math.floor(q.y / T);
      if (isWater(tx, ty)) return;                 /* 水上说明牌靠岸边近距交互 */
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++)
        if (tx + dx >= 0 && ty + dy >= 0 && tx + dx < W && ty + dy < H && !s.solid[ty + dy][tx + dx]) near = true;
      if (near) return;
      const Q = [[tx, ty]], prev = { [key(tx, ty)]: null }; let goal = null;
      for (let i = 0; i < Q.length && !goal; i++) {
        const [x, y] = Q[i];
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const a = x + dx, c = y + dy, k = key(a, c);
          if (a < 0 || c < 0 || a >= W || c >= H || prev[k] !== undefined ||
              isWater(a, c) || isBorder(a, c)) return;
          prev[k] = key(x, y);
          if (!s.solid[c][a]) { goal = [a, c, k]; return; }
          Q.push([a, c]);
        });
      }
      if (goal) {
        let k = goal[2];
        while (k) {
          const [x, y] = k.split(',').map(Number);
          if (s.solid[y][x]) carved++;
          s.solid[y][x] = 0;
          k = prev[k];
        }
      }
    });
    seen = reach();
    /* ⑧ 审计：测试与排障直接读这份，不必反推 */
    s.wallAudit = { removed, freed: freed.length, undone, carved,
      solid: s.solid.flat().reduce((a, b) => a + b, 0),
      reachable: Object.keys(seen).length };
    return s.wallAudit;
  }

  function decorate(s) {
    if (!s || s.id !== 'luohua' || s.w < 132 || s.h < 88) return;
    register();

    /* ================================================================
       3.17 方向纠正后的分区（用户：南洋湖在全图最北，地图主要往北扩展）
         ① 最北 y=0..18   南洋湖大湖 x=96..119 + 云津港层叠港埠 x=120..131（三泊位栈桥 x=112..124）
                          老区北沿 y=0..3 / x=14..95 那道水向西收成湖湾，一字未动
         ② 北中 y=15..42  瞭望塔小园：六层高塔 / 西侧旋梯 / 塔顶观景台
         ③ 中南 y=44..70  湖山新街：三家可进店一整排 + 盛唐国风食肆一整排
         ④ 南端 y=72..87  莲台乐舞场 / 柳岸 / 青石板主街
       老街区 0..95 / 0..63 仍一个坐标不动。
       ================================================================ */
    F(s, { x: 96, y: 0, w: 36, h: 64 }, 'lhStone'); S(s, { x: 96, y: 0, w: 36, h: 64 }, 0);
    F(s, { x: 0, y: 64, w: 132, h: 24 }, 'lhStone'); S(s, { x: 0, y: 64, w: 132, h: 24 }, 0);

    /* ① 最北：南洋湖（接老区北沿水湾）+ 云津港（璃月港式层叠港埠） */
    F(s, { x: 96, y: 0, w: 24, h: 15 }, 'lhLake'); S(s, { x: 96, y: 0, w: 24, h: 15 }, 1);
    /* 东岸三级台地石港：x=120..132 / y=0..18，从水边一层层抬上来 */
    F(s, { x: 120, y: 0, w: 12, h: 18 }, 'lhStone'); S(s, { x: 120, y: 0, w: 12, h: 18 }, 0);
    F(s, { x: 124, y: 0, w: 8, h: 18 }, 'lhPlaza');
    F(s, { x: 121, y: 0, w: 3, h: 15 }, 'lhBrick');
    /* 三泊位栈桥群：从港台西沿往湖里横伸，端点能上大舶 / 画舫 */
    F(s, { x: 114, y: 3, w: 6, h: 2 }, 'lhStone'); S(s, { x: 114, y: 3, w: 6, h: 2 }, 0);
    F(s, { x: 112, y: 6, w: 12, h: 3 }, 'lhStone'); S(s, { x: 112, y: 6, w: 12, h: 3 }, 0);
    F(s, { x: 114, y: 10, w: 6, h: 2 }, 'lhStone'); S(s, { x: 114, y: 10, w: 6, h: 2 }, 0);
    /* 湖心石舫小岛 */
    F(s, { x: 106, y: 5, w: 8, h: 5 }, 'lhStone'); S(s, { x: 106, y: 5, w: 8, h: 5 }, 0);
    /* 湖南岸条石步道 */
    F(s, { x: 96, y: 15, w: 36, h: 3 }, 'lhStone'); S(s, { x: 96, y: 15, w: 36, h: 3 }, 0);

    /* ② 北中：瞭望塔小园（山体已撤）—— 青石广场 + 塔身占地石台 +
       西侧旋梯 + 中层回廊 + 塔顶观景平台；全部可走，登塔按 A 逐段上。 */
    F(s, { x: 96, y: 18, w: 36, h: 25 }, 'lhStone'); S(s, { x: 96, y: 18, w: 36, h: 25 }, 0);
    F(s, { x: 104, y: 18, w: 18, h: 25 }, 'lhHill'); S(s, { x: 104, y: 18, w: 18, h: 25 }, 0);
    F(s, { x: 96, y: 42, w: 36, h: 2 }, 'lhBrick');
    F(s, { x: 96, y: 18, w: 8, h: 6 }, 'lhPlaza');
    F(s, { x: 122, y: 30, w: 10, h: 8 }, 'lhPlaza');
    /* 登塔旋梯：塔门(99,41) → 中层回廊(104,32) → 塔顶(114,18)，折线通道 2 格宽 */
    const STEPS = [[99, 41], [104, 32], [114, 18]];
    for (let i = 0; i < STEPS.length - 1; i++) {
      const [x0, y0] = STEPS[i], [x1, y1] = STEPS[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
      for (let j = 0; j <= n; j++) {
        const tx = Math.round(x0 + (x1 - x0) * j / n), ty = Math.round(y0 + (y1 - y0) * j / n);
        F(s, { x: tx, y: ty, w: 2, h: 2 }, 'lhStone'); S(s, { x: tx, y: ty, w: 2, h: 2 }, 0);
      }
    }
    /* 塔顶观景台：石栏围出的平台（登顶看景的地方） */
    F(s, { x: 111, y: 17, w: 7, h: 5 }, 'lhStone'); S(s, { x: 111, y: 17, w: 7, h: 5 }, 0);
    /* 中层回廊 */
    F(s, { x: 102, y: 31, w: 5, h: 3 }, 'lhStone'); S(s, { x: 102, y: 31, w: 5, h: 3 }, 0);

    /* ③ 湖山新街：两排店各自对齐、中间横街隔开 */
    F(s, { x: 96, y: 44, w: 36, h: 3 }, 'lhStone');   /* 上排店前主街 */
    F(s, { x: 96, y: 55, w: 36, h: 3 }, 'lhStone');   /* 两排之间的横街（店出口在此） */
    F(s, { x: 96, y: 58, w: 36, h: 7 }, 'lhBrick');   /* 盛唐食肆街块 */
    F(s, { x: 96, y: 65, w: 36, h: 6 }, 'lhStone');   /* 南向主街 */
    S(s, { x: 98, y: 47, w: 10, h: 8 }, 1);    /* 洛华客栈 · 湖景别院 */
    S(s, { x: 110, y: 47, w: 10, h: 8 }, 1);   /* 落英造物 */
    S(s, { x: 121, y: 47, w: 10, h: 8 }, 1);   /* 华酥斋 */
    S(s, { x: 96, y: 58, w: 36, h: 7 }, 1);
    for (let k = 1; k < 5; k++) S(s, { x: 96 + Math.round(k * 36 / 5), y: 58, w: 1, h: 7 }, 0);

    /* ④ 南端：莲台乐舞场 + 柳岸 + 青石板主街 */
    F(s, { x: 0, y: 81, w: 132, h: 7 }, 'lhPlaza'); S(s, { x: 0, y: 81, w: 132, h: 7 }, 0);
    F(s, { x: 0, y: 83, w: 132, h: 3 }, 'lhStone');
    F(s, { x: 20, y: 81, w: 3, h: 7 }, 'lhBrick');
    F(s, { x: 60, y: 81, w: 3, h: 7 }, 'lhBrick');
    F(s, { x: 120, y: 81, w: 3, h: 7 }, 'lhBrick');
    F(s, { x: 92, y: 74, w: 26, h: 14 }, 'lhPlaza'); S(s, { x: 92, y: 74, w: 26, h: 14 }, 0);
    F(s, { x: 94, y: 75, w: 24, h: 11 }, 'lhSunken'); S(s, { x: 94, y: 75, w: 24, h: 11 }, 0);
    F(s, { x: 96, y: 71, w: 36, h: 3 }, 'lhStone');

    /* ⑤ 南扩带收口（3.26）：扩图时把地图从 96×64 撑到 132×88，南边
       y=64..80 / x=0..91 一直没铺内容，留成一整片空青石板，看着像
       别的地图的空地。按 3.14 分区「湖缘 y=60..80 南洋湖 x=20..119」
       补回湖面，只留两条纵向柳堤石道接住旧边界打通的 x=17..19 / 78..86
       通道，老区仍走得通南岸主街。x>=92 是莲台乐舞场 / 东扩带，不碰。 */
    F(s, { x: 0, y: 64, w: 92, h: 17 }, 'lhLake'); S(s, { x: 0, y: 64, w: 92, h: 17 }, 1);
    [[17, 3], [78, 9]].forEach(q => {
      F(s, { x: q[0], y: 64, w: q[1], h: 17 }, 'lhStone');
      S(s, { x: q[0], y: 64, w: q[1], h: 17 }, 0);
    });
    /* 柳堤两侧压一条苔石岸线，湖面与主街之间不硬切 */
    F(s, { x: 16, y: 64, w: 1, h: 17 }, 'lhWalk');
    F(s, { x: 20, y: 64, w: 1, h: 17 }, 'lhWalk');
    F(s, { x: 77, y: 64, w: 1, h: 17 }, 'lhWalk');
    F(s, { x: 87, y: 64, w: 1, h: 17 }, 'lhWalk');

    /* 旧边界补回，只在四处打通；老街区 0..95 / 0..63 内容一字未动 */
    for (let y = 0; y < 64; y++) s.solid[y][95] = 1;
    for (let x = 0; x < 96; x++) s.solid[63][x] = 1;
    [[31, 34], [58, 60]].forEach(q => { for (let y = q[0]; y <= q[1]; y++) { s.solid[y][95] = 0; s.ground[y][95] = 'lhStone'; } });
    [[17, 19], [78, 86]].forEach(q => { for (let x = q[0]; x <= q[1]; x++) { s.solid[63][x] = 0; s.ground[63][x] = 'lhStone'; } });
    for (let y = 0; y < 88; y++) s.solid[y][131] = 1;
    for (let x = 0; x < 132; x++) s.solid[87][x] = 1;

    /* ================================================================
       绘制层：新区专属九类立面（内部全部调用老街同一套国风构件）
       —— 不再注册任何 lhFacade / 老区门面，新街只摆自己的店
       ================================================================ */
    PR(s, { kind: 'lheLake', x: 96, y: 0, w: 24, h: 15 });
    /* 3.26：南扩带补回的湖面也吃同一套水景，不再是空荡荡的纯色大块 */
    PR(s, { kind: 'lheLake', x: 0, y: 64, w: 92, h: 17, south: true });
    PR(s, { kind: 'lheHill', x: 96, y: 15, w: 36, h: 28 });   /* 绘制已换成六层瞭望塔 */
    PR(s, { kind: 'lheDock', x: 114, y: 0, w: 18, h: 18 });   /* 3.21 云津港整块港埠 */
    PR(s, { kind: 'lheInnEast', x: 98, y: 47, w: 10, h: 8 });
    PR(s, { kind: 'lheBlindBox', x: 110, y: 47, w: 10, h: 8 });
    PR(s, { kind: 'lhePastry', x: 121, y: 47, w: 10, h: 8 });
    PR(s, { kind: 'lheSnackRow', x: 96, y: 58, w: 36, h: 7 });
    PR(s, { kind: 'lheSunken', x: 94, y: 74, w: 24, h: 14 });
    PR(s, { kind: 'lheShore', x: 16, y: 81, w: 76, h: 7 });

    /* ================================================================
       3.15 国风街景层：幢幡、莲灯、藻井、联珠纹已画进九个 lhe 立面内，
       这里只保留中性的都市街具与导视，位置都避开两排店。
       ================================================================ */
    PR(s, { kind: 'lhSignboard', x: 99, y: 43, w: 7, h: 2, text: '瞭望塔 ↑', size: 7 });
    PR(s, { kind: 'lhSignboard', x: 118, y: 15, w: 8, h: 2, text: '云津港 →', size: 7 });
    [[98, 44], [107, 56], [130, 56], [97, 66], [118, 66], [126, 15], [12, 84], [50, 84], [88, 84], [126, 84]]
      .forEach(q => PR(s, { kind: 'lhLampPost', x: q[0], y: q[1], w: 2, h: 4 }));
    [[24, 84], [44, 84], [72, 84], [86, 84], [122, 84], [99, 44], [128, 44], [99, 56], [128, 56]]
      .forEach((q, i) => PR(s, { kind: 'lhTree', x: q[0], y: q[1], w: 3, h: 4,
        tree: ['ginkgo', 'plum', 'bamboo', 'ginkgo'][i % 4], seed: i + 3 }));
    [[98, 43], [107, 43], [96, 15], [96, 71]].forEach((q, i) =>
      PR(s, { kind: 'lhLion', x: q[0], y: q[1], w: 2, h: 3, flip: i % 2 === 1 }));
    /* 贴旧边界的驳岸收边 */
    [[96, 15, 10], [96, 42, 10]].forEach(q =>
      PR(s, { kind: 'lhRailing', x: q[0], y: q[1], w: q[2], h: 1 }));
    PR(s, { kind: 'lhRailing', x: 99, y: 15, w: 1, h: 4, vertical: true });

    /* ================================================================
       老街同款地面细节 / 街面小件 / 人流：只铺在街面、岸道与塔顶，不进店排
       ================================================================ */
    const gd = [
      [96, 15, 36, 3, 101, 3600], [96, 44, 36, 3, 103, 4200], [96, 55, 36, 3, 105, 4200],
      [96, 65, 36, 6, 107, 4200], [96, 47, 2, 8, 109, 6000], [130, 47, 2, 8, 111, 6000],
      [108, 47, 2, 8, 113, 5600], [120, 47, 1, 8, 115, 5600],
      [0, 81, 92, 6, 119, 5200], [92, 74, 26, 14, 121, 5800], [124, 0, 8, 15, 123, 6200],
      [112, 6, 12, 3, 125, 6200], [96, 84, 36, 4, 127, 5000], [20, 81, 8, 7, 129, 6000],
      [111, 17, 7, 5, 131, 5400], [102, 31, 5, 3, 133, 5600], [96, 71, 36, 3, 135, 5200],
      [106, 5, 8, 5, 137, 5600], [96, 42, 36, 2, 139, 5000]
    ];
    /* 3.26：南岸主街标 gf，只留井盖 / 盆栽 / 灯笼暖光 / 砖缝落叶，
       不画邮筒、消防栓、现代路灯、空调外机、自行车、蓝色导视牌、垃圾桶 */
    gd.forEach(q => PR(s, Object.assign(
      { kind: 'lhGroundDetail', x: q[0], y: q[1], w: q[2], h: q[3], seed: q[4], dens: q[5] },
      (q[0] < 92 && q[1] >= 81) ? { gf: 1 } : {})));
    /* 3.26：南岸主街（x<92 / y>=81）不摆老街的街面小件 ——
       `lhFine` 画的是曙光路那套英文店招 / 棉花糖伞 / 蓝色导视 / 自行车，
       不属于落华城国风。地面颗粒与人流是中性层，照旧保留。 */
    gd.forEach(q => { if (!(q[0] < 92 && q[1] >= 81))
      PR(s, { kind: 'lhFine', x: q[0], y: q[1], w: q[2], h: q[3], seed: q[4] + 1 }); });
    [
      [96, 44, 36, 3, 151], [96, 55, 36, 3, 153], [96, 66, 36, 5, 155],
      [0, 84, 92, 4, 157], [96, 84, 36, 4, 159], [124, 0, 8, 15, 161]
    ].forEach(q => {
      PR(s, Object.assign(
        { kind: 'lhGroundDetail', x: q[0], y: q[1], w: q[2], h: q[3], seed: q[4], dens: 5200 },
        (q[0] < 92 && q[1] >= 81) ? { gf: 1 } : {}));
      if (!(q[0] < 92 && q[1] >= 81))
        PR(s, { kind: 'lhFine', x: q[0], y: q[1], w: q[2], h: q[3], seed: q[4] + 1 });
    });
    [
      [96, 15, 36, 3, 16, 2], [96, 44, 36, 3, 18, 5], [96, 55, 36, 3, 20, 7],
      [96, 65, 36, 6, 12, 11], [0, 81, 92, 6, 26, 13], [92, 74, 26, 14, 14, 17],
      [124, 0, 8, 12, 10, 19], [111, 17, 7, 5, 6, 23], [102, 31, 5, 3, 5, 29]
    ].forEach(q => PR(s, { kind: 'lhCrowd', x: q[0], y: q[1], w: q[2], h: q[3], n: q[4], seed: q[5] }));

    /* ================================================================
       全图地面快照 / 水岸护栏 / 立面避让矩形统一补齐
       ================================================================ */
    s.props.forEach(p => { if (p.kind === 'lhMicro') p.ground = s.ground.map(r => r.slice()); });
    {
      const segs = [], W = (tx, ty) => tx >= 0 && tx < 132 && ty >= 0 && ty < 88 &&
        (s.ground[ty][tx] === 'lhWater' || s.ground[ty][tx] === 'lhLake');
      const isBridge = (tx, ty) => s.ground[ty] && s.ground[ty][tx] === 'lhStone' && (
        (tx >= 68 && tx < 80 && ty >= 16 && ty < 22) || (tx >= 68 && tx < 80 && ty >= 36 && ty < 42) ||
        (tx >= 68 && tx < 80 && ty >= 52 && ty < 58) ||
        (tx >= 112 && tx < 124 && ty >= 6 && ty < 9) || (tx >= 106 && tx < 114 && ty >= 5 && ty < 10));
      const land = (tx, ty) => tx >= 0 && tx < 132 && ty >= 0 && ty < 88 &&
        s.ground[ty][tx] !== 'lhWater' && s.ground[ty][tx] !== 'lhLake' && !isBridge(tx, ty);
      for (const dir of ['N', 'S']) for (let ty = 0; ty < 88; ty++) {
        let run = -1;
        for (let tx = 0; tx <= 132; tx++) {
          const ok = tx < 132 && land(tx, ty) && W(tx, ty + (dir === 'N' ? -1 : 1));
          if (ok && run < 0) run = tx;
          if (!ok && run >= 0) {
            const len = (tx - run) * T;
            if (len >= 16) segs.push({ x: run * T, y: ty * T + (dir === 'N' ? 0 : 4), len, vertical: false });
            run = -1;
          }
        }
      }
      for (const dir of ['W', 'E']) for (let tx = 0; tx < 132; tx++) {
        let run = -1;
        for (let ty = 0; ty <= 88; ty++) {
          const ok = ty < 88 && land(tx, ty) && W(tx + (dir === 'W' ? -1 : 1), ty);
          if (ok && run < 0) run = ty;
          if (!ok && run >= 0) {
            const len = (ty - run) * T;
            if (len >= 16) segs.push({ x: tx * T + (dir === 'W' ? 0 : 4), y: run * T, len, vertical: true });
            run = -1;
          }
        }
      }
      const rail = s.props.find(p => p.kind === 'lhWaterRail');
      if (rail) rail.segments = segs;
      else PR(s, { kind: 'lhWaterRail', x: 0, y: 0, w: 132, h: 88, segments: segs });
    }
    {
      const FACE = ['lhFacade', 'lhStall', 'lheInnEast', 'lheBlindBox', 'lhePastry', 'lheSnackRow', 'lheDock'];
      const rects = s.props.filter(p => FACE.indexOf(p.kind) >= 0)
        .map(p => ({ x: p.x * T, y: p.y * T, w: (p.w || 1) * T, h: (p.h || 1) * T }));
      s.props.forEach(p => {
        if (p.kind === 'lhFine' || p.kind === 'lhGroundDetail' || p.kind === 'lhCrowd' ||
            p.kind === 'lhParade' || p.kind === 'lhBunting') p.avoid = rects.slice();
      });
    }

    /* ================================================================
       交互点：登塔 / 中层回廊 / 塔顶观景 / 摆渡 / 看舞 / 三家店 / 说明牌 / 打卡 / 外售
       ================================================================ */
    P(s, { id: 'lheHike', type: 'lheHike', tx: 99, ty: 41, label: '瞭望塔 · 塔门登塔旋梯' });
    P(s, { id: 'lheMid', type: 'lheMid', tx: 104, ty: 32, label: '中层 · 回廊' });
    P(s, { id: 'lhePeak', type: 'lhePeak', tx: 114, ty: 18, label: '塔顶 · 北望南洋湖 / 南望落华城' });
    P(s, { id: 'lheFerry', type: 'lheFerry', tx: 113, ty: 6, label: '云津港 · 第二泊位端点 · 画舫摆渡' });
    P(s, { id: 'lheFerry2', type: 'lheFerry', tx: 100, ty: 15, label: '湖南岸 · 回码头摆渡' });
    P(s, { id: 'lheDance', type: 'lheDance', tx: 104, ty: 82, label: '莲台乐舞场 · 敦煌飞天乐舞' });
    P(s, { id: 'lheEnterInn', type: 'lhEnter', key: 'innEast', tx: 103, ty: 56, label: '洛华客栈 · 湖景别院（可进入）' });
    P(s, { id: 'lheEnterBlind', type: 'lhEnter', key: 'blindbox', tx: 114, ty: 56, label: '落英造物 · 主题文创（可进入）' });
    P(s, { id: 'lheEnterPastry', type: 'lhEnter', key: 'pastry', tx: 125, ty: 56, label: '华酥斋 · 中式糕点（可进入）' });
    [
      ['lheLakeSign', 99, 15], ['lheHillSign', 99, 43], ['lheDockSign', 126, 12],
      ['lheInnSign', 106, 56], ['lheBlindSign', 117, 56], ['lhePastrySign', 128, 56],
      ['lheSunkenSign', 94, 86], ['lheSnackSign', 97, 66]
    ].forEach(q => P(s, { id: q[0], type: 'sign', tx: q[1], ty: q[2], label: (NEW_SIGNS[q[0]] || {}).t || '说明牌' }));
    [
      ['nanyang_lake', 100, 14], ['beihua_hill', 114, 20], ['luohua_dock', 126, 8],
      ['luoying_blindbox', 114, 57], ['sunken_plaza', 104, 86], ['inn_lakewing', 103, 57]
    ].forEach((q, i) => P(s, { id: 'lhePhoto' + i, type: 'photo', tx: q[1], ty: q[2], label: '📸 打卡 · ' + NEW_PHOTOS[q[0]], spot: q[0] }));
    ['湖鲜炸串', '桂花糖藕', '梨汤小铺', '蟹粉酥'].forEach((b, i) =>
      P(s, { id: 'lheBooth' + i, type: 'lhBooth', tx: 99 + i * 9, ty: 65, label: b, booth: b }));

    /* 新区人气：路径全落在街面 / 岸道 / 塔顶，不穿店排与水面 */
    NPC(s, '登塔的游客', '#7a6a9c', 99, 41, [[99, 41], [101, 41], [101, 43], [99, 43]]);
    NPC(s, '船家', '#4b8fb5', 113, 6, [[113, 6], [118, 6], [118, 7], [113, 7]]);
    NPC(s, '看舞蹈的人', '#d4678f', 98, 83, [[98, 83], [94, 83], [94, 86], [98, 86]]);
    NPC(s, '买盲盒的姑娘', '#8f63c8', 114, 56, [[114, 56], [117, 56], [117, 57], [114, 57]]);
    NPC(s, '提灯的游客乙', '#e888a8', 122, 55, [[122, 55], [126, 55], [126, 56], [122, 56]]);
    NPC(s, '扛相机的学生', '#8a5b3b', 114, 20, [[114, 20], [117, 20], [117, 21], [114, 21]]);
    NPC(s, '卖糕点的伙计', '#d99b1f', 125, 65, [[125, 65], [129, 65], [129, 66], [125, 66]]);
    NPC(s, '南岸写生的', '#4b5680', 60, 84, [[60, 84], [68, 84], [68, 86], [60, 86]]);
    NPC(s, '逛新街的姐妹', '#d4678f', 98, 55, [[98, 55], [104, 55], [104, 56], [98, 56]]);
    NPC(s, '码头卸货的', '#4fb8d8', 126, 12, [[126, 12], [129, 12], [129, 13], [126, 13]]);
    NPC(s, '万舶楼的商贾', '#d99b1f', 128, 4, [[128, 4], [130, 4], [130, 6], [128, 6]]);
    NPC(s, '回廊的茶客', '#8a5b3b', 104, 32, [[104, 32], [106, 32], [106, 33], [104, 33]]);
    NPC(s, '南岸提灯的', '#e888a8', 32, 84, [[32, 84], [38, 84], [38, 85], [32, 85]]);

    /* 3.22：所有内容注册完再统一重部署空气墙，按视觉实体收口 */
    deployWalls(s);
  }

  PC.LuohuaExpansion = {
      deployWalls: deployWalls,
    prop, handles, night, decorate, paint: PAINT, C,
    hike, midHill, peak, vista, ferry, dance, register, NEW_SIGNS, NEW_BOOTHS, NEW_KITS, NEW_GIGS, NEW_PHOTOS
  };
})();
