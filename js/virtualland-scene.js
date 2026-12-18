/* ================================================================
   virtualland-scene.js —— v3.18.11 · 虚拟实体实非虚（场景 + 剧情路牌）
   · 迂龙路 x42~51 那面「MN 柳 SALE!」砖墙 → Virtualland 唱片音乐店
   · 店内有木质柜台、一整墙 CD、老式唱片机、豆沙包先生海报
   · 地下小吃街街尾 → 阿弦的地下 Livehouse（昏暗 / 破音响 / 麦架 / 观众）
   · 只做「场景与道具」，剧情对白、选项、歌曲整曲播放留到下一轮接线
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;

  const INK = '#1b1c3a', CREAM = '#f4f1e4', GOLD = '#ffd25a', GOLD2 = '#ffe6a8';
  const PURPLE = '#6b4fbf', PURPLE_D = '#2a2140', PURPLE_L = '#c3bfff';
  const CYAN = '#7fe0c8', RED = '#b62026', RED2 = '#e2564d', WOOD = '#8a6a3e', WOOD_L = '#c9a97e';

  /* ---------------- 原语（与 yulong-v315.js 同一套） ---------------- */
  function R(c, x, y, w, h, col) { D.rect(c, x, y, w, h, col); }
  function F(c, x, y, w, h, col, t) { D.frame(c, x, y, w, h, col, t || 1); }
  function X(c, s, x, y, z, col, a, b) { D.text(c, s, x, y, z, col, a, b); }
  function L(c, x1, y1, x2, y2, col, w) { D.line(c, x1, y1, x2, y2, col, w || 1); }
  function O(c, x, y, r, col) { D.circle(c, x, y, r, col); }
  function grad(c, x, y, w, h, c1, c2, vertical) {
    const g = c.createLinearGradient(x, y, vertical === false ? x + w : x, vertical === false ? y : y + h);
    g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function glow(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  /* 渲染时钟：main.js 传的是 {time, night}，没有 now；统一取一个有限数，避免 NaN */
  function nowOf(t) {
    const v = t && (typeof t.now === 'number' ? t.now : (typeof t.time === 'number' ? t.time : 0));
    return isFinite(v) ? v : 0;
  }
  function poly(c, pts, col) {
    c.fillStyle = col; c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fill();
  }
  /* 一排像素小人剪影（不跟 NPC 重叠，只画在门面 / 观众席里） */
  function tinyPerson(c, x, y, col, scale, wave) {
    const s = scale || 1, k = wave || 0;
    R(c, x - 2 * s, y - 9 * s, 4 * s, 4 * s, col);                 // 头
    R(c, x - 3 * s, y - 5 * s, 6 * s, 7 * s, col);                 // 身
    R(c, x - 3 * s, y + 2 * s, 2 * s, 3 * s, col);
    R(c, x + 1 * s, y + 2 * s, 2 * s, 3 * s, col);
    if (k) R(c, x + 3 * s, y - 7 * s - k, 1.5 * s, 5 * s, col);   // 举起的手
  }
  function disc(c, x, y, r, col, t) {
    O(c, x, y, r, col);
    O(c, x, y, r * .72, '#171432');
    O(c, x, y, r * .30, GOLD);
    O(c, x, y, r * .09, '#fff3c4');
    /* 唱片槽纹随 t 微微转 */
    const a = (t || 0) * .6;
    for (let i = 0; i < 3; i++) {
      const an = a + i * Math.PI * 2 / 3;
      L(c, x + Math.cos(an) * r * .45, y + Math.sin(an) * r * .45,
           x + Math.cos(an) * r * .68, y + Math.sin(an) * r * .68, 'rgba(255,255,255,.22)', 1);
    }
  }
  /* 小仓鼠头像：豆沙包先生的虚拟形象（两耳 + 圆脸 + 腮红） */
  function hamster(c, x, y, r, col) {
    O(c, x - r * .62, y - r * .62, r * .38, col);
    O(c, x + r * .62, y - r * .62, r * .38, col);
    O(c, x, y, r, col);
    O(c, x - r * .36, y - r * .10, r * .13, INK);
    O(c, x + r * .36, y - r * .10, r * .13, INK);
    O(c, x, y + r * .18, r * .10, '#d98a8a');
    O(c, x - r * .58, y + r * .22, r * .16, 'rgba(226,86,77,.45)');
    O(c, x + r * .58, y + r * .22, r * .16, 'rgba(226,86,77,.45)');
    L(c, x - r * .16, y + r * .42, x + r * .16, y + r * .42, INK, 1);
  }

  /* ================================================================
     一、迂龙路门面：把「一块砖墙」改成唱片音乐店
     ================================================================ */
  function brick(c, x, y, w, h, t) {
    grad(c, x, y, w, h, '#e0ddd0', '#c9c6b8', true);
    for (let row = 0; row * 8 < h; row++) {
      const yy = y + row * 8;
      L(c, x, yy, x + w, yy, 'rgba(120,116,104,.22)', 1);
      const off = row % 2 ? 8 : 0;
      for (let xx = x + off; xx < x + w; xx += 16) L(c, xx, yy, xx, Math.min(yy + 8, y + h), 'rgba(120,116,104,.16)', 1);
    }
    if (t && t.night) R(c, x, y, w, h, 'rgba(20,24,50,.16)');
  }
  function facade(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, cx = x + w / 2;
    const night = t && t.night, pulse = (Math.sin(nowOf(t) / .42) + 1) / 2;
    /* 砖墙底：四边留一圈原砖，中间刷成店面的深紫漆 */
    brick(c, x, y, w, h, t);
    R(c, x + 3, y + 3, w - 6, h - 6, PURPLE_D);
    grad(c, x + 3, y + 3, w - 6, h - 6, '#3a2d58', '#1a1634', true);
    F(c, x + 3, y + 3, w - 6, h - 6, '#8a76c8', 1);
    /* 招牌：唱片 logo + VIRTUALLAND */
    R(c, x + 5, y + 5, w - 10, 29, '#0b0e22');
    F(c, x + 5, y + 5, w - 10, 29, PURPLE_L, 1);
    if (night) glow(c, cx, y + 19, 58, 'rgba(160,140,255,.18)');
    disc(c, x + 20, y + 19, 9, PURPLE_L, nowOf(t));
    X(c, 'VIRTUALLAND', cx + 8, y + 8, 10, GOLD, 'center', true);
    X(c, '虚拟歌手音乐店 · RECORDS', cx + 8, y + 22, 6, '#a9b6ff', 'center');
    /* 橱窗：左 CD 架 / 右豆沙包先生立牌 */
    const wy = y + 38, wh = 66;
    R(c, x + 5, wy, w - 10, wh, '#0f1430');
    F(c, x + 5, wy, w - 10, wh, '#5b4fb3', 1);
    R(c, cx - 1, wy + 2, 2, wh - 4, '#3b3b8f');
    /* 左：一摞彩色碟盒 */
    for (let i = 0; i < 7; i++) {
      const gx = x + 9 + i * 8, gh = 20 + (i % 3) * 3;
      R(c, gx, wy + 30 - gh, 6, gh, ['#e2564d', '#4fb8a8', '#ffd25a', '#c05b86', '#7fe0c8', '#5b4fb3', '#d99b1f'][i]);
      R(c, gx, wy + 30 - gh, 2, gh, 'rgba(255,255,255,.35)');
      X(c, 'VL', gx + 3, wy + 20 - gh / 2, 4, '#fff3c4', 'center', true);
    }
    X(c, '实体碟 · 收藏党狂喜', x + 34, wy + 44, 5, '#c3bfff', 'center');
    /* 右：虚拟歌手立牌 */
    hamster(c, cx + 34, wy + 28, 14, '#f4e6cf');
    R(c, cx + 14, wy + 46, 42, 15, '#2a2140'); F(c, cx + 14, wy + 46, 42, 15, PURPLE_L, 1);
    X(c, '豆沙包先生', cx + 35, wy + 49, 6, GOLD, 'center', true);
    X(c, 'AI 形象 · 217 首单曲', cx + 35, wy + 57, 4.5, '#a9b6ff', 'center');
    /* 灯箱：开售信息 */
    const ly = y + 108;
    R(c, x + 5, ly, w - 10, 27, '#171432'); F(c, x + 5, ly, w - 10, 27, 'rgba(195,191,255,.55)', 1);
    X(c, 'NEW ALBUM ·《我是一只小仓鼠》', cx, ly + 4, 7, night ? '#fff3c4' : GOLD, 'center', true);
    X(c, '豆沙包先生 · 今日开售 / 实体碟', cx, ly + 16, 5.5, pulse > .5 ? CYAN : '#8fd8ff', 'center');
    /* 玻璃门 */
    const dw = 42, dx = cx - dw / 2, dy = y + h - 40;
    R(c, dx - 2, dy - 2, dw + 4, 38, '#0b0e22');
    R(c, dx, dy, dw, 34, '#3b5a8a');
    grad(c, dx + 1, dy + 1, dw - 2, 32, 'rgba(255,230,168,.16)', 'rgba(60,90,150,.30)', true);
    L(c, dx + 3, dy + 30, dx + dw - 3, dy + 4, 'rgba(220,240,255,.30)', 2);
    R(c, dx + dw / 2 - 1, dy, 2, 34, PURPLE_L);
    R(c, dx + dw / 2 - 5, dy + 16, 2, 6, GOLD); R(c, dx + dw / 2 + 3, dy + 16, 2, 6, GOLD);
    R(c, dx - 2, dy - 4, dw + 4, 3, GOLD);
    X(c, 'OPEN · 开售', cx, dy + 36, 6, GOLD, 'center', true);
    /* 门两侧：海报 / 手写小牌 */
    R(c, x + 6, dy - 2, 24, 34, '#b62026'); F(c, x + 6, dy - 2, 24, 34, GOLD, 1);
    hamster(c, x + 18, dy + 10, 7, '#fff3c4');
    X(c, '小仓鼠', x + 18, dy + 23, 5, '#fff3c4', 'center', true);
    R(c, x + w - 30, dy + 2, 24, 26, '#e9e6d8'); F(c, x + w - 30, dy + 2, 24, 26, '#8a76c8', 1);
    X(c, '虚拟形象', x + w - 18, dy + 7, 5, PURPLE_D, 'center', true);
    X(c, '由 AI 生成', x + w - 18, dy + 15, 5, PURPLE_D, 'center', true);
    /* 地面落影 + 夜间霓虹 */
    R(c, x + 3, y + h, w - 6, 3, 'rgba(30,32,48,.18)');
    if (night) {
      glow(c, cx, y + 19, 74, 'rgba(160,140,255,.12)');
      R(c, x + 5, y + 5, w - 10, 29, 'rgba(195,191,255,' + (.06 + pulse * .10) + ')');
    }
  }
  /* 店门外的长队：隔离带 / 立牌 / 原稿价签彩蛋 */
  function queue(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t && t.night;
    /* 门前地面略暗，像被屋檐遮住 */
    R(c, x, y, w, h, 'rgba(30,32,48,.10)');
    if (night) R(c, x, y, w, h, 'rgba(20,24,50,.10)');
    /* 隔离柱 + 红绳 */
    const posts = [x + 8, x + 44, x + 80, x + 116];
    posts.forEach((px2, i) => {
      R(c, px2, y + 14, 3, 20, '#3b3b52'); R(c, px2 - 2, y + 12, 7, 3, GOLD);
      if (i < posts.length - 1) {
        L(c, px2 + 3, y + 18, posts[i + 1] + 1, y + 18, 'rgba(182,32,38,.75)', 1.5);
        L(c, px2 + 3, y + 20, posts[i + 1] + 1, y + 20, 'rgba(226,86,77,.35)', 1);
      }
    });
    /* 地贴：1 2 3 + 排队箭头 */
    for (let i = 0; i < 3; i++) {
      O(c, x + 24 + i * 36, y + 48, 7, 'rgba(244,241,228,.65)');
      X(c, String(i + 1), x + 24 + i * 36, y + 44, 6, PURPLE_D, 'center', true);
    }
    L(c, x + 10, y + 68, x + 92, y + 68, 'rgba(255,210,90,.55)', 1.5);
    L(c, x + 86, y + 63, x + 92, y + 68, 'rgba(255,210,90,.55)', 1.5);
    L(c, x + 86, y + 73, x + 92, y + 68, 'rgba(255,210,90,.55)', 1.5);
    X(c, '排队 → 新专辑', x + 10, y + 74, 6, 'rgba(59,59,90,.75)', 'left', true);
    /* 开售铃 */
    R(c, x + w - 26, y + 8, 18, 12, '#c9a97e'); F(c, x + w - 26, y + 8, 18, 12, WOOD, 1);
    O(c, x + w - 17, y + 20, 4, GOLD);
    X(c, '开售铃', x + w - 17, y + 2, 5, 'rgba(59,59,90,.70)', 'center');
    /* 原稿彩蛋：被划掉的「MN 柳 SALE!」价签，改写成 VIRTUALLAND */
    c.save(); c.translate(x + w - 44, y + 52); c.rotate(-.06);
    R(c, 0, 0, 40, 14, 'rgba(244,241,228,.82)'); F(c, 0, 0, 40, 14, 'rgba(120,116,104,.55)', 1);
    X(c, 'MN 柳 SALE!', 20, 2, 5, 'rgba(120,60,50,.55)', 'center');
    L(c, 2, 7, 38, 7, 'rgba(182,32,38,.65)', 1);
    X(c, 'VIRTUALLAND', 20, 8, 5, PURPLE_D, 'center', true);
    c.restore();
  }

  /* ================================================================
     二、地下街街尾：阿弦的地下 Livehouse 入口
     ================================================================ */
  function stageDoor(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, cx = x + w / 2;
    const pulse = (Math.sin(nowOf(t) / .50) + 1) / 2;
    /* 潮湿的水泥墙 */
    grad(c, x, y, w, h, '#3b3346', '#211b2d', true);
    for (let i = 0; i < 6; i++) L(c, x, y + i * 24, x + w, y + i * 24, 'rgba(255,255,255,.035)', 1);
    /* 霓虹招牌：字有点缺笔画 */
    R(c, x + 4, y + 4, w - 8, 24, '#100c1c'); F(c, x + 4, y + 4, w - 8, 24, 'rgba(226,86,77,' + (.45 + pulse * .35) + ')', 1);
    X(c, 'LIVEHOUSE', cx, y + 7, 9, '#ffe0d0', 'center', true);
    X(c, '阿弦 · 今晚有现场', cx, y + 19, 5.5, '#ffb347', 'center');
    /* 红布门帘 + 门洞里漏出的暖光 */
    const dw = 46, dx = cx - dw / 2, dy = y + 34;
    R(c, dx - 3, dy, dw + 6, h - 40, '#0a0812');
    grad(c, dx, dy + 4, dw, h - 46, 'rgba(255,170,90,.22)', 'rgba(20,12,28,.05)', true);
    R(c, dx, dy, dw, 12, '#8a1f26');
    for (let i = 0; i < 4; i++) {
      const rx = dx + i * (dw / 4);
      poly(c, [[rx, dy + 8], [rx + dw / 4, dy + 8], [rx + dw / 4 - 3, dy + h - 40], [rx + 2, dy + h - 40]],
        i % 2 ? '#a82c2f' : '#8a1f26');
    }
    /* 下几级台阶透视图 */
    for (let i = 0; i < 4; i++) {
      const sy = dy + h - 42 + i * 4;
      R(c, dx + 4 + i * 3, sy, dw - 8 - i * 6, 3, i % 2 ? '#4a3b52' : '#5c4a63');
    }
    /* 门边破音箱 + 胶带 */
    R(c, x + 4, dy + 22, 16, 30, '#2b2434'); F(c, x + 4, dy + 22, 16, 30, '#5b4f63', 1);
    O(c, x + 12, dy + 32, 5, '#17131f'); O(c, x + 12, dy + 44, 3, '#17131f');
    L(c, x + 4, dy + 39, x + 20, dy + 39, '#c9a97e', 2);
    /* 手写字 */
    X(c, '往里走 ↓', cx, y + h - 10, 6, '#ffb347', 'center', true);
    glow(c, cx, dy + 30, 52, 'rgba(255,150,80,' + (.06 + pulse * .06) + ')');
  }
  function liveArrow(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, 'rgba(20,16,32,.55)'); F(c, x, y, w, h, 'rgba(226,86,77,.45)', 1);
    X(c, '🎤', x + w / 2, y + 4, 12, '#fff', 'center');
    X(c, '现场', x + w / 2, y + 22, 7, GOLD, 'center', true);
    X(c, '→', x + w / 2, y + 36, 11, '#ff9e6b', 'center', true);
  }
  function livePoster(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#e9e2ce'); F(c, x, y, w, h, '#8a6a3e', 1);
    R(c, x + 2, y + 2, w - 4, 16, '#2a2140');
    X(c, '阿弦 LIVE', x + w / 2, y + 5, 7, GOLD, 'center', true);
    hamster(c, x + w / 2, y + 28, 8, PURPLE);   // 被涂鸦改过的旧海报
    X(c, '破音也唱完', x + w / 2, y + 42, 6, PURPLE_D, 'center', true);
    X(c, '不完美里的那点真', x + w / 2, y + 52, 5, 'rgba(59,59,90,.75)', 'center');
    /* 卷角 + 胶带 */
    poly(c, [[x + w - 10, y], [x + w, y], [x + w, y + 10]], '#c9c2ab');
    R(c, x - 2, y + 8, 8, 4, 'rgba(201,169,126,.75)');
  }

  /* 木地板缝：铺在家具下面，让室内不至于是一整块空色 */
  function floorWood(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const dark = !!p.dark;
    for (let yy = y + 4; yy < y + h - 4; yy += 11) {
      L(c, x + 2, yy, x + w - 2, yy, dark ? 'rgba(180,150,120,.07)' : 'rgba(120,90,60,.13)', 1);
      for (let xx = x + ((Math.floor(yy / 11) % 2) ? 20 : 8); xx < x + w - 4; xx += 40)
        L(c, xx, yy, xx, yy + 10, dark ? 'rgba(180,150,120,.05)' : 'rgba(120,90,60,.09)', 1);
    }
  }

  /* ================================================================
     三、店内 / 舞台共用的大件道具
     ================================================================ */
  function cdWall(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#5a402e'); F(c, x, y, w, h, WOOD_L, 1);
    const cols = Math.max(3, Math.floor(w / 14)), rows = Math.max(2, Math.floor(h / 12));
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const gx = x + 3 + i * ((w - 6) / cols), gy = y + 3 + r * ((h - 6) / rows);
      const cw = (w - 6) / cols - 2, ch = (h - 6) / rows - 2;
      R(c, gx, gy, cw, ch, ['#e2564d', '#4fb8a8', '#ffd25a', '#c05b86', '#5b4fb3', '#7fe0c8'][(i + r * 3) % 6]);
      R(c, gx, gy, 2, ch, 'rgba(255,255,255,.30)');
      O(c, gx + cw / 2, gy + ch / 2, Math.min(cw, ch) * .22, 'rgba(20,16,40,.55)');
    }
    X(c, 'VIRTUALLAND RECORDS · 217', x + w / 2, y + h - 7, 5, '#fff3c4', 'center', true);
  }
  function gramophone(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const spin = nowOf(t);
    /* 木底座 */
    R(c, x, y + h * .55, w, h * .45, '#6b4a2c'); F(c, x, y + h * .55, w, h * .45, WOOD_L, 1);
    L(c, x + 2, y + h * .72, x + w - 2, y + h * .72, 'rgba(255,230,168,.18)', 1);
    /* 黑胶 */
    disc(c, x + w * .38, y + h * .50, Math.min(w, h) * .30, '#141020', spin);
    /* 唱臂 */
    L(c, x + w * .78, y + h * .28, x + w * .55, y + h * .52, '#d8d4b0', 2);
    O(c, x + w * .78, y + h * .28, 2, GOLD);
    /* 喇叭花：三层椭圆 + 高光 */
    const hx = x + w * .78, hy = y + h * .18;
    O(c, hx, hy, Math.min(w, h) * .22, '#c9a227');
    O(c, hx - 1, hy - 1, Math.min(w, h) * .15, '#8a6a1e');
    O(c, hx - 2, hy - 2, Math.min(w, h) * .08, '#3a2a12');
    L(c, hx, hy + Math.min(w, h) * .22, hx + 2, y + h * .55, '#c9a227', 2);
    X(c, '老式唱片机', x + w / 2, y + h - 6, 5, '#fff3c4', 'center');
  }
  function counterV(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    grad(c, x, y, w, h, '#a87c4c', '#6b4a2c', true);
    F(c, x, y, w, h, WOOD_L, 1);
    for (let i = 0; i < 4; i++) L(c, x + 4, y + 5 + i * 6, x + w - 4, y + 5 + i * 6, 'rgba(255,230,168,.10)', 1);
    /* 玻璃罩里一摞新专辑 */
    R(c, x + 4, y - 8, w - 8, 12, 'rgba(220,240,255,.20)'); F(c, x + 4, y - 8, w - 8, 12, 'rgba(220,240,255,.55)', 1);
    for (let i = 0; i < 5; i++) R(c, x + 8 + i * 7, y - 6, 6, 8, i % 2 ? '#e2564d' : '#4fb8a8');
    /* 林老板的茶杯 */
    O(c, x + w - 12, y + h / 2 - 2, 4, '#e9e6d8'); O(c, x + w - 12, y + h / 2 - 2, 2.5, '#8a6a3e');
    X(c, 'VIRTUALLAND', x + w / 2 - 8, y + h / 2 - 4, 6, '#fff3c4', 'center', true);
  }
  function posterV(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    grad(c, x, y, w, h, '#4a3a72', '#241a44', true);
    F(c, x, y, w, h, PURPLE_L, 1);
    hamster(c, x + w / 2, y + h * .38, Math.min(w, h) * .22, '#f4e6cf');
    X(c, '豆沙包先生', x + w / 2, y + h * .70, 7, GOLD, 'center', true);
    X(c, '《我是一只小仓鼠》', x + w / 2, y + h * .82, 5.5, '#c3bfff', 'center');
    X(c, 'VIRTUALLAND RECORDS', x + w / 2, y + h - 7, 4.5, '#8fd8ff', 'center');
  }
  function demoShelf(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#4a3348'); F(c, x, y, w, h, WOOD_L, 1);
    X(c, '非卖品', x + w / 2, y + 2, 5, GOLD, 'center', true);
    for (let i = 0; i < 3; i++) {
      R(c, x + 4 + i * (w - 8) / 3, y + 10, (w - 12) / 3, h - 13, '#8a7a5b');
      X(c, 'DEMO', x + 4 + i * (w - 8) / 3 + 6, y + 14, 4, '#f4f1e4', 'center');
    }
    X(c, '沙沙底噪 · 会跑调', x + w / 2, y + h - 6, 4.5, '#c9c2ab', 'center');
  }
  function lampV(c, p, t) {
    const x = p.x * T + (p.w || 1) * T / 2, y = p.y * T + (p.h || 1) * T / 2;
    glow(c, x, y + 6, 34, 'rgba(255,214,140,.16)');
    O(c, x, y, 7, '#ffe6a8'); O(c, x, y, 3, '#fff9e0');
    L(c, x, y - 16, x, y - 7, '#5b4f63', 1);
  }
  /* ---- 舞台 ---- */
  function stagePlatform(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, cx = x + w / 2;
    const pulse = (Math.sin(nowOf(t) / .38) + 1) / 2;
    /* 幕布 */
    R(c, x, y, w, h * .30, '#5a1620');
    for (let i = 0; i < 8; i++) {
      const rx = x + i * w / 8;
      poly(c, [[rx, y], [rx + w / 8, y], [rx + w / 8 - 3, y + h * .30], [rx + 2, y + h * .30]], i % 2 ? '#6e1c27' : '#4a1119');
    }
    /* 木台面 + 前沿灯带 */
    R(c, x + 4, y + h * .30, w - 8, h * .58, '#3a2b24');
    grad(c, x + 4, y + h * .30, w - 8, h * .58, '#5c4233', '#2a1f1c', true);
    F(c, x + 4, y + h * .30, w - 8, h * .58, '#8a6a3e', 1);
    R(c, x + 4, y + h * .86, w - 8, 3, '#ffb347');
    /* 光锥 */
    poly(c, [[cx - 26, y + 2], [cx + 26, y + 2], [cx + 74, y + h * .88], [cx - 74, y + h * .88]],
      'rgba(255,190,110,' + (.05 + pulse * .05) + ')');
    X(c, '阿弦 · LIVE', cx, y + h * .55, 8, 'rgba(255,214,140,.85)', 'center', true);
    X(c, '破音也一起唱过去', cx, y + h * .68, 5.5, 'rgba(255,230,200,.55)', 'center');
  }
  function amp(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#2b2434'); F(c, x, y, w, h, '#5b4f63', 1);
    O(c, x + w / 2, y + h * .36, Math.min(w, h) * .27, '#17131f');
    O(c, x + w / 2, y + h * .36, Math.min(w, h) * .16, '#3a3142');
    O(c, x + w / 2, y + h * .74, Math.min(w, h) * .15, '#17131f');
    /* 破的地方贴了胶带 */
    R(c, x + 2, y + h * .56, w - 4, 4, '#c9a97e');
    L(c, x + 3, y + h * .18, x + w - 3, y + h * .22, 'rgba(255,255,255,.10)', 1);
    X(c, '破', x + w / 2, y + 2, 5, '#ff9e6b', 'center', true);
  }
  function micStand(c, p, t) {
    const x = p.x * T + (p.w || 1) * T / 2, y = p.y * T, h = (p.h || 1) * T;
    L(c, x, y + 4, x, y + h, '#c9c6b8', 2);
    L(c, x - 7, y + h, x + 7, y + h, '#8f8c80', 2);
    O(c, x, y + 5, 4, '#4a4a6a'); O(c, x, y + 4, 2, '#a9b6ff');
    R(c, x - 8, y + 12, 16, 2, '#8f8c80');
  }
  function crowd(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const n = Math.max(6, Math.floor(w / 18));
    for (let i = 0; i < n; i++) {
      const px2 = x + 9 + i * (w - 18) / (n - 1);
      const wave = Math.sin(nowOf(t) * 3 + i);
      tinyPerson(c, px2, y + h - 10 + wave, i % 3 === 0 ? '#241a2c' : '#171220', 1.5, i % 4 === 0 ? 2 + wave : 0);
    }
    R(c, x, y + h - 3, w, 3, 'rgba(10,8,16,.55)');
  }
  function heat(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    for (let i = 0; i < 5; i++) {
      const bx = x + (i + .5) * w / 5, by = y + h - ((nowOf(t) * 26 + i * 19) % h);
      O(c, bx, by, 2 + i % 2, 'rgba(255,190,140,.10)');
      L(c, bx - 3, by + 3, bx + 3, by + 3, 'rgba(255,190,140,.07)', 1);
    }
  }
  function chalk(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    X(c, p.text || '完美不需要被原谅', x + w / 2, y + h / 2 - 5, 7, 'rgba(244,241,228,.55)', 'center', true);
    X(c, p.sub || '所以也不会被记住', x + w / 2, y + h / 2 + 7, 6, 'rgba(244,241,228,.38)', 'center');
  }

  /* ================================================================
     v3.18.11 · 唱片店剧情路牌：街上一眼能看见的「标点 + 指引」
     挂在店门下方空地，向上箭头正对 x46 y15 的店门；通关后自动淡化。
     ================================================================ */
  function guideSign(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, tm = nowOf(t);
    const VS = PC.VLStory, g = VS && VS.guide ? VS.guide() : null;
    const done = !!(g && g.done);
    const hot = !done && !!g && (g.scene === 'yulong' ||
      g.scene === 'shop:y_virtualland' || g.scene === 'livehouse');
    const pulse = .5 + Math.sin(tm * 3.1) * .3;
    const edge = done ? '#55557a' : (hot ? GOLD : PURPLE_L);
    if (hot) glow(c, x + w / 2, y + h / 2, w * .68,
      'rgba(255,210,90,' + (pulse * .22).toFixed(2) + ')');
    /* 地面导视底板 */
    R(c, x, y, w, h, 'rgba(16,12,38,.92)');
    F(c, x, y, w, h, edge, 2);
    R(c, x + 3, y + 3, w - 6, 2, done ? '#3b3b60' : PURPLE);
    /* 左侧会呼吸的 📖 书形标点 */
    const bx = x + 13, by = y + 10;
    O(c, bx, by + 9, 13, 'rgba(195,191,255,' + (pulse * .3).toFixed(2) + ')');
    R(c, bx - 7, by, 14, 14, edge);
    R(c, bx - 6, by + 1, 12, 12, PURPLE_D);
    R(c, bx - 4, by + 3, 8, 8, done ? '#6b6b8c' : PURPLE_L);
    R(c, bx - 3, by + 4, 6, 6, PURPLE_D);
    R(c, bx - 2, by + 5, 2, 3, GOLD);
    R(c, bx + 1, by + 5, 2, 3, GOLD);
    /* 文字：剧名 / 地点 / 怎么进 */
    X(c, '📖 虚拟实体实非虚 · 剧情在此', x + 28, y + 7, 7,
      done ? '#8f92b5' : GOLD2, 'left', true);
    X(c, 'VIRTUALLAND 唱片店 x42~51 · 店门 x46 y15', x + 28, y + 19, 5.5,
      done ? '#6b6b8c' : PURPLE_L);
    X(c, '看紫色 📖 标点 · 门口按 A 进店', x + 28, y + 31, 5.5,
      done ? '#6b6b8c' : CYAN);
    /* 向上箭头：正对店门 */
    if (!done) {
      const ar = y - 8 + Math.sin(tm * 4) * 2;
      poly(c, [[x + w / 2 - 7, ar + 10], [x + w / 2 + 7, ar + 10],
               [x + w / 2, ar]], hot ? GOLD : PURPLE_L);
      R(c, x + w / 2 - 2, ar + 10, 4, 10, hot ? GOLD : PURPLE_L);
    }
  }

  /* ---------------- prop 分发 ---------------- */
  function prop(c, p, t) {
    switch (p.kind) {
      case 'vlFloor': floorWood(c, p, t); break;
      case 'vlFacade': facade(c, p, t); break;
      case 'vlQueue': queue(c, p, t); break;
      case 'vlStageDoor': stageDoor(c, p, t); break;
      case 'vlLiveArrow': liveArrow(c, p, t); break;
      case 'vlLivePoster': livePoster(c, p, t); break;
      case 'vlCdWall': cdWall(c, p, t); break;
      case 'vlGramophone': gramophone(c, p, t); break;
      case 'vlCounter': counterV(c, p, t); break;
      case 'vlPoster': posterV(c, p, t); break;
      case 'vlDemoShelf': demoShelf(c, p, t); break;
      case 'vlLamp': lampV(c, p, t); break;
      case 'vlStage': stagePlatform(c, p, t); break;
      case 'vlAmp': amp(c, p, t); break;
      case 'vlMic': micStand(c, p, t); break;
      case 'vlCrowd': crowd(c, p, t); break;
      case 'vlHeat': heat(c, p, t); break;
      case 'vlChalk': chalk(c, p, t); break;
      case 'vlGuideSign': guideSign(c, p, t); break;
      default: break;
    }
  }

  /* ================================================================
     四、场景构建
     ================================================================ */
  function base(id, w, h, ground) {
    const g = [], sol = [];
    for (let y = 0; y < h; y++) { g.push(new Array(w).fill(ground || 'pave')); sol.push(new Array(w).fill(0)); }
    return {
      id, w, h, ground: g, solid: sol,
      buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: w * T / 2, y: h * T / 2 }, label: '', shop: null, indoor: false, floorColor: null
    };
  }
  function border(s) {
    for (let x = 0; x < s.w; x++) { s.solid[0][x] = 1; s.solid[s.h - 1][x] = 1; }
    for (let y = 0; y < s.h; y++) { s.solid[y][0] = 1; s.solid[y][s.w - 1] = 1; }
  }
  function solidRect(s, r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      if (s.solid[y] && x >= 0 && x < s.w) s.solid[y][x] = 1;
  }
  function pt(s, id, type, tx, ty, label) {
    s.points.push({ id, type, x: tx * T + 8, y: ty * T + 8, label, taken: false });
  }
  function npc(s, name, color, tx, ty, dir, id) {
    s.npcs.push({ name, color, x: tx * T, y: ty * T, stationary: true, dir: dir || 0, frame: 0, id });
  }

  /* ---- Virtualland 店内：木质柜台 / 老式唱片机 / 一整墙 CD ---- */
  function interior() {
    const s = base('shop:y_virtualland', 30, 18, 'roomFloor');
    s.indoor = true; s.floorColor = '#d9c8ae';
    s.shop = PC.SHOP_BY_ID.y_virtualland;
    s.label = 'Virtualland · 虚拟歌手音乐店 店内';
    border(s);
    s.props.push({ kind: 'wall', x: 0, y: 0, w: 30, h: 2, color: '#4a3348', trim: WOOD_L });
    s.props.push({ kind: 'kickline', x: 0, y: 16, w: 30, h: 1, color: WOOD_L });
    s.props.push({ kind: 'vlFloor', x: 0, y: 2, w: 30, h: 14 });
    s.props.push({ kind: 'banner', x: 7, y: 1, text: 'VIRTUALLAND · 豆沙包先生 新专辑开售' });
    /* 一整墙 CD */
    s.props.push({ kind: 'vlCdWall', x: 2, y: 4, w: 9, h: 4 });
    s.props.push({ kind: 'vlCdWall', x: 12, y: 4, w: 9, h: 4 });
    solidRect(s, { x: 2, y: 4, w: 19, h: 4 });
    /* 海报 + 非卖品 Demo 架 */
    s.props.push({ kind: 'vlPoster', x: 23, y: 4, w: 5, h: 6 });
    s.props.push({ kind: 'vlDemoShelf', x: 23, y: 11, w: 5, h: 3 });
    solidRect(s, { x: 23, y: 4, w: 5, h: 10 });
    /* 木质柜台 */
    s.props.push({ kind: 'vlCounter', x: 19, y: 12, w: 8, h: 2 });
    solidRect(s, { x: 19, y: 12, w: 8, h: 2 });
    /* 老式唱片机：剧本里有人刚拿到专辑就放了起来 */
    s.props.push({ kind: 'vlGramophone', x: 4, y: 11, w: 5, h: 4 });
    solidRect(s, { x: 4, y: 11, w: 5, h: 4 });
    s.props.push({ kind: 'priceTag', x: 10, y: 10, text: '实体碟 ¥58' });
    s.props.push({ kind: 'vlLamp', x: 9, y: 8, w: 1, h: 1 });
    s.props.push({ kind: 'vlLamp', x: 18, y: 8, w: 1, h: 1 });
    /* 人 */
    npc(s, '林老板', '#c9a97e', 21, 11, 0, 'vl_boss');
    npc(s, '常客小满', '#c05b86', 12, 9, 3, 'vl_man');
    npc(s, '刚拿到专辑的粉丝', '#4fb8a8', 9, 13, 1, 'vl_fan');
    /* 交互 */
    pt(s, 'counter', 'counter', 22, 14, '打开 Virtualland 货架 · 实体专辑 / 海报 / VIP 试听卡');
    pt(s, 'vlGramophonePoint', 'sign', 6, 15, '老式唱片机 · 说起来，现在谁还用唱片机啊');
    pt(s, 'exit', 'exit', 15, 17, '离开 Virtualland · 回到迂龙路');
    s.spawn = { x: 15 * T, y: 15 * T };
    return s;
  }

  /* ---- 阿弦的地下 Livehouse：昏暗、闷热、音响有点破 ---- */
  function stage() {
    const s = base('livehouse', 30, 18, 'roomFloor');
    s.indoor = true; s.floorColor = '#241c2e';
    s.shop = null;
    s.label = '阿弦的地下 Livehouse · 地下歌手舞台';
    border(s);
    s.props.push({ kind: 'wall', x: 0, y: 0, w: 30, h: 2, color: '#1a1626', trim: '#4a3b52' });
    s.props.push({ kind: 'kickline', x: 0, y: 16, w: 30, h: 1, color: '#4a3b52' });
    s.props.push({ kind: 'vlFloor', x: 0, y: 2, w: 30, h: 14, dark: true });
    /* 舞台 / 幕布 / 光锥 */
    s.props.push({ kind: 'vlStage', x: 8, y: 3, w: 14, h: 8 });
    solidRect(s, { x: 8, y: 3, w: 14, h: 8 });
    s.props.push({ kind: 'vlMic', x: 14, y: 5, w: 2, h: 5 });
    s.props.push({ kind: 'vlAmp', x: 5, y: 6, w: 3, h: 4 });
    s.props.push({ kind: 'vlAmp', x: 22, y: 6, w: 3, h: 4 });
    solidRect(s, { x: 5, y: 6, w: 3, h: 4 }); solidRect(s, { x: 22, y: 6, w: 3, h: 4 });
    /* 观众席剪影 + 闷热的浮尘 */
    s.props.push({ kind: 'vlCrowd', x: 6, y: 12, w: 18, h: 4 });
    s.props.push({ kind: 'vlHeat', x: 2, y: 3, w: 26, h: 12 });
    /* 墙上那句手写 */
    s.props.push({ kind: 'vlChalk', x: 3, y: 1, w: 24, h: 2,
      text: '完美不需要被原谅，所以也不会被记住',
      sub: '会心动的，永远是不完美里的那点真' });
    s.props.push({ kind: 'vlLivePoster', x: 1, y: 11, w: 4, h: 5 });
    s.props.push({ kind: 'priceTag', x: 25, y: 12, text: '免票 · 打赏随意' });
    /* 人：散场后擦汗的阿弦 / 林老板 / 还站着的观众 */
    npc(s, '阿弦', '#e2564d', 15, 10, 3, 'live_axian');
    npc(s, '林老板', '#c9a97e', 21, 12, 1, 'live_boss');
    npc(s, '还站着的观众', '#c05b86', 10, 15, 0, 'live_fan');
    /* 交互 */
    pt(s, 'liveBrokenNote', 'sign', 15, 11, '那个破音 · 现场最珍贵的地方');
    pt(s, 'exit', 'exit', 15, 17, '推门出去 · 回到地下小吃一条街');
    s.spawn = { x: 15 * T, y: 16 * T };
    return s;
  }

  PC.VLScene = { prop, interior, stage, facade, queue, stageDoor };
})();
