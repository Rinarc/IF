/* beach.js —— 海滩街区 / HAITAN BEACH  v1.0
   ------------------------------------------------------------------
   左边是海，右边是滩，最右边是「迂龙有轨电车 1 号线 · 海滩站」。
   海浪是逐格解算的：一条弯弯曲曲的浪头以 7.6 秒为周期向岸推进，
   打进湿沙 6 格，再带着泡沫退回去，退去后留下逐渐变暗的水痕。
   只有坐迂龙有轨电车才能到；场景本身不给任何传送 / 一键直达。
   后续剧情接口见文件末尾 PC.Beach.ANCHORS 与 onEnter()。
   ------------------------------------------------------------------ */
(function () {
  const PC = window.PC = window.PC || {};
  const T = 16, W = 96, H = 64;
  const D = PC.Draw, U = PC.U;
  const px = v => v * T + 8;

  function fill(g, r, val) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      if (g[y] && x >= 0 && x < g[0].length) g[y][x] = val;
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ================= 潮汐 / 浪头 ================= */
  const SURF_PERIOD = 7.6;
  /* 海岸线不是一条直线：不同行有起伏，浪头才像真的斜着拍上来 */
  function shoreF(ty) {
    return 36 + 2.2 * Math.sin(ty * 0.17 + 0.6) +
      1.3 * Math.sin(ty * 0.41 + 2.1) + 0.7 * Math.sin(ty * 0.07);
  }
  /* 整数版只用于 ground 分区；颜色与浪头用浮点版，才不会一行一个直角色块 */
  function shoreX(ty) { return Math.round(shoreF(ty)); }
  /* 涨：加速推上岸；退：缓缓回落。u 0~1，adv 0~1 */
  function surfState(time) {
    let u = (time % SURF_PERIOD) / SURF_PERIOD;
    if (u < 0) u += 1;
    let adv;
    if (u < 0.62) { const v = u / 0.62; adv = 1 - Math.pow(1 - v, 2.0); }
    else { const v = (u - 0.62) / 0.38; adv = Math.pow(1 - v, 1.35); }
    return { u, adv, crest: Math.sin(u * Math.PI) };
  }
  /* 当前浪头的 x（格，小数），每行略有相位差 */
  function headX(time, ty) {
    const s = surfState(time);
    return shoreF(ty) - 1.0 + s.adv * 6.8 + Math.sin(ty * 0.31 + time * 0.5) * 0.8;
  }
  function weatherId() {
    try { return PC.State.weather().id; } catch (e) { return 'sunny'; }
  }

  /* ================= 调色 ================= */
  function pal(t) {
    const night = !!t.night, rain = weatherId() === 'rain', cold = weatherId() === 'cold';
    return {
      night, rain, cold,
      deep: night ? '#0a2340' : rain ? '#1a405c' : '#1b4f7a',
      deep2: night ? '#0d2c50' : rain ? '#22506a' : '#23628c',
      sea: night ? '#123c60' : rain ? '#2d6a80' : '#2b86a8',
      shallow: night ? '#1c5a72' : rain ? '#3d8a92' : '#4fb6bf',
      wet: night ? '#827355' : rain ? '#c1a97c' : '#dcc79b',
      wetDark: night ? '#6f6148' : '#bda77e',
      sand: night ? '#8d7c58' : rain ? '#cdb98f' : '#e9d4a2',
      sandHi: night ? '#9c8a62' : '#f2e0b4',
      sandLo: night ? '#7a6b4c' : '#d6bd89',
      station: night ? '#5c5970' : rain ? '#a6a294' : '#c5bfae',
      foam: '#f2fbff', foam2: '#dff4fa', foam3: '#b8e2ee',
      ink: '#2a2a5e'
    };
  }

  /* ================================================================
     地面瓦片：每一格独立按「当前浪头」解算，天然按视口裁剪，零额外开销
     ================================================================ */
  /* 两个 hex 色之间插值：海水才能是一整片渐变，而不是几列硬色块 */
  function mixHex(a, b, k) {
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    const A = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
    const B = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
  }

  /* ================================================================
     地面瓦片：每一格独立按「当前浪头」解算，天然按视口裁剪
     · 海水按离岸距离连续插值，不再是一列一个硬色块
     · 浪尖用几条错位的白色短浪脊连成一条弯曲的碎浪，不整格涂白
     · 退去后留的是几道渐淡的细水痕，不是一整块深色
     ================================================================ */
  function tile(ctx, kind, x, y, tx, ty, t) {
    const C = pal(t), tm = t.time || 0, shF = shoreF(ty), head = headX(tm, ty);
    const n = (a, b, sd) => U.noise2(a, b, sd);
    const R = (rx, ry, rw, rh, c) => D.rect(ctx, x + rx, y + ry, rw, rh, c);
    const L = (x1, y1, x2, y2, c, w) => D.line(ctx, x + x1, y + y1, x + x2, y + y2, c, w || 1);
    const d = head - tx;                  // >0 已被浪覆盖，<0 浪已退去
    const wx = d * T;                    // 本格内水/沙分界（像素），>T 全水，<0 全沙

    /* 车站铺装独立处理 */
    if (kind === 'beachStation') {
      R(0, 0, T, T, C.station);
      D.frame(ctx, x, y, T, T, C.night ? 'rgba(20,20,40,.16)' : 'rgba(120,112,96,.14)', 1);
      if (tx % 4 === 0 && ty % 3 === 0) R(2, 7, 3, 1, 'rgba(255,255,255,.10)');
      if (tx === 86 && ty % 2 === 0) R(10, 0, 4, T, C.night ? '#8a7430' : '#e8c14a');
      if (tx === 85 && ty % 2 === 0) R(0, 3, T, 2, C.night ? '#6b6a52' : '#d8c98c');
      return;
    }

    /* 水色：按「离静态岸线的浮点距离」连续插值，不再一格一个硬色块 */
    /* 海色只按列缓慢渐变 + 极低频横向起伏；若直接套 shoreF(ty) 的高频正弦，
       相邻几行会突然换色，在画面上留下一块边界整齐的矩形色斑 */
    const toneShore = 36 + 1.2 * Math.sin(ty * 0.07 + 0.6);
    const k = clamp((toneShore - tx - 2) / 22, 0, 1);
    const seaBase = k < 0.5 ? mixHex(C.shallow, C.sea, k * 2) : mixHex(C.sea, C.deep, (k - 0.5) * 2);
    /* 全域水色统一用 seaBase，贴岸的提亮交给浪尖白沫，避免分区色块 */
    const nearSea = seaBase;
    /* 沙底：干沙在湿沙外缘 3 格内平滑过渡 */
    /* 湿沙带跟着「当前浪头」弯曲，而不是按静态海岸线切成竖直色带：
       刚被浪打过的地方最湿，越往岸上越干 */
    const dry = clamp((tx + 0.5 - head + 1) / 10, 0, 1);
    const jitter = (n(tx * 3, ty * 7, 97) - 0.5) * 0.22;
    const sandBase = mixHex(C.wet, C.sand, clamp(0.14 + dry * 0.86 + jitter, 0, 1));

    /* 浪脊：本格内水边界处的一段竖线，上下格连成一条弯曲白浪 */
    const crest = (fx) => {
      R(fx - 2, 0, 3, T, C.foam2);
      R(fx, 0, 2, T, '#ffffff');
      R(fx + 2, 0, 1, T, C.foam3);
      for (let i = 0; i < 5; i++)
        if (n(tx * 5 + i, ty * 5 + Math.floor(tm * 6), 19) > 0.48)
          R((i * 3 + ty) % 14, 2 + (i * 4) % 11, 2, 2, C.foam);
    };
    /* 浪腹：浅水膜 + 几道铺开的碎白横纹 */
    const belly = (ww, a, near) => {
      R(0, 0, ww, T, mixHex(nearSea, '#d8f2f5', a * 0.32));
      if (near < 0.22) return;                       // 浪腹深处保持平滑浅水
      if (n(tx, ty, 83) > 1 - near * 0.72) {
        const yy = 4 + ((ty + Math.floor(tm * 2)) % 6);
        const off = (n(tx, ty, 71) * 6) | 0;
        if (off < ww) R(off, yy, Math.min(10 - off / 2, ww - off), 1, C.foam2);
      }
      if (n(tx, ty, 17) > 1 - near * 0.58) {
        const qx = 1 + (n(tx, ty, 23) * 10) | 0;
        if (qx < ww) R(qx, 6 + ((ty * 3) % 7), 3, 1, C.foam3);
      }
    };

    /* 铺水：远海整格、岸线带按浮点分界，两边必须走同一套颜色 */
    const paintWater = (ww, a, near) => {
      R(0, 0, ww, T, seaBase);
      belly(ww, a, near);
    };

    /* ---------- A. 远海：整格永远在水里 ---------- */
    if (kind === 'beachDeep' || kind === 'beachSea') {
      R(0, 0, T, T, seaBase);
      const wv = Math.sin(tx * 0.42 + ty * 0.18 - tm * 0.95);
      if (wv > 0.935) R(1, 4 + (ty % 5), 12, 1, C.night ? 'rgba(160,210,235,.20)' : 'rgba(225,248,255,.34)');
      if (wv > 0.988) R(3, 6 + (ty % 5), 8, 1, 'rgba(255,255,255,.26)');
      if (n(tx, ty, 5) > 0.87) L(1, 11, 12, 9, C.night ? 'rgba(140,200,215,.10)' : 'rgba(220,250,245,.16)');
      if (n(tx, ty, 3) > 0.945) R(3 + (ty % 6), 6 + (tx % 5), 3, 1,
        C.night ? 'rgba(160,210,240,.22)' : 'rgba(245,252,255,.38)');
      /* 浪头退到海里时，仍在那条边界上留一道碎浪 */
      if (wx > 0 && wx < T) { paintWater(Math.round(wx), .5, clamp(1 - d / 1.2, 0, 1)); crest(Math.round(wx)); }
      else if (wx >= T && wx < T * 2.6)
        paintWater(T, clamp(1 - (wx - T) / (T * 1.6), 0, 1) * .5,
                   clamp(1 - (d - 1) / 1.6, 0, 1));
      return;
    }

    /* ---------- B. 岸线带：浅滩 / 湿沙 / 干沙，按浮点 wx 分水与沙 ---------- */
    R(0, 0, T, T, sandBase);
    D.dither(ctx, x, y, T, T, C.sandHi, .10, tx * 7 + ty);
    /* 沙纹、贝壳、脚印：先铺底，浪盖上来时会被水覆盖 */
    if (n(tx, ty, 9) > 0.52)
      L(1 + (ty % 5), 5 + (tx % 6), 7 + (tx % 4), 4 + (tx % 6),
        C.night ? 'rgba(255,240,200,.05)' : 'rgba(255,255,255,.18)');
    if (n(tx, ty, 29) > 0.90) R(3 + (ty % 7), 10, 4, 1, C.sandLo);
    if (kind === 'beachSand') {
      D.dither(ctx, x, y, T, T, C.sandHi, .12, tx * 7 + ty);
      if ((tx + ty) % 7 === 0) L(2, 11, 9, 10, C.night ? 'rgba(255,240,200,.05)' : 'rgba(255,255,255,.20)');
      const q = n(tx, ty, 41);
      if (q > 0.958) { R(5, 6, 4, 2, '#fff6e2'); R(6, 5, 2, 1, '#e8d7bb'); }
      else if (q > 0.930) R(4, 9, 3, 2, C.night ? '#6d6248' : '#b9a37b');
      else if (q > 0.910) { R(3, 4, 2, 3, C.sandLo); R(8, 9, 2, 3, C.sandLo); }
      else if (q < 0.032) { R(6, 7, 3, 2, C.night ? '#7a5a4a' : '#d98a5a'); R(5, 6, 1, 1, '#e8a06a'); }
    }

    if (wx > 0) {
      /* 浪真的盖到这一格沙上了：水膜 + 碎白纹 + 边界浪脊 */
      const ww = Math.min(T, Math.max(1, wx));
      paintWater(ww, clamp(1 - d / 3.6, 0, 1), clamp(1 - d / 2.2, 0, 1));
      if (wx < T) {
        const fx = Math.round(wx);
        R(Math.max(0, fx - 3), 0, ww - Math.max(0, fx - 3), T, mixHex(C.wet, C.foam2, 0.42));
        R(0, 6 + (ty % 4), Math.min(12, ww), 1, 'rgba(255,255,255,.50)');
        R(2 + (ty % 3), 11, Math.min(10, ww), 1, 'rgba(255,255,255,.34)');
        crest(fx);
      }
    } else if (d > -1.9) {
      /* 浪刚碎开、溅到岸侧的飞沫 */
      for (let i = 0; i < 5; i++)
        if (n(tx * 5 + i, ty * 5 + Math.floor(tm * 7), 23) > 0.52)
          R(2 + (i * 3) % 12, 3 + (i * 5) % 11, 2, 2, C.foam);
    } else if (d > -5.4) {
      /* 退去后的水痕：一道渐淡的细反光，慢慢被沙吸掉 */
      const a = clamp(1 - (Math.abs(d) - 1.9) / 3.5, 0, 1);
      R(0, 0, T, T, mixHex(sandBase, C.wetDark, a * 0.55));
      R(1 + (tx % 3), 3 + (ty % 5), 9 + (tx % 4), 1,
        C.night ? 'rgba(150,200,215,' + (a * .20).toFixed(2) + ')'
                : 'rgba(235,252,255,' + (a * .72).toFixed(2) + ')');
      if (n(tx, ty, 29) > 0.82) R(4 + (ty % 6), 9, 3, 1, a > .45 ? C.foam2 : C.foam3);
      if (a > .6 && n(tx, ty, 89) > 0.86) R(8 + (tx % 4), 3 + (ty % 5), 2, 1, C.foam);
    }
    /* 只有浪没盖到的地方才留得住脚印 —— 浪会真的把脚印抹掉 */
    if (d < -3.2 && n(tx, ty, 31) > 0.88) {
      R(4 + (ty % 4), 5, 2, 3, C.sandLo); R(8 + (ty % 3), 9, 2, 3, C.sandLo);
    }
  }

  /* ================================================================
     道具：站台 / 电车 / 遮阳伞 / 救生塔 / 木栈道 / 礁石 / 海鸥 ...
     ================================================================ */
  function prop(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    const C = pal(t), tm = t.time || 0, night = C.night;
    const R = (rx, ry, rw, rh, c) => D.rect(ctx, x + rx, y + ry, rw, rh, c);
    const FR = (rx, ry, rw, rh, c, lw) => D.frame(ctx, x + rx, y + ry, rw, rh, c, lw || 1);
    const L = (x1, y1, x2, y2, c, lw) => D.line(ctx, x + x1, y + y1, x + x2, y + y2, c, lw || 1);
    const TXT = (s, xx, yy, sz, c, a, b) => D.text(ctx, s, x + xx, y + yy, sz, c, a || 'left', !!b);
    const O = (cx, cy, r, c) => D.circle(ctx, x + cx, y + cy, r, c);
    const n = (a, b, s) => U.noise2(a, b, s);

    switch (p.kind) {

      /* ============ 有轨电车站（最右边，整条竖向） ============ */
      case 'beachStation': {
        /* 道床与两条钢轨纵贯全图 */
        R(7 * T, 0, 3 * T, h, night ? '#3a3a48' : '#6f6a5e');
        for (let yy = 0; yy < h; yy += 8) {
          R(7 * T + 2, yy, 3 * T - 4, 2, night ? '#4a4638' : '#8a7c60');
          R(7 * T + 2, yy + 2, 3 * T - 4, 1, 'rgba(0,0,0,.18)');
        }
        const railA = 7 * T + 8, railB = 9 * T + 4;
        R(railA - 1, 0, 3, h, night ? '#6b7a90' : '#9aa6ad');
        R(railA, 0, 1, h, night ? '#aebed0' : '#e8f0f2');
        R(railB - 1, 0, 3, h, night ? '#6b7a90' : '#9aa6ad');
        R(railB, 0, 1, h, night ? '#aebed0' : '#e8f0f2');
        /* 平交道口 */
        R(7 * T, (30 - p.y) * T, 3 * T, 5 * T, night ? '#5a5762' : '#b9b3a2');
        for (let i = 0; i < 5; i++) R(7 * T + 2, (30 - p.y) * T + i * T, 3 * T - 4, 1, 'rgba(0,0,0,.12)');
        /* 接触网电线杆 */
        for (let k = 0; k < 9; k++) {
          const yy = k * 8 * T;
          R(10 * T + 3, yy, 2, 8 * T, night ? '#41445c' : '#6a6a72');
          R(7 * T, yy + 3, 3 * T + 6, 1, night ? 'rgba(180,200,230,.35)' : 'rgba(60,60,80,.45)');
          O(8 * T + 8, yy + 4, 1.5, night ? '#ffe9a8' : '#8a8a92');
        }
        /* 站台雨棚：玻璃顶 + 立柱 + 长椅 */
        R(0, 6 * T, 7 * T, 52 * T, night ? 'rgba(40,58,96,.34)' : 'rgba(92,158,188,.17)');
        R(0, 6 * T, 7 * T, 3, night ? '#7d8fb5' : '#8fb8cf');
        R(0, 6 * T + 3, 7 * T, 1, 'rgba(255,255,255,.14)');
        for (let k = 0; k < 7; k++) {
          const yy = (8 + k * 8) * T;
          R(1 * T, yy, 2, 52, night ? '#4a4c66' : '#7d7f88');
          R(5 * T, yy, 2, 52, night ? '#4a4c66' : '#7d7f88');
          R(1 * T, yy - 2, 4 * T + 2, 3, night ? '#7d8fb5' : '#a8cfdd');
          /* 夜里雨棚灯 */
          if (night) { D.circle(ctx, x + 3 * T, y + yy, 15, 'rgba(255,225,140,.10)'); R(3 * T - 3, yy - 1, 6, 3, '#ffe9a8'); }
        }
        /* 站台长椅 */
        for (let k = 0; k < 4; k++) {
          const yy = (12 + k * 13) * T;
          R(1 * T + 4, yy, 3 * T, 5, night ? '#5a4630' : '#8a6540');
          R(1 * T + 4, yy - 7, 3 * T, 4, night ? '#5a4630' : '#8a6540');
          R(1 * T + 6, yy + 5, 2, 5, '#4a4a52'); R(3 * T + 8, yy + 5, 2, 5, '#4a4a52');
        }
        /* 黄线、盲道、站名地贴 */
        R(6 * T + 6, 6 * T, 3, 52 * T, night ? '#8a7430' : '#e8c14a');
        for (let k = 0; k < 26; k++) R(6 * T, (7 + k * 2) * T, 5, 3, night ? '#6b6440' : '#c9b45a');
        /* 顶部滚动信息屏 */
        R(1 * T, 2 * T, 5 * T + 8, 22, night ? '#101a34' : '#182a4a');
        FR(1 * T, 2 * T, 5 * T + 8, 22, '#ffd25a', 1);
        const scroll = Math.floor(tm / 3) % 3;
        const msgs = ['下一站  迂龙路  YULONG ROAD', 'LINE 1 / AIR L1  票价 2元', '海滩站  HAITAN  ·  终点'];
        TXT('▶ ' + msgs[scroll], 1 * T + 5, 2 * T + 15, 8, '#8fe0c8', 'left', true);
        /* 道口护栏与信号灯 */
        R(6 * T + 2, 29 * T, 4 * T, 2, night ? '#8a8a9e' : '#d8d2be');
        R(6 * T + 2, 35 * T, 4 * T, 2, night ? '#8a8a9e' : '#d8d2be');
        const blink = Math.floor(tm * 2) % 2 === 0;
        R(10 * T + 2, 31 * T, 5, 5, blink ? '#e2564d' : '#5a3a3a');
        R(10 * T + 2, 33 * T, 5, 5, blink ? '#5a3a3a' : '#e2564d');
        /* 垃圾桶 */
        R(1 * T + 2, 44 * T, 8, 12, night ? '#3a4a5a' : '#4f7a72');
        R(1 * T + 2, 44 * T, 8, 2, '#2a2a3e');
        break;
      }

      /* ============ 停靠的有轨电车（竖向，红白涂装） ============ */
      case 'beachTramCar': {
        const cw = w, ch = h;
        R(2, 4, cw - 4, ch - 8, 'rgba(0,0,20,.28)');       // 影子
        R(0, 0, cw, ch, '#b8362f');
        R(0, 0, cw, 6, '#e2564d');
        R(0, ch - 12, cw, 12, '#f0e6d2');
        R(0, ch - 12, cw, 2, '#b8362f');
        R(2, 8, cw - 4, 3, '#ffd25a');                     // 腰带
        if (PC.RailLogo) PC.RailLogo.draw(ctx, x + cw / 2, y + 20, 13);
        /* 一列窗 */
        for (let k = 0; k < 6; k++) {
          const yy = 14 + k * (ch - 40) / 6;
          R(5, yy, cw - 10, (ch - 40) / 6 - 5, night ? '#ffe1a0' : '#8fb8cf');
          R(5, yy, cw - 10, 2, night ? '#fff2c8' : '#d8ecf5');
          R(cw / 2 - 1, yy, 2, (ch - 40) / 6 - 5, '#b8362f');
          if (night) D.circle(ctx, x + cw / 2, y + yy + 6, 9, 'rgba(255,220,140,.10)');
        }
        /* 车门 */
        R(4, ch - 34, cw - 8, 18, '#f0e6d2');
        R(6, ch - 32, cw - 12, 14, night ? '#ffe1a0' : '#8fb8cf');
        R(cw / 2 - 1, ch - 32, 2, 14, '#b8362f');
        R(3, ch - 16, cw - 6, 3, '#4a4a52');
        /* 车轮 */
        R(1, 10, 3, 10, '#2a2a3e'); R(cw - 4, 10, 3, 10, '#2a2a3e');
        R(1, ch - 24, 3, 10, '#2a2a3e'); R(cw - 4, ch - 24, 3, 10, '#2a2a3e');
        /* 集电弓 */
        R(cw / 2 - 6, -8, 12, 8, '#4a4a52');
        L(cw / 2 - 4, -8, cw / 2 - 10, -16, '#6a6a78', 2);
        L(cw / 2 + 4, -8, cw / 2 + 10, -16, '#6a6a78', 2);
        L(cw / 2 - 10, -16, cw / 2 + 10, -16, '#8a8a96', 2);
        /* 顶头路线牌 */
        R(2, -2, cw - 4, 8, '#1a2a44');
        TXT('海滩 ⇄ 迂龙路', cw / 2, 5, 7, '#ffd25a', 'center', true);
        /* 车灯 */
        R(4, ch - 10, 5, 3, night ? '#fff3c4' : '#d8d2be');
        R(cw - 9, ch - 10, 5, 3, night ? '#fff3c4' : '#d8d2be');
        break;
      }

      /* ============ 站名牌 / 时刻表 ============ */
      case 'beachStationSign': {
        R(3, 8, 4, h - 8, '#4a4a5e'); R(w - 7, 8, 4, h - 8, '#4a4a5e');
        R(0, 2, w, 30, '#f0e6d2'); FR(0, 2, w, 30, '#2a2a5e', 2);
        if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 16, y + 17, 22);
        TXT('海 滩 站', w / 2, 16, 10, '#2a2a5e', 'center', true);
        TXT('HAITAN  ·  LINE 1', w / 2, 27, 6, '#b8362f', 'center', true);
        R(2, 34, w - 4, 50, night ? '#1a2440' : '#e8e2d0');
        FR(2, 34, w - 4, 50, '#8a8a9e', 1);
        TXT('时刻表 / TIMETABLE', 7, 46, 6, night ? '#ffd25a' : '#2a2a5e', 'left', true);
        const rows = ['迂龙路 11min', '落华城 18min', '末班 22:40'];
        rows.forEach((r, i) => TXT(r, 7, 58 + i * 9, 7, night ? '#cfe0f5' : '#4a4a5e'));
        break;
      }
      case 'beachClock': {
        R(2, 2, w - 4, w - 4, '#f0e6d2'); FR(2, 2, w - 4, w - 4, '#2a2a5e', 2);
        const cx = w / 2, cy = w / 2;
        O(cx, cy, w / 2 - 6, night ? '#1a2440' : '#fff8e8');
        const ang = (tm * 0.12) % (Math.PI * 2);
        L(cx, cy, cx + Math.cos(ang) * 7, cy + Math.sin(ang) * 7, '#2a2a5e', 1);
        L(cx, cy, cx + Math.cos(ang * 12) * 10, cy + Math.sin(ang * 12) * 10, '#b8362f', 1);
        break;
      }
      /* 迂龙路站台上的「海滩线」时刻表（另一张地图复用本模块画法） */
      case 'beachLineSign': {
        R(2, 10, 4, h - 10, '#4a4a5e'); R(w - 6, 10, 4, h - 10, '#4a4a5e');
        R(0, 0, w, 34, '#f0e6d2'); FR(0, 0, w, 34, '#b8362f', 2);
        if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 15, y + 17, 22);
        TXT('海滩线 开通', w / 2, 13, 8, '#b8362f', 'center', true);
        TXT('迂龙路 → 海滩站', w / 2, 26, 6, '#2a2a5e', 'center', true);
        R(2, 36, w - 4, 30, night ? '#1a2440' : '#e8e2d0');
        TXT('11 min · ¥2 · 终点海滩', w / 2, 48, 6, night ? '#ffd25a' : '#2a2a5e', 'center');
        TXT('左边是海  右边是滩', w / 2, 59, 6, night ? '#cfe0f5' : '#4a4a5e', 'center');
        break;
      }

      /* ============ 木栈道 ============ */
      case 'beachBoardwalk': {
        R(0, 2, w, h - 6, 'rgba(40,26,10,.24)');
        R(0, 0, w, h - 4, night ? '#6b5336' : '#a67c4a');
        for (let i = 0; i < w; i += 8) {
          R(i, 0, 2, h - 4, night ? '#4a3a26' : '#7a5836');
          if (n(i, p.y, 43) > 0.8) R(i + 3, 5, 3, 1, 'rgba(255,230,180,.18)');
        }
        R(0, 0, w, 2, night ? '#8a6a42' : '#c99a5e');
        /* 两侧栏杆 */
        for (let i = 0; i < w; i += 16) {
          R(i, -8, 3, 10, night ? '#4a3a26' : '#7a5836');
          R(i, h - 8, 3, 10, night ? '#4a3a26' : '#7a5836');
        }
        R(0, -8, w, 2, night ? '#6b5336' : '#a67c4a');
        R(0, h - 6, w, 2, night ? '#6b5336' : '#a67c4a');
        break;
      }

      /* ============ 遮阳伞 + 躺椅 + 沙滩包 ============ */
      case 'beachUmbrella': {
        const cx = w / 2, col = p.color || '#e2564d';
        /* 影子：压扁的浅影，不再是一个抢戏的大灰圆 */
        ctx.save(); ctx.fillStyle = night ? 'rgba(20,18,30,.13)' : 'rgba(80,58,28,.13)';
        ctx.beginPath();
        ctx.ellipse(x + cx + 5, y + h - 6, w * 0.42, h * 0.15, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
        /* 伞面：半圆扇区拼色 */
        R(1, 2, w - 2, 3, col);
        for (let i = 0; i < 8; i++) {
          const xx = 2 + i * (w - 4) / 8, ww = (w - 4) / 8;
          const c = i % 2 ? (p.color2 || '#f4efe0') : col;
          R(xx, 3, ww, 8 + Math.sin(i / 7 * Math.PI) * 5, c);
        }
        R(1, 11, w - 2, 2, 'rgba(0,0,0,.18)');
        /* 伞杆与顶帽 */
        R(cx - 1, 8, 2, h - 12, '#6b5336');
        R(cx - 3, 0, 6, 3, '#ffd25a');
        /* 躺椅 */
        R(2, h - 14, w - 4, 5, night ? '#4a5a70' : '#5b8fb5');
        R(2, h - 19, 7, 6, night ? '#4a5a70' : '#5b8fb5');
        R(w - 8, h - 10, 2, 5, '#6b5336'); R(5, h - 10, 2, 5, '#6b5336');
        /* 毛巾 / 包 */
        R(w - 14, h - 8, 7, 3, '#f0e6d2');
        R(6, h - 8, 5, 4, '#4caf7d');
        break;
      }
      case 'beachChair': {
        R(1, 6, w - 2, 4, night ? '#4a5a70' : '#d99b1f');
        R(1, 1, 6, 6, night ? '#4a5a70' : '#d99b1f');
        R(2, 10, 2, 5, '#6b5336'); R(w - 5, 10, 2, 5, '#6b5336');
        break;
      }
      case 'beachSurfboard': {
        R(2, 2, 3, h - 2, '#6b5336'); R(w - 5, 2, 3, h - 2, '#6b5336');
        R(0, 0, w, 3, '#8a6540');
        const cols = ['#e2564d', '#4fb8a8', '#ffd25a'];
        for (let i = 0; i < 3; i++) {
          const ax = 8 + i * 11;
          D.line(ctx, x + ax, y + 5, x + ax + 20, y + h - 8, cols[i], 5);
          D.line(ctx, x + ax + 1, y + 6, x + ax + 21, y + h - 11, 'rgba(255,255,255,.45)', 1);
        }
        break;
      }

      /* ============ 沙滩排球网 ============ */
      case 'beachVolley': {
        /* 俯视下排球网是一条横带，不是一大片网格 */
        FR(3, 5, w - 6, h - 10, night ? 'rgba(240,230,200,.20)' : 'rgba(255,255,255,.30)', 1);
        R(2, 2, 3, h - 4, '#6b5336'); R(w - 5, 2, 3, h - 4, '#6b5336');
        const my = Math.round(h / 2) - 4;
        for (let i = 8; i < w - 8; i += 9)
          R(i, my + 1, 1, 7, night ? 'rgba(210,225,240,.26)' : 'rgba(255,255,255,.38)');
        R(3, my, w - 6, 1, night ? 'rgba(240,230,200,.32)' : 'rgba(240,230,200,.55)');
        R(3, my + 8, w - 6, 1, night ? 'rgba(240,230,200,.20)' : 'rgba(240,230,200,.38)');
        O(w / 2 + 8, h - 12, 4, '#ffd25a'); O(w / 2 + 8, h - 12, 2, '#e2564d');
        break;
      }

      /* ============ 救生员塔 ============ */
      case 'beachLifeguard': {
        R(3, 14, 3, h - 14, '#6b5336'); R(w - 6, 14, 3, h - 14, '#6b5336');
        R(2, 12, w - 4, 3, '#8a6540');
        R(0, 0, w, 14, '#f0e6d2'); R(0, 0, w, 4, '#e2564d');
        R(0, 10, w, 3, '#e2564d');
        R(4, 5, w - 8, 5, night ? '#ffe1a0' : '#8fb8cf');
        R(w / 2 - 1, 5, 2, 5, '#f0e6d2');
        /* 梯子 */
        for (let j = 16; j < h - 2; j += 6) R(w / 2 - 4, j, 8, 2, '#8a6540');
        /* 救生圈 */
        O(w - 8, 8, 4, '#e2564d'); O(w - 8, 8, 2, '#f0e6d2');
        /* 旗（随风摆） */
        const f = Math.sin(tm * 2.2) * 2;
        L(w - 2, 0, w - 2, -12, '#8a6540', 1);
        R(w - 2, -12, 10 + f, 7, Math.floor(tm) % 8 < 4 ? '#e2564d' : '#ffd25a');
        break;
      }

      /* ============ 小卖部木屋 ============ */
      case 'beachHut': {
        R(3, 14, w - 6, h - 14, 'rgba(40,26,10,.25)');
        R(2, 10, w - 4, h - 10, night ? '#6b5336' : '#b78a56');
        for (let j = 12; j < h - 2; j += 7) R(2, j, w - 4, 1, 'rgba(70,45,20,.28)');
        /* 屋顶 */
        R(0, 4, w, 8, night ? '#4a3a4a' : '#c05b3c');
        R(0, 4, w, 2, night ? '#6b5060' : '#e2564d');
        for (let i = 0; i < w; i += 10) R(i, 6, 1, 6, 'rgba(0,0,0,.14)');
        /* 遮阳棚 */
        R(2, 9, w - 4, 4, '#f0e6d2');
        for (let i = 2; i < w - 2; i += 8) R(i, 9, 4, 4, '#e2564d');
        /* 窗口与价目牌 */
        R(6, 15, w - 12, 12, night ? '#ffe1a0' : '#8fb8cf');
        FR(6, 15, w - 12, 12, '#6b5336', 2);
        R(w / 2 - 1, 15, 2, 12, '#6b5336');
        R(8, 30, w - 16, 16, '#f0e6d2'); FR(8, 30, w - 16, 16, '#2a2a5e', 1);
        TXT('冷饮 / 租伞 / 冲淋', w / 2, 39, 7, '#2a2a5e', 'center', true);
        /* 冰柜与旗 */
        R(3, h - 12, 10, 10, night ? '#3a5a70' : '#7fd0d8');
        R(3, h - 12, 10, 2, '#f0e6d2');
        const f = Math.sin(tm * 1.8) * 2;
        L(w - 4, 4, w - 4, -10, '#8a6540', 1);
        R(w - 4, -10, 9 + f, 6, '#4fb8a8');
        break;
      }
      case 'beachShower': {
        R(2, 0, 3, h, '#8a8a96'); R(w - 5, 0, 3, h, '#8a8a96');
        R(0, 0, w, 3, '#8a8a96');
        /* 水滴（动态） */
        for (let i = 0; i < 5; i++) {
          const yy = ((tm * 26 + i * 11) % (h - 6)) + 4;
          R(5 + (i * 7) % (w - 10), yy, 1, 3, night ? 'rgba(180,225,245,.75)' : 'rgba(120,200,225,.85)');
        }
        R(0, h - 3, w, 3, night ? '#5a6a72' : '#a8cdd8');
        break;
      }
      case 'beachBin': {
        R(1, 3, w - 2, h - 3, night ? '#3a4a5a' : '#4f7a72');
        R(0, 1, w, 3, '#2a2a3e');
        R(3, 7, w - 6, 2, 'rgba(255,255,255,.30)');
        break;
      }
      case 'beachSign': {
        R(3, 8, 3, h - 8, '#6b5336'); R(w - 6, 8, 3, h - 8, '#6b5336');
        R(0, 0, w, h - 8, '#f0e6d2'); FR(0, 0, w, h - 8, '#2a2a5e', 2);
        TXT('⚠ 潮汐表', w / 2, 14, 9, '#b8362f', 'center', true);
        TXT('注意离岸流', w / 2, 31, 8, '#2a2a5e', 'center');
        TXT('勿越浮标线', w / 2, 45, 8, '#4a4a5e', 'center');
        break;
      }

      /* ============ 防风林 / 沙丘 ============ */
      case 'beachPine': {
        D.circle(ctx, x + w / 2 + 5, y + h - 3, w / 2, 'rgba(40,40,20,.16)');
        R(w / 2 - 2, h / 2, 4, h / 2, '#6b5336');
        const green = night ? '#1e4038' : '#2f6b4c', lite = night ? '#2f5a48' : '#4b8a5c';
        for (let k = 0; k < 4; k++) {
          const ww = Math.max(8, w - k * 7), yy = 2 + k * (h / 5);
          R(w / 2 - ww / 2, yy, ww, h / 5 + 2, green);
          R(w / 2 - ww / 2 + 2, yy, ww - 4, 2, lite);
          R(w / 2 - ww / 2, yy + h / 5, 3, 3, green);
          R(w / 2 + ww / 2 - 3, yy + h / 5, 3, 3, green);
        }
        break;
      }
      case 'beachDune': {
        for (let i = 0; i < w; i += 4) {
          const hh = h * (0.35 + 0.55 * Math.abs(Math.sin((i / w) * Math.PI * 1.6 + p.x)));
          R(i, h - hh, 4, hh, night ? '#7a6b4c' : '#e0c793');
          R(i, h - hh, 4, 2, night ? '#8d7c58' : '#f0dcae');
        }
        for (let i = 0; i < w; i += 7) {
          const gx = i + (n(i, p.y, 47) * 4 | 0), gy = h - 8 - (n(i, p.y, 53) * 8 | 0);
          L(gx, gy, gx - 2, gy - 6, night ? '#2a4a38' : '#5b8a4a', 1);
          L(gx, gy, gx + 2, gy - 7, night ? '#2a4a38' : '#5b8a4a', 1);
        }
        break;
      }

      /* ============ 礁石 / 防波堤 / 灯塔 ============ */
      case 'beachRock': {
        const dk = night ? '#333c4a' : '#62626c', md = night ? '#454f5e' : '#87878f',
              hi = night ? '#5d6a78' : '#a9a9af';
        R(4, h / 2, w - 6, h / 2 - 2, dk);
        O(w * .32, h * .62, Math.min(w, h) * .22, md);
        O(w * .68, h * .58, Math.min(w, h) * .24, md);
        O(w * .50, h * .40, Math.min(w, h) * .25, hi);
        R(4, h / 2 + 2, w - 8, 2, hi);
        R(w * .42 | 0, h * .30 | 0, 6, 2, 'rgba(255,255,255,.28)');
        R(5, h - 9, w - 10, 2, 'rgba(0,0,0,.22)');
        /* 拍在礁石上的白浪（动态） */
        const q = Math.sin(tm * 2.4 + p.x * 0.7);
        if (q > 0.1) {
          for (let i = 0; i < 6; i++) {
            const xx = (i * (w / 6) + Math.floor(tm * 12)) % w;
            R(xx, 0, 3, 2, C.foam);
            R((xx + 4) % w, h - 3, 2, 2, C.foam2);
          }
        }
        break;
      }
      case 'beachBreakwater': {
        for (let j = 0; j < h; j += 8) {
          for (let i = 0; i < w; i += 8) {
            const c = n(i, j, 59) > .5 ? (night ? '#454b58' : '#8a8a90') : (night ? '#3a404c' : '#77777f');
            R(i, j, 8, 8, c);
            R(i, j, 8, 1, 'rgba(255,255,255,.14)');
            R(i + 7, j, 1, 8, 'rgba(0,0,0,.20)');
          }
        }
        /* 迎浪面白沫 */
        for (let j = 0; j < h; j += 5) {
          const q = Math.sin(tm * 2.2 + j * 0.25);
          if (q > 0.3) R(0, j, 4 + q * 3, 2, C.foam);
        }
        break;
      }
      case 'beachLighthouse': {
        R(w / 2 - 3, 12, 6, h - 12, '#f0e6d2');
        for (let j = 14; j < h - 4; j += 10) R(w / 2 - 3, j, 6, 5, '#e2564d');
        R(w / 2 - 5, 8, 10, 6, '#2a2a5e');
        R(w / 2 - 4, 2, 8, 7, night ? '#ffe9a8' : '#8fb8cf');
        R(w / 2 - 6, 0, 12, 3, '#e2564d');
        R(w / 2 - 8, h - 4, 16, 4, night ? '#454b58' : '#8a8a90');
        if (night) {
          /* 夜里旋转光束 */
          const a = tm * 0.9;
          D.circle(ctx, x + w / 2, y + 5, 16, 'rgba(255,232,160,.10)');
          L(w / 2, 5, w / 2 + Math.cos(a) * 42, 5 + Math.sin(a) * 14, 'rgba(255,235,170,.28)', 2);
        }
        break;
      }
      case 'beachBuoy': {
        for (let j = 2; j < h; j += 7 * T) {
          const bob = Math.sin(tm * 1.6 + j * 0.03) * 2;
          L(4, j, 4, j + 6 * T, night ? 'rgba(200,220,235,.25)' : 'rgba(60,90,110,.35)', 1);
          O(4, j + bob, 3, '#e2564d'); O(4, j + bob, 1.5, '#f0e6d2');
          R(1, j + bob - 1, 6, 1, '#f0e6d2');
        }
        break;
      }
      case 'beachBoat': {
        const bob = Math.sin(tm * 1.4) * 1.5;
        R(2, 10 + bob, w - 4, h - 14, night ? '#3a4a60' : '#8a5b3b');
        R(4, 7 + bob, w - 8, 5, night ? '#4a5a70' : '#b07848');
        R(w / 2 - 1, 2 + bob, 2, h - 8, '#6b5336');
        R(w / 2, 3 + bob, 9, 7, '#f0e6d2');
        R(w / 2, 3 + bob, 9, 1, '#e2564d');
        R(0, h - 5 + bob, w, 2, 'rgba(255,255,255,.20)');
        break;
      }
      case 'beachGull': {
        for (let i = 0; i < 6; i++) {
          const gx = ((i * 37 + tm * (9 + i % 3 * 3)) % (w - 10)) + 5;
          const gy = 8 + (i * 13) % Math.max(10, h - 20) + Math.sin(tm * 2 + i) * 3;
          const flap = Math.sin(tm * 6 + i * 1.7) > 0 ? 1 : -1;
          L(gx - 5, gy + flap * 2, gx, gy, night ? 'rgba(220,235,250,.65)' : '#f4f1e4', 1);
          L(gx, gy, gx + 5, gy + flap * 2, night ? 'rgba(220,235,250,.65)' : '#f4f1e4', 1);
          R(gx - 1, gy - 1, 2, 2, '#ffffff');
        }
        break;
      }
      case 'beachSandcastle': {
        /* 三座小塔 + 一段城墙，不是一个实心大色块 */
        const sd = night ? '#9a855e' : '#d9b877', hi = night ? '#b8a075' : '#f0dcae';
        R(5, h - 18, w - 10, 14, sd);
        R(5, h - 18, w - 10, 2, hi);
        for (let i = 0; i < 4; i++) R(6 + i * (w - 12) / 4, h - 21, 4, 3, sd);
        const towers = [[2, 13], [w - 14, 13], [w / 2 - 5, 21]];
        towers.forEach(q => {
          R(q[0], h - q[1] - 14, 10, q[1] + 14, sd);
          R(q[0], h - q[1] - 14, 10, 2, hi);
          R(q[0], h - q[1] - 17, 2, 3, sd);
          R(q[0] + 8, h - q[1] - 17, 2, 3, sd);
          R(q[0] + 3, h - q[1] - 6, 4, 5, night ? '#6b5a3e' : '#b99a63');
        });
        R(w / 2, -9, 1, 11, '#6b5336');
        const f = Math.sin(tm * 2.6) * 2;
        R(w / 2 + 1, -9, 7 + f, 4, '#e2564d');
        break;
      }
      case 'beachTidePool': {
        R(0, 0, w, h, night ? '#1c4a5e' : '#4fb6bf');
        R(2, 2, w - 4, h - 4, night ? '#23607a' : '#6fcbd0');
        for (let i = 0; i < 4; i++) {
          const q = Math.sin(tm * 2 + i);
          R(3 + i * (w / 4), 3 + (i % 2) * 3, 6 + q * 2, 1, 'rgba(255,255,255,.45)');
        }
        /* 海星 */
        R(w / 2 - 3, h / 2 - 1, 7, 2, '#e07a55'); R(w / 2 - 1, h / 2 - 3, 3, 7, '#e07a55');
        break;
      }
      case 'beachPalm': {
        /* 棕榈：斜树干 + 放射叶 + 椰子，比防风松更有海滩味 */
        ctx.save(); ctx.fillStyle = night ? 'rgba(20,18,30,.12)' : 'rgba(80,58,28,.12)';
        ctx.beginPath();
        ctx.ellipse(x + w / 2 + 6, y + h - 4, w * .40, h * .12, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
        const tx0 = w / 2 - 3;
        for (let k = 0; k < 6; k++) {
          const yy = 8 + k * (h - 14) / 6;
          R(tx0 + Math.sin(k * .55) * 2, yy, 4, (h - 14) / 6 + 2, k % 2 ? '#6b5336' : '#8a6540');
        }
        const cx = w / 2 - 1, cy = 8;
        const g1 = night ? '#1e4038' : '#2f6b4c', g2 = night ? '#2a5448' : '#4b8a5c';
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI + k * (Math.PI * 2 / 7);
          const ex = cx + Math.cos(a) * (w * .48), ey = cy + Math.sin(a) * 9 - 2;
          L(cx, cy, ex, ey, g1, 3);
          L(cx, cy, ex + Math.cos(a + .5) * 5, ey + 3, g2, 2);
        }
        O(cx - 3, cy + 3, 2, '#8a6540'); O(cx + 3, cy + 2, 2, '#a67c4a');
        break;
      }
      case 'beachTowel': {
        /* 条纹沙滩巾 + 草帽 + 沙滩球 + 拖鞋 */
        R(1, 2, w - 2, h - 4, night ? '#8d7c58' : '#f0e6d2');
        R(1, 2, w - 2, 3, '#4fb8a8');
        R(1, h - 7, w - 2, 3, '#e2564d');
        for (let i = 3; i < w - 3; i += 8) R(i, 5, 2, h - 12, 'rgba(91,79,179,.35)');
        O(w - 5, 5, 4, '#e6c889'); O(w - 5, 5, 2, '#d9b877');
        O(6, h - 5, 3, '#ffd25a'); R(5, h - 8, 2, 6, '#e2564d');
        R(w - 10, h - 5, 3, 2, '#5b4fb3'); R(w - 6, h - 5, 3, 2, '#5b4fb3');
        break;
      }
      case 'beachFootprints': {
        /* 一串从水边斜着往岸上走的脚印；浪头盖过时被抹淡，退去后重新清晰 */
        const covered = PC.Beach.headX(tm, p.y + 3) > p.x + (p.w || 1) - 0.3;
        const c = covered ? (night ? 'rgba(180,170,140,.28)' : 'rgba(175,150,105,.26)')
                          : (night ? '#9a8a62' : '#c9ad78');
        for (let k = 0; k < 9; k++) {
          const yy = 2 + k * (h - 6) / 9;
          const xx = 3 + Math.sin(k * .8) * 3 + (k % 2 ? 4 : 0);
          R(xx, yy, 3, 4, c);
          R(xx + 1, yy + 5, 2, 2, c);
        }
        break;
      }
      default: break;
    }
  }

  /* ================================================================
     场景构建
     ================================================================ */
  const ANCHORS = {
    arrival:    { tx: 85, ty: 29, x: px(85), y: px(29), note: '下电车第一格 · 车门正对站台' },
    shore:      { tx: 44, ty: 30, x: px(44), y: px(30), note: '潮线 · 浪头刚好能打到脚边' },
    boardwalk:  { tx: 56, ty: 50, x: px(56), y: px(50), note: '木栈道中段 · 看海' },
    hut:        { tx: 70, ty: 14, x: px(70), y: px(14), note: '小卖部窗口前' },
    west:       { tx: 52, ty: 18, x: px(52), y: px(18), note: '西端空滩 · 排球网旁' },
    dusk:       { tx: 60, ty: 44, x: px(60), y: px(44), note: '栈道尽头 · 傍晚看落日' }
  };

  function build() {
    const ground = [], solid = [];
    for (let ty = 0; ty < H; ty++) {
      ground[ty] = []; solid[ty] = [];
      const sh = shoreX(ty);
      for (let tx = 0; tx < W; tx++) {
        let kind, blk = false;
        if (tx < sh - 11) { kind = 'beachDeep'; blk = true; }
        else if (tx < sh - 2) { kind = 'beachSea'; blk = true; }
        else if (tx < sh) { kind = 'beachShallow'; }          // 浅滩可踩水
        else if (tx < sh + 7) kind = 'beachWet';
        else if (tx < 80) kind = 'beachSand';
        else kind = 'beachStation';
        /* 车站轨道：只在平交道口留出通道 */
        if (tx >= 87 && tx <= 89 && !(ty >= 30 && ty <= 34)) blk = true;
        if (ty === 0 || ty === H - 1 || tx === 0 || tx === W - 1) blk = true;
        ground[ty][tx] = kind; solid[ty][tx] = blk ? 1 : 0;
      }
    }

    const s = {
      id: 'beach', w: W, h: H, ground, solid,
      buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: px(84), y: px(28) }, label: '海滩 · HAITAN BEACH',
      shop: null, indoor: false, floorColor: null,
      beach: true
    };

    const P = (kind, x, y, w, h, extra) => s.props.push(Object.assign({ kind, x, y, w: w || 1, h: h || 1 }, extra || {}));
    const B = (x, y, w, h) => fill(s.solid, { x, y, w, h }, 1);
    const PT = (id, type, tx, ty, label, extra) =>
      s.points.push(Object.assign({ id, type, x: px(tx), y: px(ty), label }, extra || {}));

    /* ---------- 海面（左） ---------- */
    P('beachBreakwater', 2, 4, 13, 10);
    P('beachLighthouse', 3, 3, 5, 12);
    P('beachBuoy', 21, 6, 1, 50);
    P('beachBoat', 10, 41, 10, 6);
    P('beachGull', 6, 8, 44, 34);
    [[29, 9, 4, 3], [31, 24, 3, 3], [28, 46, 5, 3], [33, 56, 4, 3]].forEach(q => {
      P('beachRock', q[0], q[1], q[2], q[3]); B(q[0], q[1], q[2], q[3]);
    });

    /* ---------- 滩（中） ---------- */
    P('beachLifeguard', 46, 9, 6, 10); B(46, 9, 6, 10);
    P('beachHut', 66, 4, 12, 10); B(66, 4, 12, 10);
    P('beachShower', 71, 19, 4, 6);
    P('beachSurfboard', 64, 16, 5, 7);
    P('beachVolley', 55, 22, 13, 10);
    P('beachBoardwalk', 52, 44, 27, 4);
    P('beachDune', 50, 55, 20, 6);
    P('beachSandcastle', 47, 37, 5, 4);
    P('beachTidePool', 39, 47, 6, 4);
    const umbrellas = [
      [49, 16, '#e2564d', '#f4efe0'], [57, 33, '#4fb8a8', '#f4efe0'],
      [62, 40, '#ffd25a', '#f4efe0'], [72, 30, '#5b4fb3', '#f4efe0'],
      [53, 47, '#e2564d', '#f4efe0'], [75, 44, '#4caf7d', '#f4efe0']
    ];
    umbrellas.forEach(u => { P('beachUmbrella', u[0], u[1], 5, 4, { color: u[2], color2: u[3] }); });
    P('beachChair', 55, 16, 4, 3); P('beachChair', 76, 33, 4, 3);
    [[77, 8], [77, 24], [77, 52], [79, 38]].forEach(q => { P('beachPine', q[0], q[1], 3, 6); B(q[0], q[1], 3, 6); });
    /* 精修层：棕榈 / 沙滩巾 / 脚印串，把空滩填出生活感 */
    [[44, 24], [59, 10], [72, 36]].forEach(q => P('beachPalm', q[0], q[1], 3, 5));
    [[50, 28], [65, 35], [54, 50]].forEach(q => P('beachTowel', q[0], q[1], 4, 3));
    [[41, 20], [46, 44]].forEach(q => P('beachFootprints', q[0], q[1], 2, 9));
    [[68, 22], [59, 52], [80, 46]].forEach(q => P('beachBin', q[0], q[1], 2, 3));
    P('beachSign', 79, 26, 4, 7); B(79, 26, 2, 2);

    /* ---------- 有轨电车站（最右） ---------- */
    P('beachStation', 80, 0, 16, 64);
    P('beachTramCar', 87, 12, 4, 16);
    P('beachStationSign', 91, 26, 5, 6);
    P('beachClock', 92, 20, 3, 3);
    P('beachBin', 82, 40, 2, 3);

    /* ---------- 交互点 ---------- */
    PT('beachTram', 'beachTram', 85, 29, '🚋 海滩站 · 坐迂龙有轨电车 1 号线回 迂龙路');
    PT('beachTideSign', 'sign', 79, 24, '🪧 潮汐表 / 注意离岸流');
    PT('photoB1', 'photo', 44, 30, '📸 打卡 · 浪打到脚边', { spot: 'beach_shore' });
    PT('photoB2', 'photo', 83, 20, '📸 打卡 · 有轨电车终点站', { spot: 'beach_station' });
    PT('photoB3', 'photo', 60, 45, '📸 打卡 · 木栈道看海', { spot: 'beach_dusk' });
    /* 后续剧情锚点：id / 坐标固定，PC.Story.decorate('beach', s) 可直接挂 story_ 点 */
    PT('beach_hook_arrival', 'sign', 85, 35, '📖 海滩线 · 到达锚点（剧情预留）');
    PT('beach_hook_shore', 'sign', 46, 32, '📖 海滩线 · 潮线锚点（剧情预留）');
    PT('beach_hook_hut', 'sign', 69, 15, '📖 海滩线 · 小卖部锚点（剧情预留）');
    PT('beach_hook_west', 'sign', 52, 18, '📖 海滩线 · 西滩锚点（剧情预留）');

    /* ---------- 活人 ---------- */
    const NPC = (name, color, tx, ty, opt) => s.npcs.push(Object.assign({
      name, color, x: px(tx), y: px(ty), stationary: true, dir: 1, frame: 0, id: 'b_' + s.npcs.length
    }, opt || {}));
    NPC('等车的乘客', '#5b4fb3', 83, 28);
    NPC('救生员', '#e2564d', 50, 20);
    NPC('小卖部阿姨', '#d99b1f', 71, 15);
    NPC('捡贝壳的小孩', '#4fb8a8', 45, 40, {
      stationary: false, pi: 0, wait: 0,
      path: [{ x: px(42), y: px(40) }, { x: px(52), y: px(40) }, { x: px(52), y: px(45) }, { x: px(42), y: px(45) }]
    });
    NPC('拍照的游客', '#c05b86', 58, 48, {
      stationary: false, pi: 0, wait: 0,
      path: [{ x: px(54), y: px(48) }, { x: px(72), y: px(48) }]
    });
    NPC('遛狗的人', '#4caf7d', 66, 50, {
      stationary: false, pi: 0, wait: 0,
      path: [{ x: px(60), y: px(53) }, { x: px(76), y: px(53) }, { x: px(76), y: px(58) }, { x: px(60), y: px(58) }]
    });
    s.spawn = { x: px(84), y: px(28) };
    return s;
  }

  /* 首次到达标记：后续剧情可直接读 St.d().flags.visitedBeach */
  function onEnter() {
    try {
      const St = PC.State, d = St.d();
      d.flags = d.flags || {};
      if (!d.flags.visitedBeach) {
        d.flags.visitedBeach = true;
        St.logMsg('第一次到 海滩站 · 左边是海，右边是滩，最右边是有轨电车站');
        St.save();
      }
    } catch (e) {}
  }

  PC.Beach = {
    build, tile, prop, onEnter,
    shoreF, shoreX, surfState, headX, SURF_PERIOD, ANCHORS,
    W, H, STATION_X: 80, SEA_X: 36
  };
})();
