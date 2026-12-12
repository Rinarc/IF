/* ================================================================
   avatar-scenes.js —— v3.18.0 · 试衣间 / 转角理发店
   · fitting：霍尔德比 1F/2F 试衣间进去后的独立场景（三间帘子 + 三面镜 + 衣架）
   · shop:y_barbershop：迂龙路另一面涂鸦墙改成的理发店（理发椅 / 色卡墙 / 发型册）
   · avSalonFacade：街景门面，红蓝白转灯柱会转，右下角留一小块原稿涂鸦作彩蛋
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE, A = PC.Avatar;
  const INK = '#1b1c3a', GOLD = '#ffcf3f', PAPER = '#f4f1e4', RED = '#b62026', CYAN = '#7fe0c8';

  function R(ctx, x, y, w, h, c) { D.rect(ctx, x, y, w, h, c); }
  function F(ctx, x, y, w, h, c, t) { D.frame(ctx, x, y, w, h, c, t || 1); }
  function X(ctx, s, x, y, z, c, a, b) { D.text(ctx, s, x, y, z, c, a, b); }
  function L(ctx, x1, y1, x2, y2, c, w) { D.line(ctx, x1, y1, x2, y2, c, w || 1); }
  function grad(ctx, x, y, w, h, c1, c2) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function mk(id, w, h, label, floor) {
    const ground = [], solid = [];
    for (let yy = 0; yy < h; yy++) { ground.push(new Array(w).fill('pave')); solid.push(new Array(w).fill(0)); }
    for (let xx = 0; xx < w; xx++) { solid[0][xx] = 1; solid[h - 1][xx] = 1; }
    for (let yy = 0; yy < h; yy++) { solid[yy][0] = 1; solid[yy][w - 1] = 1; }
    return {
      id, w, h, ground, solid, buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: w * T / 2, y: (h - 3) * T }, label, shop: null, indoor: true, floorColor: floor || '#e6ddca'
    };
  }
  function P(s, id, type, tx, ty, label, extra) {
    const q = { id, type, x: tx * T + 8, y: ty * T + 8, label, taken: false };
    if (extra) Object.assign(q, extra); s.points.push(q);
  }
  function fillSolid(s, r) {
    for (let yy = r.y; yy < r.y + r.h; yy++)
      for (let xx = r.x; xx < r.x + r.w; xx++) if (s.solid[yy] && xx < s.w) s.solid[yy][xx] = 1;
  }

  /* ================================================================
     一、试衣间场景（24×16）
     ================================================================ */
  function buildFitting() {
    const s = mk('fitting', 24, 16, '霍尔德比 · 试衣间 FITTING ROOM', '#e8ddca');
    s.props.push({ kind: 'avFitFloor', x: 0, y: 0, w: 24, h: 16 });
    s.props.push({ kind: 'avFitWall', x: 0, y: 0, w: 24, h: 16 });
    /* 三间帘子：左边一排 */
    [2, 7, 12].forEach((fx, i) => {
      s.props.push({ kind: 'avFitCurtain', x: fx, y: 2, w: 4, h: 7, idx: i });
      fillSolid(s, { x: fx, y: 2, w: 4, h: 3 });
    });
    /* 三面镜：右边 */
    s.props.push({ kind: 'avFitMirror', x: 18, y: 3, w: 4, h: 8 });
    fillSolid(s, { x: 18, y: 3, w: 4, h: 4 });
    /* 衣架 / 地台 / 灯 / 牌子 */
    s.props.push({ kind: 'avFitRack', x: 2, y: 11, w: 9, h: 3 });
    fillSolid(s, { x: 2, y: 11, w: 9, h: 2 });
    s.props.push({ kind: 'avFitPlatform', x: 17, y: 11, w: 5, h: 3 });
    s.props.push({ kind: 'avFitSign', x: 9, y: 1, w: 8, h: 2 });
    [4, 12, 20].forEach(q => s.props.push({ kind: 'avFitLamp', x: q, y: 1, w: 2, h: 1 }));
    /* 交互点 */
    P(s, 'fitMirror', 'avatarFitting', 20, 10, '🪞 三面镜 · 照照今天这身（打开衣柜）');
    P(s, 'fitRack', 'avatarFitting', 6, 13, '👗 衣架 · 换已买下的衣服');
    [3, 8, 13].forEach((fx, i) => P(s, 'fitCurtain' + i, 'avatarFitting', fx + 1, 8,
      '🚪 第 ' + (i + 1) + ' 间 · 拉上帘子换一套'));
    P(s, 'fitExit', 'avatarExit', 12, 15, '⬅ 出去 · 回到霍尔德比卖场');
    return s;
  }

  /* ================================================================
     二、转角理发店（28×18）
     ================================================================ */
  function buildSalon() {
    const s = mk('shop:y_barbershop', 28, 18, '转角理发店 CORNER BARBER · CUT & COLOR', '#e9e2d2');
    s.shop = PC.SHOP_BY_ID.y_barbershop;
    s.spawn = { x: 14 * T, y: 15 * T };
    s.props.push({ kind: 'avSalonFloor', x: 0, y: 0, w: 28, h: 18 });
    s.props.push({ kind: 'avSalonWall', x: 0, y: 0, w: 28, h: 18 });
    /* 一整面镜子墙 + 两张理发椅 */
    s.props.push({ kind: 'avSalonMirror', x: 3, y: 3, w: 14, h: 7 });
    fillSolid(s, { x: 3, y: 3, w: 14, h: 3 });
    s.props.push({ kind: 'avSalonChair', x: 6, y: 10, w: 4, h: 4, seed: 0 });
    s.props.push({ kind: 'avSalonChair', x: 13, y: 10, w: 4, h: 4, seed: 1 });
    fillSolid(s, { x: 6, y: 10, w: 4, h: 2 }); fillSolid(s, { x: 13, y: 10, w: 4, h: 2 });
    /* 色卡墙 / 工具台 / 洗头池 / 价目牌 / 海报 */
    s.props.push({ kind: 'avSalonColors', x: 19, y: 3, w: 7, h: 8 });
    fillSolid(s, { x: 19, y: 3, w: 7, h: 3 });
    s.props.push({ kind: 'avSalonTools', x: 19, y: 12, w: 6, h: 3 });
    fillSolid(s, { x: 19, y: 12, w: 6, h: 2 });
    s.props.push({ kind: 'avSalonPoster', x: 2, y: 1, w: 10, h: 2 });
    s.props.push({ kind: 'avSalonPrice', x: 18, y: 1, w: 8, h: 2 });
    s.props.push({ kind: 'avSalonPole', x: 26, y: 4, w: 1, h: 6 });
    [5, 14, 23].forEach(q => s.props.push({ kind: 'avSalonLamp', x: q, y: 1, w: 2, h: 1 }));
    /* 交互点 */
    P(s, 'salonBook', 'avatarSalon', 22, 10, '📖 发型册 · 12 款发型 / 12 种发色，先看样式');
    P(s, 'salonMirror', 'avatarSalon', 9, 8, '🪞 理发镜 · 试试剪完什么样');
    P(s, 'salonChair', 'avatarSalon', 8, 13, '💺 坐上理发椅 · 让师傅动手');
    P(s, 'salonExit', 'exit', 14, 17, '⬅ 推门出去 · 回到迂龙路');
    return s;
  }

  function build(id) {
    if (id === 'fitting') return buildFitting();
    if (id === 'shop:y_barbershop') return buildSalon();
    return null;
  }

  /* ================================================================
     三、道具绘制
     ================================================================ */
  function pole(ctx, x, y, w, h, t, bright) {
    /* 红蓝白转灯柱：斜条纹随时间滚动 */
    R(ctx, x + 1, y, w - 2, h, INK);
    R(ctx, x + 1, y + 1, w - 2, h - 2, '#f4f1e4');
    const off = ((t.time || 0) * 16) % 12;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 1, y + 1, w - 2, h - 2); ctx.clip();
    for (let k = -2; k < h / 6 + 3; k++) {
      const yy = y + k * 12 + off;
      ctx.fillStyle = k % 2 ? RED : '#2f6fd0';
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy - 7);
      ctx.lineTo(x + w, yy - 3); ctx.lineTo(x, yy + 4); ctx.fill();
    }
    ctx.restore();
    F(ctx, x, y, w, h, '#c9c6b4', 1);
    R(ctx, x, y - 2, w, 2, '#e8e4d4'); R(ctx, x, y + h, w, 2, '#e8e4d4');
    if (bright) { ctx.fillStyle = 'rgba(226,86,77,.12)'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); }
  }

  function facade(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, cx = x + w / 2;
    /* 砖墙底（沿用原来那面涂鸦墙的质感） */
    grad(ctx, x, y, w, h, '#e6e0d0', '#c7c1b0');
    F(ctx, x, y, w, h, '#8f8c80', 1);
    for (let yy = y + 8; yy < y + h - 20; yy += 12) L(ctx, x + 2, yy, x + w - 2, yy, 'rgba(120,116,104,.16)', 1);
    for (let xx = x + 16; xx < x + w; xx += 24) L(ctx, xx, y + 8, xx, y + h - 20, 'rgba(120,116,104,.10)', 1);
    /* 招牌 */
    R(ctx, x + 5, y + 5, w - 10, 26, INK);
    R(ctx, x + 7, y + 7, w - 14, 22, '#3b3b8f');
    X(ctx, '转角理发店', cx, y + 10, 11, PAPER, 'center', true);
    X(ctx, 'CORNER BARBER · CUT & COLOR', cx, y + 23, 6, GOLD, 'center');
    /* 玻璃门 + 橱窗 */
    R(ctx, x + 10, y + 38, w - 20, h - 56, '#2a2a5e');
    R(ctx, x + 12, y + 40, w - 24, h - 60, '#8fb9c9');
    grad(ctx, x + 12, y + 40, w - 24, h - 60, '#a9d2dc', '#5f8ea6');
    R(ctx, cx - 1, y + 40, 2, h - 60, '#e9e4d4');
    /* 玻璃上的斜向反光 */
    for (let k = 0; k < 4; k++) L(ctx, x + 16 + k * 22, y + h - 22, x + 30 + k * 22, y + 42, 'rgba(255,255,255,.28)', 3);
    /* 门把手 / 营业牌 */
    R(ctx, cx - 6, y + h - 46, 3, 8, GOLD); R(ctx, cx + 4, y + h - 46, 3, 8, GOLD);
    R(ctx, x + 14, y + h - 22, 30, 11, 'rgba(244,241,228,.88)');
    X(ctx, 'OPEN 09–21', x + 29, y + h - 19, 6, '#2a2a5e', 'center', true);
    /* 转灯柱 */
    pole(ctx, x + w - 15, y + 34, 10, h - 54, t, !!(t.night));
    /* 价目小牌 */
    R(ctx, x + w - 46, y + h - 22, 28, 11, 'rgba(244,241,228,.80)');
    X(ctx, 'CUT ¥16+', x + w - 32, y + h - 19, 6, '#b62026', 'center', true);
    /* 原稿涂鸦残留：右下角一小块，保留「另一面涂鸦墙」的记忆 */
    R(ctx, x + 6, y + h - 16, w - 12, 9, 'rgba(244,241,228,.62)');
    X(ctx, '原稿涂鸦 · 迂龙交通 1L', x + 10, y + h - 14, 6, 'rgba(91,79,140,.72)', 'left');
    /* 墙裙 / 落影 */
    R(ctx, x, y + h - 5, w, 5, '#b8b5a7'); R(ctx, x + 3, y + h, w - 6, 3, 'rgba(30,32,48,.18)');
    if (t.night) {
      R(ctx, x, y, w, h, 'rgba(20,24,50,.16)');
      R(ctx, x + 5, y + 5, w - 10, 26, 'rgba(255,210,90,.10)');
    }
  }

  function fitFloor(ctx, x, y, w, h) {
    grad(ctx, x, y, w, h, '#efe6d3', '#ddd0b8');
    for (let yy = y; yy < y + h; yy += 16) L(ctx, x, yy, x + w, yy, 'rgba(140,120,90,.18)', 1);
    for (let xx = x; xx < x + w; xx += 16) L(ctx, xx, y, xx, y + h, 'rgba(140,120,90,.12)', 1);
  }
  function fitWall(ctx, x, y, w, h) {
    R(ctx, x, y, w, 16, '#c9a97e'); R(ctx, x, y, w, 2, '#8a6a3e');
    R(ctx, x, y + h - 16, w, 16, 'rgba(120,96,64,.14)');
  }
  function curtain(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const cols = ['#8f3a56', '#3b5a8f', '#4c7a6b'];
    R(ctx, x, y, w, h, '#6b4630');
    R(ctx, x + 2, y + 2, w - 4, h - 4, cols[p.idx % 3]);
    for (let i = 0; i < w; i += 8) R(ctx, x + i, y + 2, 2, h - 4, 'rgba(255,255,255,.12)');
    R(ctx, x + 2, y + h - 10, w - 4, 8, 'rgba(0,0,0,.18)');
    R(ctx, x + w / 2 - 1, y, 2, h, '#c9a97e');
    X(ctx, 'FITTING ' + (p.idx + 1), x + w / 2, y + 6, 6, '#ffe9a8', 'center', true);
    /* 使用中亮红灯 */
    const on = p.idx === 1;
    R(ctx, x + w - 10, y - 6, 5, 5, on ? '#e2564d' : '#4caf7d');
    X(ctx, on ? '使用中' : '空', x + w / 2, y + h - 16, 6, '#f4f1e4', 'center');
  }
  function fitMirror(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, '#8a6a3e'); R(ctx, x + 3, y + 3, w - 6, h - 6, '#a9c8d8');
    grad(ctx, x + 3, y + 3, w - 6, h - 6, '#cfe4ee', '#8fb4c8');
    L(ctx, x + 6, y + 6, x + w - 8, y + h - 8, 'rgba(255,255,255,.55)', 3);
    R(ctx, x + 3, y + 3, w - 6, 3, 'rgba(255,255,255,.65)');
    /* 镜中映出一个淡淡的自己 */
    ctx.save(); ctx.globalAlpha = .28;
    const sc = Math.min(w / 18, h / 22);
    A.paint(ctx, x + w / 2 - 6 * sc, y + h / 2 - 8 * sc, 0, 0, { eq: PC.Avatar.state().eq, gender: PC.Avatar.state().gender }, sc);
    ctx.restore();
  }
  function fitRack(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y + 4, w, 4, '#8f92b5'); R(ctx, x + 4, y, 3, h, '#8f92b5'); R(ctx, x + w - 7, y, 3, h, '#8f92b5');
    const cols = ['#e89ab0', '#4caf7d', '#3b3b8f', '#d99b1f', '#7fa8c9', '#b62026', '#5b4fb3'];
    cols.forEach((c, i) => {
      const cx2 = x + 8 + i * ((w - 20) / cols.length);
      R(ctx, cx2, y + 8, 9, h - 12, c); R(ctx, cx2 + 1, y + 8, 7, 3, INK);
      R(ctx, cx2 + 3, y + 5, 3, 3, '#c9a97e');
    });
  }
  function fitPlatform(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y + 4, w, h - 4, '#c05b86'); R(ctx, x, y + 4, w, 3, '#ffd25a');
    R(ctx, x + 4, y + h - 4, w - 8, 3, 'rgba(0,0,0,.16)');
  }

  function salonFloor(ctx, x, y, w, h) {
    grad(ctx, x, y, w, h, '#efe9dc', '#d9d0bc');
    for (let yy = y; yy < y + h; yy += 16) L(ctx, x, yy, x + w, yy, 'rgba(120,110,90,.14)', 1);
    for (let xx = x; xx < x + w; xx += 16) L(ctx, xx, y, xx, y + h, 'rgba(120,110,90,.10)', 1);
  }
  function salonWall(ctx, x, y, w, h) {
    R(ctx, x, y, w, 14, '#3b3b8f'); R(ctx, x, y + 14, w, 2, GOLD);
    R(ctx, x, y + h - 14, w, 14, '#b8b5a7');
  }
  function salonMirror(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, '#8a6a3e'); R(ctx, x + 4, y + 4, w - 8, h - 8, '#b9d8e2');
    grad(ctx, x + 4, y + 4, w - 8, h - 8, '#d6ecf2', '#8fb9c9');
    for (let xx = x + 16; xx < x + w - 8; xx += 48) L(ctx, xx, y + 4, xx, y + h - 4, 'rgba(255,255,255,.42)', 2);
    L(ctx, x + 8, y + 8, x + w - 12, y + h - 10, 'rgba(255,255,255,.45)', 3);
    X(ctx, 'CUT & COLOR', x + w / 2, y + h - 20, 7, 'rgba(42,42,94,.55)', 'center', true);
  }
  function salonChair(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const col = p.seed ? '#4b8fb5' : '#b62026';
    R(ctx, x + w / 2 - 3, y + h - 8, 6, 8, '#8f92b5');
    R(ctx, x + 4, y + h - 10, w - 8, 4, '#c9c6b4');
    R(ctx, x, y + 8, w, h - 18, INK); R(ctx, x + 3, y + 10, w - 6, h - 22, col);
    R(ctx, x + 3, y + 4, w - 6, 8, col); R(ctx, x + 6, y + 2, w - 12, 3, '#e8e4d4');
    R(ctx, x - 4, y + 14, 5, 3, '#8f92b5'); R(ctx, x + w - 1, y + 14, 5, 3, '#8f92b5');
    R(ctx, x + w / 2 - 5, y + h - 4, 10, 3, '#8f92b5');
  }
  function salonColors(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, '#f4f1e4'); F(ctx, x, y, w, h, '#8a6a3e', 2);
    X(ctx, 'HAIR COLOR', x + w / 2, y + 5, 6, '#3b3b8f', 'center', true);
    const cols = PC.AvatarData.COLORS;
    for (let i = 0; i < cols.length; i++) {
      const cx2 = x + 8 + (i % 4) * ((w - 16) / 4), cy2 = y + 20 + Math.floor(i / 4) * 22;
      R(ctx, cx2, cy2, 14, 14, cols[i].col);
      F(ctx, cx2, cy2, 14, 14, 'rgba(255,255,255,.55)', 1);
    }
  }
  function salonTools(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y + 6, w, h - 6, '#8a6a3e'); R(ctx, x, y + 4, w, 4, '#c9a97e');
    /* 剪刀 / 梳子 / 吹风机 */
    L(ctx, x + 8, y + 10, x + 22, y + 22, '#c9c6b4', 2);
    L(ctx, x + 22, y + 10, x + 8, y + 22, '#c9c6b4', 2);
    for (let i = 0; i < 6; i++) R(ctx, x + 34 + i * 5, y + 12, 2, 10, '#e8e4d4');
    R(ctx, x + w - 26, y + 12, 14, 9, '#3b3b8f'); R(ctx, x + w - 12, y + 14, 8, 5, '#8f92b5');
  }
  function salonPoster(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, '#2a2a5e'); F(ctx, x, y, w, h, GOLD, 1);
    X(ctx, '12 发型 · 12 发色 · 先看样式再动手', x + w / 2, y + h / 2 - 4, 7, PAPER, 'center', true);
  }
  function salonPrice(ctx, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, 'rgba(244,241,228,.92)'); F(ctx, x, y, w, h, RED, 1);
    X(ctx, '剪 ¥16 起 · 染 ¥12 起', x + w / 2, y + h / 2 - 4, 7, '#b62026', 'center', true);
  }

  const KNOWN = {
    avSalonFacade: 1, avFitFloor: 1, avFitWall: 1, avFitCurtain: 1, avFitMirror: 1,
    avFitRack: 1, avFitPlatform: 1, avFitLamp: 1, avFitSign: 1,
    avSalonFloor: 1, avSalonWall: 1, avSalonMirror: 1, avSalonChair: 1,
    avSalonColors: 1, avSalonTools: 1, avSalonPoster: 1, avSalonPrice: 1,
    avSalonPole: 1, avSalonLamp: 1
  };
  function knows(k) { return !!KNOWN[k]; }
  function prop(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    switch (p.kind) {
      case 'avSalonFacade': facade(ctx, p, t || { time: 0 }); break;
      case 'avFitFloor': fitFloor(ctx, x, y, w, h); break;
      case 'avFitWall': fitWall(ctx, x, y, w, h); break;
      case 'avFitCurtain': curtain(ctx, p); break;
      case 'avFitMirror': fitMirror(ctx, p); break;
      case 'avFitRack': fitRack(ctx, p); break;
      case 'avFitPlatform': fitPlatform(ctx, p); break;
      case 'avFitLamp': R(ctx, x, y, w, h, '#ffe6a0'); R(ctx, x + 2, y - 2, w - 4, 2, GOLD); break;
      case 'avFitSign':
        R(ctx, x, y, w, h, INK); X(ctx, 'FITTING ROOM', x + w / 2, y + 4, 8, GOLD, 'center', true); break;
      case 'avSalonFloor': salonFloor(ctx, x, y, w, h); break;
      case 'avSalonWall': salonWall(ctx, x, y, w, h); break;
      case 'avSalonMirror': salonMirror(ctx, p); break;
      case 'avSalonChair': salonChair(ctx, p); break;
      case 'avSalonColors': salonColors(ctx, p); break;
      case 'avSalonTools': salonTools(ctx, p); break;
      case 'avSalonPoster': salonPoster(ctx, p); break;
      case 'avSalonPrice': salonPrice(ctx, p); break;
      case 'avSalonPole': pole(ctx, x, y, w, h, t || { time: 0 }, true); break;
      case 'avSalonLamp': R(ctx, x, y, w, h, '#fff3c4'); R(ctx, x + 2, y - 2, w - 4, 2, '#ffd25a'); break;
    }
  }

  /* ---------------- 玩法入口 ---------------- */
  function enterFitting(pt) {
    if (pt && pt.mirror) { PC.AvatarUI.open('fitting'); return; }
    try {
      PC.Main.setScene('fitting');
      PC.UI.toast('🚪 拉上帘子 · 镜子和衣架都能按 A');
      PC.Audio.sfx('doorBell');
      PC.State.logMsg('霍尔德比：进了试衣间');
    } catch (e) { PC.AvatarUI.open('fitting'); }
  }
  function openSalon() { PC.AvatarUI.open('salon'); }
  function openShop() { PC.AvatarUI.open('shop'); }
  function openFittingPanel() { PC.AvatarUI.open('fitting'); }

  PC.AvatarScenes = {
    build, prop, knows, buildFitting, buildSalon,
    enterFitting, openSalon, openShop, openFittingPanel
  };
})();
