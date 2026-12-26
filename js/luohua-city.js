/* ==================================================================
   luohua-city.js —— 3.3/3.4 · 落华城（庙会街区 · 室外精绘）
   依据《无限极设计图》：色块平面稿，庙门是**竖着的红色窄条**，
   也就是侧过来的门：玩家从西侧马路向东横穿门洞进集市。

   3.7 起各家店内已开放，由 luohua-indoor.js 独立精绘；本文件仍只管室外。
   不强行全古风：M-Coffee / 迂广地铁商务 / 派出所 / 地铁站口 / 博参书舍
   按各自店型做现代精绘；城门、华城书房、洛华客栈、小吃摊、灯市才古风。
   参照曙光路 / 迂龙路的密度：每店专属立面、招牌灯箱、橱窗、台阶、
   外机杂物、地贴、店员与动态层。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;
  const $ = id => document.getElementById(id);

  /* ---------------- 调色 ---------------- */
  const RED = '#b62026', RED2 = '#8f1d22', RED3 = '#d4403c';
  const GOLD = '#ffd25a', GOLD2 = '#d9a026', GOLD3 = '#f5e2a8';
  const TILE = '#3c4a52', TILE2 = '#2b363d', TILE3 = '#586a72';
  const STONE = '#c9c2ae', STONE2 = '#a8a08c', STONE3 = '#e0d8c0';
  const WALL = '#efe4cb', WALL2 = '#d8c9ab';
  const WOOD = '#7a4b2c', WOOD2 = '#5b3620', WOOD3 = '#a5713f';
  const INK = '#241f2e', PAPER = '#f7efd8', PINK = '#ff9ec9';
  const GREEN = '#4c7a4a', GREEN2 = '#6fa05a', WATER = '#4fb8d8';
  const GLASS = '#9fd0d8', GLASS2 = '#6fa8b8', STEEL = '#8f98a5', STEEL2 = '#5d6673';
  /* 唐人街 × 江南水乡 —— 与秦磷古风球场同一套色系与精度 */
  const CT = {
    wood: '#8a3b2f', dark: '#5d2a22', roof: '#3f4f52', roofEdge: '#223033',
    gold: '#d9b45b', goldLite: '#f2dc9e', stone: '#9a978a', stoneDark: '#6f6c60',
    stoneLite: '#c6c1b0', moss: '#5d6f4a', lantern: '#c8443a', plum: '#d4678f',
    bamboo: '#3f6b4a', wall: '#eae3d3', wallShade: '#c9c1ac', brick: '#8c887b',
    neon: '#4fb8a8', metro: '#2c5686', metroDeep: '#173454'
  };
  let ctx0 = null, NIGHT = false;
  /* 每次 build 收集立面矩形，街具层自带快照，避免街具/人流叠到店面上 */
  let FACADE_RECTS = [], AVOID = [];
  function onFacade(px, py) {
    return AVOID.some(r => px > r.x - 8 && px < r.x + r.w + 8 && py > r.y - 10 && py < r.y + r.h + 6);
  }
  function R(x, y, w, h, c) { D.rect(ctx0, x, y, w, h, c); }
  function L(x1, y1, x2, y2, c, t) { D.line(ctx0, x1, y1, x2, y2, c, t || 1); }
  function C(x, y, r, c) { D.circle(ctx0, x, y, r, c); }
  function TXT(s, x, y, size, c, align, bold) { D.text(ctx0, s, x, y, size, c, align, bold); }
  function FR(x, y, w, h, c, t) { D.frame(ctx0, x, y, w, h, c, t || 1); }
  const SIN = a => Math.sin(a);
  const N = (x, y, seed) => U.noise2(x, y, seed || 7);

  /* 一点像素噪点，避免大色块发平（沿用老街区的做法） */
  function grit(x, y, w, h, col, amt, seed) {
    if (!D.dither) return;
    D.dither(ctx0, x, y, w, h, col, amt, seed === undefined ? x + y : seed);
  }

  /* ---------------- 古风构件 ---------------- */
  /* 横向飞檐（用于朝南的正立面） */
  function roof(x, y, w, h, col) {
    col = col || TILE;
    R(x, y, w, h, col); R(x, y + h - 2, w, 2, TILE2);
    for (let i = 3; i < w - 2; i += 5) L(x + i, y + 2, x + i, y + h - 2, 'rgba(0,0,0,.18)');
    R(x, y - 2, w, 2, TILE3);
    for (let k = 1; k <= 5; k++) {
      R(x - k * 3, y + h - k * 2 - 2, k * 3, 2, col);
      R(x + w, y + h - k * 2 - 2, k * 3, 2, col);
    }
    R(x - 15, y + h - 12, 4, 3, GOLD2); R(x + w + 11, y + h - 12, 4, 3, GOLD2);
    R(x + w / 2 - 12, y - 5, 24, 3, GOLD2); C(x + w / 2, y - 6, 3, GOLD);
  }
  /* 纵向飞檐：屋脊沿 y 走，侧看飞檐的样子（庙门侧向用） */
  function roofSide(x, y, w, h, col) {
    col = col || TILE2;
    R(x, y, w, h, col); R(x + w - 2, y, 2, h, TILE2);
    for (let j = 3; j < h - 2; j += 5) L(x + 2, y + j, x + w - 2, y + j, 'rgba(0,0,0,.20)');
    R(x - 2, y, 2, h, TILE3);
    /* 上下两端的翘角（沿 y 的阶梯） */
    for (let k = 1; k <= 5; k++) {
      R(x - 2, y - k * 3, w, 2, col); R(x - 2, y + h + (k - 1) * 3, w, 2, col);
    }
    R(x + w / 2 - 2, y - 16, 4, 3, GOLD2); R(x + w / 2 - 2, y + h + 13, 4, 3, GOLD2);
    R(x + w / 2 - 1, y, 2, h, GOLD2);
    for (let j = 12; j < h; j += 26) R(x + w / 2 - 3, y + j, 6, 3, GOLD);
  }
  /* 侧过来的门/门楼：窄屋脊沿 y 走，瓦当横向短排、两端翘角、金脊钉。
     两侧露出红墙，才看得出这是「侧面」而不是一整块黑瓦。 */
  function ridgeSide(cx, y, len, col) {
    col = col || TILE2;
    const rw = 16;
    R(cx - rw / 2, y, rw, len, col);
    R(cx - rw / 2, y, 2, len, TILE3);
    R(cx + rw / 2 - 2, y, 2, len, 'rgba(0,0,0,.35)');
    for (let j = 4; j < len - 4; j += 6) {
      L(cx - rw / 2 + 2, y + j, cx + rw / 2 - 2, y + j, 'rgba(0,0,0,.22)', 1);
      C(cx - rw / 2 + 3, y + j + 2, 1.4, GOLD2);
      C(cx + rw / 2 - 3, y + j + 2, 1.4, GOLD2);
    }
    R(cx - 1, y, 2, len, GOLD2);
    for (let k = 1; k <= 5; k++) {
      R(cx - rw / 2 - k * 2, y - k * 3, rw + k * 4, 2, col);
      R(cx - rw / 2 - k * 2, y + len + (k - 1) * 3, rw + k * 4, 2, col);
    }
    R(cx - 3, y - 16, 6, 3, GOLD2); C(cx, y - 18, 3, GOLD);
    R(cx - 3, y + len + 13, 6, 3, GOLD2); C(cx, y + len + 15, 3, GOLD);
    for (let j = 18; j < len - 10; j += 34) { R(cx - 5, y + j, 10, 3, GOLD); C(cx, y + j - 2, 1.5, GOLD3); }
  }
  function dougong(cx, y, w) {
    R(cx - w / 2, y, w, 3, RED2); R(cx - w / 2 - 4, y + 3, w + 8, 3, RED);
    R(cx - w / 2 - 2, y + 6, w + 4, 2, GOLD2);
    for (let i = -1; i <= 1; i++) R(cx + i * 9 - 2, y + 8, 4, 5, WOOD);
  }
  function pillar(x, y, h, col) {
    R(x - 4, y, 8, h, col || RED);
    R(x - 4, y, 2, h, 'rgba(255,255,255,.16)');
    R(x + 2, y, 2, h, 'rgba(0,0,0,.20)');
    R(x - 6, y + h - 4, 12, 4, STONE2); R(x - 6, y - 2, 12, 3, GOLD2);
  }
  function plaque(cx, y, w, h, text, size) {
    R(cx - w / 2 - 3, y - 3, w + 6, h + 6, WOOD2);
    R(cx - w / 2, y, w, h, RED2);
    FR(cx - w / 2 + 2, y + 2, w - 4, h - 4, GOLD2);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(d =>
      C(cx + d[0] * (w / 2 - 3), y + h / 2 + d[1] * (h / 2 - 3), 2, GOLD));
    TXT(text, cx, y + h / 2 - (size || 9) / 2, size || 9, GOLD3, 'center', true);
  }
  function lantern(cx, cy, r, phase, tint) {
    const x = cx + SIN(phase) * 1.6;
    C(x, cy, r + (NIGHT ? 11 : 5), NIGHT ? 'rgba(255,190,80,.14)' : 'rgba(255,190,80,.09)');
    C(x, cy, r + (NIGHT ? 7 : 3), NIGHT ? 'rgba(255,205,110,.20)' : 'rgba(255,190,80,.12)');
    if (NIGHT) { C(x, cy, r * .62, 'rgba(255,236,180,.28)'); C(x, cy - r * .25, 1.2, 'rgba(255,248,220,.72)'); }
    R(x - 1, cy - r - 5, 2, 5, GOLD2);
    C(x, cy, r, tint || RED);
    R(x - r + 1, cy - 2, r * 2 - 2, 4, 'rgba(255,220,140,.32)');
    L(x - r * .6, cy - r + 2, x - r * .6, cy + r - 2, 'rgba(0,0,0,.16)');
    L(x + r * .6, cy - r + 2, x + r * .6, cy + r - 2, 'rgba(0,0,0,.16)');
    R(x - r * .55, cy - r - 2, r * 1.1, 2, GOLD); R(x - r * .55, cy + r - 1, r * 1.1, 2, GOLD);
    R(x - 1, cy + r + 1, 2, 4, GOLD2); R(x - 2, cy + r + 5, 4, 2, RED3);
  }
  function lanternRow(x, y, n, gap, r, time, seed) {
    L(x, y - 8, x + (n - 1) * gap, y - 8, WOOD2);
    for (let i = 0; i < n; i++) {
      const px = x + i * gap;
      L(px, y - 8, px, y - 4, GOLD2);
      lantern(px, y + 2, r || 4, time * 1.3 + i * .7 + (seed || 0));
    }
  }
  function lanternCol(x, y, n, gap, r, time, seed) {
    L(x - 8, y, x - 8, y + (n - 1) * gap, WOOD2);
    for (let i = 0; i < n; i++) {
      const py = y + i * gap;
      L(x - 8, py, x - 4, py, GOLD2);
      lantern(x + 2, py, r || 4, time * 1.2 + i * .8 + (seed || 0));
    }
  }
  function banner(cx, y, w, h, text, time, col) {
    const s = SIN(time * 1.1 + cx * .1) * 1.2;
    R(cx - 1, y - 4, 2, 4, WOOD2);
    R(cx - w / 2 + s, y, w, h, col || RED);
    FR(cx - w / 2 + s + 1, y + 2, w - 2, h - 4, GOLD2);
    String(text).slice(0, 6).split('').forEach((c, i) =>
      TXT(c, cx + s, y + 6 + i * 12, 9, GOLD3, 'center', true));
    R(cx - w / 2 + s, y + h, w, 2, GOLD2); R(cx - 3 + s, y + h + 2, 6, 3, RED3);
  }
  function lampPost(x, y, time) {
    R(x - 2, y - 26, 4, 34, STONE2); R(x - 5, y + 6, 10, 3, STONE);
    R(x - 6, y - 30, 12, 3, GOLD2); lantern(x, y - 24, 5, time * 1.2 + x * .3, RED3);
  }
  function lion(x, y, flip) {
    const f = flip ? -1 : 1;
    R(x - 9, y + 8, 18, 4, STONE2); R(x - 7, y + 2, 14, 7, STONE);
    R(x - 6, y - 8, 12, 11, STONE3); R(x - 5, y - 11, 10, 4, STONE3);
    C(x + f * 2, y - 6, 2, INK); C(x - f * 2, y - 6, 2, INK);
    R(x - 2, y - 2, 4, 2, STONE2);
    for (let i = 0; i < 3; i++) C(x - 4 + i * 4, y - 11, 2, STONE);
    R(x - 5, y + 2, 3, 7, STONE2); R(x + 2, y + 2, 3, 7, STONE2);
  }
  function tree(x, y, kind, seed, time) {
    const s = SIN(time * .9 + seed) * .8;
    if (kind === 'bamboo') {
      for (let i = 0; i < 5; i++) {
        const bx = x - 12 + i * 6, h = 30 + (i % 3) * 8;
        R(bx, y - h, 3, h, i % 2 ? GREEN : GREEN2);
        for (let k = 1; k <= 3; k++) R(bx, y - h + k * 8, 3, 1, '#33583a');
        R(bx - 5 + s, y - h + 6, 6, 2, '#6fa05a'); R(bx + 3 - s, y - h + 14, 6, 2, GREEN);
      }
      return;
    }
    R(x - 2 + s * .3, y - 20, 4, 22, WOOD); R(x - 7, y + 1, 14, 2, 'rgba(0,0,0,.18)');
    const col = kind === 'plum' ? '#e888a8' : kind === 'ginkgo' ? '#e8c04a' : GREEN;
    const col2 = kind === 'plum' ? '#ffb6cc' : kind === 'ginkgo' ? '#f5dc86' : GREEN2;
    for (let i = 0; i < 7; i++) {
      const a = i * .9 + seed, rr = 9 + (i % 3) * 4;
      C(x + Math.cos(a) * 9 + s, y - 26 + Math.sin(a) * 8, rr, i % 2 ? col : col2);
    }
    C(x + s, y - 30, 11, col); C(x - 4 + s, y - 33, 5, col2);
    if (kind === 'plum') for (let i = 0; i < 6; i++) C(x - 8 + i * 3 + s, y - 30 + (i % 3) * 5, 1.5, '#fff0f4');
  }
  function railing(x, y, w, vertical) {
    if (!vertical) {
      R(x, y + 4, w, 2, STONE); R(x, y + 9, w, 2, STONE2);
      for (let i = 0; i < w; i += 12) { R(x + i, y, 4, 12, STONE3); R(x + i - 1, y - 2, 6, 2, GOLD2); }
    } else {
      R(x + 4, y, 2, w, STONE); R(x + 9, y, 2, w, STONE2);
      for (let i = 0; i < w; i += 12) { R(x, y + i, 12, 4, STONE3); R(x - 2, y + i - 1, 2, 6, GOLD2); }
    }
  }
  /* 现代招牌：铝框灯箱 + 字 + 两端螺钉 + 底部柔光 */
  function signbox(x, y, w, h, text, bg, fg, size, time, glow) {
    R(x - 2, y - 2, w + 4, h + 4, STEEL2); R(x, y, w, h, bg || '#2c5686');
    FR(x + 2, y + 2, w - 4, h - 4, 'rgba(255,255,255,.30)');
    C(x + 4, y + 4, 1.5, STEEL); C(x + w - 4, y + h - 4, 1.5, STEEL);
    if (glow) {
      const a = .10 + SIN((time || 0) * 1.7 + x * .1) * .05;
      R(x, y + h, w, 6, 'rgba(255,240,200,' + a.toFixed(2) + ')');
    }
    TXT(text, x + w / 2, y + h / 2 - (size || 9) / 2, size || 9, fg || PAPER, 'center', true);
  }
  /* 玻璃橱窗：分格、反光斜线、里面隐约的货架 */
  function glassPane(x, y, w, h, inside, time) {
    R(x, y, w, h, inside || '#3c4c58');
    R(x + 1, y + 1, w - 2, h - 2, GLASS);
    R(x + 2, y + 2, w - 4, h - 4, 'rgba(180,225,235,.30)');
    for (let i = 0; i < 4; i++) L(x + 6 + i * (w / 5), y + 2, x + 2 + i * (w / 5), y + h - 2, 'rgba(255,255,255,.22)');
    L(x + w / 2, y, x + w / 2, y + h, STEEL2); L(x, y + h / 2, x + w, y + h / 2, STEEL2);
    R(x, y, w, 2, STEEL); R(x, y + h - 2, w, 2, STEEL);
    R(x, y, 2, h, STEEL); R(x + w - 2, y, 2, h, STEEL);
    const sw = (SIN((time || 0) * .8 + x * .1) + 1) / 2;
    L(x + 4 + sw * (w - 8), y + 3, x + sw * (w - 8), y + h - 3, 'rgba(255,255,255,.14)');
  }
  /* 现代遮阳篷：条纹布 + 波浪边 + 支架 */
  function awning(x, y, w, h, c1, c2) {
    R(x - 2, y - 3, w + 4, 4, STEEL2);
    for (let i = 0; i < w; i += 12) {
      R(x + i, y, 12, h, (i / 12) % 2 ? c2 : c1);
      R(x + i, y + h, 12, 4, (i / 12) % 2 ? c2 : c1);
      R(x + i + 2, y + h + 4, 8, 2, (i / 12) % 2 ? c2 : c1);
    }
    R(x - 2, y, 3, h + 4, STEEL); R(x + w - 1, y, 3, h + 4, STEEL);
  }
  /* 空调外机 / 电表箱 / 垃圾桶：老街区那种杂物密度 */
  function clutter(x, y, time) {
    R(x, y, 14, 10, '#a9b0b8'); FR(x + 1, y + 1, 12, 8, STEEL2);
    C(x + 7, y + 5, 3, '#6c7480');
    for (let i = 0; i < 4; i++) L(x + 3, y + 2 + i * 2, x + 11, y + 2 + i * 2, 'rgba(255,255,255,.22)');
    R(x + 2, y + 10, 3, 3, STEEL2); R(x + 9, y + 10, 3, 3, STEEL2);
    R(x + 18, y + 2, 8, 8, '#5d6673'); R(x + 19, y + 3, 6, 3, '#8f98a5');
  }
  /* 店员小人（现代/古风衣色） */
  function clerk(x, y, col, time, hat) {
    const b = SIN(time * 1.6 + x * .2) * .8;
    R(x - 4, y + 14 + b, 9, 2, 'rgba(0,0,0,.20)');
    R(x - 4, y + 3 + b, 8, 12, col);
    C(x, y - 1 + b, 3.6, '#e8c9a8');
    R(x - 4, y - 5 + b, 8, 3, hat || INK);
    R(x - 6, y + 5 + b, 2, 7, col); R(x + 4, y + 5 + b, 2, 7, col);
    C(x - 1.4, y - 1 + b, .8, INK); C(x + 1.4, y - 1 + b, .8, INK);
    R(x + 4, y + 8 + b, 4, 4, PAPER);
  }

  /* ==================================================================
     唐人街 × 江南水乡精绘构件
     精度对标秦磷古风球场：错缝青砖、朱红木架、瓦当、斗拱、金边木匾、
     书法铭牌、石灯、梅枝、霓虹中英招牌。每一样都不是一个色块。
     ================================================================== */
  /* 黛瓦飞檐：瓦当圆点 + 翘角 + 金脊钉 + 檐下斗拱 + 檐口阴影 */
  function ctEave(x, y, w, h, time) {
    h = h || 10;
    R(x - 2, y + h - 3, w + 4, 3, CT.roofEdge);
    R(x, y, w, h - 2, CT.roof);
    for (let j = 3; j < w - 2; j += 5) L(x + j, y + 2, x + j, y + h - 3, 'rgba(0,0,0,.20)', 1);
    R(x, y, w, 2, '#5b6a6d');
    for (let j = 3; j < w - 2; j += 6) C(x + j, y + h - 1, 1.4, CT.roofEdge);
    for (let k = 1; k <= 4; k++) {
      R(x - k * 3, y + h - k * 2 - 3, k * 3, 2, CT.roof);
      R(x + w, y + h - k * 2 - 3, k * 3, 2, CT.roof);
    }
    R(x - 13, y + h - 11, 4, 3, CT.gold); R(x + w + 9, y + h - 11, 4, 3, CT.gold);
    R(x + w / 2 - 1, y - 2, 2, 3, CT.gold); C(x + w / 2, y - 4, 2, CT.goldLite);
    for (let j = 10; j < w - 8; j += 24) {
      R(x + j - 4, y + h, 8, 3, CT.wood);
      R(x + j - 6, y + h + 3, 12, 2, CT.gold);
      C(x + j, y + h + 4, 1.4, CT.dark);
    }
    R(x, y + h - 1, w, 1, 'rgba(0,0,0,.30)');
  }
  /* 江南马头墙：阶梯山墙 + 黛瓦压顶 + 白墙粉线 */
  function ctGable(x, y, w, h) {
    const steps = 3, sw = w / steps;
    for (let i = 0; i < steps; i++) {
      const sh = h - i * (h / (steps + 1));
      R(x + i * sw, y + h - sh, sw, sh, CT.wall);
      R(x + i * sw, y + h - sh, sw, 3, CT.roofEdge);
      R(x + i * sw, y + h - sh - 2, sw + 2, 2, CT.roof);
      R(x + i * sw + 2, y + h - sh + 4, sw - 4, 1, 'rgba(120,110,90,.18)');
      C(x + i * sw + sw / 2, y + h - sh - 3, 1.5, CT.gold);
    }
    R(x, y + h - 3, w, 3, CT.wallShade);
  }
  /* 金边中英双语匾：木框 / 金边 / 铜钉 / 阴影 / 柔光 */
  function ctPlaque(cx, y, w, h, cn, en, time) {
    R(cx - w / 2 - 2, y + 2, w + 4, h, 'rgba(20,14,12,.45)');
    R(cx - w / 2 - 2, y - 2, w + 4, h + 4, CT.dark);
    R(cx - w / 2, y, w, h, CT.wood);
    FR(cx - w / 2 + 2, y + 2, w - 4, h - 4, CT.gold, 1);
    for (const d of [[-1,-1],[1,-1],[-1,1],[1,1]])
      C(cx + d[0] * (w / 2 - 4), y + h / 2 + d[1] * (h / 2 - 4), 1.6, CT.goldLite);
    TXT(cn, cx, y + 3, Math.min(12, h - 10), CT.goldLite, 'center', true);
    /* 英文字号按匾宽自适应，长店名不再被裁掉首字母 */
    if (en) TXT(en, cx, y + h - 7, Math.max(3.2, Math.min(5.5, (w - 12) / Math.max(1, String(en).length))),
      'rgba(242,220,158,.72)', 'center');
    if (time !== undefined) {
      const a = .05 + Math.sin(time * 1.6 + cx * .1) * .03;
      R(cx - w / 2, y + h + 2, w, 4, 'rgba(255,220,150,' + a.toFixed(2) + ')');
    }
  }
  /* 唐人街霓虹竖招：铁架 / 灯管边 / 中文字 / 底部英文 */
  function ctNeon(x, y, w, h, cn, en, time, col) {
    col = col || '#e2564d';
    const pulse = .72 + Math.sin(time * 2.2 + x * .13) * .22;
    R(x + w / 2 - 1, y - 5, 3, 6, STEEL2);
    R(x, y, w, h, '#1d2028');
    FR(x + 1, y + 1, w - 2, h - 2, 'rgba(255,255,255,' + (pulse * .35).toFixed(2) + ')', 1);
    const lit = (c, a) => 'rgba(' + c + ',' + (a * pulse).toFixed(2) + ')';
    FR(x + 2, y + 2, w - 4, h - 4, lit('226,86,77', .55), 1);
    R(x + 3, y + 3, w - 6, 1, lit('255,180,160', .8));
    String(cn).slice(0, 5).split('').forEach((c, i, arr) => {
      const cy = y + 5 + i * ((h - 12) / Math.max(1, arr.length));
      TXT(c, x + w / 2, cy, Math.min(9, (h - 10) / arr.length + 2), CT.goldLite, 'center', true);
      C(x + w / 2, cy + 7, 1, lit('255,200,120', .6));
    });
    if (en) TXT(en, x + w / 2, y + h - 7, 4.5, '#7fe0c8', 'center');
    R(x + 1, y + h, w - 2, 2, col);
    C(x + 3, y + 2, 1, STEEL); C(x + w - 3, y + h - 2, 1, STEEL);
  }
  /* 木格玻璃窗：窗棂 / 铜环 / 反光 / 窗台石 / 檐影 */
  function ctWindow(x, y, w, h, time) {
    R(x - 2, y - 2, w + 4, h + 4, CT.dark);
    R(x, y, w, h, '#c9a97e');
    R(x + 2, y + 2, w - 4, h - 4, '#a8c6c4');
    R(x + 3, y + 3, w - 6, h - 6, 'rgba(180,215,220,.35)');
    for (let i = 1; i < 3; i++) L(x + i * w / 3, y + 2, x + i * w / 3, y + h - 2, CT.wood, 1);
    for (let j = 1; j < 3; j++) L(x + 2, y + j * h / 3, x + w - 2, y + j * h / 3, CT.wood, 1);
    L(x + 3, y + 3, x + w - 4, y + h - 4, 'rgba(255,255,255,.22)', 1);
    C(x + w / 2, y + h - 4, 1.8, CT.gold);
    R(x - 3, y + h + 2, w + 6, 3, CT.stoneLite);
    R(x - 3, y + h + 5, w + 6, 2, CT.stoneDark);
  }
  /* 石望柱护栏：望柱 / 上下横杆 / 金顶 / 雕花 / 落水警示牌
     江南水乡驳岸石栏，浅石色压在青碧水面上要看得清。 */
  function ctRail(x, y, len, vertical, time) {
    const post = 12;
    if (!vertical) {
      R(x, y + 2, len, 3, CT.stoneLite);
      R(x, y + 4, len, 1, 'rgba(255,255,255,.55)');
      R(x, y + 9, len, 3, CT.stone);
      for (let i = 0; i <= len; i += post) {
        R(x + i - 2, y - 3, 4, 16, CT.stone);
        R(x + i - 3, y - 5, 6, 3, CT.stoneLite);
        C(x + i, y - 6, 1.8, CT.gold);
        R(x + i - 1, y + 1, 2, 5, 'rgba(255,255,255,.45)');
        R(x + i - 2, y + 12, 4, 1, 'rgba(0,0,0,.20)');
      }
      R(x, y + 13, len, 1, 'rgba(0,0,0,.22)');
    } else {
      R(x + 2, y, 3, len, CT.stoneLite);
      R(x + 4, y, 1, len, 'rgba(255,255,255,.55)');
      R(x + 9, y, 3, len, CT.stone);
      for (let i = 0; i <= len; i += post) {
        R(x - 3, y + i - 2, 16, 4, CT.stone);
        R(x - 5, y + i - 3, 3, 6, CT.stoneLite);
        C(x - 6, y + i, 1.8, CT.gold);
        R(x + 1, y + i - 1, 5, 2, 'rgba(255,255,255,.45)');
        R(x + 12, y + i - 2, 1, 4, 'rgba(0,0,0,.20)');
      }
      R(x + 13, y, 1, len, 'rgba(0,0,0,.22)');
    }
  }
  /* 石灯与梅枝：古风球场同款收边 */
  function ctStoneLamp(x, y) {
    R(x - 3, y + 3, 6, 2, CT.stone);
    R(x - 1, y - 3, 2, 6, CT.stone);
    R(x - 3, y - 6, 6, 3, CT.stoneDark);
    R(x - 2, y - 5, 4, 1, '#e8c98a');
    C(x, y - 6, 3, 'rgba(255,210,120,.10)');
  }
  function ctPlum(x, y, time) {
    L(x, y, x + 14, y - 12, CT.dark, 1);
    L(x + 8, y - 7, x + 16, y - 14, CT.dark, 1);
    for (let k = 0; k < 6; k++)
      C(x + 2 + k * 2.4, y - 2 - k * 1.8, 1.5, k % 2 ? CT.plum : '#f4b3c8');
  }

  /* ================= 侧向庙门（重点） =================
     设计图里庙门是一条竖着的红色窄条：玩家从西侧马路向东横穿门洞。
     这里画的是**侧过来的门**：屋脊沿 y 走、瓦当竖排、翘角在上下两端、
     匾额朝西带侧面厚度、门洞是东西向隧道、灯笼沿 y 竖挂、石狮朝西。 */
  function sideGate(x, y, w, h, time, o) {
    o = o || {};
    const cy = y + h / 2;                 // 门洞中心
    const holeH = o.holeH || 76;          // 通道在 y 方向的宽度
    const hy = cy - holeH / 2;
    const wallCol = '#a83a34';

    /* ① 门墙：沿 y 方向的两段红砖墙（砖缝横向，纵向错缝） */
    [[y, hy - y], [hy + holeH, y + h - hy - holeH]].forEach(seg => {
      const sy = seg[0], sh = seg[1];
      if (sh <= 0) return;
      R(x, sy, w, sh, wallCol);
      for (let j = 0; j < sh; j += 7) {
        L(x, sy + j, x + w, sy + j, 'rgba(70,18,18,.30)');
        for (let i = 0; i < w; i += 14)
          L(x + i + (j % 14 ? 7 : 0), sy + j, x + i + (j % 14 ? 7 : 0), sy + j + 7, 'rgba(70,18,18,.20)');
      }
      R(x - 2, sy, 2, sh, '#7e2a26'); R(x + w, sy, 2, sh, '#c2584c');
      /* 墙垛：沿 y 一排 */
      for (let j = 4; j < sh; j += 14) R(x - 3, sy + j, 5, 8, '#b4433a');
    });
    /* ② 额枋彩画（沿 y 重复） */
    R(x - 2, y + 8, w + 4, 4, RED2);
    R(x - 2, hy + holeH + 4, w + 4, 4, RED2);
    for (let j = 14; j < h - 8; j += 24) {
      if (j > hy - y - 6 && j < hy + holeH - y + 6) continue;
      R(x + 3, y + j, w - 6, 5, GOLD3);
      R(x + 8, y + j + 1, 5, 3, '#4b8fb5'); R(x + w - 13, y + j + 1, 5, 3, '#4c7a4a');
    }
    /* ③ 纵向飞檐：屋脊沿 y，翘角在上下两端（侧看的关键） */
    ridgeSide(x + w / 2, y - 12, h + 24, TILE2);
    /* 檐口厚度：红墙两侧各压一条瓦边，侧看有进深 */
    R(x - 6, y - 14, 4, h + 28, TILE2); R(x + w + 2, y - 14, 4, h + 28, TILE);
    for (let j = 4; j < h + 24; j += 10) { C(x - 4, y - 10 + j, 1.5, GOLD2); C(x + w + 4, y - 10 + j, 1.5, GOLD2); }
    /* 门楣彩画：沿 y 的三段枋心 */
    for (let j = 10; j < h - 8; j += 22) {
      if (j > hy - y - 8 && j < hy + holeH - y + 8) continue;
      R(x + 4, y + j, w - 8, 6, '#d9b84a');
      R(x + 8, y + j + 1, 5, 4, '#4b8fb5'); R(x + w - 13, y + j + 1, 5, 4, '#4c7a4a');
      L(x + 5, y + j + 3, x + w - 5, y + j + 3, 'rgba(90,60,30,.30)');
    }
    /* ④ 门楼侧面：一个带进深的斜顶小楼，贴着门洞上方 */
    const lx = x + w, ly = hy - 30, lw = 30, lh = holeH + 60;
    R(lx, ly, lw, lh, WALL);
    /* 斜向进深线：从西北往东南，表示看到的是侧面 */
    for (let k = 0; k < 8; k++) L(lx + k * 4, ly, lx + k * 4 + 16, ly + lh, 'rgba(120,100,80,.16)');
    /* 侧面斗拱与檐口厚度 */
    for (let j = 8; j < lh - 6; j += 22) {
      R(lx + lw - 8, ly + j, 8, 3, RED2); R(lx + lw - 11, ly + j + 3, 11, 2, GOLD2);
    }
    L(lx, ly + 2, lx + lw, ly + 2, GOLD2);
    L(lx, ly + lh - 3, lx + lw, ly + lh - 3, 'rgba(90,70,50,.30)');
    R(lx + lw - 4, ly, 4, lh, WALL2);
    ridgeSide(lx + lw / 2, ly - 8, lh + 16, '#4a5860');
    R(lx - 4, ly - 10, 4, lh + 20, '#5a6a72'); R(lx + lw, ly - 10, 4, lh + 20, '#4a5860');
    for (let j = 6; j < lh + 16; j += 12) C(lx + lw + 2, ly - 8 + j, 1.4, GOLD2);
    /* 侧面木格窗（竖排） */
    for (let j = 14; j < lh - 10; j += 24) {
      if (j > 30 && j < 30 + holeH) continue;
      R(lx + 7, ly + j, 16, 14, WOOD2); R(lx + 9, ly + j + 2, 12, 10, '#cfe0d8');
      L(lx + 15, ly + j + 2, lx + 15, ly + j + 12, WOOD);
      L(lx + 9, ly + j + 7, lx + 21, ly + j + 7, WOOD);
    }
    /* ⑤ 门洞：东西向隧道（上拱、内壁、石板路延伸、远处街景） */
    R(x - 4, hy, w + 8, holeH, '#3a2b2c');
    R(x + 2, hy + 8, w - 2, holeH - 16, '#5b3b2e');
    /* 拱形上缘（沿 x 看的半圆） */
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      R(x - 4 + i * (w + 8) / 10, hy - 4 + Math.sin(t * Math.PI) * 3, (w + 8) / 10 + 1, 5, wallCol);
    }
    /* 内壁：横向砖线（透视感） */
    for (let j = 10; j < holeH - 10; j += 9)
      L(x + 2, hy + j, x + w, hy + j, 'rgba(255,210,140,' + (.06 + j / holeH * .12).toFixed(2) + ')');
    /* 东西向横穿的石板通道：横向铺板、两侧内壁收暗、尽头透出街灯 */
    const roadY = cy - 11, roadH = 22;
    R(x - 6, roadY, w + 18, roadH, '#b8b09a');
    for (let i = 0; i < 9; i++) {
      const rx = x - 6 + i * (w + 18) / 9;
      L(rx, roadY, rx, roadY + roadH, 'rgba(90,84,68,.28)');
      R(rx + 1, roadY + 2, (w + 18) / 9 - 2, 3, i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(90,84,68,.08)');
    }
    L(x - 6, roadY - 1, x + w + 12, roadY - 1, 'rgba(255,220,140,.35)');
    L(x - 6, roadY + roadH, x + w + 12, roadY + roadH, 'rgba(60,40,30,.35)');
    /* 内壁透视斜线（沿 x 收向洞里） */
    for (let i = 0; i < 4; i++) {
      L(x + 2, hy + 10 + i * 7, x + w + 6, cy - 11 - i * 3, 'rgba(255,210,140,.10)');
      L(x + 2, hy + holeH - 10 - i * 7, x + w + 6, cy + 11 + i * 3, 'rgba(255,210,140,.10)');
    }
    /* 洞里透出城内：灯笼与摊棚剪影 */
    C(x + w - 2, cy - 14, 26, 'rgba(255,190,90,.17)');
    /* 门槛石与门钉、门环（侧看门扇半开的样子） */
    R(x + 2, hy + holeH - 5, w - 2, 4, STONE3);
    R(x + w - 10, hy + 8, 3, holeH - 16, WOOD2);
    for (let j = 14; j < holeH - 10; j += 13) C(x + w - 8, hy + j, 2, GOLD);
    C(x + w - 8, cy, 4, GOLD2); C(x + w - 8, cy, 2, '#5b3b2e');
    for (let j = 0; j < 5; j++) R(x + 4, hy + 12 + j * (holeH - 24) / 5, 6, 1, 'rgba(255,210,140,.30)');
    for (let k = 0; k < 4; k++) {
      const gy = hy + 12 + k * (holeH - 24) / 3;
      R(x + w - 12, gy, 10, 14, 'rgba(28,22,32,.55)');
      C(x + w - 7, gy - 3, 2, 'rgba(255,210,120,.9)');
    }
    lantern(x + w - 6, hy + 16, 4, time * 1.1, RED3);
    lantern(x + w - 6, hy + holeH - 16, 4, time * 1.1 + 2, RED3);
    /* 门框石边 + 金钉 */
    R(x - 6, hy - 6, 6, holeH + 12, STONE2);
    R(x - 6, hy - 8, 6, 3, STONE3); R(x - 6, hy + holeH + 4, 6, 3, STONE3);
    for (let j = 8; j < holeH; j += 18) C(x - 3, hy + j, 1.6, GOLD);
    /* 门洞透景：把城内灯火与摊棚画得更亮，一眼看出「穿过去就是集市」 */
    for (let k = 0; k < 5; k++) {
      const gy = hy + 10 + k * (holeH - 20) / 5;
      C(x + w - 5, gy, 9, 'rgba(255,200,110,.10)');
      R(x + w - 10, gy + 3, 8, 6, 'rgba(40,30,38,.50)');
      C(x + w - 6, gy + 2, 1.8, 'rgba(255,220,140,.95)');
    }
    /* ⑥ 匾额朝西：竖排窄匾 + 侧面厚度 */
    const bx = x - 22, by = cy - 30;
    R(bx + 42, by + 3, 5, 60, WOOD2);              // 侧面厚度
    R(bx, by, 44, 60, RED2);
    FR(bx + 2, by + 2, 40, 56, GOLD2);
    ['落', '华', '城'].forEach((c, i) => TXT(c, bx + 22, by + 7 + i * 18, 14, GOLD3, 'center', true));
    C(bx + 5, by + 5, 2, GOLD); C(bx + 39, by + 55, 2, GOLD);
    /* ⑦ 朱柱：分列门洞上下两侧（侧看时柱子仍是竖的） */
    pillar(x + 4, hy - 26, 22, RED);
    pillar(x + 4, hy + holeH + 4, 22, RED);
    dougong(x + 4, hy - 32, 20); dougong(x + 4, hy + holeH, 20);
    /* ⑧ 灯笼沿 y 竖挂、金铃、石狮朝西 */
    lanternCol(x - 12, y + 18, Math.max(3, Math.floor((h - 36) / 40)), 40, 4, time, 2);
    for (let j = 12; j < h; j += 30) C(x - 10, y + j + SIN(time * 2 + j) * 1.2, 2, GOLD);
    lion(x - 16, hy - 12, false); lion(x - 16, hy + holeH + 12, true);
    /* ⑨ 门前石阶 / 分流牌 / 地面影子 */
    R(x - 10, hy - 10, 8, holeH + 20, STONE2);
    R(x - 14, hy - 10, 4, holeH + 20, STONE);
    for (let j = 0; j < holeH + 20; j += 12) L(x - 14, hy - 10 + j, x - 10, hy - 10 + j, 'rgba(90,84,68,.22)');
    signbox(x - 52, y + 16, 44, 14, '请分流进入', '#2c5686', PAPER, 7, time, false);
    signbox(x - 52, y + h - 34, 44, 14, '请分流进入', '#2c5686', PAPER, 7, time, false);
    R(x + w, y, 6, h, 'rgba(0,0,0,.10)');
  }

  /* ================= 分店型立面 =================
     每家店按自身性质画，不统一套古风：现代店用灯箱 / 玻璃 / 外机，
     古风店用瓦檐 / 匾额 / 幌子；都有台阶、招牌、橱窗、店员与地贴。 */

  /* ==================================================================
     小吃街逐店专属精绘（3.3 收口段）
     唐人街 × 江南水乡的共性骨架在 facade() 的 stall 分支里；
     这里只画「这一家才有」的东西：窗口陈列、制作动作、檐下挂件、
     窗台器物、门口地贴与各自的动态层。11 家一家一套，不共用小圆点。
     ================================================================== */
  const STALL_ART = (() => {
    const GOLD = CT.gold, GL = CT.goldLite, INK2 = INK;
    /* 通用小件：布幌（每家布色 / 字不同） */
    function clothBanner(g, ch, cx, top, cloth) {
      const bw = 16, bh = 30;
      L(cx, top - 6, cx, top, CT.wood);
      R(cx - bw / 2, top, bw, bh, cloth);
      FR(cx - bw / 2 + 1, top + 1, bw - 2, bh - 2, 'rgba(255,255,255,.28)', 1);
      R(cx - bw / 2, top, bw, 2, '#3a2a20');
      R(cx - bw / 2 + 2, top + bh, bw - 4, 2, cloth);
      R(cx - bw / 2 + 5, top + bh + 2, bw - 10, 2, cloth);
      TXT(ch, cx, top + 9, 10, '#fff4dc', 'center', true);
      for (let k = 0; k < 3; k++) R(cx - 5 + k * 5, top + 22, 2, 2, 'rgba(255,240,210,.35)');
    }
    /* 通用小件：门口编号地贴（唐人街门牌） */
    function doorPlate(g, no) {
      const px = g.x + g.bw - 24, py = g.y + g.bh - 26;
      R(px, py, 17, 11, '#f0e6cc'); FR(px, py, 17, 11, CT.dark, 1);
      TXT(no, px + 8.5, py + 2, 6.5, CT.dark, 'center', true);
    }
    /* 通用小件：白气（收敛，逐家自己调密度与位置） */
    function steam(x, y, w, time, n, alpha, seed) {
      for (let k = 0; k < n; k++) {
        const ph = (time * .55 + k * .37 + (seed || 0)) % 1;
        const px = x + 4 + k * (w - 8) / Math.max(1, n - 1);
        R(px + SIN(ph * 6 + k) * 2, y - ph * 13, 3, 3,
          'rgba(255,250,235,' + ((1 - ph) * (alpha || .30)).toFixed(2) + ')');
        if (ph > .4) R(px + SIN(ph * 6 + k) * 2 + 1, y - ph * 13 - 3, 2, 2,
          'rgba(255,250,235,' + ((1 - ph) * (alpha || .30) * .5).toFixed(2) + ')');
      }
    }
    /* 通用小件：排队的人（小比例，不抢戏） */
    function queue(g, time, n, cols) {
      for (let i = 0; i < n; i++) {
        const px = g.x + 12 + i * 13, py = g.y + g.bh - 13;
        R(px - 2, py + 8, 5, 1, 'rgba(0,0,0,.18)');
        R(px - 2, py + 1, 4, 7, (cols || ['#4b5680', '#7a6a9c', '#4b8fb5'])[i % 3]);
        C(px, py - 2, 2.4, '#e8c9a8'); R(px - 3, py - 4, 6, 1, INK2);
        R(px - 2, py + 1, 1, 5, '#3a4055'); R(px + 1, py + 1, 1, 5, '#3a4055');
        if (i === 0) R(px + 2, py + 2, 1, 5, CT.gold);
      }
    }
    const art = {};

    /* 01 华湖鱼获：竹棚风干鱼 + 冰台银鱼 + 秤钩 */
    art['华湖鱼获'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      /* 檐下横竿：五条风干鱼，轻摆 */
      L(x + 12, y + 35, x + bw - 12, y + 35, WOOD3);
      for (let i = 0; i < 5; i++) {
        const fx = x + 18 + i * ((bw - 36) / 4), sway = SIN(time * 1.1 + i) * 1.2;
        L(fx + sway, y + 35, fx + sway, y + 40, '#c9b487');
        R(fx - 4 + sway, y + 40, 9, 5, '#9fb2a8');
        R(fx - 5 + sway, y + 41, 2, 3, '#7e968d');
        C(fx + 1 + sway, y + 42, .9, INK2);
        R(fx + 4 + sway, y + 40, 1, 5, 'rgba(255,255,255,.32)');
        for (let k = 0; k < 3; k++) L(fx - 3 + sway, y + 41 + k, fx + 4 + sway, y + 41 + k, 'rgba(60,70,66,.22)');
      }
      clothBanner(g, '鲜', x + 20, y + 12, g.cloth);
      /* 窗口：碎冰台 + 三条银鱼 */
      R(wx + 2, gy0 + 5, ww - 4, 9, '#7fa9bb');
      for (let i = 0; i < 26; i++) {
        const n = N(wx + i * 3, gy0, 91);
        R(wx + 3 + (i * 7) % (ww - 6), gy0 + 6 + n * 6, 2, 1, n > .5 ? 'rgba(255,255,255,.62)' : 'rgba(40,80,100,.28)');
      }
      for (let i = 0; i < 3; i++) {
        const fx = wx + 7 + i * ((ww - 16) / 3), fy = gy0 + 3 + (i % 2) * 3;
        C(fx + 4, fy + 4, 3.4, '#b9cdd2');
        R(fx - 2, fy + 4, 3, 1, '#8fa9b0');
        C(fx + 6, fy + 3, .8, INK2);
        R(fx + 1, fy + 2, 6, 1, 'rgba(255,255,255,.55)');
        L(fx, fy + 5, fx + 8, fy + 5, 'rgba(60,80,90,.30)');
      }
      /* 窗台：竹匾、秤钩秤砣 */
      R(wx + 3, y + 59, 18, 3, '#c2a874');
      for (let k = 0; k < 4; k++) L(wx + 4 + k * 4, y + 59, wx + 6 + k * 4, y + 62, 'rgba(90,70,40,.30)');
      L(wx + ww - 9, y + 56, wx + ww - 9, y + 61, GOLD);
      C(wx + ww - 9, y + 62, 2.4, '#6b6a5e');
      doorPlate(g, '01'); queue(g, time, 2, ['#3f6f96', '#4b8fb5']);
      /* 动态：冰面反光 + 水滴 */
      R(wx + 6 + SIN(time * 1.6) * 5, gy0 + 7, 8, 1, 'rgba(255,255,255,.30)');
    };

    /* 02 华城文创：明信片架 + 印章台 + 三桥小画 */
    art['华城文创'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '記', x + bw - 22, y + 12, g.cloth);
      /* 木格窗里改成三桥小画（专属） */
      R(x + 12, y + 40, 16, 14, PAPER); FR(x + 12, y + 40, 16, 14, WOOD2, 1);
      L(x + 13, y + 50, x + 27, y + 50, '#4f8b95');
      for (let k = 0; k < 3; k++) {
        const bx = x + 14 + k * 5;
        R(bx, y + 48, 4, 1, CT.stone);
        C(bx + 2, y + 47, 1.4, CT.stoneLite);
      }
      R(x + 14, y + 42, 4, 3, CT.wood);
      /* 窗口：三排斜插明信片，每张有小图 */
      R(wx + 2, gy0 + 9, ww - 4, 4, WOOD3);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
        const px = wx + 5 + i * ((ww - 12) / 4) + r * 2, py = gy0 - 1 + r * 6;
        R(px, py, 11, 8, r ? '#f2e7cc' : '#e9ddc0');
        FR(px, py, 11, 8, 'rgba(90,70,50,.45)', 1);
        R(px + 1, py + 1, 9, 3, ['#8fb8c8', '#d4678f', '#d9b45b', '#4c7a4a'][(i + r) % 4]);
        R(px + 2, py + 5, 6, 1, 'rgba(90,70,50,.40)');
        L(px, py + 8, px + 11, py + 8, 'rgba(255,255,255,.45)');
      }
      /* 窗台：印章台、红印泥、两枚木章 */
      R(wx + 3, y + 59, 9, 3, CT.gold);
      C(wx + 4, y + 58, 2.2, '#b5342c');
      for (let k = 0; k < 2; k++) {
        R(wx + 14 + k * 8, y + 55, 4, 6, WOOD2);
        R(wx + 13 + k * 8, y + 54, 6, 2, CT.gold);
      }
      /* 邮戳圆牌 */
      C(x + bw - 17, y + 45, 6, 'rgba(240,230,205,.85)');
      C(x + bw - 17, y + 45, 4.5, 'rgba(0,0,0,0)');
      FR(x + bw - 21, y + 41, 8, 8, '#b5503c', 1);
      TXT('郵', x + bw - 17, y + 42, 5, '#b5503c', 'center', true);
      doorPlate(g, '02'); queue(g, time, 2, ['#b5503c', '#7a6a9c']);
      /* 动态：印泥微光 */
      C(wx + 4, y + 58, 1 + (SIN(time * 2) + 1) * .4, 'rgba(255,140,120,.45)');
    };

    /* 03 落华汤铺：双砂锅 + 金铃 + 长凳 + 白气 */
    art['落华汤铺'] = (g, time) => {
      const { x, y, bw, bh, wx, ww, gy0 } = g;
      clothBanner(g, '湯', x + 20, y + 12, g.cloth);
      /* 檐下金铃（会晃） */
      const sw = SIN(time * 1.4) * 1.6;
      L(x + bw - 18, y + 12, x + bw - 18 + sw, y + 20, GOLD);
      C(x + bw - 18 + sw, y + 21, 3, GOLD); C(x + bw - 18 + sw, y + 23, 1.4, '#a8792c');
      /* 窗口：两口砂锅 */
      for (let i = 0; i < 2; i++) {
        const px = wx + 8 + i * ((ww - 18) / 2), py = gy0 + 1;
        C(px + 7, py + 7, 8, '#8a5b3c'); C(px + 7, py + 7, 6.4, '#a5764e');
        R(px + 1, py + 6, 13, 2, '#6f482f');
        R(px + 4, py, 7, 2, '#c6a26e'); C(px + 7.5, py - 1, 1.4, GOLD);
        R(px - 2, py + 6, 3, 2, '#6f482f'); R(px + 14, py + 6, 3, 2, '#6f482f');
        C(px + 7, py + 7, 3, (g.soup || '#d9a05a'));
      }
      steam(wx + 8, y + 42, ww - 16, time, 4, .30, .2);
      /* 窗台：两只粗瓷碗 + 长柄勺 */
      for (let i = 0; i < 2; i++) {
        const px = wx + 6 + i * 22;
        R(px, y + 57, 12, 4, PAPER); C(px + 6, y + 57, 5, '#fff6e4');
        R(px + 1, y + 59, 10, 1, 'rgba(90,110,130,.40)');
      }
      L(wx + ww - 20, y + 56, wx + ww - 6, y + 60, WOOD3);
      C(wx + ww - 21, y + 55.5, 2.4, '#a5764e');
      /* 门口长凳（底排才有空间） */
      if (bh > 90) {
        R(x + 10, y + bh - 22, 32, 4, WOOD3);
        R(x + 12, y + bh - 18, 3, 6, WOOD2); R(x + 37, y + bh - 18, 3, 6, WOOD2);
        R(x + 10, y + bh - 22, 32, 1, 'rgba(255,255,255,.28)');
      }
      doorPlate(g, '03'); queue(g, time, 2, ['#d99b1f', '#8a6b4a']);
    };

    /* 04 糖画摊：青石板糖线 + 铜勺走线 + 转盘 + 围看的孩子 */
    art['糖画摊'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '画', x + 20, y + 12, g.cloth);
      /* 窗口：青石板 + 熬糖小铜锅 */
      R(wx + 3, gy0 + 2, ww - 6, 12, '#5b6660');
      R(wx + 3, gy0 + 2, ww - 6, 1, 'rgba(255,255,255,.26)');
      for (let k = 0; k < 10; k++) R(wx + 5 + (k * 11) % (ww - 10), gy0 + 4 + (k * 7) % 8, 2, 1, 'rgba(255,255,255,.10)');
      C(wx + 11, gy0 + 8, 5, '#b9873f'); C(wx + 11, gy0 + 8, 3.6, '#d9a05a');
      /* 铜勺在石板上走，糖线随时间画出来 */
      const ph = (time * .22) % 1, span = Math.min(ww - 30, 40);
      const px = wx + 20 + ph * span, py = gy0 + 8 + SIN(ph * 9) * 3;
      for (let k = 0; k <= Math.floor(ph * 26); k++) {
        const q = k / 26, qx = wx + 20 + q * span, qy = gy0 + 8 + SIN(q * 9) * 3;
        R(qx, qy, 2, 2, '#e8b757');
        if (k % 5 === 0) R(qx, qy - 1, 1, 1, '#fff0c0');
      }
      L(px + 2, py - 4, px + 8, py - 9, '#c9a26a');
      C(px + 1.6, py, 2, '#d9a05a');
      C(px + 1.6, py, .8, '#fff0c0');
      /* 转盘（扇形分格 + 指针） */
      const tx = wx + ww - 13, ty = gy0 + 7;
      for (let k = 0; k < 6; k++) {
        const a1 = k * Math.PI / 3 + time * .12;
        L(tx, ty, tx + Math.cos(a1) * 6, ty + Math.sin(a1) * 5, 'rgba(255,235,190,.55)');
      }
      C(tx, ty, 1.6, '#b5342c');
      /* 窗台：竹签筒、糖块 */
      R(wx + 4, y + 55, 7, 7, WOOD3);
      for (let k = 0; k < 4; k++) L(wx + 5 + k * 1.6, y + 55, wx + 4 + k * 1.6, y + 50, '#d8c9a8');
      R(wx + 16, y + 58, 6, 3, '#d9a05a');
      doorPlate(g, '04');
      /* 围看的孩子：三个小头，比店员矮 */
      for (let i = 0; i < 3; i++) {
        const qx = x + 14 + i * 12, qy = y + g.bh - 16;
        R(qx - 2, qy + 5, 4, 5, ['#d4678f', '#4b8fb5', '#d9b45b'][i]);
        C(qx, qy + 2, 2.6, '#e8c9a8'); R(qx - 3, qy, 6, 1, INK2);
      }
    };

    /* 05 面人摊：彩面盘 + 竹签架面人 + 捏面的手 */
    art['面人摊'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '捏', x + bw - 22, y + 12, g.cloth);
      /* 窗口：彩面盘（6 色小团） */
      R(wx + 3, gy0 + 8, ww - 6, 6, '#8a6b4a');
      const dough = ['#e2564d', '#d99b1f', '#4caf7d', '#4b8fb5', '#7a6a9c', '#f2dc9e'];
      for (let i = 0; i < 6; i++) {
        const px = wx + 7 + i * ((ww - 14) / 6);
        C(px + 2, gy0 + 7, 2.8, dough[i]);
        C(px + 1.4, gy0 + 6.2, .9, 'rgba(255,255,255,.45)');
      }
      /* 竹签架上五个面人（官帽 / 裙 / 披风） */
      for (let i = 0; i < 5; i++) {
        const px = wx + 8 + i * ((ww - 18) / 5), py = gy0 - 2;
        R(px + 3, py + 5, 1, 9, '#d8c9a8');
        C(px + 3.5, py + 3, 2.6, '#f0dcbc');
        R(px + 1, py + 5, 6, 6, dough[(i + 2) % 6]);
        R(px + 2, py + 1, 4, 2, i % 2 ? INK2 : '#b5342c');
        C(px + 2.6, py + 2.8, .6, INK2); C(px + 4.4, py + 2.8, .6, INK2);
        R(px + 1, py + 11, 6, 1, 'rgba(255,255,255,.30)');
      }
      /* 捏面的手随时间开合 */
      const pinch = (SIN(time * 2.2) + 1) / 2;
      L(wx + ww - 16, gy0 + 6, wx + ww - 11 - pinch * 2, gy0 + 2, '#e8c9a8');
      L(wx + ww - 4, gy0 + 6, wx + ww - 9 + pinch * 2, gy0 + 2, '#e8c9a8');
      C(wx + ww - 10, gy0 + 1.6, 1.6, '#e2564d');
      /* 窗台：竹签筒、小铜盘 */
      R(wx + 4, y + 55, 6, 7, WOOD3);
      for (let k = 0; k < 5; k++) L(wx + 5 + k, y + 55, wx + 4 + k * .8, y + 49, '#e6d6b4');
      C(wx + ww - 8, y + 59, 4, '#b9873f');
      doorPlate(g, '05'); queue(g, time, 1, ['#4b8fb5']);
    };

    /* 06 荷灯摊：水盆纸荷灯 + 挂串 + 飘落花瓣 */
    art['荷灯摊'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '願', x + 20, y + 12, g.cloth);
      /* 檐下挂两串荷灯 */
      for (let i = 0; i < 3; i++) {
        const px = x + bw - 26 + i * 9, sw = SIN(time * 1.2 + i) * 1.4;
        L(px, y + 12, px, y + 26, '#d8c9a8');
        C(px + sw, y + 28, 3, '#e9a6be'); C(px + sw, y + 28, 1.4, '#ffd98a');
      }
      /* 窗口：一盆浅水，五盏纸荷灯 */
      R(wx + 3, gy0 + 5, ww - 6, 9, '#3f6f72');
      for (let k = 0; k < 5; k++)
        R(wx + 5 + SIN(time * 1.8 + k) * 3, gy0 + 6 + k * 1.6, ww - 12, 1, 'rgba(160,215,205,.20)');
      for (let i = 0; i < 5; i++) {
        const px = wx + 9 + i * ((ww - 20) / 5), py = gy0 + 5 + (i % 2) * 2;
        for (let k = 0; k < 5; k++) {
          const a1 = k * Math.PI * 2 / 5;
          C(px + Math.cos(a1) * 3.4, py + Math.sin(a1) * 2.6, 2, i % 2 ? '#f2b6cd' : '#f7d9e4');
        }
        C(px, py, 1.8, Math.floor(time * 1.5 + i) % 2 ? '#ffdc8c' : '#e8a95c');
        R(px - 3, py + 3, 6, 1, 'rgba(198,224,214,.35)');
      }
      /* 窗台：竹篮、纸叠 */
      R(wx + 3, y + 56, 12, 6, '#c2a874');
      for (let k = 0; k < 3; k++) L(wx + 4 + k * 4, y + 56, wx + 6 + k * 4, y + 62, 'rgba(90,70,40,.28)');
      R(wx + 18, y + 58, 8, 3, PAPER);
      doorPlate(g, '06'); queue(g, time, 2, ['#c05b86', '#7a6a9c']);
      /* 飘落花瓣 */
      for (let k = 0; k < 4; k++) {
        const ph = (time * .3 + k * .25) % 1;
        R(x + 18 + k * 21 + SIN(ph * 5 + k) * 6, y + 24 + ph * (g.bh - 40), 2, 1, 'rgba(244,170,200,.55)');
      }
    };

    /* 08 陶氏华门小笼：三层蒸笼塔 + 擀面案 + 白帽 */
    art['陶氏华门小笼'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '籠', x + 20, y + 12, g.cloth);
      /* 老字号小铜牌 */
      R(x + bw - 32, y + 36, 22, 10, '#6b5836'); FR(x + bw - 31, y + 37, 20, 8, GOLD, 1);
      TXT('老字號', x + bw - 21, y + 38, 5, GL, 'center', true);
      /* 窗口：三层竹蒸笼塔居中 */
      const tx = wx + 8, tw = Math.min(ww - 16, 34);
      for (let tier = 0; tier < 3; tier++) {
        const ty = gy0 + 11 - tier * 5;
        R(tx, ty, tw, 5, '#c2a26c');
        R(tx, ty, tw, 1, '#e6cf9e');
        for (let k = 0; k < tw; k += 4) L(tx + k, ty + 1, tx + k, ty + 5, 'rgba(110,80,40,.30)');
        R(tx - 2, ty, 2, 5, '#8a6b4a'); R(tx + tw, ty, 2, 5, '#8a6b4a');
      }
      /* 顶层掀盖，露出四个小笼与褶子 */
      const topY = gy0 + 1;
      R(tx + tw + 2, topY - 3, 9, 3, '#c2a26c');
      for (let i = 0; i < 4; i++) {
        const px = tx + 4 + i * ((tw - 8) / 4);
        C(px + 2, topY + 2, 3.1, '#f4ead2');
        C(px + 2, topY + 1, 1.2, '#e6d4b0');
        for (let k = 0; k < 4; k++) L(px + 2, topY + 1, px + 2 + Math.cos(k * 1.6) * 2.6, topY + 2 + Math.sin(k * 1.6) * 2, 'rgba(160,130,90,.36)');
      }
      steam(tx + 4, y + 38, tw - 6, time, 5, .34, .5);
      /* 窗台：擀面案、擀面杖、面团 */
      R(wx + 3, y + 58, 20, 4, '#d8c9a8');
      R(wx + 5, y + 56, 13, 2, '#e8ddc2');
      L(wx + 5, y + 55.5, wx + 17, y + 55.5, WOOD3);
      C(wx + 24, y + 58, 2.4, '#f4ead2');
      /* 白帽店员（盖在通用店员头上） */
      const hx = g.cx - 12;
      R(hx - 3, y + g.bh - 40, 8, 3, PAPER); C(hx + 1, y + g.bh - 41, 3.4, PAPER);
      doorPlate(g, '08'); queue(g, time, 3, ['#d99b1f', '#4b5680', '#7a6a9c']);
    };

    /* 09 落华城特色糖葫芦：草靶 + 糖壳高光 + 踮脚小孩 */
    art['落华城特色糖葫芦'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '糖', x + 18, y + 12, g.cloth);
      /* 窗口：草靶 */
      R(wx + ww / 2 - 8, gy0 + 2, 16, 12, '#b09a68');
      for (let k = 0; k < 10; k++) L(wx + ww / 2 - 8, gy0 + 3 + k, wx + ww / 2 + 8, gy0 + 2 + k, 'rgba(90,70,40,.26)');
      R(wx + ww / 2 - 9, gy0 + 1, 18, 2, '#c9b487');
      /* 六串糖葫芦，插得高低错落 */
      for (let i = 0; i < 6; i++) {
        const px = wx + 8 + i * ((ww - 18) / 6), py = gy0 - 1 + (i % 3) * 1.4;
        L(px + 2, py + 12, px + 2 + (i - 2.5) * 1.4, py - 2, '#d8c9a8');
        for (let k = 0; k < 4; k++) {
          const bx = px + 2 + (i - 2.5) * k * .34, by = py + 9 - k * 2.8;
          C(bx, by, 2.7, '#c8443a'); C(bx, by, 2.1, '#d9564a');
          C(bx - .8, by - 1, .8, 'rgba(255,235,200,.85)');
          R(bx - 2, by, 4, .8, 'rgba(255,220,180,.45)');
          if ((i + k) % 3 === 0) C(bx + 1.2, by + 1, .6, 'rgba(255,240,200,.9)');
        }
      }
      /* 糖壳照见灯笼：移动高光 */
      R(wx + 10 + SIN(time * 1.7) * (ww - 24), gy0 + 2, 6, 1, 'rgba(255,240,195,.45)');
      /* 窗台：熬糖铜锅与铜勺 */
      C(wx + 7, y + 58, 4.4, '#b9873f'); C(wx + 7, y + 57.6, 3, '#d9a05a');
      L(wx + 12, y + 58, wx + 20, y + 54, '#c9a26a'); C(wx + 12, y + 58, 1.8, '#d9a05a');
      doorPlate(g, '09');
      /* 踮脚小孩 */
      const qx = x + 16, qy = y + g.bh - 15;
      R(qx - 2, qy + 4, 4, 6, '#4b8fb5'); C(qx, qy + 1, 2.6, '#e8c9a8');
      R(qx - 3, qy - 1, 6, 1, INK2);
      L(qx - 2, qy + 6, qx - 3, qy + 10, '#4b5680');
      L(qx + 2, qy + 6, qx + 3, qy + 10, '#4b5680');
    };

    /* 10 落华城汤圆：铜锅浮沉 + 青花碗 + 团圆木牌 */
    art['落华城汤圆'] = (g, time) => {
      const { x, y, bw, wx, ww, gy0 } = g;
      clothBanner(g, '圆', x + 20, y + 12, g.cloth);
      /* 匾旁「团圆」小木牌 */
      const sx = x + bw - 22, sy = y + 20;
      L(sx, y + 12, sx, sy, '#d8c9a8');
      R(sx - 6, sy, 12, 18, '#c2a26c'); FR(sx - 5, sy + 1, 10, 16, CT.dark, 1);
      TXT('团', sx, sy + 2, 6, CT.dark, 'center', true);
      TXT('圆', sx, sy + 9, 6, CT.dark, 'center', true);
      /* 窗口：铜锅 + 浮沉的汤圆 */
      const pw = Math.min(ww - 10, 40), px0 = wx + (ww - pw) / 2;
      R(px0, gy0 + 4, pw, 9, '#b9873f');
      R(px0 + 1, gy0 + 5, pw - 2, 7, '#d9bb84');
      R(px0 - 2, gy0 + 4, 2, 9, GOLD); R(px0 + pw, gy0 + 4, 2, 9, GOLD);
      for (let i = 0; i < 6; i++) {
        const bx = px0 + 4 + i * ((pw - 8) / 6), by = gy0 + 7 + SIN(time * 1.6 + i * 1.3) * 1.6;
        C(bx, by, 2.6, '#f7efd8'); C(bx - .7, by - .8, .8, 'rgba(255,255,255,.85)');
        L(bx - 2.6, by + 1, bx + 2.6, by + 1, 'rgba(160,130,80,.28)');
      }
      steam(px0 + 4, y + 40, pw - 8, time, 4, .30, .8);
      /* 窗台：两只青花碗 + 勺 */
      for (let i = 0; i < 2; i++) {
        const bx = wx + 5 + i * 18;
        R(bx, y + 57, 12, 5, PAPER); R(bx + 1, y + 58, 10, 2, '#4b7fa8');
        C(bx + 6, y + 57, 4.6, '#f7efd8');
        C(bx + 6, y + 57, 1.8, '#f7efd8');
        for (let k = 0; k < 3; k++) C(bx + 2 + k * 4, y + 60, .7, '#4b7fa8');
      }
      L(wx + ww - 16, y + 57, wx + ww - 6, y + 60, WOOD3);
      doorPlate(g, '10'); queue(g, time, 2, ['#4fb8d8', '#4b5680']);
    };

    /* 11 落花米酿：陶坛堆 + 红布封口 + 落花 */
    art['落花米酿'] = (g, time) => {
      const { x, y, bw, bh, wx, ww, gy0 } = g;
      clothBanner(g, '釀', x + 20, y + 12, g.cloth);
      /* 窗口：三只陶坛，红布封口 + 纸标签 */
      for (let i = 0; i < 3; i++) {
        const px = wx + 7 + i * ((ww - 16) / 3), py = gy0 + 1 + (i === 1 ? -2 : 0);
        C(px + 5, py + 9, 6.4, '#8a6b4a');
        C(px + 5, py + 9, 5.2, '#a07c56');
        R(px + 1, py + 4, 8, 4, '#8a6b4a');
        C(px + 5, py + 3, 4, '#b5342c');
        R(px + 2, py + 1, 6, 2, '#d4403c');
        R(px + 2, py + 8, 6, 4, PAPER);
        TXT('落花', px + 5, py + 8.4, 4, '#7a4b2c', 'center');
        R(px + 1, py + 12, 8, 1, 'rgba(60,45,30,.35)');
      }
      /* 窗台：竹提勺、小酒盏 */
      L(wx + 5, y + 58, wx + 14, y + 55, '#c2a874'); C(wx + 5, y + 58, 2.2, '#b9873f');
      for (let i = 0; i < 2; i++) {
        const px = wx + ww - 20 + i * 9;
        R(px, y + 57, 7, 3, '#e8ddc2'); C(px + 3.5, y + 57, 2.6, '#f2dc9e');
      }
      /* 酒旗影（地贴） */
      if (bh > 90) {
        R(x + 16, y + bh - 22, 3, 14, WOOD3);
        R(x + 19, y + bh - 22, 12, 9, g.cloth);
        TXT('酒', x + 25, y + bh - 20, 6, '#fff4dc', 'center', true);
      }
      doorPlate(g, '11'); queue(g, time, 2, ['#5b4fb3', '#7a6a9c']);
      /* 落花：从檐下飘到窗口 */
      for (let k = 0; k < 5; k++) {
        const ph = (time * .26 + k * .21) % 1;
        const fx = x + 20 + k * (bw - 40) / 4 + SIN(ph * 5 + k) * 5;
        R(fx, y + 14 + ph * (bh - 30), 2, 1, 'rgba(212,103,143,.60)');
        if (ph > .55) R(fx + 1, y + 15 + ph * (bh - 30), 1, 1, 'rgba(255,190,215,.45)');
      }
    };

    return art;
  })();

  /* 高店面（底排 7 格）下半墙：木裙板 / 青砖分格 / 小海报 / 竹帘，
     避免窗口到价目牌之间一大片空白白墙。 */
  function stallLowerWall(g, time) {
    const { x, y, bw, bh } = g;
    const y0 = y + 64, y1 = y + bh - 32, lh = y1 - y0;
    if (lh < 6) return;
    R(x + 4, y0, bw - 8, lh, WALL2);
    /* 木裙板：竖向板缝 + 上下压条 */
    R(x + 4, y0, bw - 8, 2, WOOD3);
    R(x + 4, y1 - 2, bw - 8, 2, WOOD2);
    for (let j = x + 10; j < x + bw - 8; j += 11) L(j, y0 + 2, j, y1 - 2, 'rgba(120,90,60,.22)', 1);
    /* 青砖分格错缝 */
    for (let k = 0; k < lh; k += 7) {
      L(x + 4, y0 + 3 + k, x + bw - 4, y0 + 3 + k, 'rgba(120,110,90,.16)', 1);
      const off = (Math.floor(k / 7) % 2) * 8;
      for (let j = x + 8 + off; j < x + bw - 6; j += 16)
        L(j, y0 + 3 + k, j, Math.min(y1 - 2, y0 + 10 + k), 'rgba(120,110,90,.14)', 1);
    }
    /* 一张当季小海报 + 竹帘卷 */
    R(x + 12, y0 + 3, 17, Math.max(7, lh - 6), PAPER);
    FR(x + 13, y0 + 4, 15, Math.max(5, lh - 8), CT.wood, 1);
    R(x + 15, y0 + 6, 11, 3, CT.lantern);
    TXT('落华', x + 20.5, y0 + 10, 4.5, CT.dark, 'center', true);
    for (let k = 0; k < 3; k++) L(x + 15, y0 + 16 + k * 2, x + 26 - k * 3, y0 + 16 + k * 2, 'rgba(90,70,50,.32)', 1);
    /* 竹帘（右侧） */
    const cx2 = x + bw - 30;
    R(cx2, y0 + 2, 22, 3, WOOD2);
    for (let j = 0; j < 22; j += 3) L(cx2 + j, y0 + 5, cx2 + j, y0 + Math.min(lh - 3, 11), 'rgba(160,130,80,.42)', 1);
    R(cx2, y0 + Math.min(lh - 3, 11), 22, 2, WOOD3);
  }

  function stallSignature(p, time, g) {
    g.cloth = p.cloth || '#b62026';
    g.booth = p.booth || '';
    if (g.bh > 90) stallLowerWall(g, time);
    const fn = STALL_ART[g.booth];
    if (fn) fn(g, time);
  }



  /* ==================================================================
     迂龙大排档 · 落华城分号 —— 与迂龙路本店同一套规格的中华老字号
     金色琉璃重檐 / 金边黑底金字匾 / 两根盘龙红柱 / 格扇大门 /
     石狮 / 大红灯笼 / 侧墙雕花窗 / 今日爆款立牌 / 红毯台阶。
     不是小吃街的骑楼小摊，是一家有排面的饭店。
     ================================================================== */
  function dangDragonPillar(x, y, h, flip, time) {
    const w = 13, G = '#ffcf3f', G2 = '#d9a026';
    R(x + 2, y + 3, w, h, 'rgba(20,4,4,.40)');
    R(x, y, w, h, '#e0554a');
    for (let j = 0; j < h; j += 2) R(x, y + j, w, 2, 'rgba(124,17,22,' + (j / h * .72).toFixed(2) + ')');
    R(x + 1, y, 2, h, '#ff8a72'); R(x + w - 3, y, 2, h, '#5c0d12');
    R(x - 2, y + h - 6, w + 4, 6, STONE); R(x - 2, y + h - 6, w + 4, 2, STONE3);
    R(x - 2, y, w + 4, 5, '#b08a2e'); R(x - 2, y, w + 4, 2, G2);
    /* 金龙绕柱四圈：龙身 / 鳞 / 龙首 / 龙须 / 龙爪 */
    const segs = 52;
    for (let i = 0; i < segs; i++) {
      const k = i / segs, yy = y + 6 + k * (h - 14);
      const xx = x + w / 2 + SIN(k * Math.PI * 4 + (flip ? 1.2 : 0)) * (w * .36);
      const c = i % 5 === 0 ? G2 : (i % 2 ? G : '#d29a22');
      R(xx - 1.5, yy, 3, 2, c);
      if (i % 4 === 0) R(xx + (i % 8 ? 2 : -4), yy + 1, 2, 1, '#a8761a');
    }
    const hx = x + w / 2 + (flip ? -3 : 3), hy = y + 9;
    R(hx - 3, hy - 3, 7, 5, G); R(hx - 3, hy - 3, 7, 1, G2);
    R(hx - 4, hy - 6, 2, 3, '#d29a22'); R(hx + 3, hy - 6, 2, 3, '#d29a22');
    C(hx - 1, hy - 1, .9, '#3a1a05'); C(hx + 2, hy - 1, .9, '#3a1a05');
    R(hx - 4, hy + 2, 9, 1, '#e8b64a');
    L(hx - 4, hy + 1, hx - 8, hy - 1, G2, 1); L(hx + 5, hy + 1, hx + 9, hy + 3, G2, 1);
    for (let q = 0; q < 3; q++) {
      const yy = y + 22 + q * (h - 38) / 2;
      R(x - 3 + (q % 2 ? w + 1 : 0), yy, 4, 1, G);
      R(x - 3 + (q % 2 ? w + 1 : 0), yy + 2, 3, 1, '#d29a22');
    }
  }
  function dangRoof(x, y, w, h) {                  /* 金色琉璃重檐 */
    const G = '#ffcf3f', G2 = '#d9a026';
    for (let layer = 0; layer < 2; layer++) {
      const ry = y + layer * h / 2, rh = h / 2;
      R(x - 6, ry, w + 12, rh, '#8a5a12');
      R(x - 6, ry, w + 12, rh - 3, '#e8b93f');
      R(x - 6, ry, w + 12, 2, G);
      for (let i = 0; i < w + 12; i += 6) {
        R(x - 6 + i, ry + 3, 4, rh - 5, '#d8a52f');
        R(x - 6 + i + 1, ry + 3, 1, rh - 5, '#ffe6a0');
        C(x - 6 + i + 2, ry + rh - 4, 1.4, '#a8761a');
      }
      R(x - 6, ry + rh - 3, w + 12, 3, '#6d4210');
      R(x - 8, ry - 2, w + 16, 3, '#8a5a12'); R(x - 8, ry - 2, w + 16, 1, G2);
      R(x - 10, ry - 5, 4, 5, G); R(x + w + 6, ry - 5, 4, 5, G);
      if (layer === 0) { R(x + w / 2 - 2, ry - 8, 4, 6, G); C(x + w / 2, ry - 9, 2.4, G2); }
    }
    for (let i = 0; i < w; i += 12) {           /* 檐下斗拱彩画 */
      R(x + i, y + h - 4, 8, 4, '#1f6b5e');
      R(x + i + 2, y + h - 3, 4, 2, '#2b4f8f');
      C(x + i + 4, y + h - 2, 1.2, G);
    }
  }
  function dangLantern(x, y, time, word) {         /* 大红灯笼：宴 / 福 */
    const r = 6;
    C(x, y, r * 2.4, 'rgba(255,190,80,.09)');
    R(x - 1, y - r - 6, 2, 6, '#8a6a20');
    C(x, y, r + 2, '#a11a1e'); C(x, y, r, '#d8322e');
    C(x - r * .3, y - r * .2, r * .45, 'rgba(255,190,140,.35)');
    R(x - r - 1, y - 2, r * 2 + 2, 1, '#ffcf3f');
    R(x - r - 1, y + 1, r * 2 + 2, 1, '#ffcf3f');
    R(x - 1, y - r - 1, 2, r * 2 + 2, 'rgba(255,207,63,.55)');
    TXT(word || '宴', x, y - 4, 7, '#d9a026', 'center', true);
    R(x - 1, y + r, 2, 5, '#ffcf3f');
    for (let i = 0; i < 3; i++)
      L(x - 2 + i * 2, y + r + 4, x - 2 + i * 2 + SIN(time * 3 + i) * 1.5, y + r + 9, '#e8a83a', 1);
  }
  function facadeDang(ctx, p, time) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const G = '#ffcf3f', G2 = '#d9a026', G3 = '#f5e2a8';
    /* 朱红墙 */
    R(x, y, w, h, '#c02a24');
    for (let j = 0; j < h - 30; j += 2)
      R(x + 2, y + 30 + j, w - 4, 2, 'rgba(124,17,22,' + (j / (h - 30) * .76).toFixed(2) + ')');
    FR(x, y, w, h, '#5d1013', 2);
    /* 金色琉璃重檐 */
    dangRoof(x, y, w, 34);
    /* 金边黑底金字匾 */
    const bw = Math.min(w - 40, 132), bx = x + (w - bw) / 2;
    R(bx - 3, y + 36, bw + 6, 25, '#3a220c');
    FR(bx - 3, y + 36, bw + 6, 25, G, 2);
    R(bx, y + 39, bw, 19, '#171008');
    TXT('迂 龙 大 排 档', bx + bw / 2, y + 40, 11, G3, 'center', true);
    TXT('YULONG GRAND RESTAURANT', bx + bw / 2, y + 52, 5, '#c9a650', 'center');
    /* 两根盘龙红柱 */
    dangDragonPillar(x + 5, y + 62, h - 72, false, time);
    dangDragonPillar(x + w - 18, y + 62, h - 72, true, time);
    /* 格扇大门 */
    const dw = Math.min(w - 62, 76), dx = x + (w - dw) / 2;
    R(dx - 3, y + 62, dw + 6, h - 66, '#4a100f');
    R(dx, y + 64, dw, h - 70, '#a85a22');
    for (let q = 0; q < 4; q++) {
      const gx = dx + 2 + q * (dw - 4) / 4, gw = (dw - 4) / 4;
      R(gx, y + 64, gw - 2, h - 72, '#7a2418');
      R(gx + 1, y + 66, gw - 4, h - 76, '#3a160e');
      for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
        const cx = gx + 3 + i * (gw - 9), cy = y + 68 + j * 10;
        L(cx, cy, cx + (gw - 9) / 2, cy + 4, '#d8a94a', 1);
        L(cx + (gw - 9) / 2, cy + 4, cx + gw - 9, cy, '#d8a94a', 1);
      }
      C(gx + gw - 4, y + 90, 2, G);
    }
    R(dx + dw / 2 - 1, y + 64, 2, h - 70, G);
    R(dx + 3, y + 61, dw - 6, 3, G);
    /* 门环与铜钉：格扇门不是一块色板 */
    [dx + dw / 2 - 9, dx + dw / 2 + 9].forEach(mx => {
      C(mx, y + 96, 3, '#c9a026'); C(mx, y + 96, 1.6, '#3a220c');
      C(mx, y + 101, 2, 'rgba(217,180,91,.75)');
    });
    for (let k = 0; k < 6; k++) C(dx + 6 + k * (dw - 12) / 5, y + 68, 1.1, G2);
    R(dx - 1, y + 112, dw + 2, 5, '#8f1d22');
    for (let k = 0; k < 8; k++) R(dx + k * dw / 8, y + 112, dw / 16, 5, 'rgba(255,220,150,.16)');
    /* 门内暖光 */
    R(dx + 2, y + h - 10, dw - 4, 6, 'rgba(255,190,80,.30)');
    /* 四盏大红灯笼 */
    [[x + 44, y + 70, '宴'], [x + w - 44, y + 70, '福'],
     [x + 64, y + 72, '福'], [x + w - 64, y + 72, '宴']].forEach((q, i) =>
      dangLantern(q[0], q[1], time + i * .6, q[2]));
    /* 石狮 */
    lion(x + 28, y + h - 8, false); lion(x + w - 28, y + h - 8, true);
    /* 台阶 + 红毯 */
    R(dx - 10, y + h - 8, dw + 20, 8, STONE);
    for (let k = 0; k < 7; k++) L(dx - 8 + k * (dw + 16) / 7, y + h - 8, dx - 8 + k * (dw + 16) / 7, y + h, 'rgba(90,84,68,.24)', 1);
    R(dx - 6, y + h - 7, dw + 12, 2, '#8b1720');
    R(dx - 3, y + h - 5, dw + 6, 1, '#c23a34');
    /* 侧墙雕花窗与金字 */
    [x + 36, x + w - 54].forEach(px => {
      R(px, y + 66, 18, 24, '#5d1414'); FR(px, y + 66, 18, 24, G2, 1);
      for (let i = 0; i < 4; i++) L(px + 2, y + 68 + i * 5, px + 16, y + 68 + i * 5, '#a8761a', 1);
      L(px + 9, y + 67, px + 9, y + 89, '#a8761a', 1);
    });
    TXT('客栈里边请', x + 45, y + 92, 6, G2, 'center', true);
    TXT('客万里迎春', x + w - 45, y + 92, 6, G2, 'center', true);
    /* 金字竖幌：挂在盘龙红柱内侧，不遮柱身 */
    [x + 20, x + w - 30].forEach((px, i) => {
      R(px, y + 40, 10, 52, '#8f1d22'); FR(px + 1, y + 41, 8, 50, G, 1);
      '落华分号'.split('').forEach((c, k) => TXT(c, px + 5, y + 44 + k * 12, 7, G3, 'center', true));
    });
    /* 今日爆款立牌 */
    const pw = 96, px0 = x + w / 2 - pw / 2;
    R(px0, y + h - 30, pw, 24, '#f4e7c0'); FR(px0, y + h - 30, pw, 24, G2, 2);
    TXT('今日爆款 · 迂龙三黄鸡', x + w / 2, y + h - 28, 7, '#b62026', 'center', true);
    TXT('¥32 / 份', x + w / 2, y + h - 19, 8, '#8a5a12', 'center', true);
    /* 后厨白气 */
    for (let i = 0; i < 6; i++) {
      const sy = y + 60 - ((time * 12 + i * 9) % 28);
      C(x + w / 2 - 18 + i * 7, sy, 1.6 + (i % 2), 'rgba(255,245,220,.22)');
    }
  }


  function facade(ctx, p, time) {
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    const s = p.style || 'modern';
    const name = p.name || '';
    /* 影子与台基 */
    R(x + 4, y + h - 6, w - 4, 8, 'rgba(0,0,0,.16)');
    R(x, y + h - 12, w, 12, STONE2);
    R(x, y + h - 12, w, 2, STONE3);
    for (let i = 0; i < w; i += 16) L(x + i, y + h - 10, x + i, y + h, 'rgba(90,84,68,.20)');

    /* 迂龙大排档 · 落华城分号：中华老字号大饭店，与迂龙路本店同规格 */
    if (s === 'dapaidang') { facadeDang(ctx, p, time); return; }

    /* ---------- 迂广地铁商务总部（重做） ----------
       沿用迂龙路 yl2MetroHq 的整套材质：深蓝玻璃幕墙 / 渐变 / 金 LOGO /
       楼层金线 / 大堂玻璃门 / S1·S2 方向牌 / 招聘广告 / 保安亭。
       按左侧窄地块排成竖塔，不复刻大集式小格子玻璃房。 */
    if (s === 'office') {
      const bw = w - 8, bh = h - 20;
      /* 幕墙主体 */
      R(x + 4, y + 4, bw, bh, '#22303f');
      for (let j = 6; j < bh - 6; j += 2)
        R(x + 6, y + 6 + j, bw - 4, 2, j % 8 < 4 ? '#2b5175' : '#31506e');
      const cols = Math.max(3, Math.floor((bw - 12) / 26)), rows = Math.max(6, Math.floor((bh - 30) / 26));
      const gw = (bw - 12) / cols, gh = (bh - 30) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const gx = x + 10 + c * gw, gy = y + 22 + r * gh;
        R(gx, gy, gw - 2, gh - 3, (r + c) % 3 === 0 ? '#3f6a92' : '#2b5175');
        R(gx + 1, gy + 1, gw - 4, 2, 'rgba(200,235,255,.22)');
        L(gx + 2, gy + gh - 5, gx + gw - 5, gy + 2, 'rgba(220,245,255,.10)');
        R(gx, gy + gh - 3, gw - 2, 1, '#8fb8d8');
      }
      for (let r = 1; r < rows; r++) R(x + 8, y + 22 + r * gh - 3, bw - 4, 1, '#c9b071');
      /* 顶部金色 LOGO 带 + 公司名 */
      R(x + 4, y + 2, bw, 17, '#18293d'); FR(x + 4, y + 2, bw, 17, '#c9b071', 1);
      if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 13, y + 10, 13);
      TXT('迂广地铁商务', x + 26, y + 4, 7, '#f2dc9e', 'left', true);
      TXT('METRO BUSINESS HQ', x + 26, y + 12, 5, '#8fb8d8', 'left');
      /* 大堂玻璃门（不对外营业） */
      const dx = x + w / 2 - (bw > 90 ? 26 : 18), dw = bw > 90 ? 52 : 36;
      R(dx - 2, y + h - 46, dw + 4, 34, '#0d1c2c');
      R(dx, y + h - 44, dw, 30, '#2c5378');
      L(dx + 2, y + h - 42, dx + dw - 2, y + h - 18, 'rgba(220,245,255,.30)');
      R(x + w / 2 - 1, y + h - 44, 2, 30, '#c9b071');
      R(dx - 2, y + h - 48, dw + 4, 3, '#d9b45b');
      TXT('仅总部 · 不对外营业', x + w / 2, y + h - 12, 5.5, '#c9b071', 'center', true);
      /* S1 / S2 方向牌（与迂龙路同款配色） */
      const pw = Math.min(44, (bw - 8) / 2);
      R(x + 6, y + h - 66, pw, 16, '#12325c'); FR(x + 6, y + h - 66, pw, 16, '#2f6fd0', 1);
      TXT('S1 线', x + 6 + pw / 2, y + h - 64, 6, '#dff1ff', 'center', true);
      TXT('迂龙路方向', x + 6 + pw / 2, y + h - 56, 4.5, '#9fd0ff', 'center');
      R(x + w - pw - 6, y + h - 66, pw, 16, '#3b1c22'); FR(x + w - pw - 6, y + h - 66, pw, 16, '#d8412f', 1);
      TXT('S2 线', x + w - pw / 2 - 6, y + h - 64, 6, '#ffd8c8', 'center', true);
      TXT('落华城方向', x + w - pw / 2 - 6, y + h - 56, 4.5, '#f0a88f', 'center');
      /* 招聘 / 广告位招租 */
      R(x + 6, y + h - 88, bw - 12, 16, '#f4f1e4'); FR(x + 6, y + h - 88, bw - 12, 16, '#b5503c', 1);
      TXT('We are hiring!', x + w / 2, y + h - 86, 7, '#b5503c', 'center', true);
      TXT('广告位招租 · AD SPACE', x + w / 2, y + h - 78, 5, '#5a4a3a', 'center');
      /* 保安亭与岗灯 */
      const px = x + w - 30;
      R(px, y + h - 108, 26, 18, '#2b4a68');
      R(px + 2, y + h - 106, 22, 8, '#dfe9f2');
      TXT('POLICE', px + 13, y + h - 105, 6, '#1b4e86', 'center', true);
      C(px + 13, y + h - 110, 2, Math.floor(time * 1.6) % 2 ? '#ff5a5a' : '#5b8fff');
      return;
    }
    /* ---------- 地铁站口：与曙光路 / 迂龙路站同款现代出口 ----------
       深蓝玻璃雨棚 + 到站 LED + 轨交主标 + 站名横牌 + 下沉楼梯 +
       三台闸机 + 金色扶手。站名换成本站，其余规格一致。 */
    if (s === 'station') {
      R(x, y, w, h, CT.metroDeep);
      R(x + 2, y + 2, w - 4, h - 4, CT.metro);
      /* 玻璃雨棚（斜切钢架） */
      R(x - 2, y, w + 4, 16, '#173454');
      for (let i = 0; i < w; i += 12) L(x + i, y + 2, x + i + 8, y + 14, 'rgba(220,245,255,.22)');
      FR(x - 2, y, w + 4, 16, '#0d2642', 1);
      /* 到站 LED 屏 */
      const lx = x + 5, ly = y + 3, lw = Math.max(30, w - 24);
      R(lx + 2, ly + 3, lw, 25, 'rgba(0,0,0,.45)');
      R(lx, ly, lw, 25, '#263043'); R(lx + 1, ly + 1, lw - 2, 23, '#050b16');
      FR(lx, ly, lw, 25, '#4a6b8a', 1);
      R(lx + 2, ly + 2, lw - 4, 9, '#0d2340');
      TXT('列车到达 ARRIVAL', lx + 4, ly + 3, 6, '#8fd8ff', 'left', true);
      const cd = Math.max(0, 180 - Math.floor(time * 7) % 180);
      TXT(String(Math.floor(cd / 60)).padStart(2, '0') + ':' + String(cd % 60).padStart(2, '0') + '  即将到站',
          lx + 4, ly + 15, 9, '#ffd25a', 'left', true);
      C(lx + lw - 4, ly + 21, 1.6, Math.floor(time * 1.6) % 2 ? '#ff6a5a' : '#7fe0a0');
      if (PC.RailLogo) PC.RailLogo.draw(ctx, x + w - 12, y + 12, 24);
      /* 站名横牌 */
      R(x + 3, y + 31, w - 6, 13, '#12325c'); FR(x + 3, y + 31, w - 6, 13, '#7fb4e0', 1);
      if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 13, y + 37, 17);
      TXT('落华城站 · ' + (p.no || '1 号口'), x + w / 2 + 7, y + 33, 7, '#f0f8ff', 'center', true);
      TXT('S1 迂龙路方向 / S2 落华城方向 · 渊迂轨道交通', x + w / 2, y + 45, 5.2, '#a9cbe8', 'center');
      /* 下沉楼梯 */
      R(x + 6, y + 56, w - 12, Math.max(8, h - 60), '#101f36');
      const steps = 9, sh = Math.max(8, h - 62) / steps;
      for (let i = 0; i < steps; i++) {
        const yy = y + 58 + i * sh;
        R(x + 8, yy, w - 16, 2, i % 2 ? '#2f5480' : '#3c6694');
        R(x + 8, yy + 2, w - 16, 1, '#0b1728');
      }
      R(x + w / 2 - 1, y + 56, 2, Math.max(8, h - 60), 'rgba(255,207,63,.35)');
      /* 三台闸机 */
      for (let i = 0; i < 3; i++) {
        const gx = x + 12 + i * (w - 30) / 3;
        R(gx, y + h - 24, 10, 9, '#1b3a5e'); FR(gx, y + h - 24, 10, 9, '#4e86b8', 1);
        R(gx + 2, y + h - 22, 6, 2, i === 1 ? '#4caf7d' : '#7fa8cc');
        C(gx + 5, y + h - 27, 1.4, '#7fe0c8');
      }
      TXT('⬇ 2 号线站台 · 按 A 进站', x + w / 2, y + h - 11, 6, '#7fe0c8', 'center', true);
      /* 金色扶手与灯 */
      R(x + 4, y + 54, 3, Math.max(8, h - 58), CT.gold); R(x + w - 7, y + 54, 3, Math.max(8, h - 58), CT.gold);
      C(x + 8, y + 34, 1.5, '#fff3b0'); C(x + w - 8, y + 34, 1.5, '#fff3b0');
      return;
    }
    /* ---------- 派出所（现代蓝白，仅报案） ---------- */
    if (s === 'police') {
      R(x, y + 10, w, h - 22, '#eef1f4');
      R(x, y + 10, w, 7, '#2c5686');
      R(x + 2, y + h - 30, w - 4, 8, '#2c5686');
      for (let i = 0; i < w; i += 18) L(x + i, y + 18, x + i, y + h - 22, 'rgba(44,86,134,.10)');
      signbox(x + 6, y + 20, w - 12, 18, '落华城景区派出所', '#2c5686', PAPER, 8, time, true);
      /* 警徽 */
      C(x + w / 2, y + 46, 10, '#2c5686'); C(x + w / 2, y + 46, 7, GOLD2);
      TXT('安', x + w / 2, y + 40, 10, PAPER, 'center', true);
      /* 报案窗口 */
      R(x + 8, y + h - 46, w - 16, 14, STEEL2);
      glassPane(x + 10, y + h - 44, w - 20, 10, '#5b7c8c', time);
      signbox(x + w / 2 - 20, y + h - 60, 40, 11, '报案 · 仅此一项', '#d99b1f', INK, 6, time, false);
      /* 岗灯 */
      R(x + w - 14, y + 6, 4, 10, STEEL2);
      C(x + w - 12, y + 4, 4, 'rgba(90,160,255,' + (.55 + SIN(time * 2) * .25).toFixed(2) + ')');
      C(x + w - 12, y + 4, 8, 'rgba(90,160,255,.10)');
      /* 门口电动车 */
      R(x + 4, y + h - 18, 18, 6, '#4b8fb5'); C(x + 8, y + h - 11, 3, INK); C(x + 19, y + h - 11, 3, INK);
      R(x + 10, y + h - 24, 3, 7, STEEL2);
      clutter(x + w - 30, y + 20, time);
      return;
    }
    /* ---------- M-Coffee：现代咖啡店 ---------- */
    if (s === 'coffee') {
      R(x, y + 12, w, h - 24, '#f2ece0');
      R(x, y + 12, w, 6, '#3b6b52');
      grit(x, y + 18, w, h - 30, 'rgba(120,100,70,.10)', .10, x + y);
      signbox(x + 5, y + 22, Math.min(w - 10, 100), 18, 'M-Coffee 麦芬咖啡', '#3b6b52', PAPER, 8, time, true);
      TXT('M-COFFEE', x + w / 2, y + 44, 7, '#3b6b52', 'center', true);
      awning(x + 6, y + 54, w - 12, 10, '#3b6b52', PAPER);
      glassPane(x + 8, y + 68, w - 16, 30, '#4a3a2a', time);
      /* 橱窗里的咖啡机与杯子 */
      R(x + 14, y + 76, 12, 18, '#8f98a5'); R(x + 16, y + 80, 8, 6, '#4b3a2a');
      for (let i = 0; i < 3; i++) C(x + w - 30 + i * 8, y + 90, 3, PAPER);
      const dx = x + w / 2 - 12;
      R(dx - 2, y + h - 48, 28, 36, WOOD2); glassPane(dx, y + h - 46, 24, 34, '#5b4530', time);
      L(dx + 12, y + h - 46, dx + 12, y + h - 12, WOOD);
      C(dx + 8, y + h - 28, 1.5, GOLD); C(dx + 16, y + h - 28, 1.5, GOLD);
      /* 外摆小桌与杯灯箱 */
      for (let i = 0; i < 2; i++) {
        const tx = x + 12 + i * (w - 30);
        C(tx, y + h - 8, 7, WOOD3); C(tx, y + h - 10, 5, PAPER);
        R(tx - 6, y + h - 4, 3, 6, WOOD2); R(tx + 3, y + h - 4, 3, 6, WOOD2);
      }
      signbox(x + w - 30, y + 20, 26, 26, '☕', '#d99b1f', PAPER, 14, time, true);
      clutter(x + w - 30, y + 56, time);
      clerk(x + 18, y + h - 40, '#3b6b52', time, '#3b6b52');
      return;
    }
    /* ---------- 博参书舍：现代书店（可坐下阅读） ---------- */
    if (s === 'books') {
      R(x, y + 10, w, h - 22, '#e9e2d2');
      R(x, y + 10, w, 6, '#5fb39a');
      signbox(x + 5, y + 20, Math.min(w - 10, 92), 18, '博参书舍', '#5fb39a', PAPER, 10, time, true);
      awning(x + 6, y + 44, w - 12, 9, '#5fb39a', PAPER);
      glassPane(x + 8, y + 58, w - 16, 32, '#6b5238', time);
      /* 橱窗里的书墙 */
      for (let i = 0; i < 7; i++) {
        for (let k = 0; k < 3; k++) R(x + 12 + i * 10, y + 62 + k * 9, 8, 8,
          ['#7a6a9c', '#4b8fb5', '#c05b86', '#d99b1f'][(i + k) % 4]);
      }
      const dx = x + w / 2 - 12;
      R(dx - 2, y + h - 46, 28, 34, WOOD2); glassPane(dx, y + h - 44, 24, 32, '#6b5238', time);
      /* 长凳与旧书箱 */
      for (let i = 0; i < 2; i++) {
        const bx = x + 14 + i * (w - 46);
        R(bx, y + h - 14, 26, 4, WOOD3); R(bx + 2, y + h - 10, 3, 5, WOOD2); R(bx + 21, y + h - 10, 3, 5, WOOD2);
        R(bx + 4, y + h - 22, 16, 8, WOOD2);
        for (let k = 0; k < 4; k++) R(bx + 5, y + h - 21 + k * 2, 14, 1, ['#7a6a9c', '#4b8fb5'][k % 2]);
      }
      signbox(x + w - 32, y + 20, 28, 14, '可坐下阅读', '#4b8fb5', PAPER, 6, time, false);
      clerk(x + 20, y + h - 40, '#c05b86', time);
      return;
    }
    /* ---------- 华城文创：现代小铺 + 庙会印章台 ---------- */
    if (s === 'craft') {
      R(x, y + 12, w, h - 24, '#f6eee0');
      R(x, y + 12, w, 6, '#e2564d');
      signbox(x + 5, y + 22, w - 10, 18, '华城文创', '#e2564d', PAPER, 10, time, true);
      awning(x + 6, y + 46, w - 12, 9, '#e2564d', GOLD3);
      glassPane(x + 8, y + 58, w - 16, 28, '#7a5a48', time);
      for (let i = 0; i < 6; i++) {
        R(x + 12 + i * 14, y + 64, 11, 15, i % 2 ? '#c05b86' : '#4b8fb5');
        R(x + 13 + i * 14, y + 66, 9, 4, GOLD3);
      }
      /* 印章台与明信片架 */
      R(x + 8, y + h - 24, 20, 12, WOOD2);
      R(x + 11, y + h - 30, 6, 8, '#8a5b3b'); C(x + 14, y + h - 32, 3, RED);
      for (let i = 0; i < 4; i++) R(x + w - 34 + i * 7, y + h - 28, 6, 16, ['#e2564d', '#4b8fb5', '#d99b1f', '#5fb39a'][i]);
      const dx = x + w / 2 - 10;
      R(dx - 2, y + h - 44, 24, 32, WOOD2); glassPane(dx, y + h - 42, 20, 30, '#7a5a48', time);
      clerk(x + 16, y + h - 38, '#e2564d', time);
      return;
    }
    /* ---------- 街头艺人演出舞台：现代小舞台 ---------- */
    if (s === 'stage') {
      R(x + 4, y + 26, w - 8, h - 38, '#4a4a5c');
      /* 台面木地板 */
      for (let i = 0; i < w - 8; i += 12) L(x + 4 + i, y + 26, x + 4 + i, y + h - 12, 'rgba(255,255,255,.07)');
      for (let j = 0; j < h - 38; j += 10) L(x + 4, y + 26 + j, x + w - 4, y + 26 + j, 'rgba(20,20,35,.18)');
      R(x, y + 22, w, 6, '#6b6b80'); R(x, y + 22, w, 2, 'rgba(255,255,255,.35)');
      /* 桁架与灯 */
      R(x + 6, y + 2, 3, 24, STEEL2); R(x + w - 9, y + 2, 3, 24, STEEL2);
      R(x + 2, y, w - 4, 3, STEEL);
      for (let k = 0; k < 5; k++) L(x + 8 + k * (w - 16) / 4, y + 2, x + 12 + k * (w - 16) / 4, y + 8, STEEL2);
      for (let i = 0; i < 6; i++) {
        const lx = x + 10 + i * (w - 20) / 5;
        C(lx, y + 6, 3, 'rgba(255,220,140,' + (.55 + SIN(time * 2 + i) * .35).toFixed(2) + ')');
        C(lx, y + 6, 9, 'rgba(255,220,140,.08)');
        R(lx - 1, y + 9, 2, 6, 'rgba(255,220,140,.10)');
      }
      /* 后幕：红绸褶皱 + 金边 */
      R(x + 10, y + 12, w - 20, 16, '#8f1d22');
      for (let i = 0; i < w - 20; i += 8) L(x + 10 + i, y + 13, x + 10 + i, y + 27, 'rgba(255,210,90,.16)');
      R(x + 10, y + 10, w - 20, 3, GOLD2);
      for (let i = 0; i < 5; i++) C(x + 14 + i * (w - 28) / 4, y + 28, 2, GOLD2);
      /* 音箱与话筒架 */
      R(x + 8, y + h - 44, 14, 22, '#2c2c38'); C(x + 15, y + h - 36, 5, '#4a4a5c'); C(x + 15, y + h - 44, 2, '#6b6b80');
      R(x + w - 22, y + h - 44, 14, 22, '#2c2c38'); C(x + w - 15, y + h - 36, 5, '#4a4a5c');
      R(x + w / 2 - 14, y + 28, 2, 32, STEEL); R(x + w / 2 - 18, y + 26, 10, 3, STEEL2);
      C(x + w / 2 - 13, y + 25, 2, '#8f98a5');
      /* 抱着吉他的艺人 */
      clerk(x + w / 2 + 6, y + 38, '#7a6a9c', time, '#4a3a30');
      R(x + w / 2 + 10, y + 47, 11, 6, WOOD3); C(x + w / 2 + 15, y + 50, 3, WOOD2);
      L(x + w / 2 + 12, y + 42, x + w / 2 + 22, y + 46, '#d8c9a8');
      /* 音符随节奏浮起 */
      for (let i = 0; i < 3; i++) {
        const ph = (time * .8 + i * .33) % 1;
        C(x + w / 2 + 22 + SIN(ph * 6 + i) * 5, y + 34 - ph * 18, 2, 'rgba(255,210,90,' + ((1 - ph) * .8).toFixed(2) + ')');
      }
      /* 招牌 */
      signbox(x + w / 2 - 44, y + 12, 88, 13, '街头艺人演出舞台', '#b62026', PAPER, 7, time, true);
      /* 台前台阶、地贴与观众长凳 */
      R(x + w / 2 - 18, y + h - 12, 36, 4, STONE2); R(x + w / 2 - 22, y + h - 8, 44, 3, STONE);
      for (let i = 0; i < 6; i++) R(x + 12 + i * (w - 24) / 6, y + h - 8, 10, 2, 'rgba(255,210,90,.5)');
      for (let i = 0; i < 3; i++) {
        const bx = x + 14 + i * (w - 40) / 2;
        R(bx, y + h - 4, 22, 3, WOOD3); R(bx + 2, y + h - 1, 3, 3, WOOD2); R(bx + 17, y + h - 1, 3, 3, WOOD2);
      }
      return;
    }
    /* ---------- 木语茶室：中式两层茶楼（扬州早茶） ---------- */
    if (s === 'tea') {
      R(x, y + 20, w, h - 32, WALL); FR(x + 2, y + 22, w - 4, h - 36, WALL2);
      /* 二层 */
      R(x + 4, y - 26, w - 8, 48, WALL); FR(x + 6, y - 24, w - 12, 44, WALL2);
      for (let i = 0; i < 4; i++) {
        const wx = x + 12 + i * (w - 30) / 3;
        R(wx, y - 16, 14, 16, WOOD2); R(wx + 2, y - 14, 10, 12, '#cfe0d8');
        L(wx + 7, y - 14, wx + 7, y - 2, WOOD); L(wx + 2, y - 8, wx + 12, y - 8, WOOD);
      }
      roof(x - 8, y - 36, w + 16, 11, TILE2);
      /* 一层木格窗 + 蒸笼 + 菜品牌 */
      for (let i = 0; i < 3; i++) {
        const wx = x + 10 + i * (w - 26) / 3;
        R(wx, y + 40, 16, 18, WOOD2); R(wx + 2, y + 42, 12, 14, '#cfe0d8');
        L(wx + 8, y + 42, wx + 8, y + 56, WOOD); L(wx + 2, y + 49, wx + 14, y + 49, WOOD);
      }
      for (let i = 0; i < 3; i++) {
        R(x + 16 + i * 18, y + h - 34, 14, 7, '#d8c9a8'); C(x + 23 + i * 18, y + h - 34, 6, '#f0e2c4');
        for (let k = 0; k < 3; k++) R(x + 19 + i * 18 + k * 3, y + h - 30, 2, 1, 'rgba(160,120,70,.4)');
      }
      signbox(x + w / 2 - 34, y + 24, 68, 14, '扬州早茶 · 一堆菜品', '#8a5b3b', GOLD3, 7, time, false);
      plaque(x + w / 2, y + 2, Math.min(w - 20, 76), 18, '木语茶室', 11);
      pillar(x + 6, y + 18, h - 32); pillar(x + w - 6, y + 18, h - 32);
      roof(x - 8, y + 8, w + 16, 11, TILE);
      banner(x + 14, y + 42, 11, 26, '早茶', time, '#c05b86');
      lanternRow(x + 20, y + 14, 3, (w - 40) / 2, 4, time, 3);
      clerk(x + w - 26, y + h - 40, '#8a5b3b', time, PAPER);
      return;
    }
    /* ---------- 洛华客栈：古风两层朱楼 ---------- */
    if (s === 'inn') {
      const hy = y + 44;
      R(x, hy, w, y + h - hy - 12, WALL); FR(x + 2, hy + 2, w - 4, y + h - hy - 16, WALL2);
      /* 二层 */
      R(x + 4, y - 20, w - 8, 62, WALL); FR(x + 6, y - 18, w - 12, 58, WALL2);
      for (let i = 0; i < 6; i++) {
        const wx = x + 12 + i * (w - 30) / 6;
        R(wx, y - 10, 16, 16, WOOD2); R(wx + 2, y - 8, 12, 12, '#cfe0d8');
        L(wx + 8, y - 8, wx + 8, y + 4, WOOD); L(wx + 2, y - 2, wx + 14, y - 2, WOOD);
        C(wx + 8, y + 2, 4, 'rgba(255,200,110,.12)');
      }
      roof(x - 10, y - 30, w + 20, 11, TILE2);
      R(x + 4, hy - 6, w - 8, 4, WOOD2);
      for (let i = 0; i < w - 12; i += 10) { R(x + 6 + i, hy - 14, 3, 9, WOOD3); C(x + 7 + i, hy - 15, 1.5, GOLD2); }
      /* 一层窗阵列 */
      for (let i = 0; i < 6; i++) {
        const wx = x + 12 + i * (w - 30) / 6;
        R(wx, hy + 26, 20, 16, WOOD2); R(wx + 2, hy + 28, 16, 12, '#cfe0d8');
        for (let k = 1; k < 3; k++) L(wx + 2 + k * 5, hy + 28, wx + 2 + k * 5, hy + 40, WOOD);
        C(wx + 10, hy + 34, 5, 'rgba(255,200,110,.12)');
      }
      for (let i = 0; i < 4; i++) { const cx = x + 14 + i * (w - 28) / 3; pillar(cx, hy + 14, y + h - hy - 28); dougong(cx, hy + 8, 20); }
      plaque(x + w / 2, hy + 16, Math.min(w - 30, 120), 22, '洛华客栈', 13);
      roof(x - 10, hy + 4, w + 20, 11, TILE);
      lanternRow(x + 20, hy + 46, Math.max(3, Math.floor(w / 46)), Math.max(32, w / 4), 5, time, 7);
      banner(x + 20, hy + 58, 12, 30, '客栈', time, RED);
      banner(x + w - 20, hy + 58, 12, 30, '雅座', time + 2, RED2);
      R(x + w / 2 - 26, y + h - 16, 52, 4, STONE2); R(x + w / 2 - 30, y + h - 12, 60, 3, STONE);
      lion(x + 22, y + h - 18, false); lion(x + w - 22, y + h - 18, true);
      return;
    }
    /* ---------- 华城书房：石制大门 + 红砖高墙 + 竹外圈 ---------- */
    if (s === 'academy') {
      /* 院内地 */
      R(x, y, w, h, '#d8cfb6');
      for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 20) FR(x + i, y + j, 20, 16, 'rgba(120,110,90,.13)');
      const t = 6;
      [[x, y, w, t], [x, y + h - t, w, t], [x, y, t, h], [x + w - t, y, t, h]].forEach(r => {
        R(r[0], r[1], r[2], r[3], '#a83a34');
      });
      for (let i = 0; i < w; i += 13) { L(x + i, y, x + i, y + t, 'rgba(70,18,18,.30)'); L(x + i, y + h - t, x + i, y + h, 'rgba(70,18,18,.30)'); }
      for (let j = 0; j < h; j += 13) { L(x, y + j, x + t, y + j, 'rgba(70,18,18,.30)'); L(x + w - t, y + j, x + w, y + j, 'rgba(70,18,18,.30)'); }
      R(x - 3, y - 4, w + 6, 4, TILE2); R(x - 3, y + h, w + 6, 4, TILE2);
      /* 石制大门：朝西，玩家从西边进院 */
      const gx = x + 2, gy = y + h / 2 - 20;
      R(gx - 2, gy - 8, 30, 8, STONE2); R(gx - 2, gy - 11, 30, 3, STONE3);
      R(gx, gy, 5, 40, STONE3); R(gx + 21, gy, 5, 40, STONE3);
      R(gx + 4, gy + 2, 18, 38, '#c9d8d0'); FR(gx + 5, gy + 3, 16, 36, STONE2);
      plaque(gx + 13, gy - 8, 64, 14, '华城书房', 9);
      lion(gx - 12, gy + 36, false); lion(gx + 38, gy + 36, true);
      /* 竹外圈 */
      for (let i = 0; i < 12; i++) tree(x + 18 + (i % 6) * (w - 36) / 5, y + (i < 6 ? 12 : h - 12), 'bamboo', i, time);
      /* 院内：竹径 / 小池石桥 / 石桌茶座 / 石灯 / 梅树 / 书架 / 回廊 */
      const ix = x + 10, iy = y + 10, iw = w - 20, ih = h - 20;
      R(ix + iw / 2 - 12, iy, 24, ih, 'rgba(201,194,174,.85)');
      R(ix, iy + ih / 2 - 10, iw, 20, 'rgba(201,194,174,.70)');
      for (let j = 0; j < ih; j += 12) L(ix + iw / 2 - 12, iy + j, ix + iw / 2 + 12, iy + j, 'rgba(120,110,90,.18)');
      const px2 = ix + 18, py2 = iy + ih / 2 + 22;
      R(px2, py2, 66, 34, '#6fa8c0');
      for (let k = 0; k < 5; k++) R(px2 + 4, py2 + 4 + k * 6, 58, 1, 'rgba(255,255,255,.25)');
      C(px2 + 20, py2 + 12, 5, GREEN); C(px2 + 44, py2 + 22, 5, GREEN2); C(px2 + 32, py2 + 8, 2, PINK);
      R(px2 + 24, py2 + 8, 20, 18, STONE3); FR(px2 + 26, py2 + 10, 16, 14, STONE2);
      railing(px2 - 4, py2, 34, true);
      for (let i = 0; i < 4; i++) {
        const tx = ix + iw * .62 + (i % 2) * 34, ty = iy + ih * .28 + Math.floor(i / 2) * 34;
        C(tx, ty, 9, STONE3); C(tx, ty, 6, STONE2); C(tx, ty - 2, 3, PAPER); C(tx + 7, ty + 5, 4, WOOD3);
      }
      lampPost(ix + iw * .28, iy + ih * .2, time); lampPost(ix + iw * .78, iy + ih * .82, time + 1);
      const cx2 = ix + iw - 44;
      for (let i = 0; i < 4; i++) pillar(cx2, iy + 14 + i * 26, 22, RED);
      roof(cx2 - 12, iy - 2, 30, 8, TILE2);
      tree(ix + 26, iy + ih - 14, 'plum', 3, time);
      for (let i = 0; i < 3; i++) {
        const bx = ix + iw * .48 + i * 16; R(bx, iy + ih - 34, 12, 20, WOOD2);
        for (let k = 0; k < 4; k++) R(bx + 2, iy + ih - 32 + k * 4, 8, 2, ['#7a6a9c', '#4b8fb5', '#c05b86'][k % 3]);
      }
      /* 主殿 */
      const mx = x + w * .32, mw = Math.round(w * .34 / T) * T;
      R(mx, y + 30, mw, 60, WALL); FR(mx + 2, y + 32, mw - 4, 56, WALL2);
      for (let i = 0; i < 4; i++) {
        const wx = mx + 10 + i * (mw - 26) / 3;
        R(wx, y + 40, 14, 14, WOOD2); R(wx + 2, y + 42, 10, 10, '#cfe0d8');
      }
      pillar(mx + 6, y + 30, 60); pillar(mx + mw - 6, y + 30, 60);
      roof(mx - 8, y + 18, mw + 16, 11, TILE2);
      plaque(mx + mw / 2, y + 58, Math.min(mw - 20, 90), 16, '渊迂文化遗产', 8);
      /* 戏台 */
      const sx = x + w * .58, sy = y + h - 46;
      R(sx, sy + 12, 96, 30, WOOD2); R(sx, sy + 8, 96, 6, WOOD3);
      R(sx + 4, sy - 16, 88, 24, RED2); FR(sx + 6, sy - 14, 84, 20, GOLD2);
      TXT('戏曲演出', sx + 48, sy - 6, 11, GOLD3, 'center', true);
      pillar(sx + 6, sy - 18, 40); pillar(sx + 90, sy - 18, 40);
      roof(sx - 8, sy - 26, 112, 9, TILE);
      lanternRow(sx + 6, sy - 30, 5, 20, 3, time, 4);
      for (let i = 0; i < 5; i++) { const tx = x + w * .24 + i * 22; C(tx, y + h - 18, 6, WOOD3); C(tx, y + h - 19, 4, PAPER); }
      lanternRow(ix + 30, iy + 30, Math.max(3, Math.floor(iw / 60)), Math.max(36, iw / 5), 4, time + 2, 6);
      for (let i = 0; i < 7; i++) {
        const ax = sx - 22 + i * 20;
        R(ax, sy + 46, 12, 4, WOOD3); C(ax + 6, sy + 40, 3.5, '#e8c9a8');
        R(ax + 2, sy + 43, 8, 7, ['#b62026', '#4b8fb5', '#c05b86', '#d99b1f'][i % 4]);
      }
      R(x + 12, y + 24, 7, 46, RED2); FR(x + 13, y + 26, 5, 42, GOLD2);
      ['竹', '影', '书', '声'].forEach((c, i) => TXT(c, x + 15, y + 28 + i * 10, 7, GOLD3, 'center', true));
      R(x + 26, y + 24, 7, 46, RED2); FR(x + 27, y + 26, 5, 42, GOLD2);
      ['一', '院', '春', '风'].forEach((c, i) => TXT(c, x + 29, y + 28 + i * 10, 7, GOLD3, 'center', true));
      return;
    }
    /* ---------- 唐人街骑楼店面（无室内仅窗口） ----------
       白墙 / 青砖错缝 / 朱红廊柱 / 黛瓦小檐 / 金边中英匾 / 木格窗 /
       霓虹竖招 / 外售窗口 / 价目牌。不再是竹棚彩布大集摊。 */
    if (s === 'stall') {
      const bw = w, bh = h, cx = x + bw / 2;
      /* 白粉墙 + 青砖基脚 */
      R(x + 2, y + 10, bw - 4, bh - 22, CT.wall);
      FR(x + 2, y + 10, bw - 4, bh - 22, 'rgba(120,110,90,.22)', 1);
      R(x + 2, y + bh - 20, bw - 4, 8, CT.brick);
      for (let i = 0; i < bw - 4; i += 10) {
        L(x + 2 + i, y + bh - 20, x + 2 + i, y + bh - 12, 'rgba(50,45,38,.22)', 1);
        if (i % 20 === 0) R(x + 4 + i, y + bh - 18, 4, 2, CT.moss);
      }
      L(x + 2, y + bh - 16, x + bw - 2, y + bh - 16, 'rgba(50,45,38,.18)');
      /* 黛瓦小檐 + 瓦当 + 金脊钉 */
      ctEave(x, y + 2, bw, 10, time);
      /* 朱红廊柱（骑楼） */
      pillar(x + 5, y + 12, bh - 24, CT.wood);
      pillar(x + bw - 5, y + 12, bh - 24, CT.wood);
      dougong(x + 5, y + 10, 16); dougong(x + bw - 5, y + 10, 16);
      R(x + 4, y + 16, bw - 8, 2, CT.gold);
      /* 金边中英匾 */
      const SHORT = { '落华城特色糖葫芦': '糖葫芦', '落华城汤圆': '汤圆',
        '陶氏华门小笼': '陶氏小笼', '迂龙大排档': '迂龙排档' };
      const cn = SHORT[p.booth] || p.booth || p.sign || '铺';
      const EN_MAP = {
        '华湖鱼获':'FISH & CATCH', '华城文创':'CRAFT & SOUVENIR', '落华汤铺':'SOUP HOUSE',
        '糖画摊':'SUGAR PAINTING', '面人摊':'DOUGH FIGURINE', '荷灯摊':'LOTUS LANTERN',
        '迂龙大排档':'LONG GRILL', '陶氏华门小笼':'XIAO LONG BAO',
        '落华城特色糖葫芦':'CANDIED HAWTHORN', '落华城汤圆':'RICE DUMPLING', '落花米酿':'RICE WINE'
      };
      const en = p.en || EN_MAP[p.booth || cn] || 'LUOHUA OLD TOWN';
      ctPlaque(cx, y + 19, Math.min(bw - 20, Math.max(52, cn.length * 11 + 14, String(en).length * 6 + 12)), 15, cn, en, time);
      /* 霓虹竖招挂在一侧 */
      if (p.sign) ctNeon(x + bw - 13, y + 36, 11, 28, p.sign, null, time, CT.lantern);
      /* 木格玻璃窗（左） */
      ctWindow(x + 10, y + 38, 20, 18, time);
      /* 外售窗口：木框 + 内侧灯 */
      const wx = x + 34, ww = bw - 50;
      R(wx - 2, y + 37, ww + 4, 22, CT.dark);
      R(wx, y + 39, ww, 18, '#c9a97e');
      R(wx + 2, y + 41, ww - 4, 14, '#3a2e24');
      C(wx + ww / 2, y + 48, ww / 2.4, 'rgba(255,205,120,.14)');
      R(wx + 2, y + 41, ww - 4, 1, 'rgba(255,225,160,.42)');
      R(wx, y + 59, ww, 3, CT.stoneLite);
      R(wx - 3, y + 62, ww + 6, 2, CT.stoneDark);
      /* 逐店专属陈列：11 家一家一套，不再共用通用小圆点 */
      stallSignature(p, time, { x, y, bw, bh, cx, wx, ww, gy0: y + 44, soup: p.soup });
      /* 宫灯与价目牌 */
      lantern(x + 6, y + 34, 3.5, time * 1.2 + x * .1, CT.lantern);
      lantern(x + bw - 6, y + 34, 3.5, time * 1.2 + x * .1 + 1, CT.lantern);
      if (p.price) {
        R(x + 5, y + bh - 28, 28, 10, CT.dark); FR(x + 6, y + bh - 27, 26, 8, CT.gold, 1);
        TXT(p.price, x + 19, y + bh - 26, 6, CT.goldLite, 'center', true);
      }
      /* 石阶与店员 */
      R(x + 6, y + bh - 10, bw - 12, 4, CT.stoneLite); R(x + 3, y + bh - 6, bw - 6, 3, CT.stone);
      clerk(cx - 12, y + bh - 30, '#4b5680', time, CT.dark);
      ctStoneLamp(x + bw - 10, y + bh - 16);
      return;
    }
    /* ---------- 兜底：现代小铺 ---------- */
    R(x, y + 10, w, h - 22, WALL); FR(x + 2, y + 12, w - 4, h - 26, WALL2);
    signbox(x + 5, y + 18, w - 10, 16, name, '#4b8fb5', PAPER, 8, time, true);
    glassPane(x + 8, y + 40, w - 16, 26, '#5b4530', time);
    const dx = x + w / 2 - 10; R(dx - 2, y + h - 42, 24, 30, WOOD2); glassPane(dx, y + h - 40, 20, 28, '#5b4530', time);
    clerk(x + 16, y + h - 38, '#4b8fb5', time);
  }

  /* ==================================================================
     亚像素材质层（2x 拉近后仍精细的关键）
     在六种地面上按确定性噪声补 1px 级石纹 / 砖缝 / 苔点 / 明暗颗粒，
     不改变任何碰撞，只是让每格在放大后仍有可看的东西。
     ================================================================== */
  function microTexture(p, time) {
    const grid = p.ground;
    if (!grid) return;
    /* 只画相机可见的格子：Z 拉近后一屏仅 20×11 格，开销可忽略 */
    const tr = ctx0.getTransform(), cw = ctx0.canvas.width, ch = ctx0.canvas.height;
    const sx = tr.a || 1, sy = tr.d || 1;
    const wx0 = -tr.e / sx, wx1 = (cw - tr.e) / sx;
    const wy0 = -tr.f / sy, wy1 = (ch - tr.f) / sy;
    const tx0 = Math.max(0, Math.floor(wx0 / T) - 1), tx1 = Math.min(MAP_W - 1, Math.ceil(wx1 / T) + 1);
    const ty0 = Math.max(0, Math.floor(wy0 / T) - 1), ty1 = Math.min(MAP_H - 1, Math.ceil(wy1 / T) + 1);
    const cols = { lhStone: [220, 214, 194], lhPlaza: [214, 208, 188],
      lhBrick: [156, 132, 104], lhRoad: [92, 96, 104],
      lhWalk: [188, 182, 164], lhWater: null,
      /* 3.13 扩图区地面也吃同一层亚像素材质 */
      lhLake: [108, 168, 168], lhHill: [112, 144, 104], lhSunken: [196, 152, 104] };
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const kind = grid[ty] && grid[ty][tx];
      const c = cols[kind];
      if (!c) continue;
      const bx = tx * T, by = ty * T;
      const rgb = (a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
      /* 每格 3 个 1px 颗粒：亮点 / 暗点 / 苔点，确定性不变 */
      for (let k = 0; k < 3; k++) {
        const n = N(tx * 4 + k, ty, k + 73);
        const px = bx + 2 + ((k * 5 + Math.floor(n * 9)) % 12);
        const py = by + 2 + ((k * 3 + Math.floor(n * 11)) % 12);
        if (n > .80) R(px, py, 1, 1, 'rgba(255,255,255,.16)');
        else if (n < .20) R(px, py, 1, 1, 'rgba(40,36,32,.14)');
        else if (n > .68 && n < .74) R(px, py, 1, 1, 'rgba(93,111,74,.26)');
      }
      /* 青石板 / 砖路的错缝暗线（每 8 格一条，与 world.js 的 tile 纹错开） */
      if ((kind === 'lhStone' || kind === 'lhBrick' || kind === 'lhPlaza') && (tx + ty) % 7 === 0) {
        L(bx + 1, by + 6, bx + 14, by + 6, rgb('.10'), 1);
        L(bx + 7, by + 1, bx + 7, by + 12, rgb('.08'), 1);
      }
      /* 水岸线附近的湿痕 */
      if ((grid[ty] && grid[ty][tx + 1] === 'lhWater') || (grid[ty + 1] && grid[ty + 1][tx] === 'lhWater'))
        R(bx, by + 14, 16, 1, 'rgba(47,93,92,.16)');
    }
  }

  /* 可走桥通道：街具与招牌都不能摆上去，桥面只留石板与行人 */
  const BRIDGE_DECK = [
    { x: 68, y: 16, w: 12, h: 6 }, { x: 68, y: 36, w: 12, h: 6 }, { x: 68, y: 52, w: 12, h: 6 }
  ];
  function onDeck(px, py) {
    const tx = Math.floor(px / T), ty = Math.floor(py / T);
    return BRIDGE_DECK.some(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h);
  }

  /* ================= 地面细节层 =================
     现代都市里的老街细节：邮筒、消防栓、路灯基座、空调外机、井盖、
     自行车、导视牌、垃圾桶、盆栽、砖纹与落叶。不摆赶集竹筐。 */
  function groundDetail(x, y, w, h, time, seed, dens, gf) {
    const rr = (i, k) => { const v = Math.sin((seed + 1) * 91.7 + i * 37.31 + (k || 0) * 13.77) * 43758.5453; return v - Math.floor(v); };
    /* 不随机撒：沿街按固定间距排布，像真实都市步行街的规划设施 */
    const cw = Math.max(1, Math.floor(w / 72)), ch = Math.max(1, Math.floor(h / 72));
    const cnt = Math.min(10, cw * ch);
    for (let i = 0; i < cnt; i++) {
      const col = i % cw, row = Math.floor(i / cw);
      const px = x + 36 + col * 72, py = y + 36 + row * 72;
      if (onDeck(px, py) || onFacade(px, py)) continue;
      const k = (i * 7 + (seed || 1)) % 11, sway = SIN(time * 1.3 + i) * .8;
      /* 3.26：gf=1 是落华城南岸国风收边，跳过老街那套现代都市街具；
         老区（不传 gf）行为一字不变。 */
      if (gf && [0, 1, 2, 3, 5, 6, 7].indexOf(k) >= 0) continue;
      switch (k) {
        case 0: /* 朱红邮筒 */
          R(px - 5, py - 10, 10, 15, CT.wood); R(px - 6, py - 12, 12, 3, CT.dark);
          R(px - 3, py - 8, 6, 1, CT.gold); R(px - 2, py - 4, 4, 3, CT.dark);
          TXT('信', px, py + 1, 6, CT.goldLite, 'center', true);
          R(px - 6, py + 5, 12, 2, 'rgba(0,0,0,.20)');
          break;
        case 1: /* 消防栓 + 地面编号 */
          R(px - 3, py - 6, 7, 11, '#b64436'); R(px - 5, py - 4, 11, 3, '#d05a44');
          C(px + .5, py - 8, 2.5, '#b64436'); R(px - 2, py - 10, 4, 2, CT.gold);
          R(px - 5, py + 5, 11, 2, 'rgba(0,0,0,.18)');
          TXT('消 防', px + 10, py - 2, 5, '#8a3b2f', 'left');
          break;
        case 2: /* 现代路灯基座 + 灯头 */
          R(px - 2, py - 24, 4, 26, STEEL2); R(px - 5, py + 1, 10, 3, CT.stoneDark);
          R(px - 6, py - 28, 12, 3, STEEL); C(px, py - 30, 3, '#fff0b8');
          C(px, py - 30, 8, 'rgba(255,220,140,.10)');
          break;
        case 3: /* 空调外机与管线 */
          R(px - 7, py - 5, 15, 11, '#a9b0b8'); FR(px - 6, py - 4, 13, 9, STEEL2);
          C(px, py, 3.5, '#6c7480');
          for (let q = 0; q < 4; q++) L(px - 5, py - 3 + q * 2, px + 6, py - 3 + q * 2, 'rgba(255,255,255,.25)');
          L(px + 8, py + 2, px + 14, py + 2, STEEL2);
          R(px + 1, py + 6, 3, 3, STEEL2); R(px + 10, py + 6, 3, 3, STEEL2);
          break;
        case 4: /* 井盖 */
          C(px, py, 5, CT.stoneDark); C(px, py, 4, CT.stone);
          for (let q = -3; q <= 3; q += 2) L(px - 3, py + q, px + 3, py + q, 'rgba(50,45,38,.35)');
          C(px, py - 1, 1, '#6f6c60');
          break;
        case 5: /* 自行车 */
          C(px - 6, py + 2, 3.5, '#2f3640'); C(px + 7, py + 2, 3.5, '#2f3640');
          L(px - 6, py + 2, px, py - 3, '#4b8fb5', 1); L(px, py - 3, px + 7, py + 2, '#4b8fb5', 1);
          L(px - 6, py + 2, px + 1, py + 2, '#4b8fb5', 1); L(px + 7, py + 2, px, py - 3, '#4b8fb5', 1);
          R(px - 3, py - 5, 5, 1, INK); R(px + 3, py - 4, 4, 1, INK);
          break;
        case 6: /* 现代导视牌 */
          R(px - 1, py - 16, 3, 20, STEEL2); R(px - 6, py + 3, 13, 3, CT.stoneDark);
          signbox(px - 16, py - 20, 34, 12, ['集市 →','久稻河 →','← 城门','灯市 ↑'][i % 4], CT.metro, PAPER, 6, time, false);
          break;
        case 7: /* 分类垃圾桶 */
          R(px - 5, py - 7, 6, 12, '#4b8fb5'); R(px + 2, py - 7, 6, 12, '#4caf7d');
          R(px - 6, py - 9, 7, 3, STEEL); R(px + 1, py - 9, 7, 3, STEEL);
          R(px - 3, py - 4, 2, 5, 'rgba(220,245,238,.30)'); R(px + 4, py - 4, 2, 5, 'rgba(220,245,238,.30)');
          break;
        case 8: /* 盆栽 / 街边绿化 */
          R(px - 5, py + 3, 11, 8, '#a8623f'); R(px - 6, py + 2, 13, 2, '#c07a50');
          C(px - 2, py - 3, 5, CT.bamboo); C(px + 4, py - 5, 5, '#4e7d55');
          C(px + 1, py - 8, 4, CT.bamboo); R(px - 1, py, 2, 4, CT.wood);
          break;
        case 9: /* 灯笼在地上的暖光投影 + 金铃 */
          C(px, py, 18, 'rgba(255,190,90,.055)'); C(px, py, 9, 'rgba(255,190,90,.05)');
          C(px - 4, py - 8 + sway, 2, CT.gold); C(px + 4, py - 8 + sway, 2, CT.gold);
          break;
        default: /* 砖缝、落叶与花瓣 */
          for (let q = 0; q < 5; q++) {
            const c = [CT.lantern, CT.gold, CT.plum, '#4b8fb5', CT.moss][(i + q) % 5];
            R(px + rr(i, q + 10) * 22 - 11, py + rr(i, q + 20) * 14 - 7, 2, 2, c);
          }
          L(px - 10, py + 6, px + 10, py + 6, 'rgba(120,110,90,.10)', 1);
          break;
      }
    }
  }

  /* ================= 街面精细小件 =================
     唐人街招牌层：骑楼廊柱、金字竖幌、霓虹灯牌、店名下沿英文、
     石灯与梅枝、街名碑、外摆咖啡座、灯笼投影。 */
  function fineProps(x, y, w, h, time, seed) {
    const rr = (i, k) => { const v = Math.sin((seed + 3) * 77.3 + i * 29.1 + (k || 0) * 9.7) * 13758.5; return v - Math.floor(v); };
    /* 招牌与灯杆沿街成排，不做随机散点 */
    const cw = Math.max(1, Math.floor(w / 88)), ch = Math.max(1, Math.floor(h / 88));
    const n = Math.min(9, cw * ch);
    for (let i = 0; i < n; i++) {
      const col = i % cw, row = Math.floor(i / cw);
      const px = x + 44 + col * 88, py = y + 44 + row * 88;
      if (onDeck(px, py) || onFacade(px, py)) continue;
      const k = (i * 5 + (seed || 1)) % 11, sway = SIN(time * 1.2 + i);
      switch (k) {
        case 0: /* 朱漆灯杆 + 宫灯 */
          R(px - 2, py - 26, 4, 30, CT.wood); R(px - 5, py + 3, 10, 3, CT.stoneDark);
          R(px - 7, py - 30, 14, 3, CT.gold); lantern(px, py - 24, 4.5, time * 1.2 + i, CT.lantern);
          ctStoneLamp(px + 12, py - 6);
          break;
        case 1: /* 金字竖幌 */
          R(px - 8, py - 24, 2, 26, CT.dark); R(px - 6, py - 26, 16, 4, CT.gold);
          R(px - 5 + sway, py - 22, 12, 22, i % 2 ? CT.wood : CT.metro);
          FR(px - 3 + sway, py - 20, 8, 18, CT.gold);
          TXT(['茶','麵','酒','燈','糖','書'][i % 6], px + 1 + sway, py - 17, 8, CT.goldLite, 'center', true);
          R(px - 4 + sway, py, 10, 2, CT.gold);
          break;
        case 2: /* 霓虹灯牌（中英混排） */
          ctNeon(px - 7, py - 16, 15, 30, ['茶','麵','酒','燈','糖','書'][i % 6],
                 ['TEA','NOODLE','SAKE','LAMP','CANDY','BOOK'][i % 6], time, CT.lantern);
          break;
        case 3: /* 骑楼廊柱一小段 */
          pillar(px, py - 18, 24, CT.wood);
          R(px - 8, py - 22, 16, 3, CT.roof);
          for (let q = -6; q <= 6; q += 4) C(px + q, py - 20, 1.3, CT.roofEdge);
          R(px - 10, py + 6, 20, 3, CT.stoneLite);
          break;
        case 4: /* 外摆咖啡座（现代） */
          C(px, py, 8, '#8a6b4a'); C(px, py - 1, 6, PAPER); C(px, py - 2, 2, '#6b5238');
          R(px - 1, py + 7, 2, 6, STEEL2); R(px - 5, py + 13, 10, 2, STEEL2);
          C(px + 14, py + 4, 4, '#4b8fb5'); R(px + 12, py - 2, 4, 5, PAPER);
          break;
        case 5: /* 街名石碑 */
          R(px - 6, py - 16, 13, 22, CT.stone); R(px - 7, py - 18, 15, 3, CT.stoneLite);
          FR(px - 4, py - 14, 9, 18, 'rgba(90,70,50,.35)');
          TXT(['落','華','城','記'][i % 4], px, py - 11, 7, '#4a4030', 'center', true);
          R(px - 9, py + 5, 19, 3, CT.stoneDark);
          ctPlum(px + 14, py + 6, time);
          break;
        case 6: /* 店名下沿英文长条 */
          R(px - 20, py - 6, 40, 10, CT.dark); FR(px - 19, py - 5, 38, 8, CT.gold, 1);
          TXT(['LUOHUA ST.', 'CHINATOWN', 'CANAL WALK', 'OLD TOWN'][i % 4],
              px, py - 4, 5.5, CT.goldLite, 'center');
          break;
        case 7: /* 现代导视牌 */
          R(px - 1, py - 16, 3, 20, STEEL2); R(px - 8, py + 3, 17, 3, CT.stoneDark);
          signbox(px - 16, py - 20, 34, 12, ['集市 →','久稻河 →','← 城门','灯市 ↑'][i % 4], CT.metro, PAPER, 6, time, false);
          break;
        case 8: /* 临水茶座：条纹遮阳伞 + 小圆桌 */
          for (let q = 0; q < 6; q++) {
            const a1 = q * Math.PI / 3, a2 = (q + 1) * Math.PI / 3;
            for (let t = 4; t < 11; t += 2) {
              L(px + Math.cos(a1 + .15) * t, py - 6 + Math.sin(a1 + .15) * t,
                px + Math.cos(a2 - .15) * t, py - 6 + Math.sin(a2 - .15) * t,
                q % 2 ? (i % 2 ? CT.metro : CT.plum) : PAPER, 1);
            }
          }
          R(px - 1, py - 6, 2, 15, CT.wood);
          C(px, py + 9, 6, '#8a6b4a'); C(px, py + 8, 4, PAPER); C(px, py + 7, 1.5, '#6b5238');
          break;
        case 9: /* 石灯与梅枝收边 */
          ctStoneLamp(px, py); ctPlum(px + 18, py + 4, time);
          break;
        default: /* 落叶、花瓣、砖缝 */
          for (let q = 0; q < 6; q++) {
            const c = [CT.lantern, CT.gold, CT.plum, '#4b8fb5', CT.moss][(i + q) % 5];
            R(px + rr(i, q + 11) * 24 - 12, py + rr(i, q + 21) * 16 - 8, 2, 2, c);
          }
          L(px - 11, py + 7, px + 11, py + 7, 'rgba(120,110,90,.09)', 1);
          break;
      }
    }
  }

  /* ==================================================================
     江南古桥（俯视）· 现实形制，不是设计图上的三角形
     设计图上那三个楔形只是「此处有桥」的抽象图示，颜色与形状都与实物
     无关；它只给出位置与连接关系：久稻河南北向，三座桥在上/中/下三段
     连接东西两岸，可东西向通行。
     实物按水乡古桥来：俯视是一条东西向青石板桥面带，南北两侧栏板
     望柱，东西两端石阶与碑亭；桥的南侧水面画出券石拱券 / 石梁孔 /
     分水尖 / 撞券石（斜俯视看得到的桥身侧面），倒影与之合成满月。
     三座形制各异才叫错落有致（参照周庄双桥、绍兴太平桥、焦溪桥群）：
       variant 0 绝江桥 = 单孔高拱石桥（周庄全功桥 / 焦溪三元桥）
       variant 1 人定桥 = 单孔主拱 + 两侧递减式石梁孔（绍兴太平桥）
       variant 2 胜天桥 = 多孔平板石梁桥（焦溪咸安桥 / 周庄永安桥）
     ================================================================== */
  function ctBridge(x, y, w, h, time, p) {
    const stone = CT.stone, lite = CT.stoneLite, dark = CT.stoneDark;
    const cx = x + w / 2, v = p.variant || 0;
    const deckH = 40, deckY = y + (h - deckH) / 2;   // 东西向可走石板带
    const waterY = y + h - 2;                        // 南侧水面线
    const label = p.name || '桥';

    /* ---------- ① 桥身南侧：现实形制的拱券 / 石梁孔（不占桥面） ---------- */
    const archSide = (ax, rad, withName, phase) => {
      const ay = waterY;
      /* 拱洞内深水 */
      for (let dy = 0; dy <= rad; dy++) {
        const dx = Math.sqrt(Math.max(0, rad * rad - dy * dy));
        R(ax - dx, ay - dy, dx * 2, 1, 'rgba(20,48,50,.44)');
      }
      /* 券石放射分节 + 拱眉金边 + 撞券石横缝 */
      for (let dy = 0; dy <= rad; dy++) {
        const dx = Math.sqrt(Math.max(0, rad * rad - dy * dy)), yy = ay - dy, th = 5;
        R(ax - dx - th, yy, th, 1, dy % 6 < 2 ? stone : lite);
        R(ax + dx, yy, th, 1, dy % 6 < 2 ? stone : lite);
        R(ax - dx - th - 2, yy, 2, 1, 'rgba(217,180,91,.55)');
        R(ax + dx + th, yy, 2, 1, 'rgba(217,180,91,.55)');
        if (dy % 6 === 0) { R(ax - dx - th - 2, yy, 1, 1, dark); R(ax + dx + th, yy, 1, 1, dark); }
        if (dy > rad * .55 && dy % 5 === 0) R(ax - dx - 1, yy, dx * 2 + 2, 1, 'rgba(111,108,96,.26)');
      }
      /* 拱顶龙门石 */
      R(ax - 6, ay - rad - 6, 12, 6, lite);
      FR(ax - 5, ay - rad - 5, 10, 4, 'rgba(217,180,91,.6)', 1);
      /* 拱楣桥名 */
      if (withName) {
        R(ax - 27, ay - rad - 18, 54, 11, CT.dark);
        FR(ax - 26, ay - rad - 17, 52, 9, CT.gold, 1);
        TXT(label, ax, ay - rad - 16, 6.5, CT.goldLite, 'center', true);
        C(ax - 28, ay - rad - 12, 1.4, CT.gold); C(ax + 28, ay - rad - 12, 1.4, CT.gold);
      }
      /* 水中倒影：与真拱沿水面线对称成满月，被水纹碎散 */
      for (let dy = 1; dy <= rad; dy++) {
        const dx = Math.sqrt(Math.max(0, rad * rad - dy * dy));
        const wob = Math.sin(time * 1.5 + dy * .36 + phase) * (1 + dy * .06);
        const al = (.44 - dy / rad * .24) * (.72 + Math.sin(time * 1.1 + dy * .7) * .28);
        R(ax - dx - 5 + wob, ay + dy, 5, 1, 'rgba(198,193,176,' + Math.max(.05, al).toFixed(2) + ')');
        R(ax + dx + wob, ay + dy, 5, 1, 'rgba(198,193,176,' + Math.max(.05, al).toFixed(2) + ')');
        R(ax - dx - 7 + wob, ay + dy, 2, 1, 'rgba(217,180,91,' + (al * .6).toFixed(2) + ')');
        R(ax + dx + 5 + wob, ay + dy, 2, 1, 'rgba(217,180,91,' + (al * .6).toFixed(2) + ')');
        R(ax - dx + 1, ay + dy, dx * 2 - 2, 1, 'rgba(20,48,50,' + (al * .3).toFixed(2) + ')');
        if (dy % 5 === 0) R(ax - rad - 4, ay + dy, rad * 2 + 8, 1, 'rgba(47,93,92,.30)');
      }
      /* 分水尖：拱脚外锐角三角，朝上游 */
      [-1, 1].forEach(sgn => {
        const px = ax + sgn * (rad + 5);
        for (let k = 0; k < 6; k++) R(px - 3 + k * .5, ay + 2 + (6 - k), 6 - k, 1, dark);
        R(px - 4, ay - 2, 8, 3, lite);
      });
    };
    /* 平板石梁孔：条石过梁 + 石墩，孔高递减 */
    const beamHole = (bx, hw, hh, idx) => {
      R(bx - hw, waterY - hh, hw * 2, hh, 'rgba(20,48,50,.44)');
      R(bx - hw - 3, waterY - hh - 5, hw * 2 + 6, 5, idx % 2 ? stone : lite);
      R(bx - hw - 3, waterY - hh - 5, hw * 2 + 6, 1, 'rgba(255,255,255,.28)');
      R(bx - hw - 5, waterY - hh, 4, hh, dark); R(bx + hw + 1, waterY - hh, 4, hh, dark);
      R(bx - hw - 6, waterY - hh - 7, 12, 3, lite);
      for (let k = 0; k < 4; k++) R(bx - hw - 4 + k, waterY + (4 - k), 8 - k * 2, 1, dark);
      R(bx - hw + 2, waterY - 1, hw * 2 - 4, 1, 'rgba(160,205,195,.22)');
      /* 孔里倒影 */
      for (let k = 1; k <= hh; k += 4)
        R(bx - hw + 2, waterY + k, hw * 2 - 4, 1, 'rgba(198,193,176,' + (.16 - k / hh * .10).toFixed(2) + ')');
    };

    if (v === 0) {
      /* 绝江桥：单孔高拱，拱洞与倒影合成满月 */
      archSide(cx, 30, true, p.seed || 0);
    } else if (v === 1) {
      /* 人定桥：主拱 + 两侧递减式石梁孔（绍兴太平桥的拱梁组合） */
      archSide(cx - 52, 20, false, (p.seed || 0) + .7);
      archSide(cx, 27, true, p.seed || 0);
      archSide(cx + 52, 18, false, (p.seed || 0) + 1.9);
      beamHole(cx - 84, 9, 11, 0); beamHole(cx + 84, 9, 8, 1);
    } else {
      /* 胜天桥：多孔平板石梁桥，一桥三孔、孔高递减 */
      beamHole(cx - 58, 13, 15, 0);
      beamHole(cx, 15, 20, 1);
      beamHole(cx + 58, 13, 12, 2);
      /* 桥身条石压顶（平梁桥没有拱，用一条贯通的石梁读出来） */
      R(x - 6, waterY - 27, w + 12, 5, lite);
      R(x - 6, waterY - 27, w + 12, 1, 'rgba(255,255,255,.34)');
      for (let j = 0; j < w + 12; j += 22) L(x - 6 + j, waterY - 27, x - 6 + j, waterY - 22, 'rgba(95,90,78,.36)', 1);
      /* 桥名碑（平梁桥不设拱楣） */
      R(x + 6, waterY - 46, 46, 12, CT.dark);
      FR(x + 7, waterY - 45, 44, 10, CT.gold, 1);
      TXT(label, x + 29, waterY - 44, 6.5, CT.goldLite, 'center', true);
      /* 水中条石倒影 */
      for (let k = 1; k <= 14; k += 3)
        R(x - 6 + Math.sin(time + k) * 2, waterY + k, w + 12, 1, 'rgba(198,193,176,' + (.14 - k * .006).toFixed(2) + ')');
    }

    /* ---------- ② 东西向青石板桥面带（可走） ---------- */
    R(x - 8, deckY - 3, w + 16, deckH + 6, dark);
    for (let j = 0; j < w + 16; j++) {
      const xx = x - 8 + j;
      /* 拱势：桥中段略亮，两端压暗（不动碰撞） */
      const t = Math.abs(j - (w + 16) / 2) / ((w + 16) / 2);
      R(xx, deckY, 1, deckH, j % 19 === 0 ? '#b0ab9b' : (t > .72 ? '#8e8b7e' : '#a5a092'));
      R(xx, deckY, 1, 2, 'rgba(255,255,255,.16)');
      R(xx, deckY + deckH - 2, 1, 2, 'rgba(40,36,32,.26)');
      /* 拱脊受光带 */
      if (t < .78) R(xx, deckY + 6, 1, deckH - 12, 'rgba(255,248,226,' + ((.78 - t) * .05).toFixed(3) + ')');
      /* 亚像素石纹 */
      for (let i = 0; i < deckH; i += 3) {
        const n = N(xx, deckY + i, 47);
        if (n > .80) R(xx, deckY + i, 1, 1, 'rgba(255,255,255,.14)');
        else if (n < .20) R(xx, deckY + i + 1, 1, 1, 'rgba(52,48,42,.16)');
        else if (n > .70 && n < .74) R(xx, deckY + i, 1, 1, 'rgba(93,111,74,.24)');
      }
      /* 石板错缝：暗线 + 上缘高光 + 下缘投影 */
      if (j % 19 === 0) {
        L(xx, deckY + 1, xx, deckY + deckH - 1, 'rgba(95,90,78,.46)', 1);
        L(xx + 1, deckY + 1, xx + 1, deckY + deckH - 1, 'rgba(255,255,255,.11)', 1);
        L(xx - 1, deckY + 1, xx - 1, deckY + deckH - 1, 'rgba(40,36,32,.14)', 1);
      }
    }
    /* 纵向错缝（俯视石板是两向错缝） */
    for (let i = 0; i < deckH; i += 13) {
      L(x - 8, deckY + i, x + w + 8, deckY + i, 'rgba(95,90,78,.20)', 1);
      const off = (Math.floor(i / 13) % 2) * 24;
      for (let j = 0; j < w + 16; j += 48)
        L(x - 8 + j + off, deckY + i, x - 8 + j + off, Math.min(deckY + deckH, deckY + i + 13), 'rgba(95,90,78,.18)', 1);
    }
    /* 桥面中央龙门石：旋转莲瓣纹 */
    R(cx - 9, deckY + deckH / 2 - 9, 18, 18, '#a5a092');
    FR(cx - 8, deckY + deckH / 2 - 8, 16, 16, 'rgba(217,180,91,.45)', 1);
    for (let k = 0; k < 8; k++) {
      const a1 = k * Math.PI / 4, my = deckY + deckH / 2;
      C(cx + Math.cos(a1) * 4, my + Math.sin(a1) * 4, 2, 'rgba(138,59,47,.28)');
      L(cx + Math.cos(a1) * 1.5, my + Math.sin(a1) * 1.5,
        cx + Math.cos(a1 + .16) * 5.5, my + Math.sin(a1 + .16) * 5.5, 'rgba(90,70,50,.34)', 1);
      R(cx + Math.cos(a1) * 6, my + Math.sin(a1) * 6, 1, 1, 'rgba(255,255,255,.32)');
    }
    C(cx, deckY + deckH / 2, 2.2, 'rgba(217,180,91,.75)');
    C(cx, deckY + deckH / 2, 1, '#fff0c8');

    /* ---------- ③ 南北两侧栏板望柱（俯视里是桥面上下两边） ---------- */
    for (let j = 6; j < w + 10; j += 18) {
      const px = x - 5 + j;
      [-1, 1].forEach(sgn => {
        const py = sgn < 0 ? deckY - 6 : deckY + deckH + 2;
        /* 栏板 */
        R(px, py, 14, 4, lite);
        R(px, py, 14, 1, 'rgba(255,255,255,.45)');
        R(px + 3, py + 2, 8, 1, 'rgba(111,108,96,.30)');
        /* 望柱与柱头 */
        R(px + 5, py - 3, 3, 11, stone);
        R(px + 4, py - 5, 5, 3, lite);
        C(px + 6.5, py - 6, 1.6, CT.gold);
        if (j % 36 === 6) { C(px + 6.5, py - 8, 2.4, lite); C(px + 5.5, py - 9, 1, dark); }
      });
    }
    R(x - 8, deckY - 8, w + 16, 2, dark);
    R(x - 8, deckY + deckH + 6, w + 16, 2, dark);

    /* ---------- ④ 东西两端桥头石阶与碑亭 ---------- */
    for (let k = 0; k < 4; k++) {
      const sx0 = x - 8 - k * 3, sx1 = x + w + 8 + k * 3;
      R(sx0 - 3, deckY - 2 - k, 3, deckH + 4 + k * 2, k % 2 ? lite : stone);
      R(sx1, deckY - 2 - k, 3, deckH + 4 + k * 2, k % 2 ? lite : stone);
      R(sx0 - 3, deckY - 2 - k, 3, 1, 'rgba(255,255,255,.28)');
    }
    const pavilion = (px, py) => {
      R(px - 11, py - 28, 22, 22, CT.wall);
      FR(px - 10, py - 27, 20, 20, 'rgba(120,110,90,.30)', 1);
      R(px - 8, py - 25, 16, 14, CT.dark);
      ctWindow(px - 6, py - 23, 12, 10, time);
      ctEave(px - 15, py - 36, 30, 9, time);
      R(px - 1, py - 6, 3, 6, CT.wood);
      R(px + 13, py - 9, 5, 12, stone);
      R(px + 12, py - 11, 7, 3, lite);
      TXT('記', px + 15.5, py - 7, 4.5, '#4a4030', 'center', true);
    };
    pavilion(x - 18, deckY + deckH + 6);
    pavilion(x + w + 18, deckY + deckH + 6);

    /* ---------- ⑤ 桥上行人（东西向走） ---------- */
    for (let i = 0; i < 3; i++) {
      const ph = (time * .035 + i * .33) % 1;
      const px = x + 14 + ph * (w - 28), py = deckY + deckH / 2 + (i % 2 ? -8 : 8);
      R(px - 1, py + 5, 3, 1, 'rgba(0,0,0,.20)');
      R(px - 1, py, 3, 5, ['#4b5680', '#7a6a9c', '#4b8fb5'][i]);
      R(px - 1, py, 3, 1, 'rgba(255,255,255,.16)');
      C(px, py - 2, 1.8, '#e8c9a8'); R(px - 2, py - 4, 4, 1, INK);
      R(px - 2, py + 1, 1, 3, '#4b5680'); R(px + 1, py + 1, 1, 3, '#4b5680');
      if (i === 1) { R(px + 2, py + 1, 1, 4, CT.gold); C(px + 2.5, py + 5, 1.4, CT.lantern); }
    }
    lantern(x - 2, deckY - 14, 3, time + (p.seed || 0), CT.lantern);
    lantern(x + w + 2, deckY - 14, 3, time + (p.seed || 0) + 1, CT.lantern);
    for (let k = 0; k < 5; k++)
      R(cx - 30 + Math.sin(time * 1.3 + k) * 7, waterY + 8 + k * 8, 16, 1, 'rgba(198,224,214,.14)');
  }

  /* ================= 临水护栏 =================
     遍历 build 生成的边缘段，在陆地侧画石望柱 + 上下横杆 + 金顶，
     每隔几段挂「水深 · 请勿靠近」小牌。桥口已被 ground 覆盖，不会挡路。 */
  function waterRails(p, time) {
    const segs = p.segments || [];
    segs.forEach((g, i) => {
      ctRail(g.x, g.y, g.len, g.vertical, time);
      if (i % 12 === 0 && g.len >= 48) {
        const wx = g.vertical ? g.x - 12 : g.x + g.len / 2 - 17;
        const wy = g.vertical ? g.y + g.len / 2 - 5 : g.y - 10;
        R(wx, wy, 34, 10, '#f4f1e4'); FR(wx + 1, wy + 1, 32, 8, '#b5503c', 1);
        TXT('水深 · 请勿靠近', wx + 17, wy + 2, 5.5, '#8a3b2f', 'center', true);
      }
    });
  }

  /* ================= 室外场景道具 ================= */
  function prop(ctx, p, t) {
    ctx0 = ctx;
    NIGHT = !!(t && t.night);
    AVOID = p.avoid || [];
    const time = t.time || 0;
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    /* 3.12 新区道具由专用模块绘制，老 kinds 分发完全不变 */
    if (PC.LuohuaExpansion && PC.LuohuaExpansion.handles(p.kind)) {
      PC.LuohuaExpansion.prop(ctx, p, t); return;
    }
    switch (p.kind) {
      case 'lhFacade': facade(ctx, p, time); break;
      case 'lhGroundDetail': groundDetail(x, y, w, h, time, p.seed || 1, p.dens, p.gf); break;
      case 'lhFine': fineProps(x, y, w, h, time, p.seed || 1); break;
      case 'lhWaterRail': waterRails(p, time); break;
      case 'lhMicro': microTexture(p, time); break;

      /* 侧向庙门 */
      case 'lhSideGate': sideGate(x, y, w, h, time, p); break;

      /* 黑色马路：车道线 / 斑马线 / 白箭头 / 黄字 / 来往车 / 井盖 / 路缘 */
      case 'lhRoadway': {
        R(x, y, w, h, '#33333c'); grit(x, y, w, h, '#4a4a58', .16);
        for (let i = 0; i < h; i += 22) R(x + w / 2 - 1, y + i, 2, 12, 'rgba(230,220,180,.45)');
        R(x + 2, y, 3, h, '#8c8c96'); R(x + w - 5, y, 3, h, '#8c8c96');
        [p.z1 || 10, p.z2 || 50].forEach(zy => {
          for (let k = 0; k < 6; k++) R(x + 3 + k * (w - 8) / 6, y + zy * T, (w - 10) / 9, 22, 'rgba(245,240,225,.88)');
          TXT('请注意来往车辆和行人', x + w / 2, y + zy * T - 16, 7, '#e8c04a', 'center', true);
        });
        /* 白箭头指向上方：迂龙南路 / 迂龙路 */
        const ay = y + 22 * T;
        R(x + w / 2 - 2, ay - 16, 4, 20, 'rgba(245,240,225,.9)');
        for (let k = 1; k <= 5; k++) R(x + w / 2 - k * 2 - 2, ay - 18 + k * 3, k * 4 + 4, 2, 'rgba(245,240,225,.9)');
        TXT('迂龙南路', x + 3, ay + 14, 7, GOLD, 'left', true);
        TXT('迂龙路', x + 3, ay + 24, 7, GOLD, 'left', true);
        for (let i = 0; i < 2; i++) {
          const cy = y + ((time * (i ? -14 : 18) + i * 300) % (h + 90) + h + 90) % (h + 90) - 45;
          const cx = x + (i ? w * .68 : w * .32);
          R(cx - 7, cy, 14, 22, i ? '#5b6b8c' : '#c9b89c');
          R(cx - 5, cy + 4, 10, 6, '#8fb8c8'); R(cx - 5, cy + 14, 10, 5, '#8fb8c8');
          R(cx - 5, cy - 2, 2, 3, GOLD); R(cx + 3, cy - 2, 2, 3, GOLD);
          R(cx - 5, cy + 21, 2, 2, '#e2564d'); R(cx + 3, cy + 21, 2, 2, '#e2564d');
          R(cx - 7, cy + 24, 14, 3, 'rgba(0,0,0,.20)');
        }
        /* 井盖与路缘阴影 */
        for (let i = 0; i < 3; i++) { C(x + 6 + (i % 2) * (w - 12), y + 120 + i * 230, 4, '#4b4b58'); C(x + 6 + (i % 2) * (w - 12), y + 120 + i * 230, 2, '#5e5e6c'); }
        break;
      }
      /* L 形水池：石栏 / 荷叶 / 荷灯 / 锦鲤 / 水面反光 */
      case 'lhPond': {
        R(x, y, w, h, '#2f5d5c');
        /* 三层不同速度的流动波纹 + 缓慢漂移的明暗带 */
        for (let layer = 0; layer < 3; layer++) {
          const spd = 5 + layer * 4, off = (time * spd + layer * 37) % 26;
          for (let i = -1; i < h / 9 + 1; i++) {
            const yy = y + i * 9 + layer * 3 + Math.sin(time * .8 + i * .6 + layer) * 2;
            const xx = x + 2 + ((i * 13 + layer * 7 + off) % Math.max(6, w - 4));
            R(xx, yy, 6 + layer * 3, 1, 'rgba(150,205,196,' + (.14 - layer * .03).toFixed(2) + ')');
            R(xx + 9, yy + 3, 4, 1, 'rgba(20,48,50,' + (.20 - layer * .04).toFixed(2) + ')');
          }
        }
        for (let k = 0; k < 3; k++) R(x + 2, y + h * .3 + k * (h * .16), w - 4, 2, 'rgba(16,42,44,.10)');
        /* 岸上灯笼在水里的碎影 */
        for (let i = 0; i < Math.max(2, Math.floor(h / 40)); i++) {
          const ry = y + 20 + i * 40;
          C(x + w / 2 - 6 + SIN(time * 1.1 + i) * 2, ry, 7, 'rgba(255,190,90,.09)');
          R(x + w / 2 - 10, ry + 3, 8, 1, 'rgba(255,220,140,.16)');
        }
        for (let i = 0; i < 7; i++) {
          const ly = y + 12 + i * (h - 24) / 6;
          C(x + w / 2 + SIN(i * 2) * 5, ly, 5, i % 2 ? CT.bamboo : '#4e7d55');
          R(x + w / 2 - 1, ly + 4, 2, 3, CT.bamboo);
          if (i % 3 === 0) C(x + w / 2 + 7, ly + 3, 2, CT.plum);
        }
        for (let i = 0; i < 3; i++) {
          const ly = y + ((time * 8 + i * 60) % h);
          C(x + w / 2 + SIN(time + i) * 6, ly, 3, 'rgba(255,210,120,.70)');
          C(x + w / 2 + SIN(time + i) * 6, ly, 6, 'rgba(255,190,80,.11)');
        }
        for (let i = 0; i < 4; i++) {
          const fy = y + 30 + i * 90 + SIN(time * 1.5 + i) * 5;
          const fx = x + 4 + ((time * 9 + i * 40) % Math.max(8, w - 8));
          C(fx, fy, 3, i % 2 ? '#c8443a' : '#f0e2c4'); R(fx - 4, fy - 1, 3, 2, 'rgba(200,228,220,.38)');
        }
        break;
      }
      /* 久稻河：横向深青碧水带 + 流动感 + 荷灯 + 乌篷船 + 石栏 */
      case 'lhRiver': {
        R(x, y, w, h, '#2b5659');
        /* 水在流：横向多条不同速度的流纹，随时间向右推 */
        for (let layer = 0; layer < 3; layer++) {
          const spd = 7 + layer * 6, off = (time * spd + layer * 53) % 34;
          for (let i = 0; i < h; i += 7) for (let j = -1; j < w / 34 + 1; j++) {
            const xx = x + j * 34 + off + layer * 9, yy = y + i + (j % 3) * 2 + layer * 2;
            R(xx, yy, 12 + layer * 5, 1, 'rgba(150,205,196,' + (.12 - layer * .025).toFixed(2) + ')');
            R(xx + 16, yy + 3, 7, 1, 'rgba(16,42,44,.16)');
          }
        }
        const band = (time * 4) % (w + 60) - 30;
        R(x + band, y + 2, 26, h - 4, 'rgba(16,42,44,.07)');
        R(x - 4, y, 4, h, STONE2); R(x + w, y, 4, h, STONE2);
        for (let i = 0; i < h; i += 16) { R(x - 6, y + i, 12, 3, STONE3); R(x + w - 6, y + i, 12, 3, STONE3); }
        for (let i = 0; i < 10; i++) {
          const ly = y + ((time * 6 + i * 61) % h), lx = x + 8 + (i * 17) % Math.max(8, w - 16);
          C(lx, ly, 7, 'rgba(255,190,80,.10)');
          R(lx - 3, ly - 2, 6, 4, '#d99b1f'); C(lx, ly - 2, 2, '#ffe9a8'); R(lx - 2, ly + 2, 4, 1, '#8a5b3b');
        }
        /* 岸边灯笼与红墙的倒影，随水纹错动 */
        for (let i = 0; i < 6; i++) {
          const iy = y + 12 + i * (h - 24) / 6, wob = Math.sin(time * 1.3 + i) * 3;
          R(x + 2 + wob, iy, 10, 2, 'rgba(182,32,38,.14)');
          C(x + 7 + wob, iy + 5, 5, 'rgba(255,190,90,.07)');
          R(x + w - 12 - wob, iy + 2, 9, 2, 'rgba(255,220,140,.14)');
        }
        const by = y + ((time * 9) % (h + 80)) - 40, bx = x + w / 2 + SIN(time * .7) * 6;
        R(bx - 14, by, 28, 6, WOOD2); R(bx - 11, by - 4, 22, 5, TILE2); R(bx - 8, by - 7, 16, 3, TILE);
        R(bx + 12, by - 6, 1, 12, WOOD); R(bx + 12, by + 3, 7, 1, WOOD); C(bx - 3, by - 2, 2, 'rgba(255,210,120,.75)');
        /* 船过留下一道尾波 */
        R(bx - 24, by + 8, 20, 1, 'rgba(180,220,212,.22)');
        R(bx + 6, by + 10, 18, 1, 'rgba(180,220,212,.16)');
        break;
      }
      case 'lhBridge': ctBridge(x, y, w, h, time, p); break;
      /* 红灯长廊 */
      case 'lhLanternHall': {
        const nPost = Math.max(3, Math.min(7, Math.round(w / 110)));
        const gap = (w - 24) / (nPost - 1);
        roof(x - 6, y - 6, w + 12, 9, TILE2);
        R(x, y + 5, w, 9, RED2); FR(x + 2, y + 7, w - 4, 5, GOLD2);
        for (let i = 0; i < w - 14; i += 26) { R(x + 6 + i, y + 8, 8, 3, GOLD3); R(x + 16 + i, y + 8, 6, 3, '#4b8fb5'); R(x + 24 + i, y + 8, 4, 3, '#4c7a4a'); }
        const postH = Math.min(h - 22, 48);
        for (let i = 0; i < nPost; i++) { const cx = x + 12 + i * gap; pillar(cx, y + 14, postH, RED); dougong(cx, y + 10, 20); R(cx - 7, y + 14 + postH - 4, 14, 4, STONE2); }
        const nL = Math.max(4, Math.min(16, Math.round(w / 46))), lg = (w - 28) / (nL - 1);
        for (let i = 0; i < nL; i++) {
          const lx = x + 14 + i * lg; L(lx, y + 14, lx, y + 22, GOLD2);
          lantern(lx, y + 29, 6, time * 1.2 + i * .6 + (p.seed || 0), i % 3 === 0 ? RED3 : RED);
          C(lx, y + h - 6, 9, 'rgba(255,190,90,.07)');
        }
        R(x + 4, y + h - 3, w - 8, 2, 'rgba(182,32,38,.30)');
        break;
      }
      case 'lhBunting': {
        /* 唐人街灯笼串：钢索分段画，遇到立面/重檐就断开，不再穿模 */
        const n = Math.max(4, Math.floor(w / 26));
        for (let i = 0; i < n; i++) {
          const ax = x + i * w / n, bx = x + (i + 1) * w / n;
          if (!onFacade((ax + bx) / 2, y + 4)) L(ax, y + 4, bx, y + 4, CT.dark, 1);
        }
        for (let i = 0; i <= n; i++) {
          const bx = x + i * w / n;
          if (onFacade(bx, y + 12)) continue;
          R(bx - 1, y, 2, 6, CT.gold);
          if (i < n) {
            lantern(bx, y + 12, 4.5, time * 1.2 + i * .6 + (p.seed || 0), i % 3 ? CT.lantern : '#d05a44');
            C(bx, y + 22 + SIN(time * 2 + i) * 1.2, 1.5, CT.gold);
          }
        }
        /* 下沿霓虹细线：都市感 */
        const pulse = .35 + SIN(time * 2 + (p.seed || 0)) * .15;
        R(x + 2, y + 26, w - 4, 1, 'rgba(79,184,168,' + pulse.toFixed(2) + ')');
        break;
      }
      case 'lhParade': {
        /* 唐人街节庆提灯队：人提宫灯缓行，不做舞龙大集 */
        const n = Math.max(4, Math.floor(w / 26));
        for (let i = 0; i < n; i++) {
          const bx = x + 10 + i * (w - 20) / (n - 1), by = y + h / 2 + SIN(time * 1.4 + i * .8) * 3;
          if (onFacade(bx, by) || onFacade(bx, by + 12)) continue;
          R(bx - 4, by + 12, 8, 2, 'rgba(0,0,0,.18)');
          R(bx - 3, by + 2, 6, 10, ['#4b5680', '#7a6a9c', '#4b8fb5', '#c05b86'][i % 4]);
          C(bx, by - 2, 3.5, '#e8c9a8'); R(bx - 4, by - 6, 8, 3, INK);
          R(bx + 4, by + 1, 1, 7, CT.gold);
          lantern(bx + 8, by + 5, 3, time * 1.1 + i, CT.lantern);
          C(bx + 8, by + 12, 5, 'rgba(255,190,90,.07)');
        }
        break;
      }
      case 'lhCrowd': {
        const n = p.n || 8;
        for (let i = 0; i < n; i++) {
          const cx = x + 8 + ((i * 37 + (p.seed || 0) * 13) % Math.max(10, w - 16));
          const cy = y + 10 + ((i * 53) % Math.max(10, h - 16));
          if (onFacade(cx, cy) || onFacade(cx, cy + 12)) continue;
          const bob = SIN(time * 2 + i * 1.3) * 1.2;
          const col = ['#b62026', '#4b8fb5', '#c05b86', '#d99b1f', '#4c7a4a', '#7a6a9c', '#e888a8'][i % 7];
          R(cx - 3, cy + 12 + bob, 7, 2, 'rgba(0,0,0,.18)');
          R(cx - 3, cy + 2 + bob, 6, 11, col); C(cx, cy - 2 + bob, 3.5, '#e8c9a8');
          R(cx - 4, cy - 6 + bob, 8, 3, i % 3 ? INK : '#4a3a30');
          R(cx - 3, cy + 4 + bob, 6, 1, 'rgba(255,255,255,.12)');
          R(cx - 5, cy + 4 + bob + (i % 2 ? .5 : -.5), 2, 7, col);
          R(cx + 3, cy + 4 + bob + (i % 2 ? -.5 : .5), 2, 7, col);
          C(cx - 1.4, cy - 2 + bob, .7, INK); C(cx + 1.4, cy - 2 + bob, .7, INK);
          if (i % 3 === 0) R(cx + 4, cy + 6 + bob, 4, 5, PAPER);
          if (i % 4 === 1) { L(cx + 5, cy + 2 + bob, cx + 5, cy + 7 + bob, GOLD2); C(cx + 5, cy + 8 + bob, 2.5, RED); }
          if (i % 5 === 2) { L(cx - 5, cy - 1 + bob, cx - 5, cy + 6 + bob, '#d99b1f', 1); for (let k = 0; k < 3; k++) C(cx - 5, cy + k * 2.5, 2, '#e2564d'); }
        }
        break;
      }
      case 'lhPetals': {
        for (let i = 0; i < 24; i++) {
          const px = x + ((i * 71 + time * (8 + i % 5)) % w), py = y + ((i * 47 + time * (5 + i % 4)) % h);
          const a = .20 + SIN(time * 1.6 + i) * .14;
          if (i % 4 === 0) { C(px, py, 2, 'rgba(255,210,120,' + a.toFixed(2) + ')'); C(px, py, 5, 'rgba(255,190,80,.06)'); }
          else R(px, py, 2, 2, 'rgba(255,' + (150 + i % 60) + ',190,' + a.toFixed(2) + ')');
        }
        for (let i = 0; i < 12; i++) {
          const px2 = x + ((i * 97 + time * 3) % w), py2 = y + ((i * 61 + time * 4) % h);
          R(px2, py2, 3, 2, 'rgba(182,32,38,' + (.14 + SIN(time * 2 + i) * .09).toFixed(2) + ')');
        }
        for (let i = 0; i < 6; i++) {
          const bx = x + 30 + ((i * 97) % Math.max(40, w - 60)), by = y + h - ((time * 7 + i * 90) % (h + 30));
          C(bx, by, 8, 'rgba(255,190,90,.09)'); R(bx - 3, by - 4, 6, 7, 'rgba(255,170,80,.55)'); C(bx, by + 1, 1.5, GOLD3);
        }
        break;
      }
      case 'lhSignboard': {
        R(x + w / 2 - 2, y + 8, 4, h - 8, WOOD2);
        R(x, y, w, 14, PAPER); FR(x + 2, y + 2, w - 4, 10, '#8a5b3b');
        TXT(p.text || '我在落华城等你', x + w / 2, y + 3, p.size || 8, INK, 'center', true);
        R(x + w / 2 - 8, y + h - 2, 16, 3, STONE2);
        break;
      }
      case 'lhStatue': {
        R(x + w / 2 - 26, y + h - 20, 52, 18, STONE2); R(x + w / 2 - 30, y + h - 4, 60, 4, STONE);
        for (let i = 0; i < 3; i++) {
          const by = y + h - 22 - i * 18;
          R(x + w / 2 - 22 + i * 2, by, 44 - i * 4, 14, i % 2 ? '#e8e0cc' : PAPER);
          for (let k = 0; k < 4; k++) L(x + w / 2 - 16 + i * 2, by + 4 + k * 2, x + w / 2 + 14 - i * 2, by + 4 + k * 2, 'rgba(90,70,50,.35)');
          C(x + w / 2 - 22 + i * 2, by + 7, 7, i % 2 ? '#e8e0cc' : PAPER);
        }
        R(x + w / 2 - 20, y + h - 34, 40, 12, STONE3);
        TXT('学海无终', x + w / 2, y + h - 32, 8, INK, 'center', true);
        R(x + w / 2 - 3, y + 2, 6, 8, GOLD2);
        break;
      }
      case 'lhIncense': {
        R(x + w / 2 - 9, y + h - 12, 18, 10, '#6b6f8c'); R(x + w / 2 - 11, y + h - 14, 22, 3, GOLD2);
        R(x + w / 2 - 6, y + h - 4, 12, 4, STONE2); C(x + w / 2, y + h - 18, 7, '#8a7440');
        for (let i = 0; i < 3; i++) {
          const yy = y + h - 24 - i * 7 - (time * 8 % 7);
          C(x + w / 2 + SIN(time * 1.4 + i) * 4, yy, 3 - i * .5, 'rgba(240,232,210,' + (.30 - i * .07).toFixed(2) + ')');
        }
        break;
      }
      case 'lhPaifang': {
        pillar(x + 8, y + 8, h - 12); pillar(x + w - 8, y + 8, h - 12);
        R(x, y + 12, w, 8, RED); FR(x + 2, y + 13, w - 4, 6, GOLD2);
        roof(x - 8, y, w + 16, 11, TILE2);
        plaque(x + w / 2, y + 22, Math.min(w - 20, 80), 16, p.text || '落华城', 10);
        lanternRow(x + 20, y + 44, 3, (w - 40) / 2, 4, time, p.seed || 0);
        break;
      }
      case 'lhWishDock': {
        R(x, y + h - 10, w, 10, WOOD2);
        for (let i = 0; i < w; i += 12) L(x + i, y + h - 10, x + i, y + h, WOOD);
        R(x + w / 2 - 14, y + h - 22, 28, 12, STONE3);
        plaque(x + w / 2, y + h - 38, 56, 13, '放河灯', 8);
        for (let i = 0; i < 4; i++) {
          const ly = y + h - 16 + SIN(time * 1.3 + i) * 2;
          C(x + 12 + i * 18, ly, 3, '#e8a83a'); C(x + 12 + i * 18, ly, 6, 'rgba(255,190,80,.15)');
        }
        lampPost(x + 6, y + h - 10, time); lampPost(x + w - 6, y + h - 10, time + 2);
        break;
      }
      case 'lhWallSeg': {
        R(x, y, w, h, '#a83a34');
        for (let i = 0; i < w; i += 14) L(x + i, y + 4, x + i, y + h, 'rgba(70,18,18,.25)');
        L(x, y + h / 2, x + w, y + h / 2, 'rgba(70,18,18,.25)');
        R(x - 3, y - 5, w + 6, 6, TILE2); R(x - 3, y - 7, w + 6, 2, TILE3);
        lanternRow(x + 10, y - 12, Math.max(2, Math.floor(w / 40)), Math.max(24, w / 3), 3, time, p.seed || 0);
        break;
      }
      case 'lhStage': {
        R(x, y + 14, w, h - 14, WOOD2); R(x, y + 10, w, 6, WOOD3);
        for (let i = 0; i < w; i += 16) L(x + i, y + 16, x + i, y + h, 'rgba(0,0,0,.18)');
        R(x + 4, y - 20, w - 8, 34, RED2);
        for (let i = 0; i < w - 8; i += 12) L(x + 4 + i, y - 18, x + 4 + i, y + 12, 'rgba(255,210,90,.16)');
        FR(x + 7, y - 17, w - 14, 28, GOLD2);
        TXT(p.name || '庙会戏台', x + w / 2, y - 8, 11, GOLD3, 'center', true);
        roof(x - 8, y - 30, w + 16, 10, TILE2);
        pillar(x + 6, y - 22, 36); pillar(x + w - 6, y - 22, 36);
        C(x + 18, y + h - 16, 7, GOLD2); C(x + 18, y + h - 16, 4, '#e8c04a');
        C(x + w - 18, y + h - 16, 7, PAPER); C(x + w - 18, y + h - 16, 3, RED);
        for (let i = 0; i < 3; i++) {
          const fx = x + w / 2 - 20 + i * 20; C(fx, y + h - 26, 6, i % 2 ? '#f0e2c4' : '#e2564d');
          R(fx - 3, y + h - 26, 6, 2, INK); C(fx - 2, y + h - 28, 1, INK); C(fx + 2, y + h - 28, 1, INK);
        }
        lanternRow(x + 12, y - 34, Math.max(3, Math.floor(w / 36)), Math.max(24, w / 4), 3, time, 3);
        break;
      }
      case 'lhLampPost': lampPost(x + w / 2, y + h, time); break;
      case 'lhLion': lion(x + w / 2, y + h - 8, p.flip); break;
      case 'lhTree': tree(x + w / 2, y + h - 4, p.tree || 'ginkgo', p.seed || 0, time); break;
      case 'lhRailing': railing(x, y, p.vertical ? h : w, !!p.vertical); break;
      /* 兼容旧 kind，老存档 / 老测试仍能画 */
      case 'lhGate': sideGate(x, y, w, h, time, { holeH: 60 }); break;
      case 'lhInn': facade(ctx, Object.assign({}, p, { style: 'inn' }), time); break;
      case 'lhAcademy': facade(ctx, Object.assign({}, p, { style: 'academy' }), time); break;
      case 'lhOffice': facade(ctx, Object.assign({}, p, { style: 'office' }), time); break;
      case 'lhMetro': facade(ctx, Object.assign({}, p, { style: 'station' }), time); break;
      case 'lhShop': facade(ctx, p, time); break;
      case 'lhStall': facade(ctx, Object.assign({}, p, { style: 'stall' }), time); break;
    }
  }

  /* ---------------- 外售摊位数据 ---------------- */
  /* ==================================================================
     3.16 落华城商品物品化：窗口买下的是一件真东西，进背包、能使用。
     tag==='food' 的会被 PC.Body.onEat 记为进食；其余是道具 / 读物。
     注册进 PC.ITEMS，因此商品图、背包 B/I、导存档、極刻都自动认得。
     ================================================================== */
  const LH_ITEMS = {
    lhFish:      { name: '腌鱼一尾', price: 18, desc: '华湖鱼获窗口买的，竹棚下风干过', eff: { mood: 4, stamina: 6 }, tag: 'food' },
    lhXiaolong:  { name: '小笼一屉', price: 12, desc: '陶氏华门小笼，三层竹蒸笼里刚出来', eff: { mood: 5, stamina: 9 }, tag: 'food' },
    lhTanghulu:  { name: '糖葫芦一串', price: 8, desc: '糖壳亮得能照见灯笼', eff: { mood: 6, stamina: 3 }, tag: 'food' },
    lhTangyuan:  { name: '汤圆一碗', price: 10, desc: '一碗汤圆，热汽往上飘', eff: { mood: 5, stamina: 7 }, tag: 'food' },
    lhChicken:   { name: '迂龙三黄鸡', price: 32, desc: '迂龙大排档 · 落华城分号今日爆款', eff: { mood: 14, stamina: 32 }, tag: 'food' },
    lhRiceWine:  { name: '米酿一坛', price: 14, desc: '陶坛口封着红布，标签写「落花时节」', eff: { mood: 6, stamina: 4 }, tag: 'food' },
    lhPostcard:  { name: '落华城明信片', price: 20, desc: '画着城门与三座桥，背面留了印章位', eff: { mood: 5, knowledge: 3 }, tag: 'read' },
    lhOldBook:   { name: '旧书一册', price: 24, desc: '博参书舍窗下那一摞里抽的', eff: { mood: 3, knowledge: 5 }, tag: 'read' },
    lhSoup:      { name: '热汤一碗', price: 9, desc: '落华汤铺，檐下金铃响一声端一碗', eff: { mood: 4, stamina: 8 }, tag: 'food' },
    lhSugarPaint:{ name: '糖画一支', price: 6, desc: '小铜勺在石板上走的龙 / 兔 / 灯笼', eff: { mood: 7, knowledge: 1 }, tag: 'food' },
    lhDoughFig:  { name: '面人一个', price: 7, desc: '戴官帽的小人，彩色面团捏的', eff: { mood: 6, knowledge: 2 }, tag: 'gear' },
    lhRiverLamp: { name: '荷灯一盏', price: 5, desc: '纸荷灯，去久稻河边放了许个愿', eff: { mood: 7 }, tag: 'gear' },
    /* 3.12 新区国风食肆四样 */
    lhLakeSkewer:{ name: '湖鲜炸串', price: 12, desc: '南洋湖东岸现炸，竹签上还挂着一点热油', eff: { mood: 6, stamina: 8 }, tag: 'food' },
    lhLotusRoot: { name: '桂花糖藕', price: 10, desc: '糯米塞得实，浇一勺桂花糖', eff: { mood: 6, stamina: 6 }, tag: 'food' },
    lhPearSoup:  { name: '热梨汤', price: 8, desc: '铜壶一直温着，碗沿搭片薄荷叶', eff: { mood: 4, stamina: 9 }, tag: 'food' },
    lhCrabPastry:{ name: '蟹粉酥两只', price: 14, desc: '酥皮一碰就掉渣，油纸包印着落华城', eff: { mood: 7, stamina: 7 }, tag: 'food' },
    /* 3.8 老字号菜单 */
    lhWokNoodle: { name: '大排档炒面', price: 16, desc: '锅气很足，坐在塑料凳上吃', eff: { mood: 8, stamina: 22 }, tag: 'food' },
    lhSkewers:   { name: '烤串一把', price: 16, desc: '炭炉上翻两回，辣子自己加', eff: { mood: 5, stamina: 8 }, tag: 'food' },
    lhDraftBeer: { name: '扎啤一杯', price: 8, desc: '刚接好，杯壁还挂着水珠', eff: { mood: 6, stamina: 4 }, tag: 'food' }
  };
  if (PC.ITEMS) Object.assign(PC.ITEMS, LH_ITEMS);
  /* 摊位 → 物品 id：没写的一律按名字兜底，不会买空 */
  const LH_ITEM_OF = {
    '华湖鱼获': 'lhFish', '陶氏华门小笼': 'lhXiaolong', '落华城特色糖葫芦': 'lhTanghulu',
    '落华城汤圆': 'lhTangyuan', '迂龙大排档': 'lhChicken', '落花米酿': 'lhRiceWine',
    '华城文创': 'lhPostcard', '博参书舍': 'lhOldBook', '落华汤铺': 'lhSoup',
    '糖画摊': 'lhSugarPaint', '面人摊': 'lhDoughFig', '荷灯摊': 'lhRiverLamp',
    '湖鲜炸串': 'lhLakeSkewer', '桂花糖藕': 'lhLotusRoot', '梨汤小铺': 'lhPearSoup', '蟹粉酥': 'lhCrabPastry'
  };
  const itemOf = key => LH_ITEM_OF[key] || (BOOTHS[key] && LH_ITEM_OF[BOOTHS[key].name]) || null;

  const BOOTHS = {
    '华湖鱼获': { name: '华湖鱼获', en: 'HUA LAKE FISH', sign: '鱼', goods: 'fish', cloth: '#2f6fb5',
      blurb: '卖腌制鱼与鱼类菜肴。竹棚下挂着一排风干鱼，窗口买一份；推门进去还能看冰台与风干架。',
      price: 18, item: '腌鱼一尾', eff: { mood: 4, stamina: 6 } },
    '陶氏华门小笼': { name: '陶氏华门小笼', en: 'TAO SHI XIAO LONG', sign: '笼', goods: 'bun', cloth: '#d9a026',
      blurb: '售卖特色小笼、面条馄饨，落华城特色老字号。三层竹蒸笼摞着，白气把幌子熏得发黄。',
      price: 12, item: '小笼一屉', eff: { mood: 5, stamina: 9 } },
    '落华城特色糖葫芦': { name: '落华城特色糖葫芦', en: 'CANDIED HAWTHORN', sign: '糖', goods: 'tanghulu', cloth: '#4caf7d',
      blurb: '窗口外售一串，也能进店看熬糖的铜锅。草靶上六串糖葫芦，糖壳亮得能照见灯笼。',
      price: 8, item: '糖葫芦一串', eff: { mood: 6, stamina: 3 } },
    '落华城汤圆': { name: '落华城汤圆', en: 'LUOHUA TANGYUAN', sign: '圆', goods: 'bowl', soup: '#f0e2c4', cloth: '#4fb8d8',
      blurb: '一碗汤圆，热汽往上飘。窗口外挂着「团圆」两字的小木牌。',
      price: 10, item: '汤圆一碗', eff: { mood: 5, stamina: 7 } },
    '迂龙大排档': { name: '迂龙大排档', en: 'YULONG GRAND RESTAURANT', sign: '宴', goods: 'skewer', cloth: '#a51e22',
      blurb: '气派的中华老字号落华城分号：金色琉璃重檐、两根盘龙红柱、石狮与大红灯笼。今日爆款是迂龙三黄鸡，32 元一份，客栈里边请。灯笼底下的桌子，天黑以后翻得最慢。',
      price: 32, item: '迂龙三黄鸡', eff: { mood: 14, stamina: 32 } },
    '落花米酿': { name: '落花米酿', en: 'LUOHUA RICE WINE', sign: '酿', goods: 'jar', cloth: '#5b4fb3',
      blurb: '无室内，仅外售。陶坛口封着红布，标签上写着「落花时节」。',
      price: 14, item: '米酿一坛', eff: { mood: 6, stamina: 4 } },
    '华城文创': { name: '华城文创', en: 'HUACHENG CRAFTS', sign: '文', goods: 'craft', cloth: '#e2564d',
      blurb: '一排小木牌、书签与明信片，画着落华城的城门与三座桥；店里有整面明信片墙和印章台。',
      price: 20, item: '落华城明信片', eff: { mood: 5, knowledge: 3 } },
    '博参书舍': { name: '博参书舍', en: 'BOCAN BOOKS', sign: '书', goods: 'book', cloth: '#5fb39a',
      blurb: '可供坐下阅读，买书休憩。窗下码着一摞旧书，门口摆了两条长凳。',
      price: 24, item: '旧书一册', eff: { mood: 3, knowledge: 5 } },
    '落华汤铺': { name: '落华汤铺', en: 'LUOHUA SOUP', sign: '汤', goods: 'bowl', soup: '#d9a05a', cloth: '#d99b1f',
      blurb: '自由发挥补的一间外售小铺：一碗热汤、两张长凳，檐下挂着金铃。',
      price: 9, item: '热汤一碗', eff: { mood: 4, stamina: 8 } },
    '糖画摊': { name: '糖画摊', en: 'SUGAR PAINTING', sign: '画', goods: 'skewer', cloth: '#e888a8',
      blurb: '自由发挥补的摊位：小铜勺在石板上走，转出龙、兔与灯笼，孩子围了一圈。',
      price: 6, item: '糖画一支', eff: { mood: 7, knowledge: 1 } },
    '面人摊': { name: '面人摊', en: 'DOUGH FIGURINE', sign: '面', goods: 'craft', cloth: '#4b8fb5',
      blurb: '自由发挥补的摊位：彩色面团在指间一捏，就是个戴官帽的小人。',
      price: 7, item: '面人一个', eff: { mood: 6, knowledge: 2 } },
    '荷灯摊': { name: '荷灯摊', en: 'RIVER LANTERN', sign: '灯', goods: 'jar', cloth: '#c05b86',
      blurb: '自由发挥补的摊位：纸荷灯一盏盏码着，买一盏去久稻河边放了许个愿。',
      price: 5, item: '荷灯一盏', eff: { mood: 7 } }
  };

  /* ---------------- 外售窗口面板 ---------------- */
  function buy(pt) {
    const key = pt.booth || pt.label;
    const b = BOOTHS[key] || BOOTHS['落华城汤圆'];
    const d = PC.State.d();
    if (PC.Audio) PC.Audio.sfx('doorBell');
    let h = '<div class="lh-booth"><div class="lh-booth-hero"><span class="lh-en">◈ ' + U.escape(b.en) + ' · 仅窗口外售</span>' +
      '<b>' + U.escape(b.name) + '</b><small>' + U.escape(b.blurb) + '</small></div>';
    const iid = itemOf(key);
    h += '<div class="lh-booth-card"><span class="lh-tag">今日外售</span>' +
      (iid ? '<canvas class="shop-art lh-booth-art" data-art="' + iid + '" title="' + U.escape(b.item) + '"></canvas>' : '') +
      '<b>' + U.escape(b.item) + '</b>' +
      '<div class="lh-price">¥ ' + b.price + '</div>' +
      '<div class="lh-eff">' + Object.keys(b.eff).map(k =>
        ({ mood: '心情', stamina: '体力', knowledge: '学识', fitness: '体魄' })[k] + ' +' + b.eff[k]).join('　·　') + '</div></div>';
    h += '<div class="lh-note">窗口买一份会放进背包，按 B / I 打开背包趁热吃；也可以推门进店，里面有细看点和店内见闻。</div>';
    h += '<div class="ph-ops"><button class="mini lh-buy-btn" data-lhbuy="' + U.escape(key) + '">买一份 · ¥' + b.price + '</button>' +
      (iid ? '<button class="mini" data-lheat="' + iid + '">吃掉背包里的' + U.escape(b.item) + '</button>' : '') +
      '<button class="mini" data-lhclose="1">逛完了</button></div>';
    h += '<div class="lh-msg" id="lhMsg"></div></div>';
    PC.UI.openPanel('🏮 ' + b.name + ' · 外售窗口', h,
      '<span>落华城 · 庙会集市</span><span>无室内，仅窗口外售</span>');
  }
  function doBuy(key) {
    const b = BOOTHS[key]; if (!b) return;
    const d = PC.State.d(), iid = itemOf(key);
    if (d.money < b.price) {
      const m = $('lhMsg'); if (m) m.textContent = '零钱不够，摊主笑着摆了摆手。';
      if (PC.Audio) PC.Audio.sfx('error'); return;
    }
    PC.State.change('money', -b.price);
    /* 3.16：买下的是一件真东西，进背包；效果等玩家使用时才结算 */
    if (iid) {
      PC.State.addItem(iid, 1);
      d.stats.bought = (d.stats.bought || 0) + 1;
      if (PC.Play && PC.Play.mark) { PC.Play.mark('bought'); PC.Play.mark('item', iid); }
    } else if (key === '华城文创' && PC.State.addItem) PC.State.addItem('postcard');
    PC.State.logMsg('在落华城 ' + b.name + ' 窗口买了 ' + b.item + '，' +
      (iid && PC.ITEMS[iid] && PC.ITEMS[iid].tag === 'food' ? '趁热放进背包' : '已放进背包') + '。');
    if (PC.UI.updateHUD) PC.UI.updateHUD();
    if (PC.UI.toast) PC.UI.toast('买下 ' + b.item + ' · 已放进背包（B / I 使用）');
    if (PC.Audio) PC.Audio.sfx('coin');
    const m = $('lhMsg');
    if (m) m.textContent = '✓ ' + b.item + ' 已放进背包' + (d.bag[iid] > 1 ? '（现有 ' + d.bag[iid] + ' 份）' : '') +
      (iid && PC.ITEMS[iid] && PC.ITEMS[iid].tag === 'food' ? '，按「吃掉」或 B 打开背包食用。' : '，按 B / I 打开背包使用。');
    PC.State.save();
  }
  /* 3.16：购买页当场吃一份，走通用 useItem → applyEff → Body.onEat */
  function eatNow(iid) {
    const r = PC.State.useItem(iid), m = $('lhMsg');
    if (!r) return;
    if (m) m.textContent = r.ok ? '✓ ' + r.msg + (PC.Body && PC.Body.hungerName ? ' · ' + PC.Body.hungerName() : '')
                                : r.msg;
    if (r.ok) {
      if (PC.UI.updateHUD) PC.UI.updateHUD();
      if (PC.UI.toast) PC.UI.toast(r.msg);
      PC.State.save();
    } else if (PC.Audio) PC.Audio.sfx('error');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.lhbuy) { doBuy(b.dataset.lhbuy); return; }
    if (b.dataset.lheat) { eatNow(b.dataset.lheat); return; }
    if (b.dataset.lhclose) { PC.UI.closePanel(); return; }
  });

  /* ---------------- 石砖苔藓、青石板等地面交给 world.tile ---------------- */
  /* ---------------- 场景搭建（按设计图色块平面稿） ---------------- */
  /* 3.12 扩图：老街区 0..95 / 0..63 坐标一字未动，新区接在东边与南边 */
  const MAP_W = 132, MAP_H = 88;
  function build() {
    const s = {
      id: 'luohua', w: MAP_W, h: MAP_H,
      ground: [], solid: [], buildings: [], billboards: [], screens: [], decos: [],
      props: [], points: [], npcs: [], pickups: [],
      spawn: { x: 20 * T, y: 28 * T }, label: '落华城 · LUOHUA CITY · 古镇街区',
      /* 3.9 观感：1.5 倍看整条街，不糊也不贴脸；按 V 可切回 2 倍细看 */
      zoom: 1.5,
      shop: null, indoor: false, floorColor: null
    };
    for (let y = 0; y < MAP_H; y++) {
      s.ground.push(new Array(MAP_W).fill('lhStone'));
      s.solid.push(new Array(MAP_W).fill(0));
    }
    const F = (r, v) => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (s.ground[y] && x >= 0 && x < MAP_W) s.ground[y][x] = v; };
    const S = (r, v) => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (s.solid[y] && x >= 0 && x < MAP_W) s.solid[y][x] = v; };
    const P = (a) => s.points.push(Object.assign({ taken: false, x: (a.tx + .5) * T, y: (a.ty + .5) * T }, a));
    FACADE_RECTS = [];
    const PR = (a) => {
      s.props.push(a);
      if (a.kind === 'lhFacade' || a.kind === 'lhStall')
        FACADE_RECTS.push({ x: a.x * T, y: a.y * T, w: (a.w || 1) * T, h: (a.h || 1) * T });
      else if (a.kind === 'lhFine' || a.kind === 'lhGroundDetail' ||
               a.kind === 'lhCrowd' || a.kind === 'lhParade') a.avoid = FACADE_RECTS.slice();
    };
    const NPC = (name, col, tx, ty, path) => s.npcs.push({
      name, color: col, x: (tx + .5) * T, y: (ty + .5) * T,
      path: (path || []).map(q => ({ x: (q[0] + .5) * T, y: (q[1] + .5) * T })),
      pi: 0, wait: 0, dir: 0, frame: 0, id: 'npc' + s.npcs.length
    });
    /* --- 地面：按图纸的 L 形水池 / 黑色马路 / 灰砖空地 / 青石广场 --- */
    F({ x: 0, y: 0, w: MAP_W, h: MAP_H }, 'lhStone');
    F({ x: 7, y: 0, w: 4, h: MAP_H }, 'lhRoad');                 // 黑色马路（有来往车辆）
    F({ x: 11, y: 0, w: 3, h: MAP_H }, 'lhWalk');                 // 石砖苔藓人行街道
    F({ x: 14, y: 0, w: 3, h: 19 }, 'lhWater');                   // 水池竖带（庙门以上）
    F({ x: 14, y: 35, w: 3, h: 29 }, 'lhWater');                  // 水池竖带（庙门以下）
    F({ x: 14, y: 19, w: 3, h: 16 }, 'lhBrick');                  // 庙门所在段：砖路
    F({ x: 14, y: 0, w: 82, h: 4 }, 'lhWater');                   // 水池横带（上沿）
    F({ x: 17, y: 4, w: 2, h: 60 }, 'lhBrick');                   // 砖路（门内侧）
    F({ x: 19, y: 10, w: 54, h: 3 }, 'lhBrick');
    F({ x: 19, y: 28, w: 54, h: 3 }, 'lhBrick');
    F({ x: 19, y: 50, w: 54, h: 3 }, 'lhBrick');
    F({ x: 19, y: 55, w: 54, h: 4 }, 'lhWater');                  // 底排水池（南留 4 格岸）
    F({ x: 19, y: 4, w: 54, h: 6 }, 'lhPlaza');                    // 小吃街上方灰地
    F({ x: 19, y: 13, w: 54, h: 15 }, 'lhPlaza');
    F({ x: 19, y: 31, w: 54, h: 19 }, 'lhPlaza');
    F({ x: 19, y: 53, w: 54, h: 7 }, 'lhPlaza');
    F({ x: 73, y: 4, w: 23, h: 60 }, 'lhPlaza');
    F({ x: 70, y: 4, w: 6, h: 56 }, 'lhWater');                   // 久稻河主干：南北向竖河
    F({ x: 73, y: 20, w: 23, h: 8 }, 'lhWater');                   // 东向支流（上）
    F({ x: 73, y: 42, w: 23, h: 8 }, 'lhWater');                   // 东向支流（下）
    /* 水域不可走 */
    F({ x: 14, y: 0, w: 82, h: 4 }, 'lhWater');
    S({ x: 14, y: 0, w: 82, h: 4 }, 1);
    S({ x: 14, y: 0, w: 3, h: 19 }, 1);
    S({ x: 14, y: 35, w: 3, h: 29 }, 1);
    S({ x: 19, y: 55, w: 54, h: 4 }, 1);
    S({ x: 70, y: 4, w: 6, h: 56 }, 1);
    S({ x: 73, y: 20, w: 23, h: 8 }, 1);
    S({ x: 73, y: 42, w: 23, h: 8 }, 1);
    /* 三座桥：东西向横跨南北向竖河（设计图里是尖朝北的楔形）。
       通道沿底边东西贯通，两端各接 2 格岸，真的能从西岸走到东岸。 */
    [{ x: 68, y: 16, w: 12, h: 6 }, { x: 68, y: 36, w: 12, h: 6 },
     { x: 68, y: 52, w: 12, h: 6 }].forEach(b => {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
        s.solid[y][x] = 0; s.ground[y][x] = 'lhStone';
      }
    });
    /* 侧向庙门的门洞：东西向通道，必须能走 */
    for (let y = 26; y < 31; y++) for (let x = 11; x < 20; x++) { s.solid[y][x] = 0; s.ground[y][x] = 'lhStone'; }
    /* 边界 */
    for (let x = 0; x < MAP_W; x++) { s.solid[0][x] = 1; s.solid[MAP_H - 1][x] = 1; }
    for (let y = 0; y < MAP_H; y++) { s.solid[y][0] = 1; s.solid[y][MAP_W - 1] = 1; }

    /* --- 亚像素材质：必须最先铺，立面与街具压在它上面 --- */
    PR({ kind: 'lhMicro', x: 0, y: 0, w: MAP_W, h: MAP_H, ground: s.ground.map(r => r.slice()) });

    /* --- 左侧：两个地铁站口 / 商务总部 / 马路 / 苔藓街道 / L 形水池 --- */
    PR({ kind: 'lhFacade', x: 0, y: 1, w: 7, h: 9, style: 'station', no: '1 号口', name: '落华城地铁站 1 号口' });
    PR({ kind: 'lhFacade', x: 0, y: 54, w: 7, h: 9, style: 'station', no: '2 号口', name: '落华城地铁站 2 号口' });
    PR({ kind: 'lhFacade', x: 0, y: 20, w: 7, h: 23, style: 'office', name: '迂广地铁商务总部' });
    PR({ kind: 'lhRoadway', x: 7, y: 0, w: 4, h: 64, z1: 10, z2: 50 });
    PR({ kind: 'lhPond', x: 14, y: 4, w: 3, h: 15 });
    PR({ kind: 'lhPond', x: 14, y: 35, w: 3, h: 25, noRail: true });
    PR({ kind: 'lhPond', x: 17, y: 0, w: 79, h: 4, noRail: true, horizontal: true });
    PR({ kind: 'lhLampPost', x: 11, y: 16, w: 2, h: 4 });
    PR({ kind: 'lhLampPost', x: 11, y: 44, w: 2, h: 4 });

    /* --- 侧向庙门：竖着的红色窄条，玩家从西向东横穿门洞 --- */
    PR({ kind: 'lhSideGate', x: 14, y: 19, w: 3, h: 16, holeH: 80, name: '庙门' });
    PR({ kind: 'lhIncense', x: 12, y: 22, w: 2, h: 3 });
    PR({ kind: 'lhIncense', x: 12, y: 37, w: 2, h: 3 });
    PR({ kind: 'lhSignboard', x: 19, y: 24, w: 8, h: 3, text: '我在落华城等你', size: 8 });

    /* --- 小吃街：上排骑楼小摊 / 下排骑楼小摊 + 东端迂龙大排档大饭店 --- */
    PR({ kind: 'lhLanternHall', x: 19, y: 2, w: 54, h: 8, seed: 3 });
    PR({ kind: 'lhBunting', x: 19, y: 10, w: 54, h: 3 });
    PR({ kind: 'lhBunting', x: 19, y: 28, w: 54, h: 3 });
    PR({ kind: 'lhBunting', x: 19, y: 50, w: 54, h: 3 });
    PR({ kind: 'lhFacade', x: 19, y: 5, w: 7, h: 5, style: 'stall', sign: '鱼', goods: 'fish', cloth: '#2f6fb5', price: '¥18', booth: '华湖鱼获' });
    PR({ kind: 'lhFacade', x: 27, y: 5, w: 7, h: 5, style: 'stall', sign: '文', goods: 'craft', cloth: '#e2564d', price: '¥20', booth: '华城文创' });
    PR({ kind: 'lhFacade', x: 35, y: 5, w: 7, h: 5, style: 'stall', sign: '汤', goods: 'bowl', cloth: '#d99b1f', soup: '#d9a05a', price: '¥9', booth: '落华汤铺' });
    PR({ kind: 'lhFacade', x: 43, y: 5, w: 7, h: 5, style: 'stall', sign: '画', goods: 'skewer', cloth: '#e888a8', price: '¥6', booth: '糖画摊' });
    PR({ kind: 'lhFacade', x: 51, y: 5, w: 7, h: 5, style: 'stall', sign: '面', goods: 'craft', cloth: '#4b8fb5', price: '¥7', booth: '面人摊' });
    PR({ kind: 'lhFacade', x: 59, y: 5, w: 7, h: 5, style: 'stall', sign: '灯', goods: 'jar', cloth: '#c05b86', price: '¥5', booth: '荷灯摊' });
    /* 小吃街东端：迂龙大排档落华城分号，重檐大饭店（不与骑楼小摊同级） */
    PR({ kind: 'lhFacade', x: 51, y: 11, w: 17, h: 8, style: 'dapaidang', name: '迂龙大排档 · 落华城分号' });
    PR({ kind: 'lhStatue', x: 19, y: 13, w: 7, h: 5 });
    PR({ kind: 'lhFacade', x: 27, y: 13, w: 7, h: 5, style: 'stall', sign: '笼', goods: 'bun', cloth: '#d99b1f', price: '¥12', booth: '陶氏华门小笼' });
    PR({ kind: 'lhFacade', x: 35, y: 13, w: 6, h: 5, style: 'stall', sign: '糖', goods: 'tanghulu', cloth: '#4caf7d', price: '¥8', booth: '落华城特色糖葫芦' });
    PR({ kind: 'lhFacade', x: 42, y: 13, w: 7, h: 5, style: 'stall', sign: '圆', goods: 'bowl', cloth: '#4fb8d8', price: '¥10', booth: '落华城汤圆' });
    PR({ kind: 'lhSignboard', x: 60, y: 21, w: 8, h: 3, text: '我在落华城等你', size: 8 });
    PR({ kind: 'lhLampPost', x: 70, y: 20, w: 2, h: 5 });
    PR({ kind: 'lhLion', x: 49, y: 18, w: 2, h: 3 }); PR({ kind: 'lhLion', x: 69, y: 18, w: 2, h: 3, flip: true });
    [[19, 5, 7, 5], [27, 5, 7, 5], [35, 5, 7, 5], [43, 5, 7, 5], [51, 5, 7, 5], [59, 5, 7, 5],
     [19, 13, 7, 5], [27, 13, 7, 5], [35, 13, 6, 5], [42, 13, 7, 5]].forEach(r => S({ x: r[0], y: r[1], w: r[2], h: r[3] }, 1));
    S({ x: 51, y: 11, w: 17, h: 8 }, 1);

    /* --- 中部：M-Coffee（现代）/ 木语茶室（两层茶楼）/ 华城书房 --- */
    PR({ kind: 'lhFacade', x: 19, y: 31, w: 10, h: 6, style: 'coffee', name: 'M-Coffee 麦芬咖啡' });
    PR({ kind: 'lhFacade', x: 19, y: 38, w: 10, h: 9, style: 'tea', name: '木语茶室' });
    PR({ kind: 'lhTree', x: 30, y: 32, w: 3, h: 6, tree: 'ginkgo', seed: 1 });
    PR({ kind: 'lhTree', x: 30, y: 41, w: 3, h: 6, tree: 'ginkgo', seed: 3 });
    PR({ kind: 'lhFacade', x: 34, y: 31, w: 33, h: 19, style: 'academy', name: '华城书房' });
    PR({ kind: 'lhIncense', x: 32, y: 45, w: 2, h: 3 });
    PR({ kind: 'lhLampPost', x: 69, y: 41, w: 2, h: 5 });
    S({ x: 19, y: 31, w: 10, h: 6 }, 1); S({ x: 19, y: 38, w: 10, h: 9 }, 1);
    S({ x: 34, y: 31, w: 33, h: 19 }, 1);
    /* 书院石制大门留通道 */
    for (let y = 38; y < 43; y++) for (let x = 34; x < 38; x++) { s.solid[y][x] = 0; s.ground[y][x] = 'lhStone'; }

    /* --- 底排：博参书舍（现代）/ 米酿外售 / 派出所（现代）/ 街头艺人舞台（现代） --- */
    PR({ kind: 'lhFacade', x: 19, y: 53, w: 12, h: 7, style: 'books', name: '博参书舍' });
    PR({ kind: 'lhFacade', x: 32, y: 53, w: 8, h: 7, style: 'stall', sign: '酿', goods: 'jar', cloth: '#5b4fb3', price: '¥14', booth: '落花米酿' });
    PR({ kind: 'lhFacade', x: 41, y: 53, w: 9, h: 7, style: 'police', name: '落华城景区派出所' });
    PR({ kind: 'lhFacade', x: 51, y: 53, w: 16, h: 7, style: 'stage', name: '街头艺人演出舞台' });
    PR({ kind: 'lhLanternHall', x: 19, y: 49, w: 48, h: 4, seed: 6 });
    [[19, 53, 12, 7], [32, 53, 8, 7], [41, 53, 9, 7], [51, 53, 16, 7]].forEach(r => S({ x: r[0], y: r[1], w: r[2], h: r[3] }, 1));

    /* --- 右侧：洛华客栈 / 久稻河 / 三座斜向桥 / 灯市自由发挥 --- */
    PR({ kind: 'lhFacade', x: 78, y: 4, w: 18, h: 13, style: 'inn', name: '洛华客栈' });
    PR({ kind: 'lhRiver', x: 70, y: 4, w: 6, h: 56 });
    PR({ kind: 'lhRiver', x: 73, y: 20, w: 23, h: 8 });
    PR({ kind: 'lhRiver', x: 73, y: 42, w: 23, h: 8 });
    PR({ kind: 'lhBridge', x: 68, y: 16, w: 12, h: 6, name: '绝江桥', seed: 1, variant: 0 });
    PR({ kind: 'lhBridge', x: 68, y: 36, w: 12, h: 6, name: '人定桥', seed: 3, variant: 1 });
    PR({ kind: 'lhBridge', x: 68, y: 52, w: 12, h: 6, name: '胜天桥', seed: 5, variant: 2 });
    PR({ kind: 'lhPaifang', x: 80, y: 28, w: 14, h: 7, text: '落华灯市', seed: 4 });
    PR({ kind: 'lhLanternHall', x: 79, y: 34, w: 16, h: 7, seed: 8 });
    PR({ kind: 'lhWallSeg', x: 79, y: 50, w: 16, h: 3, seed: 9 });
    PR({ kind: 'lhStage', x: 81, y: 53, w: 12, h: 8, name: '庙会戏台' });
    PR({ kind: 'lhWishDock', x: 79, y: 40, w: 16, h: 4 });
    PR({ kind: 'lhTree', x: 84, y: 32, w: 3, h: 4, tree: 'plum', seed: 2 });
    PR({ kind: 'lhTree', x: 91, y: 32, w: 3, h: 4, tree: 'plum', seed: 5 });
    PR({ kind: 'lhTree', x: 86, y: 56, w: 3, h: 4, tree: 'bamboo', seed: 7 });
    PR({ kind: 'lhIncense', x: 88, y: 50, w: 2, h: 3 });
    PR({ kind: 'lhLion', x: 79, y: 27, w: 2, h: 3 }); PR({ kind: 'lhLion', x: 93, y: 27, w: 2, h: 3, flip: true });
    PR({ kind: 'lhBunting', x: 78, y: 28, w: 18, h: 4 });
    PR({ kind: 'lhBunting', x: 78, y: 50, w: 18, h: 4 });
    S({ x: 78, y: 4, w: 18, h: 13 }, 1);
    S({ x: 81, y: 53, w: 12, h: 8 }, 1);
    for (let y = 13; y < 17; y++) for (let x = 86; x < 89; x++) { s.solid[y][x] = 0; s.ground[y][x] = 'lhStone'; }

    /* --- 地面细节层：把灰地填成能细逛的老街，不挡路 --- */
    PR({ kind: 'lhGroundDetail', x: 19, y: 10, w: 54, h: 3, seed: 1, dens: 3400 });    // 两排摊之间的横街
    PR({ kind: 'lhGroundDetail', x: 19, y: 18, w: 54, h: 10, seed: 2, dens: 5200 });   // 小吃街走道
    PR({ kind: 'lhGroundDetail', x: 19, y: 28, w: 54, h: 3, seed: 4, dens: 3600 });    // 中街横带
    PR({ kind: 'lhGroundDetail', x: 19, y: 31, w: 14, h: 19, seed: 6, dens: 5600 });   // 咖啡茶室前
    PR({ kind: 'lhGroundDetail', x: 67, y: 31, w: 6, h: 19, seed: 8, dens: 5200 });    // 书院东侧
    PR({ kind: 'lhGroundDetail', x: 19, y: 50, w: 54, h: 3, seed: 10, dens: 3600 });   // 底排横带
    PR({ kind: 'lhGroundDetail', x: 73, y: 4, w: 5, h: 16, seed: 12, dens: 6000 });    // 河岸
    PR({ kind: 'lhGroundDetail', x: 78, y: 28, w: 18, h: 12, seed: 14, dens: 6200 });  // 灯市牌坊区
    PR({ kind: 'lhGroundDetail', x: 78, y: 50, w: 18, h: 10, seed: 16, dens: 6800 });  // 灯市南段
    PR({ kind: 'lhGroundDetail', x: 11, y: 19, w: 3, h: 16, seed: 18, dens: 7000 });   // 苔藓街道
    PR({ kind: 'lhGroundDetail', x: 0, y: 10, w: 7, h: 11, seed: 20, dens: 7200 });    // 地铁口前
    PR({ kind: 'lhGroundDetail', x: 34, y: 19, w: 33, h: 9, seed: 22, dens: 4200 });    // 书院北广场
    PR({ kind: 'lhGroundDetail', x: 19, y: 20, w: 15, h: 8, seed: 24, dens: 4800 });    // 舞龙广场西
    PR({ kind: 'lhGroundDetail', x: 73, y: 28, w: 5, h: 14, seed: 26, dens: 5200 });    // 河西岸
    PR({ kind: 'lhGroundDetail', x: 78, y: 4, w: 18, h: 13, seed: 28, dens: 6400 });    // 客栈周边
    PR({ kind: 'lhGroundDetail', x: 78, y: 51, w: 18, h: 5, seed: 30, dens: 5600 });    // 戏台前
    PR({ kind: 'lhGroundDetail', x: 38, y: 34, w: 26, h: 12, seed: 32, dens: 5400 });   // 书院院内小径

    /* --- 街面精细小件：把还空着的灰地补成能细逛的老街 --- */
    [[19, 10, 54, 3, 31], [19, 18, 54, 10, 33], [19, 28, 54, 3, 35],
     [19, 31, 14, 19, 37], [67, 31, 6, 19, 39], [19, 50, 54, 3, 41],
     [73, 4, 5, 16, 43], [78, 28, 18, 12, 45], [78, 50, 18, 10, 47],
     [11, 19, 3, 16, 49], [0, 10, 7, 11, 51],
     [34, 19, 33, 9, 55], [19, 20, 15, 8, 57], [67, 4, 6, 15, 59],
     [78, 4, 18, 13, 61], [73, 28, 5, 14, 63],
     [34, 50, 33, 3, 67], [38, 34, 26, 12, 69], [78, 52, 18, 8, 71],
     [73, 50, 5, 10, 73]].forEach(q =>
      PR({ kind: 'lhFine', x: q[0], y: q[1], w: q[2], h: q[3], seed: q[4] }));

    /* --- 人流 / 舞龙 / 喜庆粒子（最后画） --- */
    PR({ kind: 'lhParade', x: 20, y: 20, w: 24, h: 3 });
    PR({ kind: 'lhCrowd', x: 19, y: 19, w: 54, h: 9, n: 14, seed: 2 });
    PR({ kind: 'lhCrowd', x: 30, y: 28, w: 38, h: 3, n: 12, seed: 5 });
    PR({ kind: 'lhCrowd', x: 19, y: 50, w: 54, h: 3, n: 10, seed: 7 });
    PR({ kind: 'lhCrowd', x: 78, y: 28, w: 18, h: 12, n: 18, seed: 11 });
    PR({ kind: 'lhCrowd', x: 19, y: 18, w: 50, h: 10, n: 16, seed: 31 });
    PR({ kind: 'lhCrowd', x: 34, y: 19, w: 33, h: 9, n: 12, seed: 33 });
    PR({ kind: 'lhCrowd', x: 78, y: 50, w: 18, h: 2, n: 8, seed: 35 });
    PR({ kind: 'lhPetals', x: 0, y: 0, w: 96, h: 64 });

    /* --- 交互点 --- */
    P({ id: 'lhGateSign', type: 'sign', tx: 12, ty: 28, label: '🏮 落华城门 · 三洞城台与红灯长廊' });
    P({ id: 'lhMetro1', type: 'lhMetro', tx: 3, ty: 9, label: '🚇 落华城站 1 号口 · 进站坐 S1 / 1 号线' });
    P({ id: 'lhMetro2', type: 'lhMetro', tx: 3, ty: 55, label: '🚇 落华城站 2 号口 · 进站坐车' });
    P({ id: 'lhRoadSign', type: 'sign', tx: 9, ty: 22, label: '🪧 迂龙南路 / 迂龙路 · 请注意来往车辆和行人' });
    P({ id: 'lhPondSign', type: 'sign', tx: 17, ty: 12, label: '🪧 水池 · 石栏与苔痕' });
    const boothPts = [
      ['华湖鱼获', 22, 10], ['华城文创', 30, 10], ['落华汤铺', 38, 10], ['糖画摊', 46, 10],
      ['面人摊', 54, 10], ['荷灯摊', 62, 10], ['迂龙大排档', 59, 20], ['陶氏华门小笼', 30, 18],
      ['落华城特色糖葫芦', 37, 18], ['落华城汤圆', 45, 18], ['落花米酿', 35, 59]
    ];
    boothPts.forEach((b, i) => P({ id: 'lhBooth' + i, type: 'lhBooth', tx: b[1], ty: b[2], booth: b[0], label: '🏮 ' + b[0] + ' · 窗口外售 / 店里可进' }));
    P({ id: 'lhStatue', type: 'sign', tx: 22, ty: 19, label: '🗿 学海无终 雕像' });
    P({ id: 'lhDangSign', type: 'sign', tx: 53, ty: 21, label: '🏮 迂龙大排档 · 金龙红柱重檐金字匾' });
    P({ id: 'lhRoadSign2', type: 'sign', tx: 23, ty: 24, label: '🪧 我在落华城等你' });
    P({ id: 'lhAcademy', type: 'lhEnter', key: 'academy', tx: 36, ty: 40, label: '🏛 华城书房 · 推门进院按 A' });
    P({ id: 'lhTea', type: 'lhEnter', key: 'tea', tx: 24, ty: 47, label: '🍵 木语茶室 · 两层茶楼（按 A 进店）' });
    P({ id: 'lhCoffee', type: 'lhEnter', key: 'coffee', tx: 24, ty: 37, label: '☕ M-Coffee 麦芬咖啡（按 A 进店）' });
    P({ id: 'lhBook', type: 'lhEnter', key: 'books', tx: 24, ty: 59, label: '📖 博参书舍 · 可坐下阅读（按 A 进店）' });
    P({ id: 'lhPolice', type: 'sign', tx: 45, ty: 59, label: '🪧 落华城景区派出所 · 仅报案，无室内' });
    P({ id: 'lhStage', type: 'lhStage', tx: 58, ty: 59, label: '🎭 街头艺人演出舞台 · 看一段' });
    P({ id: 'lhInn', type: 'lhEnter', key: 'inn', tx: 87, ty: 16, label: '🏮 洛华客栈（按 A 进店）' });
    ['绝江桥', '人定桥', '胜天桥'].forEach((n, i) => P({ id: 'lhBridge' + i, type: 'sign', tx: [81, 81, 24][i], ty: [20, 42, 60][i], label: '🌉 ' + n + ' · 跨久稻河' }));
    P({ id: 'lhRiver', type: 'sign', tx: 84, ty: 28, label: '🌊 久稻河 · 荷灯与乌篷船' });
    P({ id: 'lhWish', type: 'lhWish', tx: 87, ty: 41, label: '🏮 放一盏河灯 · 许个愿' });
    P({ id: 'lhPaifang', type: 'sign', tx: 87, ty: 34, label: '⛩ 落华灯市 · 牌坊' });
    P({ id: 'lhStage2', type: 'lhStage', tx: 87, ty: 60, label: '🎭 庙会戏台 · 看一段' });
    [['落华城门全景', 17, 28], ['久稻河灯市', 84, 30], ['红灯长廊', 30, 6], ['洛华客栈', 87, 8]].forEach((q, i) =>
      P({ id: 'lhPhoto' + i, type: 'photo', tx: q[1], ty: q[2], label: '📸 打卡 · ' + q[0], spot: ['luohua_gate', 'luohua_river', 'luohua_lanterns', 'luohua_inn'][i] }));

    /* --- NPC --- */
    NPC('提灯的游客', '#b62026', 22, 28, [[22, 28], [40, 28], [40, 30], [22, 30]]);
    NPC('买糖葫芦的孩子', '#e888a8', 46, 20, [[46, 20], [55, 20], [55, 29], [46, 29]]);
    NPC('书院门口的书生', '#4b8fb5', 36, 26, [[36, 26], [42, 26], [42, 29], [36, 29]]);
    NPC('撑伞的客人', '#c05b86', 68, 34, [[68, 34], [69, 34], [69, 48], [68, 48]]);
    NPC('过桥的香客', '#d99b1f', 84, 34, [[84, 34], [92, 34], [92, 40], [84, 40]]);
    NPC('客栈小二', '#7a6a9c', 85, 18, [[85, 18], [91, 18], [91, 19], [85, 19]]);
    NPC('放河灯的人', '#4c7a4a', 84, 41, [[84, 41], [92, 41], [92, 40], [84, 40]]);
    NPC('看戏的老人', '#8a5b3b', 58, 51, [[58, 51], [66, 51], [66, 52], [58, 52]]);
    NPC('大排档迎宾', '#d99b1f', 59, 22, [[59, 22], [63, 22], [63, 24], [59, 24]]);
    /* 3.9 古镇人气：十一位游客，路径都落在走道/广场，不穿立面与水面 */
    NPC('挑灯的游客', '#e888a8', 24, 22, [[24, 22], [40, 22], [40, 25], [24, 25]]);
    NPC('拍照的姑娘', '#c05b86', 46, 24, [[46, 24], [62, 24], [62, 27], [46, 27]]);
    NPC('买面人的孩子', '#d99b1f', 52, 20, [[52, 20], [58, 20], [58, 23], [52, 23]]);
    NPC('书院前写生的人', '#4b5680', 40, 28, [[40, 28], [48, 28], [48, 30], [40, 30]]);
    NPC('茶室门口的客人', '#4c7a4a', 30, 34, [[30, 34], [33, 34], [33, 38], [30, 38]]);
    NPC('过桥的香客乙', '#7a6a9c', 84, 36, [[84, 36], [92, 36], [92, 39], [84, 39]]);
    NPC('提荷灯的姑娘', '#e888a8', 84, 30, [[84, 30], [92, 30], [92, 33], [84, 33]]);
    NPC('卖糖画的帮工', '#4fb8d8', 36, 21, [[36, 21], [44, 21], [44, 24], [36, 24]]);
    NPC('扛相机的老伯', '#8a5b3b', 63, 23, [[63, 23], [69, 23], [69, 26], [63, 26]]);
    NPC('赶庙会的姐妹', '#d4678f', 80, 51, [[80, 51], [88, 51], [88, 52], [80, 52]]);
    NPC('站口等车的人', '#4b8fb5', 11, 20, [[11, 20], [13, 20], [13, 24], [11, 24]]);

    /* --- 临水护栏：所有水岸四周自动生成，桥口留空 --- */
    {
      const segs = [], W = (tx, ty) => tx >= 0 && tx < MAP_W && ty >= 0 && ty < MAP_H && s.ground[ty][tx] === 'lhWater';
      const isBridge = (tx, ty) => s.ground[ty] && s.ground[ty][tx] === 'lhStone' && (
        (tx >= 68 && tx < 80 && ty >= 16 && ty < 22) ||
        (tx >= 68 && tx < 80 && ty >= 36 && ty < 42) ||
        (tx >= 68 && tx < 80 && ty >= 52 && ty < 58));
      const land = (tx, ty) => tx >= 0 && tx < MAP_W && ty >= 0 && ty < MAP_H && s.ground[ty][tx] !== 'lhWater' && !isBridge(tx, ty);
      /* 水平边：水在北 / 南，按行合并连续陆地格 */
      for (const dir of ['N', 'S']) for (let ty = 0; ty < MAP_H; ty++) {
        let run = -1;
        for (let tx = 0; tx <= MAP_W; tx++) {
          const ok = tx < MAP_W && land(tx, ty) && W(tx, ty + (dir === 'N' ? -1 : 1));
          if (ok && run < 0) run = tx;
          if (!ok && run >= 0) {
            const len = (tx - run) * T;
            if (len >= 16) segs.push({ x: run * T, y: ty * T + (dir === 'N' ? 0 : 4), len, vertical: false });
            run = -1;
          }
        }
      }
      /* 垂直边：水在西 / 东，按列合并连续陆地格 */
      for (const dir of ['W', 'E']) for (let tx = 0; tx < MAP_W; tx++) {
        let run = -1;
        for (let ty = 0; ty <= MAP_H; ty++) {
          const ok = ty < MAP_H && land(tx, ty) && W(tx + (dir === 'W' ? -1 : 1), ty);
          if (ok && run < 0) run = ty;
          if (!ok && run >= 0) {
            const len = (ty - run) * T;
            if (len >= 16) segs.push({ x: tx * T + (dir === 'W' ? 0 : 4), y: run * T, len, vertical: true });
            run = -1;
          }
        }
      }
      PR({ kind: 'lhWaterRail', x: 0, y: 0, w: MAP_W, h: MAP_H, segments: segs });
    }

    /* 3.9 穿模修复：街具层的避让快照统一在末尾补齐，
       先注册的灯笼串 / 地面细节也能躲开后注册的重檐大饭店与书院。 */
    s.props.forEach(p => {
      if (p.kind === 'lhFine' || p.kind === 'lhGroundDetail' || p.kind === 'lhCrowd' ||
          p.kind === 'lhParade' || p.kind === 'lhBunting') p.avoid = FACADE_RECTS.slice();
    });
    /* 3.12 新增区域：东扩带与南扩带的地面、道具、交互点全部由专属模块追加 */
    if (PC.LuohuaExpansion) PC.LuohuaExpansion.decorate(s);
    return s;
  }


  /* ==================================================================
     3.9 落华城夜景灯光：屏幕层的暖光晕 / 窗内暖光 / 水面灯影
     世界层只负责灯笼本身；夜色由 main.overlay 铺，灯光压在夜色之上，
     用 lighter 叠加，白天完全不执行。灯位直接从场景道具推导，
     改了地图也不用另维护一份坐标表。
     ================================================================== */
  const NIGHT_LAMPS = [];
  function lampList(scene) {
    if (!scene || !scene.props) return [];
    const out = [], T2 = T;
    scene.props.forEach(p => {
      const x = p.x * T2, y = p.y * T2, w = (p.w || 1) * T2, h = (p.h || 1) * T2;
      if (p.kind === 'lhBunting') {
        const n = Math.max(4, Math.floor(w / 26));
        for (let i = 0; i <= n; i++) out.push({ x: x + i * w / n, y: y + 12, r: 15, kind: 'lantern' });
      } else if (p.kind === 'lhLanternHall') {
        const n = Math.max(4, Math.min(16, Math.round(w / 46))), lg = (w - 28) / (n - 1);
        for (let i = 0; i < n; i++) out.push({ x: x + 14 + i * lg, y: y + 29, r: 20, kind: 'hall' });
      } else if (p.kind === 'lhFacade') {
        const n = p.style === 'dapaidang' ? 5 : Math.max(2, Math.min(5, Math.round(w / 48)));
        for (let i = 0; i < n; i++)
          out.push({ x: x + (i + .5) * w / n, y: y + 24, r: 13, kind: p.style === 'dapaidang' ? 'hall' : 'window' });
        if (p.style === 'dapaidang') {
          out.push({ x: x + 44, y: y + 70, r: 19, kind: 'hall' });
          out.push({ x: x + w - 44, y: y + 70, r: 19, kind: 'hall' });
          out.push({ x: x + 64, y: y + 72, r: 15, kind: 'lantern' });
          out.push({ x: x + w - 64, y: y + 72, r: 15, kind: 'lantern' });
        }
      } else if (p.kind === 'lhLampPost') {
        out.push({ x: x + w / 2, y: y + h - 22, r: 22, kind: 'lamp' });
      } else if (p.kind === 'lhBridge') {
        for (let i = 0; i < 3; i++) out.push({ x: x + (i + .5) * w / 3, y: y + h / 2, r: 16, kind: 'lantern' });
      } else if (p.kind === 'lhSideGate' || p.kind === 'lhPaifang' || p.kind === 'lhStage') {
        for (let i = 0; i < 4; i++) out.push({ x: x + (i + .5) * w / 4, y: y + h / 2, r: 18, kind: 'hall' });
      } else if (p.kind === 'lhWishDock') {
        for (let i = 0; i < 6; i++) out.push({ x: x + (i + .5) * w / 6, y: y + h / 2, r: 12, kind: 'water' });
      } else if (p.kind === 'lhParade') {
        const n = Math.max(4, Math.floor(w / 26));
        for (let i = 0; i < n; i++) {
          const bx = x + 10 + i * (w - 20) / (n - 1);
          out.push({ x: bx + 8, y: y + h / 2 + 5, r: 12, kind: 'lantern' });
        }
      /* 3.13 扩图区：与老街同一张夜色灯表，不再另挂一层固定光点 */
      } else if (p.kind === 'lheInnEast' || p.kind === 'lheBlindBox' || p.kind === 'lhePastry') {
        const n = Math.max(3, Math.min(7, Math.round(w / 56)));
        for (let i = 0; i < n; i++)
          out.push({ x: x + (i + .5) * w / n, y: y + 30, r: 15, kind: 'window' });
        out.push({ x: x + 16, y: y + h - 10, r: 17, kind: 'hall' });
        out.push({ x: x + w - 16, y: y + h - 10, r: 17, kind: 'hall' });
      } else if (p.kind === 'lheSnackRow') {
        const n = 10;
        for (let i = 0; i < n; i++) out.push({ x: x + (i + .5) * w / n, y: y + 20, r: 14, kind: 'lantern' });
      } else if (p.kind === 'lheDock') {
        for (let i = 0; i < 5; i++) out.push({ x: x + 12 + i * (w - 24) / 4, y: y + h - 12, r: 18, kind: 'lamp' });
        out.push({ x: x + w / 2, y: y + 40, r: 20, kind: 'hall' });
      } else if (p.kind === 'lheSunken') {
        for (let i = 0; i < 4; i++)
          out.push({ x: x + 14 + i * (w - 28) / 3, y: y + h / 2, r: 19, kind: 'hall' });
      } else if (p.kind === 'lheHill') {
        out.push({ x: x + w * .32, y: y + h * .42, r: 18, kind: 'lantern' });
        out.push({ x: x + w * .72, y: y + h * .25, r: 16, kind: 'lamp' });
      } else if (p.kind === 'lheLake') {
        for (let i = 0; i < 10; i++)
          out.push({ x: x + 40 + i * (w - 80) / 9, y: y + h * .35, r: 11, kind: 'water' });
      } else if (p.kind === 'lheShore') {
        for (let i = 0; i < 6; i++) out.push({ x: x + 30 + i * (w - 60) / 5, y: y + h - 14, r: 14, kind: 'lamp' });
      }
    });
    return out;
  }
  function nightOverlay(ctx, cam, t, z, scene) {
    if (!t || !t.night) return;
    z = z || 1;
    const tm = t.time || 0, VW = (PC.CFG && PC.CFG.VIEW_W) || 640, VH = (PC.CFG && PC.CFG.VIEW_H) || 360;
    const sx = wx => (wx - cam.x) * z, sy = wy => (wy - cam.y) * z;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    /* ① 水面：整片久稻河的暖色灯影，随水纹一晃一晃 */
    (scene.props || []).forEach(p => {
      if (p.kind !== 'lhRiver') return;
      const x0 = sx(p.x * T), y0 = sy(p.y * T), w = (p.w || 1) * T * z, h = (p.h || 1) * T * z;
      if (x0 > VW || y0 > VH || x0 + w < 0 || y0 + h < 0) return;
      for (let k = 0; k < 14; k++) {
        const px = x0 + ((k * 37 + Math.sin(tm * .4 + k) * 4) % w);
        const yy = y0 + ((k * 53) % h);
        ctx.fillStyle = 'rgba(255,190,100,.055)';
        ctx.fillRect(Math.round(px), Math.round(yy), 2, Math.min(26, h - (yy - y0)));
        ctx.fillStyle = 'rgba(255,225,160,.045)';
        ctx.fillRect(Math.round(px) + 3, Math.round(yy) + 8, 1, 8);
      }
    });
    /* ② 灯位：三层光晕 + 亮点 + 地面光斑 */
    lampList(scene).forEach(q => {
      const px = sx(q.x), py = sy(q.y), r = q.r * z;
      if (px < -r * 3 || px > VW + r * 3 || py < -r * 3 || py > VH + r * 3) return;
      const breathe = .86 + Math.sin(tm * 1.7 + q.x * .13) * .14;
      const layers = [[2.8, .045], [1.7, .075], [.85, .12]];
      layers.forEach(L2 => {
        ctx.fillStyle = 'rgba(255,' + (q.kind === 'window' ? 205 : 182) + ',95,' + (L2[1] * breathe).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, r * L2[0], 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,242,205,' + (q.kind === 'window' ? .30 : .46) + ')';
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, r * .16), 0, Math.PI * 2); ctx.fill();
      /* 灯笼正下方的地面光斑 */
      if (q.kind === 'hall' || q.kind === 'lamp') {
        ctx.fillStyle = 'rgba(255,190,105,.055)';
        ctx.beginPath(); ctx.ellipse(px, py + 28 * z, r * 1.5, r * .55, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
    /* ③ 窗内暖光：立面上部一格格亮着的木格窗（带窗棂） */
    (scene.props || []).forEach(p => {
      if (!(p.kind === 'lhFacade' || p.kind === 'lheInnEast' || p.kind === 'lheBlindBox' ||
            p.kind === 'lhePastry') || p.style === 'station' || p.style === 'stall') return;
      const x0 = sx(p.x * T), y0 = sy(p.y * T), w = (p.w || 1) * T * z;
      if (x0 > VW || x0 + w < 0) return;
      const nw = Math.max(2, Math.min(6, Math.round(w / 34)));
      for (let i = 0; i < nw; i++) {
        const wx = x0 + (i + .5) * w / nw - 5 * z;
        if (wx < -12 || wx > VW + 12) continue;
        const lit = (i + (p.x || 0)) % 5 !== 2;
        if (!lit) continue;
        ctx.fillStyle = 'rgba(255,205,120,.22)';
        ctx.fillRect(Math.round(wx), Math.round(y0 + 18 * z), Math.round(10 * z), Math.round(9 * z));
        ctx.fillStyle = 'rgba(255,238,190,.30)';
        ctx.fillRect(Math.round(wx + 4.5 * z), Math.round(y0 + 18 * z), 1, Math.round(9 * z));
        ctx.fillRect(Math.round(wx), Math.round(y0 + 22 * z), Math.round(10 * z), 1);
      }
    });
    /* 3.12 新区灯笼与窗内暖光也压在夜色之上 */
    if (PC.LuohuaExpansion) PC.LuohuaExpansion.night(ctx, cam, t, z, scene);
    ctx.restore();
  }


  /* ---------------- 入口 / 到达 ---------------- */
  function arrive(from) {
    if (PC.Main && PC.Main.goDistrict) {
      PC.Main.goDistrict('luohua', { x: 12 * T + 8, y: 28 * T + 8 });
    }
    if (PC.State && PC.State.logMsg)
      PC.State.logMsg('落华城站出站，久稻河的风裹着灯笼与叫卖声扑过来。站口的人往东走得很慢，像在等什么。');
    if (PC.UI && PC.UI.toast) PC.UI.toast('🏮 落华城 · 古风庙会 · 按 V 切换远近镜头');
    if (PC.Audio) PC.Audio.sfx('scene');
    if (PC.State && PC.State.save) PC.State.save();
  }

  /* ---------------- 落华城路牌 / 桥碑 / 说明牌 ---------------- */
  const SIGNS = {
    lhRoadSign: { t: '迂龙南路 / 迂龙路', body: '黑色马路有来往车辆，两处斑马线都写着「请注意来往车辆和行人」。\n箭头往上：迂龙南路 → 迂龙路。红字提醒：请分流进入落华城。' },
    lhRoadSign2: { t: '我在落华城等你', body: '小吃街当中立着这块白底路牌，字是手写描的。\n背后一整排红灯笼，风一过就一起晃。牌角有人用铅笔补了一行小字：入夜再来看一回。' },
    lhPondSign: { t: '荷池 · 石栏与苔痕', body: '城门两侧各一池水，石栏望柱磨得发亮，砖缝里长着苔。\n池里飘着几盏荷灯，锦鲤从灯影下游过去。放灯的姑娘说，要等天擦黑，早了看不出颜色。' },
    lhStatue: { t: '学海无终 雕像', body: '三卷石书叠成一摞，书脊刻着横线，最上面一卷微微翻开。\n底座四字：学海无终。旁边常有写生的学生坐一下午，收了画夹也不急着走。' },
    lhAcademy: { t: '华城书房 · 渊迂文化遗产', body: '红砖高墙围着书院，石制大门外蹲着两只石狮，竹子围在外圈。\n推门进去是两层藏书楼、院内小戏台与竹径小池，可以慢慢逛。' },
    lhGateSign: { t: '落华城门 · 三洞城台', body: '三洞城台、重檐城楼与金字匾额，门前石狮和一串红灯笼正好都进画面。\n城门里外都属落华城；要去迂龙路，请到地铁站坐 S1 线或 1 号线，不在这里穿门过街。\n守门的老伯收了摊也不走，说更鼓一过，这条街才刚醒。' },
    lhDangSign: { t: '迂龙大排档 · 落华城分号', body: '和迂龙路本店同一块招牌：金色琉璃重檐、两根盘龙红柱、石狮与大红灯笼。\n黑底金字匾写着「YULONG GRAND RESTAURANT · 始创 1997」，今日爆款仍是迂龙三黄鸡 32 元一份。\n灯笼底下那桌客人，总要多坐一段才肯结账。' },
    lhPolice: { t: '落华城景区派出所', body: '仅报案，无室内。窗上贴着「为人民服务」，门口一盏岗灯白天也亮着。\n问路牌上三座桥与久稻河都标了。' },
    lhBridge0: { t: '绝江桥', body: '三座石拱桥里最北的一座，望柱上刻着小石狮。\n桥洞在久稻河里映出半个圆，河灯从底下慢慢漂过去。' },
    lhBridge1: { t: '人定桥', body: '正对华城书房的一座桥，桥面最宽，赶庙会的人多在这里停脚拍照。\n夜里灯笼一串，水里也是一串。桥头常有人把收录机搁在栏杆边，音量调得很低。' },
    lhBridge2: { t: '胜天桥', body: '最南的一座，连着庙会戏台与河灯许愿台。\n桥头的糖画摊总围着一圈孩子。' },
    lhRiver: { t: '久稻河', body: '一条南北向的河，把落华城的集市与对岸灯市分开，三座桥又把它们连起来。\n乌篷船慢慢撑过，河灯、锦鲤与岸上灯笼的倒影搅在一处。撑船的说，太阳落山后这一趟撑得最慢。' },
    lhPaifang: { t: '落华灯市 · 牌坊', body: '对岸自由长出的一片灯市：牌坊、红灯长廊、红墙、戏台与梅园。\n檐下挂着金铃，风一过，整条街都在响。灯要一盏盏点，点到牌坊才算齐。' },
    lhPhoto0: { t: '落华城门全景', body: '三洞城台、重檐城楼与金字匾额，门前石狮和一串红灯笼正好都进画面。合影的人多半把时间约在更鼓之后。' },
    lhPhoto1: { t: '久稻河灯市', body: '河灯、乌篷船与对岸红灯长廊同框。傍晚就有人来占机位，说是等第一盏。' },
    lhPhoto2: { t: '红灯长廊', body: '小吃街上方横着一整排灯笼，底下是蒸笼白气与排队的人。白天也挂着，只是没人抬头；管灯的人太阳落山才合上闸。' },
    lhPhoto3: { t: '洛华客栈', body: '两层朱楼、飞檐瓦当、客房木格窗与门口两只石狮。' }
  };
  if (PC.SIGNS) Object.assign(PC.SIGNS, SIGNS);

  /* ---------------- 落华城专属配乐解析（不改用户的 music.js） ----------------
     3.10 起分早晚两档：早市 / 灯市。16 家店内也跟着这条街的昼夜走。
     老存档若只填过通用 luohua 槽，仍让它生效，不让人之前填的链接白费。 */
  if (PC.Music && PC.Music.slot('luohua.day')) {
    /* 槽位由 music-slots.js 静态总表统一注册，手机音乐 App 里能直接填链接 */
    const oldResolve = PC.Music.resolve;
    const oldSlot = PC.Music.slot;
    PC.Music.slot = function (k) {
      if (k === 'luohua') return { key: 'luohua', name: '落华城 · 古风庙会（旧档）',
        group: '街区', src: '', hint: '老存档兼容 · 新档请看早市 / 灯市' };
      return oldSlot.call(this, k);
    };
    PC.Music.resolve = function (sceneId, night, weatherId) {
      if (sceneId === 'luohua' || sceneId.indexOf('lh:') === 0) {
        const k = night ? 'luohua.night' : 'luohua.day';
        if (this.srcFor(k)) return k;
        if (this.srcFor('luohua')) return 'luohua';
        return k;                       // 留空也把当前档位指对，配乐面板看得明白
      }
      return oldResolve.call(this, sceneId, night, weatherId);
    };
  }

  /* 3.13：把老街区那套构件开放给扩图区，保证新旧用同一支笔画 */
  PC.LuohuaArt = {
    CT, T, roof, roofSide, ridgeSide, dougong, pillar, plaque, lantern, lanternRow,
    lanternCol, banner, lampPost, lion, tree, railing, signbox, glassPane, awning,
    clutter, clerk, ctEave, ctGable, ctPlaque, ctNeon, ctWindow, ctRail,
    ctStoneLamp, ctPlum, ctBridge,
    useCtx(ctx) { ctx0 = ctx; }, setNight(v) { NIGHT = !!v; }
  };

  PC.LuohuaCity = { prop, build, buy, doBuy, eatNow, itemOf, LH_ITEMS, arrive, nightOverlay, BOOTHS, SIGNS, MAP_W, MAP_H };
})();
