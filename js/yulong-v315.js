/* yulong-v315.js —— 迂龙路全面升级（二） v3.15
   1. 右侧竖向长条：迂龙有轨电车轨道。双轨 / 接触网 / 左右两侧站台 /
      与横路交叉的道口停车杆（进站落下 + 红灯闪）/ 电车进站停靠离站。
      两侧站台都能买票上车，时刻表与列车动画共用一台钟。
   2. 轨道右边长条：上半渊迂市高级人民法院（庄严正式），下半迂广地铁商务总部
      （只做外观，不设门点、不做内部）。
   3. 地面：斑马线重画（立体磨损 / 停止线 / 礼让行人）；「行车不规范 亲人两行泪」
      缩小并移到斑马线下方；地上的渊迂中学只保留指引导向，删掉学校场景与校门。
   4. 左上角迂龙地下通道：装饰性大门重做（透视台阶 / 扶手 / 灯带 / 霓虹）。
   5. 上排：霍尔德比 Honor Wardrobe —— 两个店铺宽、两层玻璃外墙；内部两层
      服装卖场（货架 / 挂杆 / 叠衣台 / 模特 / 收银台 / 试衣间 / 自动扶梯互通）。
   6. 游趣 PAY NOW：改卖「拳皇吴铭玄 实体光碟版」与 EnjoyStation5（ES5）主机，
      买回家安装后可在家启动拳皇。
*/
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;

  const INK = '#1b1c3a', GOLD = '#ffcf3f', GOLD2 = '#ffe6a0', GOLDD = '#a8761a';
  const RED = '#b62026', RED2 = '#e2564d', CYAN = '#7fe0c8', BLUE = '#2f6fd0';
  const PERIOD = 28, IN_END = 13, DWELL_END = 20, OUT_END = 26;
  const L_PLAT = 66, R_PLAT = 76, TRACK_L = 70, TRACK_R = 76;   // tile
  const STOP_CY = 33;                                             // 停站时车中心（tile）

  /* ---------------- 原语 ---------------- */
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
  function dots(ctx, x, y, w, h, c, seed, dens) {
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2)
      if (U.noise2(i + x, j + y, seed || 7) > (dens === undefined ? .82 : dens)) R(ctx, x + i, y + j, 1, 1, c);
  }
  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return U.pad2(Math.floor(sec / 60)) + ':' + U.pad2(sec % 60); }
  function has(id) { try { return (PC.State.d().bag || {})[id] > 0; } catch (e) { return false; } }
  function installed() { try { return !!(PC.State.d().flags || {}).es5Installed; } catch (e) { return false; } }
  function ad() { try { const b = PC.State.d().metroBiz; return b && b.ad && (b.adExpire || 0) >= (PC.State.d().day || 1) ? b.ad : ''; } catch (e) { return ''; } }

  /* ---------------- 有轨电车时刻：全场景共用 ---------------- */
  function tramClock(tm) {
    tm = tm || 0;
    let ph = tm % PERIOD; if (ph < 0) ph += PERIOD;
    let cy, doors = 0, state;
    if (ph < 4) { cy = -18; state = 'wait'; }
    else if (ph < IN_END) {
      const k = (ph - 4) / (IN_END - 4);
      cy = -18 + (STOP_CY + 18) * (1 - Math.pow(1 - k, 2)); state = 'in';
    } else if (ph < DWELL_END) {
      cy = STOP_CY;
      doors = U.clamp(Math.min((ph - IN_END - .4) / .9, (DWELL_END - ph - .5) / .9), 0, 1);
      state = 'dwell';
    } else if (ph < OUT_END) {
      const k = (ph - DWELL_END) / (OUT_END - DWELL_END);
      cy = STOP_CY + (82 - STOP_CY) * (k * k); state = 'out';
    } else { cy = 82; state = 'wait'; }
    const active = ph >= 9 && ph <= 22;           // 停车杆落下 + 红灯亮
    const countdown = ph < IN_END ? IN_END - ph : PERIOD - ph + IN_END;
    const label = state === 'dwell' ? '列车停站中　DWELL'
      : state === 'in' ? '列车进站中　ARRIVING'
        : state === 'out' ? '列车已离站　DEPARTED' : '候车　STANDBY';
    return { ph, cy, doors, state, active, countdown, label };
  }

  /* ---------------- LED 屏 ---------------- */
  function led(ctx, x, y, w, h, t, opt) {
    opt = opt || {};
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.45)');
    R(ctx, x, y, w, h, '#263043'); R(ctx, x + 1, y + 1, w - 2, h - 2, '#050b16');
    F(ctx, x, y, w, h, opt.frame || '#4a6b8a', 1);
    if (opt.title) {
      R(ctx, x + 2, y + 2, w - 4, 9, '#0d2340');
      X(ctx, opt.title, x + 5, y + 3, 6, '#8fd8ff', 'left', true);
    }
    const ty = y + (opt.title ? 13 : 4);
    if (opt.big) X(ctx, opt.big, x + 5, ty, opt.bigSize || 10, opt.bigColor || GOLD, 'left', true);
    if (opt.sub) X(ctx, opt.sub, x + 5, ty + (opt.big ? 14 : 8), 6, CYAN);
    if (opt.scroll && h > 30) {
      const yy = y + h - 10, s = ad() ? '◆ ' + ad() + '　◆　' : '';
      const strip = s + '◆ 迂龙有轨电车 1 号线　下一站 中华门 ZHONGHUA　◆　海滩线 终点 海滩站　◆　';
      ctx.save(); ctx.beginPath(); ctx.rect(x + 3, yy - 1, w - 6, 9); ctx.clip();
      ctx.font = '7px "Courier New","WenQuanYi Micro Hei",monospace';
      const sw = Math.max(180, ctx.measureText(strip).width), off = ((t.time || 0) * 22) % sw;
      X(ctx, strip, x + 4 - off, yy, 7, ad() ? GOLD : '#6fd8c0');
      X(ctx, strip, x + 4 - off + sw, yy, 7, ad() ? GOLD : '#6fd8c0');
      ctx.restore();
    }
    for (let i = 0; i < h; i += 3) R(ctx, x + 1, y + i, w - 2, 1, 'rgba(140,220,255,.045)');
    O(ctx, x + w - 7, y + h - 5, 1.5, Math.floor((t.time || 0) * 1.6) % 2 ? '#ff6a5a' : '#7fe0a0');
  }

  /* ================================================================
     一、竖向有轨电车走廊（轨道 + 双侧站台 + 道口 + 停车杆 + 车）
     ================================================================ */
  function railBed(ctx, x, y, w, h, t) {
    const night = t.night || false;
    /* 道床：碎石 + 中间草皮 */
    R(ctx, x, y, w, h, '#4a4a42');
    dots(ctx, x, y, w, h, 'rgba(210,205,180,.18)', 13, .72);
    for (let i = 0; i < h; i += 10) R(ctx, x + 2, y + i, w - 4, 3, '#38372f');   // 枕木
    R(ctx, x + w * .34, y, w * .32, h, '#4e6b48');                                  // 轨道间草皮
    dots(ctx, x + w * .34, y, w * .32, h, 'rgba(130,180,110,.35)', 21, .80);
    /* 两条钢轨 */
    [x + w * .28, x + w * .72].forEach(rx => {
      R(ctx, rx - 3, y, 6, h, '#20242c');
      R(ctx, rx - 2, y, 2, h, '#b9becb');
      R(ctx, rx + 1, y, 1, h, 'rgba(255,255,255,.45)');
      R(ctx, rx - 4, y, 1, h, 'rgba(120,80,50,.5)');
    });
    /* 轨面流光 */
    const gl = ((t.time || 0) * 34) % Math.max(1, h);
    R(ctx, x + w * .28 - 2, y + gl, 4, 14, 'rgba(255,240,190,.42)');
    R(ctx, x + w * .72 - 2, y + gl, 4, 14, 'rgba(255,240,190,.42)');
    /* 接触网门架与架空线 */
    for (let i = 0; i < h; i += 128) {
      const gy = y + i;
      R(ctx, x - 4, gy, 3, 46, '#7f8792'); R(ctx, x + w + 1, gy, 3, 46, '#7f8792');
      R(ctx, x - 6, gy, w + 12, 2, '#9aa4ae');
      L(ctx, x - 4, gy + 2, x + w / 2, gy + 12, 'rgba(120,130,145,.6)', 1);
      L(ctx, x + w + 3, gy + 2, x + w / 2, gy + 12, 'rgba(120,130,145,.6)', 1);
      O(ctx, x + w / 2, gy + 12, 1.6, night ? '#ffe9a0' : '#5b6a78');
    }
    /* 中央接触线 */
    L(ctx, x + w / 2, y, x + w / 2, y + h, 'rgba(40,45,55,.7)', 1);
    L(ctx, x + w / 2 + 1, y, x + w / 2 + 1, y + h, 'rgba(200,220,240,.18)', 1);
  }

  function platform(ctx, x, y, w, h, side, c, t) {
    const night = t.night || false;
    /* 站台砖 */
    R(ctx, x, y, w, h, '#d5d2c4');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) {
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#dcd9cb' : '#cdcabc');
    }
    R(ctx, x, y, w, 2, '#efeadc'); R(ctx, x, y + h - 2, w, 2, '#a5a394');
    dots(ctx, x, y, w, h, 'rgba(90,90,80,.10)', 31, .88);
    /* 雨棚（俯视：半透明玻璃顶 + 钢梁） */
    grad(ctx, x + 2, y + 6, w - 4, h - 12, 'rgba(150,190,220,.30)', 'rgba(90,130,170,.22)', false);
    for (let j = 0; j < h; j += 32) R(ctx, x + 2, y + j, w - 4, 2, 'rgba(215,235,250,.45)');
    R(ctx, x + 2, y + 6, w - 4, 2, '#7a8b9a');
    R(ctx, x + 2, y + h - 8, w - 4, 2, '#7a8b9a');
    /* 边缘盲道 + 黄色安全线（靠轨道一侧） */
    const ex = side === 'left' ? x + w - 5 : x + 1;
    R(ctx, ex, y, 3, h, '#e0b84a');
    for (let j = 0; j < h; j += 8) R(ctx, ex, y + j, 3, 2, '#8a6a18');
    R(ctx, side === 'left' ? x + w - 9 : x + 6, y, 1, h, 'rgba(255,207,63,.55)');
    /* 立柱 */
    for (let j = 0; j < h; j += 96) {
      const cy = y + j + 12;
      R(ctx, x + w / 2 - 2, cy, 5, 20, '#8a97a4');
      R(ctx, x + w / 2 - 2, cy, 2, 20, '#c2ccd4');
      R(ctx, x + w / 2 - 5, cy - 3, 11, 4, '#6f7d8a');
    }
    /* 站名牌 + 方向牌 */
    const sx = x + 2, sw = w - 4;
    R(ctx, sx, y + 14, sw, 30, '#0d2748'); F(ctx, sx, y + 14, sw, 30, '#d99b1f', 1);
    if (PC.RailLogo) PC.RailLogo.draw(ctx, sx + 14, y + 29, 20);
    X(ctx, '迂龙有轨', sx + sw / 2, y + 17, 8, GOLD2, 'center', true);
    X(ctx, '1号线 · LINE 1', sx + sw / 2, y + 27, 6, '#dff1ff', 'center');
    X(ctx, side === 'left' ? '◀ 往 中华门' : '往 海滩站 ▶', sx + sw / 2, y + 37, 6, CYAN, 'center');
    /* 时刻表 LED */
    led(ctx, sx + 2, y + 50, sw - 4, 30, t, {
      title: 'NEXT TRAM / 下一班',
      big: c.state === 'dwell' ? '00:00　停站中' : mmss(c.countdown) + '　' + (c.state === 'in' ? '进站' : '候车'),
      bigSize: 7, sub: c.label
    });
    /* 售票机 */
    const mx = x + w / 2 - 8;
    R(ctx, mx, y + 92, 16, 26, '#2b4a68'); F(ctx, mx, y + 92, 16, 26, '#8fb8d8', 1);
    R(ctx, mx + 2, y + 95, 12, 10, '#0b1a2e'); R(ctx, mx + 3, y + 96, 10, 8, '#2b6fa8');
    X(ctx, '¥2', mx + 8, y + 97, 6, '#dff1ff', 'center', true);
    R(ctx, mx + 3, y + 108, 10, 3, '#8fb8d8');
    O(ctx, mx + 12, y + 114, 1.4, Math.floor((t.time || 0) * 2) % 2 ? '#7fffa8' : '#2a6a48');
    X(ctx, '购票', mx + 8, y + 119, 5, '#dff1ff', 'center');
    /* 长椅 / 垃圾桶 / 吊灯 */
    R(ctx, x + 4, y + 150, w - 8, 7, '#5b87ad'); R(ctx, x + 4, y + 150, w - 8, 2, '#8fb8d8');
    R(ctx, x + 6, y + 157, 2, 4, '#39566e'); R(ctx, x + w - 8, y + 157, 2, 4, '#39566e');
    R(ctx, x + 4, y + 178, 8, 10, '#3f6b8f'); R(ctx, x + 4, y + 178, 8, 2, '#8fb8d8');
    X(ctx, 'BIN', x + 8, y + 183, 5, '#dff1ff', 'center');
    for (let j = 0; j < h; j += 48) R(ctx, x + 8, y + j + 4, w - 16, 2, night ? '#fff3b0' : '#eef4f8');
    /* 候车人（停站时变多，且有人往车门走） */
    const n = c.state === 'dwell' ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const px = x + 12 + (i % 2) * 22 + Math.sin((t.time || 0) + i) * 1.5;
      const py = y + 200 + Math.floor(i / 2) * 42;
      if (py > y + h - 16) continue;
      const col = ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d', '#c05b86', '#5b4fb3'][i % 6];
      R(ctx, px + 2, py + 9, 6, 2, 'rgba(10,16,30,.22)');
      O(ctx, px, py - 5, 2.4, '#e8c9a0'); R(ctx, px - 2, py - 2, 5, 8, col);
      R(ctx, px - 2, py + 6, 2, 4, '#2a2a3a'); R(ctx, px + 1, py + 6, 2, 4, '#2a2a3a');
      R(ctx, px - 4, py - 1, 2, 6, col); R(ctx, px + 3, py - 1, 2, 6, col);
    }
    /* 地面站名 */
    X(ctx, side === 'left' ? '① 站台' : '② 站台', x + w / 2, y + h - 22, 8, 'rgba(37,74,120,.45)', 'center', true);
    X(ctx, 'ENTRANCE ↑', x + w / 2, y + h - 11, 6, '#c2453f', 'center', true);
  }

  /* 道口：X 纹 + 停车杆 + 红灯 + 蜂鸣 + 信号灯柱 */
  function crossing(ctx, cx, y, w, c, t) {
    const night = t.night || false, blink = Math.floor((t.time || 0) * 2.4) % 2;
    const active = c.active;
    /* 道口铺装 */
    R(ctx, cx - 8, y - 10, w + 16, 20, 'rgba(244,241,228,.80)');
    for (let i = 0; i < w + 16; i += 14) {
      L(ctx, cx - 8 + i, y - 10, cx - 8 + i + 12, y + 10, 'rgba(40,42,60,.75)', 1.6);
      L(ctx, cx - 8 + i + 12, y - 10, cx - 8 + i, y + 10, 'rgba(40,42,60,.75)', 1.6);
    }
    R(ctx, cx - 8, y - 11, w + 16, 2, '#3a3c4a'); R(ctx, cx - 8, y + 9, w + 16, 2, '#3a3c4a');
    /* 两侧的杆基座 */
    [cx - 18, cx + w + 10].forEach((bx, k) => {
      R(ctx, bx + 2, y - 6, 10, 14, 'rgba(0,0,0,.28)');
      R(ctx, bx, y - 8, 10, 14, '#d8dce0'); F(ctx, bx, y - 8, 10, 14, '#7a8794', 1);
      R(ctx, bx + 1, y - 7, 8, 3, '#f2f5f8');
      O(ctx, bx + 5, y - 2, 2, '#c2453f');
      /* 停车杆：active 水平放下，否则斜向上收起 */
      if (active) {
        const len = k === 0 ? (cx + w / 2) - (bx + 8) : (bx) - (cx + w / 2);
        const sx = k === 0 ? bx + 8 : bx;
        const dir = k === 0 ? 1 : -1;
        R(ctx, sx, y - 4, Math.abs(len), 5, '#e8e2d4');
        for (let i = 0; i < Math.abs(len); i += 12) R(ctx, sx + (dir > 0 ? i : Math.abs(len) - i - 6), y - 4, 6, 5, '#c2453f');
        R(ctx, sx, y - 4, Math.abs(len), 1, '#fff');
        O(ctx, sx + (dir > 0 ? Math.abs(len) - 3 : 3), y - 1.5, 2.5, blink ? '#ff4a3a' : '#7a1a14');
        if (blink) { O(ctx, sx + (dir > 0 ? Math.abs(len) - 3 : 3), y - 1.5, 5, 'rgba(255,70,50,.22)');
          O(ctx, sx + (dir > 0 ? Math.abs(len) - 3 : 3), y - 1.5, 9, 'rgba(255,70,50,.10)'); }
      } else {
        /* 收起：竖起的短杆 */
        R(ctx, bx + 3, y - 36, 4, 30, '#e8e2d4');
        for (let i = 0; i < 30; i += 12) R(ctx, bx + 3, y - 36 + i, 4, 6, '#c2453f');
      }
      /* 信号灯柱：双灯交替 */
      R(ctx, bx + 2, y - 44, 6, 34, '#3a4250');
      R(ctx, bx + 1, y - 46, 8, 12, '#20242c');
      O(ctx, bx + 5, y - 42, 3.4, active && blink ? '#ff3b2f' : '#5a1c18');
      O(ctx, bx + 5, y - 36, 3.4, active && !blink ? '#ff3b2f' : '#5a1c18');
      if (active) {
        O(ctx, bx + 5, y - (blink ? 42 : 36), 8, 'rgba(255,60,45,.20)');
        O(ctx, bx + 5, y - (blink ? 42 : 36), 14, 'rgba(255,60,45,.08)');
        R(ctx, bx - 9, y + 10, 28, 3, 'rgba(255,60,40,.20)');
      }
      /* X 形道口标 + 蜂鸣波纹 */
      R(ctx, bx - 2, y - 60, 14, 12, '#f4f1e4'); F(ctx, bx - 2, y - 60, 14, 12, '#c2453f', 1);
      L(ctx, bx + 1, y - 57, bx + 9, y - 51, '#c2453f', 1.4);
      L(ctx, bx + 9, y - 57, bx + 1, y - 51, '#c2453f', 1.4);
      if (active) for (let q = 0; q < 2; q++) {
        const rr = ((t.time || 0) * 22 + q * 9) % 18;
        ctx.strokeStyle = 'rgba(255,80,60,' + (.22 - rr / 90).toFixed(2) + ')';
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx + 5, y - 42, rr, 0, Math.PI * 2); ctx.stroke();
      }
    });
    /* 地面红光晕 */
    if (active) {
      R(ctx, cx - 8, y - 10, w + 16, 20, blink ? 'rgba(255,60,40,.13)' : 'rgba(255,60,40,.06)');
      X(ctx, blink ? '● 停　STOP' : '○ 停　STOP', cx + w / 2, y + 12, 6, '#c2453f', 'center', true);
    } else {
      X(ctx, '道口 · 一停二看三通过', cx + w / 2, y + 12, 6, '#5b5f78', 'center');
    }
    if (night) R(ctx, cx - 8, y - 10, w + 16, 20, 'rgba(255,220,150,.04)');
  }

  /* 竖向有轨电车（红色涂装，俯视） */
  function tramCar(ctx, cx, cy, doors, t) {
    const night = t.night || false;
    const w = 80, h = 224, x = cx - w / 2, y = cy - h / 2;
    if (y > 64 * T + 60 || y + h < -60) return;
    /* 轨上阴影 */
    R(ctx, x + 5, y + 6, w - 10, h - 6, 'rgba(6,8,18,.30)');
    /* 车身 */
    R(ctx, x, y + 6, w, h - 12, '#a61f24');
    R(ctx, x + 2, y + 8, w - 4, h - 16, '#e2564d');
    R(ctx, x + 3, y + 9, w - 6, h - 18, '#f0e6da');
    R(ctx, x + 3, y + 9, w - 6, 12, '#4fb8a8');
    R(ctx, x + 3, y + h - 21, w - 6, 10, '#4fb8a8');
    /* 车头（南向）阶梯圆角 */
    R(ctx, x + 4, y + h - 8, w - 8, 6, '#c23a34'); R(ctx, x + 8, y + h - 4, w - 16, 3, '#8f1f20');
    R(ctx, x + 6, y, w - 12, 8, '#c23a34'); R(ctx, x + 10, y - 3, w - 20, 4, '#8f1f20');
    /* 驾驶室窗 + 前灯 */
    R(ctx, x + 8, y + h - 32, w - 16, 16, '#16273c');
    R(ctx, x + 10, y + h - 30, w - 20, 12, night ? '#f4d18a' : '#4d7599');
    R(ctx, x + 10, y + h - 30, 4, 12, 'rgba(200,235,255,.30)');
    O(ctx, x + 8, y + h - 8, 2.6, night ? '#fff3b0' : '#d8e2ea');
    O(ctx, x + w - 8, y + h - 8, 2.6, night ? '#fff3b0' : '#d8e2ea');
    if (night) { O(ctx, x + 8, y + h - 8, 9, 'rgba(255,230,150,.12)'); O(ctx, x + w - 8, y + h - 8, 9, 'rgba(255,230,150,.12)'); }
    /* 车顶目的地 LED */
    R(ctx, x + 8, y + 12, w - 16, 11, '#0b1220');
    X(ctx, '1L  中华门 / 海滩', x + w / 2, y + 14, 6, '#ffcf6a', 'center', true);
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + w / 2, y + h / 2, 20);
    /* 侧窗（两列）*/
    for (let q = 0; q < 6; q++) {
      const wy = y + 30 + q * 27;
      [x + 6, x + w - 20].forEach(wx => {
        R(ctx, wx, wy, 14, 19, '#16273c');
        R(ctx, wx + 1, wy + 1, 12, 17, night ? '#f0cf8a' : '#3a6288');
        R(ctx, wx + 1, wy + 1, 3, 17, 'rgba(200,235,255,.28)');
        if (U.noise2(q, wx, 33) > .5) O(ctx, wx + 7, wy + 11, 2.4, night ? '#8a5a30' : '#1b2b40');
      });
    }
    /* 车门（两组双开，停站时打开）*/
    const dw = 13, o = doors * dw;
    [y + 66, y + 132].forEach(dy => {
      R(ctx, x + 2, dy - 2, w - 4, 30, '#8f1f20');
      R(ctx, x + 4, dy, dw - o, 26, '#cfe0ea');
      R(ctx, x + w - 4 - dw + o, dy, dw - o, 26, '#cfe0ea');
      R(ctx, x + 4 + dw - o, dy, o * 2, 26, '#101a28');
      if (o > 1) { R(ctx, x + 4 + dw - o, dy + 24, o * 2, 2, GOLD); O(ctx, x + w / 2, dy + 12, 2, night ? '#ffe0a0' : '#8fb8cf'); }
      R(ctx, x + w / 2 - 1, dy, 2, 26, '#6f7d8a');
      X(ctx, '⇧', x + w / 2, dy + 8, 7, '#2b4a68', 'center', true);
    });
    /* 车身腰线 / 广告位 */
    R(ctx, x + 2, y + 24, w - 4, 3, '#ffffff');
    R(ctx, x + 2, y + h - 38, w - 4, 3, '#ffffff');
    const adTxt = ad() ? ad().slice(0, 9) : 'YLoong AIR';
    R(ctx, x + 5, y + 92, w - 10, 12, '#f4f1e4');
    X(ctx, adTxt, x + w / 2, y + 94, 6, '#b62026', 'center', true);
    /* 集电弓 */
    R(ctx, x + w / 2 - 10, y - 8, 20, 2, '#8a97a4');
    L(ctx, x + w / 2 - 8, y - 6, x + w / 2 - 3, y - 14, '#8a97a4', 1);
    L(ctx, x + w / 2 + 8, y - 6, x + w / 2 + 3, y - 14, '#8a97a4', 1);
    L(ctx, x + w / 2 - 4, y - 14, x + w / 2 + 4, y - 14, '#c2ccd4', 1);
    /* 车轮 / 车号 */
    for (let q = 0; q < 4; q++) {
      R(ctx, x - 2, y + 34 + q * 48, 4, 10, '#252a33');
      R(ctx, x + w - 2, y + 34 + q * 48, 4, 10, '#252a33');
    }
    X(ctx, 'YLoong AIR 1007', x + w / 2, y + h - 46, 5, '#8f1f20', 'center', true);
    /* 行驶速度线 */
    if (t._tramMoving) for (let i = 0; i < 5; i++) R(ctx, x + w / 2 - 3, y + h + 4 + i * 6, 6, 1, 'rgba(255,255,255,.45)');
  }

  /* 北端尖顶进站口 + 房顶信息屏（照稿子） */
  function gateHouse(ctx, x, y, w, h, t) {
    const cx = x + w / 2, night = t.night || false;
    /* 尖顶站房：三角屋顶 + 矩形房身（比原来的水滴形规整） */
    ctx.fillStyle = '#f6f4e9'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 40); ctx.lineTo(cx, y + 4); ctx.lineTo(x + w - 2, y + 40);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    R(ctx, x + 2, y + 40, w - 4, h - 44, '#f6f4e9');
    F(ctx, x + 2, y + 40, w - 4, h - 44, INK, 2);
    R(ctx, x + 2, y + h - 6, w - 4, 4, '#c9c6b4');
    /* 屋脊瓦 */
    for (let i = 0; i < 5; i++) L(ctx, x + 2, y + 40 + i * 18, x + w - 2, y + 40 + i * 18, 'rgba(90,90,140,.18)', 1);
    /* 三角山墙里的渊迂轨道交通标识 */
    if (PC.RailLogo) PC.RailLogo.draw(ctx, cx, y + 27, 22);
    /* 房顶信息屏 */
    led(ctx, x + 6, y + 44, w - 12, 34, t, {
      title: 'LINE 1 / AIR L1 · 迂龙有轨电车',
      big: '票价 ¥2　·　晴 17°C　·　下一站 中华门',
      bigSize: 7, scroll: true
    });
    /* 站名列表 */
    X(ctx, 'AIR L1', cx, y + 84, 9, '#5b4fb3', 'center', true);
    ['景迂路', '中华门', '癸年路', '爱民路', '沁公园', '海滩站'].forEach((s, i) =>
      X(ctx, '· ' + s, x + 10, y + 98 + i * 11, 7, i === 1 ? '#c2453f' : '#7f7bc0'));
    R(ctx, x + 8, y + 168, w - 16, 3, INK);
    X(ctx, '迂龙有轨 YLoong AIR', cx, y + 174, 7, INK, 'center', true);
    ['✓ 下一站 中华门', '✓ ZHONGHUA', '✓ 海滩线 终点'].forEach((s, i) =>
      X(ctx, s, x + 10, y + 188 + i * 10, 6, INK));
    X(ctx, 'ENTRANCE ↑', cx, y + h - 36, 7, '#c2453f', 'center', true);
    if (night) O(ctx, cx, y + 84, 26, 'rgba(255,220,150,.07)');
  }

  function corridor(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 15) * T;
    const h = Math.min((p.h || 57) * T, 57 * T);   // 到 y57 为止，不压最底下的 ACW 高架桥
    const c = tramClock(t.time);
    const railX = TRACK_L * T, railW = (TRACK_R - TRACK_L) * T;
    /* 站台两端的铺装：避开上排建筑 y3~14、两条横路、最底下高架桥 */
    [[15, 20], [27, 44], [50, 57]].forEach(([a, b]) =>
      R(ctx, L_PLAT * T, a * T, (80 - L_PLAT) * T, (b - a) * T, '#c9c6b4'));
    /* 轨道 */
    railBed(ctx, railX, y, railW, h, t);
    /* 左右站台（y22~44） */
    const py = 22 * T, ph = 22 * T;
    platform(ctx, L_PLAT * T, py, (TRACK_L - L_PLAT) * T, ph, 'left', c, t);
    platform(ctx, R_PLAT * T, py, (80 - R_PLAT) * T, ph, 'right', c, t);
    /* 北侧（轨道上方）绿化与进站口 */
    R(ctx, L_PLAT * T, 15 * T, (80 - L_PLAT) * T, 5 * T, 'rgba(120,150,100,.18)');
    dots(ctx, L_PLAT * T, 15 * T, (80 - L_PLAT) * T, 5 * T, 'rgba(80,130,70,.30)', 41, .84);
    gateHouse(ctx, R_PLAT * T + 4, y + 6, (80 - R_PLAT) * T - 8, 15 * T, t);
    /* 南侧（站台下方）绿化 + 轨道继续 */
    X(ctx, '迂龙有轨电车 1 号线 · LINE 1', L_PLAT * T + 2, 46 * T, 6, '#4a5a48', 'left', true);
    /* 两处道口：北横路 y20 / 南横路 y44（上下各一道杆） */
    [20 * T, 27 * T, 44 * T, 50 * T].forEach(cy => crossing(ctx, railX, cy, railW, c, t));
    /* 电车（最上层） */
    t._tramMoving = c.state === 'in' || c.state === 'out';
    tramCar(ctx, (TRACK_L + TRACK_R) / 2 * T, c.cy * T, c.doors, t);
    /* 走廊状态牌（挂在轨道上方） */
    led(ctx, railX - 60, 52 * T, 120, 30, t, {
      title: '迂龙有轨 · 列车动态',
      big: c.state === 'dwell' ? '停站中 00:00' : mmss(c.countdown) + '　' + (c.state === 'in' ? '进站' : '候车'),
      bigSize: 8, sub: c.active ? '● 道口杆已放下 · 红灯亮' : '○ 道口杆抬起 · 通行'
    });
  }

  /* ================================================================
     二、轨道右边长条：法院（上）/ 地铁商务总部（下，只做外观）
     ================================================================ */
  function court(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false, cx = x + w / 2;
    /* 院落地面 + 中轴 */
    R(ctx, x, y, w, h, '#b9b6aa');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16)
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#c2bfb3' : '#b3b0a5');
    R(ctx, cx - 1, y + 40, 2, h - 60, 'rgba(255,255,255,.18)');
    /* 主体：深灰石材 */
    R(ctx, x + 6, y + 8, w - 12, h - 30, '#6e6f76');
    grad(ctx, x + 8, y + 10, w - 16, h - 34, '#8a8b92', '#54555e', true);
    R(ctx, x + 8, y + 10, w - 16, 4, '#b8bac0');
    /* 山墙 */
    ctx.fillStyle = '#7c7d85'; ctx.beginPath();
    ctx.moveTo(x + 10, y + 40); ctx.lineTo(cx, y + 6); ctx.lineTo(x + w - 10, y + 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = GOLDD; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 34, y + 30); ctx.lineTo(cx, y + 10); ctx.lineTo(cx + 34, y + 30); ctx.stroke();
    /* 国徽（齿轮 / 麦穗 / 星 / 天安门） */
    O(ctx, cx, y + 27, 13, '#c8992e'); O(ctx, cx, y + 27, 11, '#e8bc48');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      R(ctx, cx + Math.cos(a) * 12 - 1, y + 27 + Math.sin(a) * 12 - 1, 3, 3, '#a8761a');
    }
    O(ctx, cx, y + 23, 3, RED);
    R(ctx, cx - 7, y + 30, 14, 3, '#a8761a'); R(ctx, cx - 5, y + 27, 10, 4, '#e8bc48');
    R(ctx, cx - 8, y + 33, 16, 2, '#8a5a12');
    X(ctx, '★', cx, y + 18, 7, '#fff3c4', 'center', true);
    /* 六根立柱（带凹槽 + 柱头柱础） */
    for (let i = 0; i < 6; i++) {
      const px = x + 16 + i * (w - 32) / 5;
      R(ctx, px - 5, y + 46, 11, h - 86, '#d8d7d0');
      R(ctx, px - 5, y + 46, 3, h - 86, '#f2f0e8');
      R(ctx, px + 3, y + 46, 2, h - 86, '#a9a8a2');
      for (let q = 0; q < 3; q++) L(ctx, px - 2 + q * 2, y + 50, px - 2 + q * 2, y + h - 44, 'rgba(120,120,120,.28)', 1);
      R(ctx, px - 7, y + 42, 15, 6, '#e6e5de'); R(ctx, px - 8, y + h - 44, 17, 6, '#c8c7c0');
    }
    /* 门楣金字 */
    R(ctx, x + 12, y + 58, w - 24, 30, '#23252f'); F(ctx, x + 12, y + 58, w - 24, 30, GOLDD, 2);
    X(ctx, '渊迂市高级人民法院', cx, y + 62, 13, GOLD2, 'center', true);
    X(ctx, "YUANYU HIGH PEOPLE'S COURT", cx, y + 78, 6, '#c9b071', 'center');
    /* 台阶（6 级，带高光） */
    for (let i = 0; i < 6; i++) {
      const sy = y + h - 42 + i * 7;
      R(ctx, x + 18 + i * 3, sy, w - 36 - i * 6, 7, i % 2 ? '#a8a7a1' : '#b9b8b1');
      R(ctx, x + 18 + i * 3, sy, w - 36 - i * 6, 1, '#dedcd4');
      R(ctx, x + 18 + i * 3, sy + 6, w - 36 - i * 6, 1, '#7e7d78');
    }
    /* 中央玻璃大门 */
    const dw = 44, dx = cx - dw / 2;
    R(ctx, dx - 3, y + h - 112, dw + 6, 62, '#2a2c36');
    R(ctx, dx, y + h - 110, dw, 58, '#37516b');
    for (let i = 0; i < 4; i++) L(ctx, dx + 4 + i * 11, y + h - 108, dx + 4 + i * 11, y + h - 56, 'rgba(200,230,255,.28)', 1);
    R(ctx, dx + dw / 2 - 1, y + h - 110, 2, 58, GOLDD);
    R(ctx, dx - 3, y + h - 114, dw + 6, 3, GOLDD);
    X(ctx, '立案 Register', dx - 12, y + h - 104, 6, '#e8e2d4', 'right');
    X(ctx, '判决查询 Judgement', dx + dw + 12, y + h - 104, 6, '#e8e2d4', 'left');
    /* 为人民服务（图纸原字） */
    R(ctx, cx - 48, y + 100, 96, 16, 'rgba(244,241,228,.9)'); F(ctx, cx - 48, y + 100, 96, 16, RED, 1);
    X(ctx, '为人民服务', cx, y + 102, 10, RED, 'center', true);
    /* 红旗 + 旗杆 */
    [x + 14, x + w - 14].forEach((fx, i) => {
      R(ctx, fx, y + 40, 2, 96, '#c8c6b8');
      R(ctx, fx + 2, y + 42, 18, 12, '#c9262c'); R(ctx, fx + 2, y + 42, 18, 2, '#e8504a');
      O(ctx, fx + 8, y + 47, 1.6, '#ffd25a');
      R(ctx, fx - 4, y + 136, 10, 4, '#9a988f');
    });
    /* 石狮 */
    [[x + 26, y + h - 34], [x + w - 34, y + h - 34]].forEach(q => {
      R(ctx, q[0] - 5, q[1] - 2, 12, 3, '#8f8e88');
      R(ctx, q[0] - 2, q[1] - 9, 6, 7, '#c9c8c1');
      R(ctx, q[0] - 3, q[1] - 14, 7, 6, '#d8d7d0');
      O(ctx, q[0] - 1, q[1] - 12, 1, '#3a3a42'); O(ctx, q[0] + 2, q[1] - 12, 1, '#3a3a42');
    });
    /* 法警 + 柱灯 */
    [[cx - 40, y + h - 26], [cx + 40, y + h - 26]].forEach((q, i) => {
      O(ctx, q[0], q[1] - 12, 2.4, '#e8c9a0');
      R(ctx, q[0] - 2, q[1] - 9, 5, 9, '#2a3a5e');
      R(ctx, q[0] - 2, q[1], 2, 5, '#1b1c3a'); R(ctx, q[0] + 1, q[1], 2, 5, '#1b1c3a');
      R(ctx, q[0] - 3, q[1] - 8, 1, 7, '#8fb8d8');
    });
    [x + 22, x + w - 22].forEach(lx => {
      O(ctx, lx, y + 52, 4, night ? '#fff0b8' : '#e8eef4');
      if (night) O(ctx, lx, y + 52, 12, 'rgba(255,230,160,.10)');
    });
    /* 牌匾小字 */
    X(ctx, '公平正义 · 司法为民', cx, y + 92, 7, '#e8e2d4', 'center');
    if (night) R(ctx, x + 6, y + 8, w - 12, h - 30, 'rgba(20,24,50,.16)');
  }

  function metroHq(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false, cx = x + w / 2;
    /* 塔楼主体：玻璃幕墙 */
    R(ctx, x + 4, y + 4, w - 8, h - 24, '#22303f');
    grad(ctx, x + 6, y + 6, w - 12, h - 28, '#31506e', '#14263a', true);
    const cols = 8, rows = 7, gw = (w - 20) / cols, gh = (h - 44) / rows;
    for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
      const gx = x + 10 + c2 * gw, gy = y + 12 + r * gh;
      R(ctx, gx, gy, gw - 2, gh - 3, (r + c2) % 3 === 0 ? '#3f6a92' : '#2b5175');
      R(ctx, gx + 1, gy + 1, gw - 4, 2, 'rgba(200,235,255,.22)');
      L(ctx, gx + 2, gy + gh - 5, gx + gw - 5, gy + 2, 'rgba(220,245,255,.10)', 1);
      if (night && U.noise2(c2, r, 9) > .45) R(ctx, gx + 3, gy + 4, gw - 8, gh - 10, 'rgba(255,226,150,.28)');
      R(ctx, gx, gy + gh - 3, gw - 2, 1, '#8fb8d8');
    }
    /* 楼层线 + 顶部金色 LOGO */
    for (let r = 1; r < rows; r++) R(ctx, x + 8, y + 12 + r * gh - 3, w - 16, 1, '#c9b071');
    R(ctx, x + 4, y, w - 8, 14, '#18293d'); F(ctx, x + 4, y, w - 8, 14, GOLDD, 1);
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + 22, y + 7, 13);
    X(ctx, '迂广地铁商务 · 总部  METRO BUSINESS HQ', x + 36, y + 2, 8, GOLD2, 'left', true);
    X(ctx, 'METRO AD · SHOP LEASE · HEADQUARTERS · 仅总部 · 不受理业务', x + 36, y + 10, 5, '#8fb8d8');
    /* 一层大堂玻璃门（不可进） */
    R(ctx, cx - 28, y + h - 40, 56, 32, '#0d1c2c');
    R(ctx, cx - 26, y + h - 38, 52, 28, '#2c5378');
    L(ctx, cx - 24, y + h - 36, cx + 24, y + h - 14, 'rgba(220,245,255,.30)', 1);
    R(ctx, cx - 1, y + h - 38, 2, 28, GOLDD);
    R(ctx, cx - 28, y + h - 42, 56, 3, GOLD);
    X(ctx, 'HEADQUARTERS · 不对外营业', cx, y + h - 10, 6, GOLD2, 'center', true);
    /* 图纸右下：S1 / S2 方向牌 */
    panelSmall(ctx, x + 2, y + h - 22, 46, 18, '#12325c', S1C());
    X(ctx, 'S1 线', x + 25, y + h - 20, 7, '#dff1ff', 'center', true);
    X(ctx, '谷园方向 / 中华门', x + 25, y + h - 11, 5, '#9fd0ff', 'center');
    panelSmall(ctx, x + w - 48, y + h - 22, 46, 18, '#3b1c22', '#d8412f');
    X(ctx, 'S2 线', x + w - 25, y + h - 20, 7, '#ffd8c8', 'center', true);
    X(ctx, '中华门方向 · 换乘', x + w - 25, y + h - 11, 5, '#f0a88f', 'center');
    /* We are hiring! / 广告招租（图纸原字） */
    panelSmall(ctx, x + 4, y + h - 44, 62, 20, '#f4f1e4', '#b5503c');
    X(ctx, 'We are hiring!', x + 35, y + h - 42, 8, RED, 'center', true);
    X(ctx, '公司招人 · 〈广告招租〉', x + 35, y + h - 32, 5, '#5a4a3a', 'center');
    /* POLICE 保安亭 */
    const px = x + w - 34;
    R(ctx, px + 2, y + h - 46, 30, 22, '#2b4a68');
    R(ctx, px + 4, y + h - 44, 26, 10, '#dfe9f2');
    X(ctx, 'POLICE', px + 17, y + h - 43, 7, '#1b4e86', 'center', true);
    X(ctx, '保安亭 · 为人民服务', px + 17, y + h - 34, 5, '#3a5a78', 'center');
    R(ctx, px + 6, y + h - 32, 22, 8, '#182e46'); R(ctx, px + 7, y + h - 31, 20, 6, '#5b87ad');
    O(ctx, px + 17, y + h - 48, 2, Math.floor((t.time || 0) * 1.6) % 2 ? '#ff5a5a' : '#5b8fff');
    /* 夜灯 / 楼体反光 */
    if (night) { R(ctx, x + 4, y, w - 8, 2, 'rgba(255,210,110,.55)'); O(ctx, cx, y + 8, 46, 'rgba(255,220,150,.05)'); }
  }
  function S1C() { return '#2f6fd0'; }
  function panelSmall(ctx, x, y, w, h, fill, border) {
    R(ctx, x + 2, y + 2, w, h, 'rgba(6,10,22,.35)');
    R(ctx, x, y, w, h, border); R(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }

  /* ================================================================
     三、左上角：迂龙地下通道（装饰大门，斜线是台阶装饰）
     ================================================================ */
  function underpassGate(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false;
    /* ---- 门框：压暗的石材，贴地、不发光、不往外飘 ---- */
    R(ctx, x + 2, y + 3, w - 4, h - 6, '#6f6e66');
    R(ctx, x + 4, y + 5, w - 8, h - 10, '#9a988d');
    R(ctx, x + 4, y + 5, w - 8, 3, '#b8b5a7');            // 上沿受光
    R(ctx, x + 4, y + h - 8, w - 8, 3, '#5a5952');        // 下沿压暗
    F(ctx, x + 2, y + 3, w - 4, h - 6, '#3a3a44', 2);
    /* 门楣：一小条黑底金字，朴素贴墙 */
    R(ctx, x + 6, y + 7, w - 12, 18, '#1b1c2e');
    F(ctx, x + 6, y + 7, w - 12, 18, '#8a6a20', 1);
    X(ctx, '迂龙地下通道', x + w / 2, y + 9, 10, '#e8cf8a', 'center', true);
    X(ctx, 'UNDERPASS  ·  小吃一条街 ↓', x + w / 2, y + 19, 6, '#8f92b5', 'center');

    /* ---- 下沉方口：只占门框下半，越往下越暗（不再斜拉到顶） ---- */
    const px = x + 12, pw = w - 24;
    const py = y + h * .40, ph = h * .52;
    R(ctx, px - 3, py - 3, pw + 6, ph + 6, '#3a3a42');    // 坑沿石
    R(ctx, px, py, pw, ph, '#0a0d1c');
    grad(ctx, px, py, pw, ph, 'rgba(70,74,98,.55)', 'rgba(4,6,16,0)', true);
    /* 坑口重墨线：明确「地面到此为止」 */
    R(ctx, px - 3, py - 3, pw + 6, 3, '#20222e');
    R(ctx, px, py, pw, 2, '#b8b5a7');

    /* ---- 台阶：一组水平踏面，往坑底逐级变宽、逐级变暗 ---- */
    const N = 13;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      const sy = py + 4 + k * (ph - 16);
      const inset = (1 - k) * 14;                          // 远处窄、近处宽
      const sx = px + 5 + inset, sw = pw - 10 - inset * 2;
      const fade = .68 - k * .38;
      R(ctx, sx, sy, sw, 2, 'rgba(210,208,190,' + fade.toFixed(2) + ')');
      R(ctx, sx, sy + 2, sw, 2, 'rgba(16,18,34,.85)');    // 踢面暗线
      R(ctx, sx, sy, 2, 3, 'rgba(255,255,255,' + (fade * .35).toFixed(2) + ')');
      R(ctx, sx + sw - 2, sy, 2, 3, 'rgba(255,255,255,' + (fade * .35).toFixed(2) + ')');
      if (i % 3 === 1) R(ctx, sx + sw * .42, sy, 8, 1, 'rgba(255,207,63,.32)');   // 短防滑条
    }
    /* ---- 原稿那组斜线：只贴在坑口左右侧墙上，短、平行、不出坑 ---- */
    for (let i = 0; i < 9; i++) {
      const sy = py + 6 + i * 8;
      L(ctx, px - 8, sy + 6, px - 1, sy, 'rgba(200,205,225,.30)', 1);
      L(ctx, px + pw + 1, sy, px + pw + 8, sy + 6, 'rgba(200,205,225,.30)', 1);
    }
    /* 侧边短护栏：贴坑边竖直小柱，不再是横穿画面的长斜拉杆 */
    [px - 5, px + pw + 2].forEach(hx => {
      R(ctx, hx, py + 6, 2, ph - 12, '#6a6a62');
      for (let i = 0; i < 4; i++) R(ctx, hx - 1, py + 8 + i * (ph - 16) / 4, 4, 2, '#9a988d');
    });
    /* 坑底的黑口 + 小字 */
    const dw = pw * .34, dx = px + pw * .60;
    R(ctx, dx, py + ph - 18, dw, 14, '#050712');
    X(ctx, '⬇ 地下', dx + 3, py + ph - 15, 6, '#e8cf8a', 'left', true);
    /* 坑底摊位：压到最下、静态、去掉蒸笼白气 */
    for (let i = 0; i < 4; i++) {
      const sx = px + 8 + i * (pw * .42 / 4);
      R(ctx, sx, py + ph - 12, pw * .42 / 4 - 2, 2, i % 2 ? '#8f3f3a' : '#8a6a20');
      R(ctx, sx + 1, py + ph - 10, pw * .42 / 4 - 4, 5, 'rgba(210,205,185,.28)');
    }
    /* 上半段素墙：横向石材分缝 + 一块贴墙小告示（全水平，不飘） */
    [y + 62, y + 72].forEach(sy => L(ctx, x + 9, sy, x + w - 9, sy, 'rgba(90,88,80,.28)', 1));
    R(ctx, x + 38, y + 34, w - 48, 20, '#2b2c3a');
    F(ctx, x + 38, y + 34, w - 48, 20, '#6a6a62', 1);
    X(ctx, '⬇ 地下小吃一条街', x + 42, y + 36, 6, '#e8cf8a', 'left', true);
    X(ctx, 'UNDERGROUND SNACK STREET', x + 42, y + 46, 5, '#8f92b5', 'left');
    /* 「地口」圆牌：纯圆，贴在门框左上 */
    O(ctx, x + 20, y + 44, 10, '#3a3a44');
    O(ctx, x + 20, y + 44, 8, '#d8d5c8');
    X(ctx, '地口', x + 20, y + 39, 7, '#2a2a3a', 'center', true);
    /* 门柱小灯：只两盏，贴墙 */
    [x + 8, x + w - 8].forEach(lx => {
      R(ctx, lx, y + 28, 3, 5, '#4a4a58');
      O(ctx, lx + 1, y + 34, 2, night ? '#ffe3a0' : '#c9c6b4');
      if (night) O(ctx, lx + 1, y + 34, 6, 'rgba(255,220,140,.10)');
    });
    /* 一个站在坑口边的人，贴地、不飘 */
    const fx = px + pw - 14, fy = py - 6;
    R(ctx, fx + 1, fy + 9, 5, 2, 'rgba(0,0,0,.25)');
    O(ctx, fx, fy - 4, 2, '#e8c9a0');
    R(ctx, fx - 2, fy - 1, 4, 7, '#4b6a8a');
    R(ctx, fx - 2, fy + 6, 2, 3, '#2a2a3a'); R(ctx, fx + 1, fy + 6, 2, 3, '#2a2a3a');
    /* 底部落影 + 一行说明：这是往下沉的口，不是店 */
    R(ctx, x + 3, y + h - 4, w - 6, 3, 'rgba(30,32,48,.20)');
    X(ctx, '⬇ 下沉入口 · 非店铺', x + w / 2, y + h - 12, 6, '#5a5f78', 'center');
  }

  /* 原稿涂鸦墙：设计稿上「MN 柳 SALE!」「迂龙交通 1L」只是手写字，不是店铺。
     素墙 + 淡墨复刻原字，不画门、不画橱窗、不设灯箱，底部写明「无此店铺」。 */
  function graffitiWall(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, cx = x + w / 2;
    R(ctx, x, y, w, h, '#d8d5c8');
    grad(ctx, x + 1, y + 1, w - 2, h - 2, '#e4e1d4', '#c9c6b8', true);
    F(ctx, x, y, w, h, '#7f7c70', 1);
    /* 墙裙 / 分缝 */
    R(ctx, x, y + h - 14, w, 14, '#b8b5a7');
    R(ctx, x, y + h - 14, w, 2, '#8f8c80');
    for (let i = 1; i < 3; i++) L(ctx, x + i * w / 3, y + 2, x + i * w / 3, y + h - 14, 'rgba(120,116,104,.18)', 1);
    /* 手写字：淡墨、微斜，像用笔直接写在墙上 */
    ctx.save(); ctx.translate(cx, y + 26); ctx.rotate(-.035);
    X(ctx, p.a || '', 0, 0, 12, 'rgba(59,59,90,.60)', 'center', true);
    X(ctx, p.b || '', 0, 18, 8, 'rgba(120,60,50,.52)', 'center', true);
    ctx.restore();
    X(ctx, p.c || '', cx, y + 60, 7, 'rgba(91,79,140,.50)', 'center');
    /* 原稿上的箭头 / 价签涂鸦，几条短线而已 */
    L(ctx, x + 10, y + 78, x + w * .42, y + 78, 'rgba(59,59,90,.30)', 1);
    L(ctx, x + w * .42 - 6, y + 74, x + w * .42, y + 78, 'rgba(59,59,90,.30)', 1);
    L(ctx, x + w * .42 - 6, y + 82, x + w * .42, y + 78, 'rgba(59,59,90,.30)', 1);
    R(ctx, x + w - 46, y + 72, 36, 12, 'rgba(244,241,228,.60)');
    X(ctx, '划掉重写', x + w - 28, y + 75, 6, 'rgba(120,60,50,.55)', 'center');
    /* 明确非店铺 */
    R(ctx, x + 4, y + h - 30, w - 8, 13, 'rgba(244,241,228,.74)');
    X(ctx, '原稿涂鸦 · 无此店铺', cx, y + h - 28, 6, '#6a6a78', 'center', true);
    /* 地面落影 */
    R(ctx, x + 3, y + h, w - 6, 3, 'rgba(30,32,48,.18)');
    if (t.night) R(ctx, x, y, w, h, 'rgba(20,24,50,.10)');
  }

  /* ================================================================
     四、上排门面：霍尔德比（两层玻璃）/ 游趣（游戏店）
     ================================================================ */
  function facadeWardrobe(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false, cx = x + w / 2, mid = y + h / 2;
    R(ctx, x, y, w, h, '#2a3542');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#dfe9f0', '#a8bccb', false);
    /* 两层玻璃幕墙 */
    for (let floor = 0; floor < 2; floor++) {
      const fy = y + 4 + floor * (h / 2), fh = h / 2 - 4;
      R(ctx, x + 3, fy, w - 6, fh, '#2e4356');
      for (let i = 0; i < w - 8; i += 22) {
        const gx = x + 5 + i;
        R(ctx, gx, fy + 2, 19, fh - 4, floor === 0 ? '#5b8fb0' : '#6f9ec0');
        grad(ctx, gx, fy + 2, 19, fh - 4, 'rgba(230,245,255,.45)', 'rgba(40,80,120,.25)', false);
        L(ctx, gx + 2, fy + fh - 6, gx + 17, fy + 4, 'rgba(255,255,255,.35)', 1);
        R(ctx, gx + 19, fy + 2, 3, fh - 4, '#c9d6de');
        /* 窗内：一层模特 / 二层礼服 */
        if (floor === 0) {
          O(ctx, gx + 9, fy + 12, 3, '#e8c9a0');
          R(ctx, gx + 6, fy + 15, 7, 12, ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d'][i % 4]);
          R(ctx, gx + 6, fy + 27, 2, 6, '#3a3a42'); R(ctx, gx + 10, fy + 27, 2, 6, '#3a3a42');
        } else {
          R(ctx, gx + 5, fy + 8, 9, 18, ['#c05b86', '#5b4fb3', '#3d9a94', '#b5503c'][(i / 22 | 0) % 4]);
          L(ctx, gx + 9, fy + 6, gx + 9, fy + 26, 'rgba(255,255,255,.35)', 1);
          R(ctx, gx + 7, fy + 4, 5, 4, '#e8c9a0');
        }
      }
      /* 楼层分隔梁 */
      R(ctx, x + 3, fy + fh - 3, w - 6, 4, '#e6edf2');
      R(ctx, x + 3, fy + fh - 3, w - 6, 1, '#fff');
      X(ctx, floor === 0 ? '1F  WOMEN / MEN · 自助挑选' : '2F  HONOR COLLECTION · 礼服',
        x + 8, fy + fh - 1, 6, '#254a78', 'left', true);
    }
    /* 顶部金字招牌 */
    R(ctx, x + 3, y + 2, w - 6, 26, '#16202c'); F(ctx, x + 3, y + 2, w - 6, 26, GOLDD, 1);
    X(ctx, '霍尔德比  HONER WARDROBE', cx, y + 4, 12, GOLD2, 'center', true);
    X(ctx, 'TWO FLOORS  ·  两层玻璃外墙  ·  UPSTAIRS HONOR!', cx, y + 18, 6, '#c9b071', 'center');
    /* 一层中央玻璃门 + 自动扶梯示意 */
    const dw = 34, dx = cx - dw / 2;
    R(ctx, dx - 2, y + h - 40, dw + 4, 38, '#243a4e');
    R(ctx, dx, y + h - 38, dw, 34, '#4a7ba0');
    L(ctx, dx + 2, y + h - 36, dx + dw - 2, y + h - 8, 'rgba(235,250,255,.40)', 2);
    R(ctx, dx + dw / 2 - 1, y + h - 38, 2, 34, GOLD);
    R(ctx, dx - 2, y + h - 42, dw + 4, 3, GOLD);
    X(ctx, 'ENTRANCE', cx, y + h - 10, 6, '#eaf6ff', 'center', true);
    /* 扶梯（玻璃内可见斜梯） */
    for (let i = 0; i < 7; i++) {
      const ex = x + 26 + i * 5, ey = y + h - 46 - i * 5;
      R(ctx, ex, ey, 7, 2, '#8a97a4'); R(ctx, ex, ey + 2, 7, 1, '#3a4250');
    }
    L(ctx, x + 24, y + h - 40, x + 58, y + h - 82, GOLD, 2);
    X(ctx, '↑ 2F', x + 34, y + h - 58, 7, '#fff3c4', 'left', true);
    /* 雨棚 / SALE 小牌 / 购物袋 */
    R(ctx, x + 2, y + h - 44, w - 4, 5, '#e8eef4'); R(ctx, x + 2, y + h - 44, w - 4, 1, '#fff');
    R(ctx, x + 8, y + h - 52, 30, 12, '#b62026');
    X(ctx, 'SALE', x + 23, y + h - 50, 7, '#fff', 'center', true);
    R(ctx, x + w - 24, y + h - 26, 12, 14, '#c9a97e'); R(ctx, x + w - 22, y + h - 30, 8, 4, '#8a6540');
    /* 霓虹 / 夜灯 */
    if (night) {
      R(ctx, x + 3, y + 2, w - 6, 26, 'rgba(255,220,140,.10)');
      for (let i = 0; i < w; i += 22) R(ctx, x + 8 + i, y + 32, 14, h - 40, 'rgba(255,235,180,.06)');
      O(ctx, cx, y + 14, 64, 'rgba(255,215,140,.06)');
    }
  }

  function facadePaynow(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false, cx = x + w / 2;
    R(ctx, x, y, w, h, '#171a30');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#3b3b8f', '#1b1c3a', true);
    /* 霓虹招牌 */
    R(ctx, x + 3, y + 3, w - 6, 26, '#0b0e22'); F(ctx, x + 3, y + 3, w - 6, 26, '#c3bfff', 1);
    X(ctx, 'PAY NOW 游趣', cx, y + 5, 11, '#ffd25a', 'center', true);
    X(ctx, 'GAME SHOP · KOF DISC / ES5', cx, y + 19, 6, '#8fd8ff', 'center');
    /* 玻璃橱窗：光碟盒 + ES5 主机 */
    R(ctx, x + 5, y + 32, w - 10, 58, '#0f1430');
    F(ctx, x + 5, y + 32, w - 10, 58, '#5b4fb3', 1);
    for (let i = 0; i < 6; i++) {
      const gx = x + 9 + i * ((w - 20) / 6);
      R(ctx, gx, y + 38, 14, 20, '#b62026'); R(ctx, gx + 2, y + 40, 10, 16, '#e2564d');
      X(ctx, 'KOF', gx + 7, y + 45, 5, '#fff3c4', 'center', true);
      R(ctx, gx + 1, y + 38, 2, 20, '#8f1f20');
    }
    R(ctx, x + 10, y + 64, 40, 22, '#e8eef4'); R(ctx, x + 12, y + 66, 36, 18, '#f4f7fa');
    R(ctx, x + 16, y + 64, 28, 3, '#2a2a3a');
    X(ctx, 'ES5', x + 30, y + 71, 8, '#2a2a5e', 'center', true);
    R(ctx, x + w - 46, y + 66, 18, 8, '#2a2a3a'); R(ctx, x + w - 44, y + 68, 14, 4, '#4a4a6a');
    /* 灯箱：实体光碟 / 主机 */
    led(ctx, x + 5, y + 94, w - 10, 30, t, {
      title: 'PAY NOW · 本周新品',
      big: '拳皇吴铭玄 实体光碟版', bigSize: 7,
      sub: 'EnjoyStation 5 (ES5) · 买回家装好就能打', scroll: false
    });
    /* 玻璃门 */
    const dw = 34, dx = cx - dw / 2;
    R(ctx, dx - 2, y + h - 40, dw + 4, 38, '#0b0e22');
    R(ctx, dx, y + h - 38, dw, 34, '#3b5a8a');
    L(ctx, dx + 2, y + h - 36, dx + dw - 2, y + h - 8, 'rgba(220,240,255,.35)', 2);
    R(ctx, dx + dw / 2 - 1, y + h - 38, 2, 34, '#c3bfff');
    R(ctx, dx - 2, y + h - 42, dw + 4, 3, '#ffd25a');
    X(ctx, 'BUY NOW!', cx, y + h - 10, 7, '#ffd25a', 'center', true);
    /* 海报 + 夜间霓虹 */
    R(ctx, x + 6, y + h - 38, 26, 32, '#b62026'); F(ctx, x + 6, y + h - 38, 26, 32, '#ffd25a', 1);
    X(ctx, '拳皇', x + 19, y + h - 34, 8, '#fff3c4', 'center', true);
    X(ctx, '吴铭玄', x + 19, y + h - 22, 7, '#fff', 'center', true);
    X(ctx, 'DISC', x + 19, y + h - 12, 6, '#ffd25a', 'center');
    if (night) { R(ctx, x + 3, y + 3, w - 6, 26, 'rgba(195,191,255,.16)'); O(ctx, cx, y + 16, 52, 'rgba(160,150,255,.10)'); }
  }

  /* ================================================================
     五、地面：小字标语（斑马线下方）
     ================================================================ */
  function slogan(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T;
    ctx.save();
    ctx.translate(x + 3, y + 2);
    ctx.transform(1, 0, -.10, .78, 0, 0);
    ['道路千万条，安全第一条。', '行车不规范，亲人两行泪。'].forEach((s, i) => {
      X(ctx, s, 1, i * 12 + 1, 7, 'rgba(59,59,143,.30)', 'left', true);
      X(ctx, s, 0, i * 12, 7, 'rgba(238,244,255,.90)', 'left', true);
    });
    ctx.restore();
    /* 磨损 */
    for (let k = 0; k < 26; k++) R(ctx,
      x + 3 + U.noise2(k, 7, 9) * (w - 8), y + 2 + U.noise2(k, 11, 6) * 24,
      2 + (k % 3) * 2, 1, 'rgba(74,75,98,.45)');
    X(ctx, '礼让行人', x + w - 44, y + 2, 6, 'rgba(238,244,255,.55)', 'left', true);
  }

  /* ================================================================
     六、霍尔德比两层室内 / 游趣室内 / 家里 ES5 主机
     ================================================================ */
  function mkScene(id, w, h, label, floor) {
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
    if (extra) Object.assign(q, extra);
    s.points.push(q);
  }
  function NPC(s, name, color, tx, ty, path) {
    s.npcs.push({ name, color, x: tx * T + 8, y: ty * T + 8,
      path: (path || [[tx, ty]]).map(q => ({ x: q[0] * T + 8, y: q[1] * T + 8 })),
      pi: 0, wait: 0, dir: 1, frame: 0, id: name + '_' + s.npcs.length, stationary: !path });
  }
  function fillSolid(s, r) { for (let yy = r.y; yy < r.y + r.h; yy++) for (let xx = r.x; xx < r.x + r.w; xx++) if (s.solid[yy] && xx < s.w) s.solid[yy][xx] = 1; }

  const CL = ['#e2564d', '#4b8fb5', '#d99b1f', '#4caf7d', '#c05b86', '#5b4fb3', '#3d9a94', '#b5503c'];

  function wardrobeFloorScene(n) {
    const s = mkScene('wardrobe:' + n, 40, 24,
      '霍尔德比 HONER WARDROBE · ' + n + 'F · ' + (n === 1 ? '男女装 / 自助挑选' : '礼服 / 精选区'), '#e8e0ce');
    s.shop = PC.SHOP_BY_ID.y_wardrobe;
    s.spawn = { x: 20 * T, y: 17 * T };
    /* 地板 / 墙 / 玻璃外墙 / 吊灯（灯光会随昼夜变化） */
    s.props.push({ kind: 'yl2WdFloor', x: 0, y: 0, w: 40, h: 24, floor: n });
    s.props.push({ kind: 'yl2WdWall', x: 0, y: 0, w: 40, h: 24, floor: n });
    for (let i = 0; i < 5; i++) s.props.push({ kind: 'yl2WdLamp', x: 4 + i * 8, y: 3, w: 6, h: 1 });
    /* 十排货架按 A~F 六区摆开：每排上方有分区吊牌、侧面有价签，
       货架前的过道各有一个「按 A 试这一区」导购点。 */
    const slots = n === 1 ? RACK_SLOTS_1 : RACK_SLOTS_2;
    const RACKS = [[3, 6], [10, 6], [17, 6], [24, 6], [31, 6],
                   [3, 13], [10, 13], [17, 13], [24, 13], [31, 13]];
    RACKS.forEach((q, i) => {
      const slot = slots[i], z = zoneOf(slot);
      s.props.push({ kind: 'yl2WdZone', x: q[0], y: q[1] - 1, w: 6, h: 1, slot });
      s.props.push({ kind: 'yl2WdRack', x: q[0], y: q[1], w: 6, h: 3, seed: i + n * 13, slot });
      fillSolid(s, { x: q[0], y: q[1], w: 6, h: 2 });
      P(s, 'wdShelf_' + n + '_' + i, 'avatarShelf', q[0] + 3, q[1] + 3,
        '🛍 ' + n + 'F ' + z.no + ' 区 · ' + z.cn + '货架 · 按 A 试这一区',
        { slot, floor: n });
    });
    /* 挂衣杆 / 叠衣台 / 真人模特 / 全身镜（镜里映出主角当前这身） */
    s.props.push({ kind: 'yl2WdHanger', x: 3, y: 10, w: 12, h: 2, seed: n, slot: 'top' });
    s.props.push({ kind: 'yl2WdHanger', x: 25, y: 10, w: 12, h: 2, seed: n + 4, slot: 'shoes' });
    s.props.push({ kind: 'yl2WdTable', x: 16, y: 10, w: 8, h: 3 });
    fillSolid(s, { x: 16, y: 10, w: 8, h: 2 });
    [[8, 17, 'top'], [30, 17, 'hat']].forEach((q, i) =>
      s.props.push({ kind: 'yl2WdMannequin', x: q[0], y: q[1], w: 2, h: 3, seed: i + n, slot: q[2] }));
    s.props.push({ kind: 'yl2WdMirror', x: 36, y: 10, w: 2, h: 4 });
    /* 促销立牌 / 购物篮堆 / 一米线 / 海报 */
    s.props.push({ kind: 'yl2WdSale', x: 1, y: 16, w: 3, h: 4,
      title: 'SALE', line1: '自助挑选', line2: '试穿免费', line3: '买下即存档' });
    s.props.push({ kind: 'yl2WdSale', x: 37, y: 15, w: 3, h: 4,
      title: 'NEW', line1: '56 件新款', line2: '六区可试', line3: '搭配可存档' });
    s.props.push({ kind: 'yl2WdBasket', x: 13, y: 20, w: 2, h: 2 });
    s.props.push({ kind: 'yl2WdLine', x: 17, y: 23, w: 8, h: 1 });
    s.props.push({ kind: 'yl2WdPoster', x: 2, y: 1, w: 12, h: 3, floor: n });
    /* 试衣间 3 间（2F 也有一排） */
    [3, 6, 9].forEach((fx, i) => {
      s.props.push({ kind: 'yl2WdFitting', x: fx, y: 19, w: 3, h: 3, idx: i, floor: n });
      fillSolid(s, { x: fx, y: 19, w: 3, h: 2 });
    });
    /* 自动扶梯 */
    s.props.push({ kind: 'yl2WdEsc', x: 33, y: 18, w: 6, h: 4, up: n === 1 });
    fillSolid(s, { x: 33, y: 18, w: 6, h: 2 });
    /* 收银台：POS / 购物袋 / 会员牌 / 一米线 */
    s.props.push({ kind: 'yl2WdCounter', x: 16, y: 20, w: 10, h: 2, floor: n });
    fillSolid(s, { x: 16, y: 20, w: 10, h: 2 });
    if (n === 2) {
      s.props.push({ kind: 'yl2WdDisplay', x: 12, y: 16, w: 8, h: 3 });
      s.props.push({ kind: 'yl2WdGown', x: 24, y: 16, w: 8, h: 3 });
    }
    s.props.push({ kind: 'yl2WdPeople', x: 0, y: 0, w: 40, h: 24 });
    /* 交互点：收银台开衣柜 / 试衣间进独立场景 / 店员导购 / 小票 / 楼层 / 出店 */
    P(s, 'wdCounter', 'avatarShop', 21, 22,
      n === 1 ? '🛍 1F 收银台 · 打开形象衣柜（56 件可试穿）' : '🛍 2F 收银台 · 形象衣柜 / 礼服精选');
    P(s, 'wdFitting', 'fittingRoom', 4, 22, '🚪 进试衣间 · 帘子后面换衣服', { floor: n });
    P(s, 'wdMirror', 'fittingRoom', 37, 12, '🪞 全身镜 · 照照今天这身（打开衣柜）', { floor: n, mirror: true });
    P(s, 'wdGuide', 'avatarGuide', 22, 18, '🧑‍✂️ 店员 · 让 ta 推荐今天穿什么');
    P(s, 'wdReceipt', 'avatarReceipt', 28, 22, '🧾 收银台 · 看看购物小票');
    if (n === 1) {
      P(s, 'wdUp', 'wardrobeFloor', 36, 21, '🛗 自动扶梯 ↑ 2F 礼服 / 精选区', { to: 2 });
      P(s, 'wdExit', 'exit', 14, 22, '⬅ 走出霍尔德比 · 回到迂龙路');
    } else {
      P(s, 'wdDown', 'wardrobeFloor', 36, 21, '🛗 自动扶梯 ↓ 1F 男女装', { to: 1 });
      P(s, 'wdExit', 'exit', 14, 22, '⬅ 出店 · 回到迂龙路');
    }
    NPC(s, '店员 · 叠衣', '#c05b86', 22, 19, null);
    NPC(s, '挑衣服的顾客', '#4b8fb5', 12, 18, [[12, 18], [20, 18], [20, 16], [12, 16]]);
    NPC(s, '拿购物篮的顾客', '#d99b1f', 28, 18, null);
    NPC(s, '拎购物袋的顾客', '#8f4b6b', 34, 17, [[34, 17], [30, 17], [30, 18], [34, 17]]);
    return s;
  }

  function paynowScene() {
    const s = mkScene('shop:y_paynow', 32, 20, 'PAY NOW 游趣 · 实体游戏店', '#2a2a4e');
    s.shop = PC.SHOP_BY_ID.y_paynow;
    s.spawn = { x: 16 * T, y: 17 * T };
    s.props.push({ kind: 'yl2PnFloor', x: 0, y: 0, w: 32, h: 20 });
    s.props.push({ kind: 'yl2PnWall', x: 0, y: 0, w: 32, h: 3 });
    for (let i = 0; i < 4; i++) s.props.push({ kind: 'yl2PnLamp', x: 3 + i * 8, y: 3, w: 5, h: 1 });
    /* 光碟货架 ×3 */
    [[3, 6], [3, 11], [12, 6]].forEach((q, i) => {
      s.props.push({ kind: 'yl2PnDiscRack', x: q[0], y: q[1], w: 8, h: 4, seed: i });
      fillSolid(s, { x: q[0], y: q[1], w: 8, h: 3 });
    });
    /* ES5 主机展示柜 */
    s.props.push({ kind: 'yl2PnEs5', x: 21, y: 6, w: 8, h: 6 });
    fillSolid(s, { x: 21, y: 6, w: 8, h: 5 });
    /* 试玩电视（KOF 画面）/ 海报 / 收银台 / KOF 终端 */
    s.props.push({ kind: 'yl2PnTv', x: 12, y: 12, w: 8, h: 4 });
    fillSolid(s, { x: 12, y: 12, w: 8, h: 2 });
    s.props.push({ kind: 'yl2PnPoster', x: 2, y: 1, w: 13, h: 3 });
    s.props.push({ kind: 'yl2PnPoster', x: 18, y: 1, w: 12, h: 3, es5: true });
    s.props.push({ kind: 'yl2WdCounter', x: 21, y: 15, w: 9, h: 2, paynow: true });
    fillSolid(s, { x: 21, y: 15, w: 9, h: 2 });
    s.props.push({ kind: 'kofCab', x: 4, y: 15, w: 3, h: 3 });
    /* 交互点 */
    P(s, 'counter', 'counter', 25, 18, '🛒 收银台 · 买 KOF 实体光碟 / ES5 主机');
    P(s, 'kofGame', 'kofGame', 5, 18, '🥊 店内试玩 · 拳皇吴铭玄在线对战终端');
    P(s, 'pnDisc', 'sign', 7, 9, '💿 拳皇吴铭玄 实体光碟版 · 需 ES5 主机');
    P(s, 'pnEs5', 'sign', 25, 11, '🎮 EnjoyStation 5 · 买回家装电视柜就能玩');
    P(s, 'exit', 'exit', 16, 17, '⬅ 走出游趣 · 回到迂龙路');
    NPC(s, '游趣店员', '#5b4fb3', 24, 14, null);
    NPC(s, '试玩的客人', '#e2564d', 15, 16, null);
    return s;
  }

  /* ---- 室内绘制 ---- */
  /* ================================================================
     v3.18.1 · 霍尔德比室内精绘：分区导视 / 吊牌 / 价签 / 促销立牌 /
     玻璃橱窗反光 / 购物篮堆 / 一米线 / POS 收银 / 真人模特 / 镜中主角。
     prop 仍走 yl2Wd* 前缀，场景 id 与旧交互点一个不改。
     ================================================================ */
  const ZONE = {
    top:    { cn: '上衣', en: 'TOPS',      no: 'A', col: '#4caf7d', price: '¥12 起' },
    bottom: { cn: '下装', en: 'BOTTOMS',   no: 'B', col: '#4b8fb5', price: '¥24 起' },
    hat:    { cn: '帽子', en: 'HEADWEAR',  no: 'C', col: '#d99b1f', price: '¥14 起' },
    shoes:  { cn: '鞋子', en: 'SHOES',     no: 'D', col: '#b62026', price: '¥18 起' },
    belt:   { cn: '腰带', en: 'BELTS',     no: 'E', col: '#8a6a3e', price: '¥14 起' },
    acc:    { cn: '配饰', en: 'ACCESSORY', no: 'F', col: '#c05b86', price: '¥22 起' }
  };
  const ZCL = ['#e89ab0', '#e2564d', '#d99b1f', '#4caf7d', '#4fb8a8', '#4b8fb5',
               '#5b4fb3', '#8f4b6b', '#6b6b8c', '#f4f1e4', '#26263a', '#c2a878'];
  const zoneOf = k => ZONE[k] || ZONE.top;
  /* 按分区摆一排货架：1F 六区全覆盖，2F 是精选复刻 */
  const RACK_SLOTS_1 = ['top', 'top', 'bottom', 'shoes', 'hat',
                        'bottom', 'acc', 'belt', 'shoes', 'top'];
  const RACK_SLOTS_2 = ['top', 'acc', 'top', 'bottom', 'shoes',
                        'hat', 'belt', 'acc', 'top', 'bottom'];

  function wdFloor(ctx, x, y, w, h, floor, t) {
    grad(ctx, x, y, w, h, '#f2ecdd', '#ded4be');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) {
      const odd = (i / 16 + j / 16) % 2;
      R(ctx, x + i, y + j, 15, 15, odd ? '#efe8d8' : '#e5ddca');
      R(ctx, x + i, y + j, 15, 1, 'rgba(255,255,255,.58)');
      R(ctx, x + i, y + j, 1, 15, 'rgba(255,255,255,.30)');
      L(ctx, x + i, y + j + 15, x + i + 15, y + j + 15, 'rgba(150,128,96,.16)', 1);
      L(ctx, x + i + 15, y + j, x + i + 15, y + j + 15, 'rgba(150,128,96,.14)', 1);
    }
    dots(ctx, x, y, w, h, 'rgba(120,100,70,.07)', 5, .92);
    /* 五盏灯下的暖光斑 */
    for (let i = 0; i < 5; i++) {
      const lx = x + (4 + i * 8) * T + 3 * T;
      const g = ctx.createRadialGradient(lx, y + 9 * T, 8, lx, y + 9 * T, 7 * T);
      g.addColorStop(0, 'rgba(255,238,186,.20)'); g.addColorStop(1, 'rgba(255,238,186,0)');
      ctx.fillStyle = g; ctx.fillRect(lx - 7 * T, y + 2 * T, 14 * T, 14 * T);
    }
    /* 两条逛购动线：金色虚线 + 分区提示 */
    [9, 16].forEach((ty, k) => {
      const ly = y + ty * T;
      R(ctx, x + T, ly, w - 2 * T, 1, 'rgba(200,160,90,.38)');
      for (let i = 0; i < w; i += 24) R(ctx, x + i, ly - 1, 10, 3, 'rgba(255,210,90,.55)');
      X(ctx, k === 0 ? '◀  A / B / C 区  ·  自助挑选' : '◀  D / E / F 区  ·  试穿免费',
        x + 2 * T, ly - 9, 5, 'rgba(120,96,60,.78)');
    });
    /* 入口欢迎地毯 */
    const mx = x + 13 * T, my = y + 22.2 * T;
    R(ctx, mx - 1, my - 1, 14 * T + 2, 22, '#8a3a3a');
    R(ctx, mx, my, 14 * T, 20, '#a8413f');
    F(ctx, mx + 3, my + 3, 14 * T - 6, 14, '#d8b25a', 1);
    X(ctx, 'WELCOME · HONER WARDROBE', mx + 7 * T, my + 6, 7, '#ffe6a0', 'center', true);
    X(ctx, floor === 2 ? '2F 礼服精选' : '1F 男女装 · 自助挑选',
      mx + 7 * T, my + 14, 5, 'rgba(255,230,160,.88)', 'center');
    if (t && t.night) R(ctx, x, y, w, h, 'rgba(20,24,50,.08)');
  }

  function wdWall(ctx, x, y, w, h, floor, t) {
    const wallH = 3 * T;
    grad(ctx, x, y, w, wallH, '#f8f4ea', '#e9e2d2');
    for (let i = 0; i < w; i += 2 * T) {
      R(ctx, x + i, y, 2, wallH, 'rgba(160,135,95,.20)');
      R(ctx, x + i + 2, y, 1, wallH, 'rgba(255,255,255,.55)');
    }
    R(ctx, x, y + wallH - 5, w, 5, '#c9b071');
    R(ctx, x, y + wallH - 2, w, 2, '#8a6540');
    /* 品牌 LOGO 墙 */
    R(ctx, x + 8, y + 6, 9 * T, 30, '#2a2a5e');
    F(ctx, x + 8, y + 6, 9 * T, 30, GOLDD, 1);
    X(ctx, 'HONER', x + 8 + 4.5 * T, y + 11, 10, GOLD2, 'center', true);
    X(ctx, 'WARDROBE', x + 8 + 4.5 * T, y + 24, 6, '#c3bfff', 'center');
    /* 楼层分区导视牌：六格色块，跟货架吊牌一一对应 */
    const bx = x + 18 * T, bw = 20 * T;
    R(ctx, bx, y + 6, bw, 30, 'rgba(255,255,255,.80)');
    F(ctx, bx, y + 6, bw, 30, '#c9b071', 1);
    X(ctx, floor === 1 ? '1F  FLOOR GUIDE' : '2F  SELECTION', bx + 4, y + 9, 5, '#6b5433', 'left', true);
    Object.keys(ZONE).forEach((k, i) => {
      const z = ZONE[k], cw = (bw - 12) / 6;
      R(ctx, bx + 4 + i * cw, y + 17, cw - 3, 13, z.col);
      X(ctx, z.no + ' ' + z.cn, bx + 4 + i * cw + (cw - 3) / 2, y + 19, 5, '#fff', 'center', true);
    });
    /* 玻璃外墙：街景剪影 + 窗框 + 斜反光 */
    const gy = y + 6, gh = wallH - 12;
    R(ctx, x + 2, gy, w - 4, gh, '#3b5a78');
    for (let i = 0; i < w - 6; i += 4 * T) {
      const gx = x + 4 + i;
      grad(ctx, gx, gy, 4 * T - 6, gh, 'rgba(182,218,240,.72)', 'rgba(48,88,128,.55)');
      for (let b = 0; b < 4; b++) {
        const bh = 8 + ((i / (4 * T) + b * 3) % 5) * 4;
        R(ctx, gx + 6 + b * 14, gy + gh - bh, 9, bh, 'rgba(52,72,102,.38)');
      }
      L(ctx, gx + 4, gy + gh - 8, gx + 4 * T - 10, gy + 4, 'rgba(255,255,255,.32)', 2);
      F(ctx, gx, gy, 4 * T - 6, gh, 'rgba(255,255,255,.16)', 1);
    }
    for (let i = 0; i <= w; i += 4 * T) R(ctx, x + i, gy, 2, gh, '#d8cdb4');
    /* 下墙踢脚 */
    R(ctx, x, y + h - 2 * T, w, 2 * T, '#ddd5c2');
    R(ctx, x, y + h - 2 * T, w, 3, '#c9b071');
  }

  function wdLamp(ctx, x, y, w, h, t) {
    R(ctx, x - 2, y - 2, w + 4, 3, '#c9b071');
    R(ctx, x, y, w, 3, '#f6fbff'); R(ctx, x, y, w, 1, '#fff');
    const g = ctx.createLinearGradient(x, y + 3, x, y + 3 + 6 * T);
    g.addColorStop(0, 'rgba(255,240,196,.22)'); g.addColorStop(1, 'rgba(255,240,196,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 3); ctx.lineTo(x + w - 2, y + 3);
    ctx.lineTo(x + w + 3 * T, y + 3 + 6 * T); ctx.lineTo(x - 3 * T, y + 3 + 6 * T); ctx.fill();
    if (t && t.night) R(ctx, x - 3, y + 3, w + 6, 12, 'rgba(255,235,170,.12)');
  }

  function wdZone(ctx, p) {
    const x = p.x * T, y = p.y * T, w = (p.w || 6) * T;
    const z = zoneOf(p.slot);
    R(ctx, x + 1, y + 2, w, 16, 'rgba(30,24,16,.28)');
    R(ctx, x, y, w, 16, z.col);
    R(ctx, x, y, w, 2, 'rgba(255,255,255,.55)');
    R(ctx, x, y + 14, w, 2, 'rgba(0,0,0,.20)');
    X(ctx, z.no + ' · ' + z.cn, x + 5, y + 3, 7, '#fff', 'left', true);
    X(ctx, z.en, x + w - 5, y + 4, 5, 'rgba(255,255,255,.88)', 'right');
  }

  function wdRack(ctx, x, y, w, h, seed, t, slot) {
    const z = zoneOf(slot);
    R(ctx, x + 3, y + 4, w, h, 'rgba(70,50,32,.26)');
    R(ctx, x, y, w, h, '#7b5838'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#c9a97e');
    R(ctx, x + 2, y + 2, w - 4, 3, '#e8d3ad');
    R(ctx, x + 2, y + h - 4, w - 4, 2, '#6b4a2f');
    const rows = 3, rowH = (h - 12) / rows;
    for (let r = 0; r < rows; r++) {
      const ry = y + 6 + r * rowH;
      R(ctx, x + 3, ry + rowH - 1, w - 6, 1, '#6b4a2f');
      for (let i = 0; i < 6; i++) {
        const cw = (w - 10) / 6, cx = x + 4 + i * cw;
        const col = ZCL[(seed * 5 + r * 3 + i) % ZCL.length];
        R(ctx, cx, ry + 1, cw - 2, rowH - 3, col);
        R(ctx, cx, ry + 1, cw - 2, 2, 'rgba(255,255,255,.42)');
        R(ctx, cx + 2, ry + 2, 4, 1, 'rgba(255,255,255,.30)');
        L(ctx, cx + 1, ry + 5, cx + cw - 3, ry + 5, 'rgba(0,0,0,.14)', 1);
        if (i % 2 === 0) R(ctx, cx + 3, ry + 7, cw - 8, 1, 'rgba(255,255,255,.22)');
      }
    }
    /* 价签 */
    R(ctx, x + w - 15, y + h - 11, 14, 9, '#f4f1e4');
    F(ctx, x + w - 15, y + h - 11, 14, 9, '#c9b071', 1);
    X(ctx, z.price, x + w - 8, y + h - 9, 5, '#b62026', 'center', true);
    /* 吊牌挂杆 */
    R(ctx, x + 1, y - 7, w - 2, 2, '#8a97a4');
    R(ctx, x + w / 2 - 1, y - 7, 2, 7, '#8a97a4');
  }

  function wdHanger(ctx, x, y, w, h, seed, slot) {
    const z = zoneOf(slot);
    R(ctx, x, y + 2, w, 3, '#8a97a4'); R(ctx, x, y + 2, w, 1, '#d8e0e8');
    R(ctx, x + 2, y, 2, 5, '#8a97a4'); R(ctx, x + w - 4, y, 2, 5, '#8a97a4');
    const n = Math.max(4, Math.floor(w / 14)), gh = h - 8;
    for (let i = 0; i < n; i++) {
      const gx = x + 4 + i * (w - 8) / n, col = ZCL[(seed * 2 + i * 3) % ZCL.length];
      L(ctx, gx + 5, y + 3, gx + 5, y + 6, '#d8d4c0', 1);
      L(ctx, gx + 5, y + 6, gx + 1, y + 9, '#d8d4c0', 1);
      L(ctx, gx + 5, y + 6, gx + 9, y + 9, '#d8d4c0', 1);
      R(ctx, gx, y + 9, 11, gh, col);
      R(ctx, gx + 4, y + 8, 3, 2, 'rgba(255,255,255,.55)');
      R(ctx, gx - 2, y + 11, 3, 9, col); R(ctx, gx + 10, y + 11, 3, 9, col);
      R(ctx, gx, y + 9, 11, 1, 'rgba(255,255,255,.32)');
      L(ctx, gx + 5, y + 12, gx + 5, y + 9 + gh, 'rgba(0,0,0,.12)', 1);
      R(ctx, gx + 11, y + 12, 4, 5, '#f4f1e4');
      X(ctx, z.no, gx + 13, y + 13, 4, '#b62026', 'center', true);
    }
  }

  function wdTable(ctx, x, y, w, h) {
    R(ctx, x + 3, y + 5, w, h, 'rgba(70,50,32,.26)');
    R(ctx, x, y, w, h, '#8a6540'); R(ctx, x + 1, y + 1, w - 2, h - 2, '#e2cba4');
    R(ctx, x + 1, y + 1, w - 2, 3, '#f4e2bd'); R(ctx, x, y + h - 4, w, 4, '#6b4a2f');
    for (let r = 0; r < 4; r++) {
      const n = 4 - r, cw = (w - 12) / 4;
      for (let i = 0; i < n; i++) {
        const cx = x + 6 + i * cw + r * cw / 2, cy = y + 5 + r * 7;
        const col = ZCL[(r * 3 + i * 2) % ZCL.length];
        R(ctx, cx, cy, cw - 3, 6, col);
        R(ctx, cx, cy, cw - 3, 1, 'rgba(255,255,255,.55)');
        R(ctx, cx + 2, cy + 1, 4, 1, 'rgba(255,255,255,.35)');
        L(ctx, cx, cy + 6, cx + cw - 3, cy + 6, 'rgba(0,0,0,.18)', 1);
      }
    }
    const px = x + w / 2 - 14;
    R(ctx, px, y - 14, 28, 13, '#b62026'); F(ctx, px, y - 14, 28, 13, GOLDD, 1);
    X(ctx, '今日推荐', px + 14, y - 12, 6, '#fff3c4', 'center', true);
    X(ctx, 'STAFF PICK', px + 14, y - 6, 4, 'rgba(255,230,160,.9)', 'center');
    R(ctx, x + w / 2 - 1, y - 1, 2, 3, '#8a6540');
    R(ctx, x + w / 2 - 9, y + h - 10, 18, 8, '#f4f1e4');
    X(ctx, '¥128', x + w / 2, y + h - 9, 5, '#b62026', 'center', true);
  }

  function wdMannequin(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 2) * T, h = (p.h || 3) * T;
    const slot = p.slot || 'top', seed = p.seed || 0;
    const g = ctx.createRadialGradient(x + w / 2, y - 10, 2, x + w / 2, y + h / 2, w * 2.2);
    g.addColorStop(0, 'rgba(255,240,198,.30)'); g.addColorStop(1, 'rgba(255,240,198,0)');
    ctx.fillStyle = g; ctx.fillRect(x - w, y - 20, w * 3, h + 30);
    R(ctx, x + 2, y + h - 5, w + 2, 5, '#8a6540');
    R(ctx, x + 4, y + h - 4, w - 2, 2, '#e2cba4');
    /* 模特穿的就是衣柜里能买到的那一件，跟预览同一个绘制引擎 */
    const pool = (PC.AvatarData && PC.AvatarData.inSlot(slot)) || [];
    const pick = pool[seed % Math.max(1, pool.length)];
    const eq = { top: '', bottom: '', hat: '', shoes: '', belt: '', acc: '',
                 hair: 'hair_bob', hairColor: 'hc_black' };
    if (pick) eq[slot] = pick.id;
    if (!eq.top) eq.top = 'top_tee';
    if (!eq.bottom) eq.bottom = 'bottom_jeans';
    if (!eq.shoes) eq.shoes = 'shoes_canvas';
    const sc = Math.max(1.4, Math.min(w / 14, h / 20));
    try {
      PC.Avatar.paint(ctx, x + w / 2 - 6 * sc, y + h - 17 * sc, 0, 0,
        { gender: seed % 2 ? 'f' : 'm', eq, skin: '#e8c9a0' }, sc);
    } catch (e) { }
    R(ctx, x - 4, y + h + 2, w + 8, 9, '#2a2a5e');
    X(ctx, 'STAFF PICK', x + w / 2, y + h + 3, 5, GOLD2, 'center', true);
  }

  function wdMirror(ctx, p) {
    const x = p.x * T, y = p.y * T, w = (p.w || 2) * T, h = (p.h || 4) * T;
    R(ctx, x + 2, y + 3, w, h, 'rgba(60,44,28,.28)');
    R(ctx, x, y, w, h, '#c9b071'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#a9c8d8');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, '#dbeef4', '#8fb4c8');
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, h - 4); ctx.clip();
    const sc = Math.min(w / 16, h / 20);
    try {
      const a = PC.Avatar.state();
      PC.Avatar.paint(ctx, x + w / 2 - 6 * sc, y + h / 2 - 8 * sc, 0, 0,
        { eq: a.eq, gender: a.gender, skin: '#f2c39a' }, sc);
    } catch (e) { }
    L(ctx, x + 4, y + h - 6, x + w - 5, y + 4, 'rgba(255,255,255,.42)', 2);
    R(ctx, x + 2, y + 2, w - 4, 2, 'rgba(255,255,255,.60)');
    ctx.restore();
    F(ctx, x, y, w, h, '#e6d3a8', 1);
    X(ctx, '全身镜', x + w / 2, y + h + 2, 5, '#6b5433', 'center');
  }

  function wdFitting(ctx, x, y, w, h, idx, t) {
    const used = Math.floor((t.time || 0) / 4) % 3 === idx;
    R(ctx, x + 2, y + 2, w, h, 'rgba(60,40,28,.28)');
    R(ctx, x, y, w, h, '#7b5838'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#c9a97e');
    const col = used ? '#a8413f' : (idx === 1 ? '#3b5a8f' : '#4c7a6b');
    R(ctx, x + 3, y + 4, w - 6, h - 7, col);
    for (let i = 0; i < 6; i++) {
      const dx = x + 4 + i * (w - 8) / 6;
      L(ctx, dx, y + 4, dx, y + h - 3, 'rgba(255,255,255,.16)', 1);
      L(ctx, dx + 1, y + 4, dx + 1, y + h - 3, 'rgba(50,26,16,.22)', 1);
    }
    R(ctx, x + 3, y + h - 8, w - 6, 3, 'rgba(0,0,0,.18)');
    R(ctx, x, y - 6, w, 6, '#2a2a3a');
    X(ctx, used ? '使用中' : '试衣间', x + w / 2, y - 6, 5, used ? '#ff9a8a' : '#fff3c4', 'center', true);
    O(ctx, x + w - 4, y - 3, 1.8, used ? '#ff4a3a' : '#7fffa8');
    R(ctx, x + w / 2 - 1, y + 4, 2, h - 7, 'rgba(0,0,0,.18)');
    R(ctx, x - 2, y + h, w + 4, 4, 'rgba(160,120,70,.35)');
    X(ctx, 'FITTING ' + (idx + 1), x + w / 2, y + h + 1, 5, '#5a4a3a', 'center');
  }

  function wdEsc(ctx, x, y, w, h, up, t) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(60,44,28,.26)');
    R(ctx, x, y, w, h, '#2c3440');
    R(ctx, x + 3, y + 3, w - 6, h - 6, '#4a5462');
    const step = 5, off = ((t.time || 0) * (up ? 16 : -16)) % step;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, w - 8, h - 8); ctx.clip();
    for (let i = -2; i < h / step + 2; i++) {
      const yy = y + i * step + (off < 0 ? off + step : off);
      R(ctx, x + 4, yy, w - 8, 2, '#6c7989'); R(ctx, x + 4, yy + 2, w - 8, 1, '#252d38');
    }
    ctx.restore();
    R(ctx, x, y, 3, h, GOLD); R(ctx, x + w - 3, y, 3, h, GOLD);
    R(ctx, x + 3, y + 3, w - 6, 2, '#c9b071');
    X(ctx, up ? '▲ 2F' : '▼ 1F', x + w / 2, y + h / 2 - 5, 7, '#fff3c4', 'center', true);
    O(ctx, x + w / 2 - 8, y + 3, 1.5, Math.floor((t.time || 0) * 2) % 2 ? '#8fffc0' : '#3a7a58');
  }

  function wdCounter(ctx, x, y, w, h, opt, t) {
    opt = opt || {};
    R(ctx, x + 3, y + 5, w, h, 'rgba(50,34,22,.30)');
    R(ctx, x, y, w, h, opt.paynow ? '#2a2a5e' : '#7b5838');
    R(ctx, x + 2, y + 2, w - 4, h - 4, opt.paynow ? '#3b3b8f' : '#c9a97e');
    R(ctx, x + 2, y + 2, w - 4, 3, 'rgba(255,255,255,.42)');
    R(ctx, x + 2, y + h - 5, w - 4, 3, 'rgba(0,0,0,.18)');
    /* POS 屏 + 键盘 + 扫码枪 + 正在吐出的小票 */
    R(ctx, x + 5, y - 11, 11, 11, '#2b3442'); R(ctx, x + 6, y - 10, 9, 6, '#7fe0c8');
    R(ctx, x + 6, y - 3, 9, 2, '#1b2430');
    R(ctx, x + 17, y - 6, 5, 3, '#3b4655'); R(ctx, x + 21, y - 7, 2, 4, '#8a97a4');
    R(ctx, x + 24, y - 9, 4, 7, '#f4f1e4'); R(ctx, x + 25, y - 8, 2, 5, 'rgba(0,0,0,.12)');
    /* 购物袋堆 */
    [0, 1, 2].forEach(i => {
      const bx = x + w - 20 + i * 6;
      R(ctx, bx, y - 8 - i * 2, 6, 8 + i * 2, '#e8dcc0');
      R(ctx, bx + 1, y - 9 - i * 2, 4, 2, '#8a6540');
      X(ctx, 'H', bx + 3, y - 5 - i * 2, 4, '#a8413f', 'center', true);
    });
    /* 会员立牌 */
    R(ctx, x + w / 2 - 11, y - 13, 22, 10, '#2a2a5e');
    F(ctx, x + w / 2 - 11, y - 13, 22, 10, GOLDD, 1);
    X(ctx, 'MEMBER', x + w / 2, y - 12, 5, GOLD2, 'center', true);
    X(ctx, opt.paynow ? 'PAY NOW · CHECKOUT' : 'HONER WARDROBE · CASHIER',
      x + w / 2, y + 5, 6, '#fff3c4', 'center', true);
    O(ctx, x + w - 4, y + 4, 1.5, Math.floor((t.time || 0) * 2) % 2 ? '#7fffa8' : '#2a6a48');
  }

  function wdBasket(ctx, x, y, w, h) {
    R(ctx, x + 1, y + 3, w, h, 'rgba(50,34,22,.26)');
    for (let i = 0; i < 3; i++) {
      R(ctx, x + i, y + 2 - i * 3, w - i * 2, 7, '#a8815a');
      R(ctx, x + i + 1, y + 3 - i * 3, w - i * 2 - 2, 5, '#e2cba4');
      for (let j = 0; j < 3; j++) R(ctx, x + i + 2 + j * 5, y + 3 - i * 3, 1, 5, '#a8815a');
      R(ctx, x + i + 2, y - i * 3, w - i * 2 - 4, 2, '#8a6540');
    }
    R(ctx, x + w + 3, y - 4, 10, 14, '#e8dcc0'); R(ctx, x + w + 4, y - 6, 8, 2, '#8a6540');
    X(ctx, 'H', x + w + 8, y, 5, '#a8413f', 'center', true);
  }

  function wdPoster(ctx, x, y, w, h, floor) {
    R(ctx, x + 2, y + 2, w, h, 'rgba(20,20,40,.30)');
    R(ctx, x, y, w, h, '#16202c'); F(ctx, x, y, w, h, GOLDD, 2);
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#2a2a5e');
    X(ctx, floor === 1 ? '换季 NEW ARRIVAL' : '2F 礼服精选',
      x + 5, y + 5, 9, GOLD2, 'left', true);
    X(ctx, floor === 1 ? '56 件可试穿 · 买下即穿上' : 'UPSTAIRS HONOR! · STAFF PICK',
      x + 5, y + 19, 6, '#9fd0ff');
    O(ctx, x + w - 16, y + h / 2, 10, '#b62026');
    X(ctx, 'SALE', x + w - 16, y + h / 2 - 4, 5, '#fff3c4', 'center', true);
    X(ctx, 'NEW', x + w - 16, y + h / 2 + 2, 5, '#fff3c4', 'center', true);
  }

  function wdSale(ctx, p) {
    const x = p.x * T, y = p.y * T, w = (p.w || 3) * T, h = (p.h || 4) * T;
    R(ctx, x + 2, y + 3, w, h, 'rgba(40,28,18,.26)');
    R(ctx, x, y + h - 6, w, 6, '#7b5838');
    R(ctx, x + 2, y - 2, w - 4, h, '#f4f1e4');
    F(ctx, x + 2, y - 2, w - 4, h, '#a8413f', 2);
    R(ctx, x + 2, y - 2, w - 4, 9, '#a8413f');
    X(ctx, p.title || 'SALE', x + w / 2, y, 6, '#fff3c4', 'center', true);
    X(ctx, p.line1 || '自助挑选', x + w / 2, y + 14, 5, '#3b3b8f', 'center', true);
    X(ctx, p.line2 || '试穿免费', x + w / 2, y + 22, 5, '#6b5433', 'center');
    X(ctx, p.line3 || '买下即存档', x + w / 2, y + 30, 5, '#6b5433', 'center');
    R(ctx, x + w - 10, y + h - 20, 8, 14, '#ffd25a');
    X(ctx, '¥', x + w - 6, y + h - 18, 6, '#b62026', 'center', true);
  }

  function wdLine(ctx, p) {
    const x = p.x * T, y = p.y * T, w = (p.w || 8) * T;
    for (let i = 0; i < 3; i++) R(ctx, x, y + i * 8, w, 2, 'rgba(200,160,90,.55)');
    X(ctx, '请在此排队 · ONE LINE', x + w / 2, y + 26, 5, 'rgba(120,96,60,.80)', 'center');
  }

  function wdDisplay(ctx, p) {
    const x = p.x * T, y = p.y * T, w = (p.w || 8) * T, h = (p.h || 3) * T;
    R(ctx, x + 2, y + 3, w, h, 'rgba(40,28,18,.26)');
    R(ctx, x, y, w, h, '#8a6540'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#dbe8ee');
    grad(ctx, x + 2, y + 2, w - 4, h - 4, 'rgba(224,240,246,.88)', 'rgba(120,166,188,.55)');
    const cols = ['#8f3a56', '#5b4fb3', '#3d9a94', '#b5503c'];
    for (let i = 0; i < 4; i++) {
      const cx = x + 8 + i * (w - 18) / 4;
      R(ctx, cx, y + 8, 12, h - 16, cols[i]);
      R(ctx, cx, y + 8, 12, 2, 'rgba(255,255,255,.45)');
      R(ctx, cx + 5, y + 9, 1, h - 18, 'rgba(255,255,255,.30)');
      R(ctx, cx + 3, y + h - 12, 6, 4, '#ffd25a');
    }
    L(ctx, x + 4, y + h - 4, x + w - 6, y + 4, 'rgba(255,255,255,.45)', 2);
    F(ctx, x, y, w, h, GOLDD, 2);
    X(ctx, '2F 限定 · GLASS CASE', x + w / 2, y + h + 2, 5, '#6b5433', 'center');
  }

  function wdPeople(ctx, x, y, w, h, t) {
    const folks = [[8, 9, 0], [13, 12, 1], [22, 9, 2], [28, 12, 3], [35, 16, 4], [6, 16, 5]];
    folks.forEach((q, i) => {
      const px = x + q[0] * T + Math.sin((t.time || 0) + i) * 1.5, py = y + q[1] * T;
      const col = CL[q[2]];
      R(ctx, px + 2, py + 11, 7, 2, 'rgba(70,50,32,.20)');
      O(ctx, px, py - 6, 2.6, '#e8c9a0');
      R(ctx, px - 2, py - 3, 5, 9, col);
      R(ctx, px - 2, py - 3, 5, 2, 'rgba(255,255,255,.28)');
      R(ctx, px - 2, py + 6, 2, 5, '#3a3a42'); R(ctx, px + 1, py + 6, 2, 5, '#3a3a42');
      if (i % 3 === 0) {          /* 把衣服比在身前 */
        R(ctx, px + 4, py - 2, 6, 8, ZCL[i % ZCL.length]);
        R(ctx, px + 4, py - 2, 6, 1, 'rgba(255,255,255,.40)');
      } else if (i % 3 === 1) {   /* 提着购物袋 */
        R(ctx, px + 5, py + 2, 7, 7, '#e8dcc0'); R(ctx, px + 6, py, 5, 2, '#8a6540');
      } else {                     /* 推着购物篮 */
        R(ctx, px + 5, py + 4, 7, 5, '#a8815a');
        for (let k = 0; k < 3; k++) R(ctx, px + 6 + k * 2, py + 4, 1, 5, '#e2cba4');
      }
    });
  }

  /* 2F 限定：礼服展示台（一排立起来的礼服 + 金色吊牌） */
  function wdGown(ctx, x, y, w, h) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(80,60,40,.22)');
    R(ctx, x, y, w, h, '#8a6540'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#e2cba4');
    const n = Math.max(2, Math.floor(w / 16));
    for (let i = 0; i < n; i++) {
      const gx = x + 5 + i * (w - 10) / n;
      const col = ['#c05b86', '#5b4fb3', '#b5503c', '#3d9a94'][i % 4];
      O(ctx, gx + 5, y + 5, 2.4, '#e8c9a0');
      R(ctx, gx + 2, y + 8, 7, 14, col);
      R(ctx, gx, y + 18, 11, 8, col);
      R(ctx, gx + 5, y + 9, 1, 21, 'rgba(255,255,255,.35)');
      R(ctx, gx + 2, y + 8, 7, 1, GOLD2);
    }
    R(ctx, x + w - 22, y - 6, 22, 7, '#b62026'); F(ctx, x + w - 22, y - 6, 22, 7, GOLDD, 1);
    X(ctx, '2F 限定', x + w - 11, y - 5, 5, '#fff3c4', 'center', true);
  }

  /* ---- 游趣室内 ---- */
  function pnFloor(ctx, x, y, w, h) {
    R(ctx, x, y, w, h, '#2a2a4e');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16) {
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#30305a' : '#262648');
      R(ctx, x + i, y + j, 15, 1, 'rgba(195,191,255,.10)');
    }
    dots(ctx, x, y, w, h, 'rgba(200,190,255,.08)', 11, .88);
  }
  function pnWall(ctx, x, y, w, h) {
    R(ctx, x, y, w, 3 * T, '#1b1c3a');
    R(ctx, x, y + 3 * T - 4, w, 4, '#c3bfff');
    for (let i = 0; i < w; i += 32) R(ctx, x + i, y + 4, 2, 3 * T - 10, '#3b3b8f');
    X(ctx, 'PAY NOW 游趣  ·  INFINITY LIVES', x + w / 2, y + 10, 10, '#ffd25a', 'center', true);
  }
  function pnLamp(ctx, x, y, w, h) {
    R(ctx, x, y, w, 3, '#c3bfff'); R(ctx, x + 1, y + 3, w - 2, 8, 'rgba(195,191,255,.10)');
  }
  function pnDiscRack(ctx, x, y, w, h, seed) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.35)');
    R(ctx, x, y, w, h, '#3b3b5e'); R(ctx, x + 2, y + 2, w - 4, h - 4, '#5b4fb3');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
      const dx = x + 4 + i * (w - 8) / 6, dy = y + 4 + r * (h - 8) / 2;
      const cw = (w - 10) / 6;
      R(ctx, dx, dy, cw, (h - 10) / 2, '#b62026');
      R(ctx, dx + 1, dy + 1, cw - 2, (h - 10) / 2 - 2, (seed + r + i) % 2 ? '#e2564d' : '#8f1f20');
      X(ctx, 'KOF', dx + cw / 2, dy + 4, 5, '#fff3c4', 'center', true);
      R(ctx, dx, dy, 2, (h - 10) / 2, '#5a1010');
    }
    R(ctx, x + w - 16, y + h - 8, 14, 7, '#f4f1e4');
    X(ctx, '¥198', x + w - 9, y + h - 7, 5, '#b62026', 'center', true);
  }
  function pnEs5(ctx, x, y, w, h, t) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.40)');
    R(ctx, x, y, w, h, '#12162c'); F(ctx, x, y, w, h, '#c3bfff', 1);
    /* 玻璃展柜 */
    grad(ctx, x + 3, y + 3, w - 6, h - 8, 'rgba(160,200,240,.22)', 'rgba(40,60,100,.20)', false);
    /* 白色 ES5 主机（两片弧板 + 黑芯 + 蓝灯） */
    const cx = x + w / 2, cy = y + h / 2;
    R(ctx, cx - 12, cy - 16, 8, 30, '#f0f3f6'); R(ctx, cx + 4, cy - 16, 8, 30, '#f0f3f6');
    R(ctx, cx - 4, cy - 14, 8, 26, '#1b2030');
    R(ctx, cx - 3, cy - 12, 1, 22, '#3f8fe0');
    R(ctx, cx - 13, cy - 17, 10, 2, '#fff'); R(ctx, cx + 3, cy - 17, 10, 2, '#fff');
    O(ctx, cx, cy + 9, 1.8, Math.floor((t.time || 0) * 2) % 2 ? '#7fc8ff' : '#2a5a90');
    /* 手柄 */
    R(ctx, x + 6, y + h - 14, 14, 6, '#2a2a3a'); R(ctx, x + 8, y + h - 15, 4, 2, '#4a4a6a');
    R(ctx, x + w - 20, y + h - 14, 14, 6, '#2a2a3a');
    X(ctx, 'ES5', cx, y + 4, 7, '#dff1ff', 'center', true);
    X(ctx, '¥2480', cx, y + h - 8, 6, GOLD2, 'center', true);
  }
  function pnTv(ctx, x, y, w, h, t) {
    R(ctx, x + 2, y + 3, w, h, 'rgba(0,0,0,.40)');
    R(ctx, x, y, w, h, '#0b0e22'); F(ctx, x, y, w, h, '#c3bfff', 1);
    R(ctx, x + 2, y + 2, w - 4, h - 6, '#1b2c48');
    /* 动态 KOF 画面格 */
    const off = ((t.time || 0) * 20) % 16;
    for (let i = 0; i < 4; i++) R(ctx, x + 4 + i * 14 + off, y + 6, 8, 3, 'rgba(255,210,120,.55)');
    X(ctx, 'KOF 吴铭玄 · DEMO', x + w / 2, y + h - 12, 6, '#ffcf6a', 'center', true);
    O(ctx, x + w - 5, y + h - 4, 1.4, '#7fffa8');
  }
  function pnPoster(ctx, x, y, w, h, es5) {
    R(ctx, x + 2, y + 2, w, h, 'rgba(0,0,0,.35)');
    R(ctx, x, y, w, h, es5 ? '#12325c' : '#8f1f20'); F(ctx, x, y, w, h, es5 ? '#8fd8ff' : '#ffd25a', 1);
    X(ctx, es5 ? 'EnjoyStation 5 · ES5' : '拳皇吴铭玄 · 实体光碟版', x + 4, y + 3, 7, '#fff3c4', 'left', true);
    X(ctx, es5 ? '买回家装电视柜就能玩' : 'KOF WUMINGXUAN · DISC EDITION', x + 4, y + 14, 6, es5 ? '#9fd0ff' : '#ffd0a0');
  }

  /* ---- 家里 ES5 主机（按拥有 / 安装 / 光碟状态变化） ---- */
  function es5Unit(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const night = t.night || false;
    /* 电视柜（一直有） */
    R(ctx, x + 2, y + h - 14, w - 2, 14, 'rgba(60,40,30,.28)');
    R(ctx, x, y + h - 18, w, 16, '#8a6540'); R(ctx, x + 2, y + h - 16, w - 4, 12, '#c9a97e');
    R(ctx, x, y + h - 18, w, 2, '#e6cfa8');
    if (!has('es5')) {
      /* 空位：预留的灰尘与一根手柄线 */
      R(ctx, x + 6, y + h - 26, w - 12, 1, 'rgba(255,255,255,.12)');
      X(ctx, '电视柜空位', x + w / 2, y + h - 30, 5, 'rgba(90,80,70,.55)', 'center');
      return;
    }
    if (!installed()) {
      /* 已买未装：包装纸箱 */
      R(ctx, x + 6, y + h - 46, w - 12, 28, '#c9a97e');
      R(ctx, x + 6, y + h - 46, w - 12, 3, '#e6cfa8');
      R(ctx, x + w / 2 - 2, y + h - 46, 4, 28, '#a8815a');
      X(ctx, 'ES5', x + w / 2, y + h - 40, 7, '#2a2a5e', 'center', true);
      X(ctx, '未拆箱', x + w / 2, y + h - 30, 5, '#5a4a3a', 'center');
      return;
    }
    /* 已安装：白色主机 + 蓝灯 + 手柄 + 光碟盒 */
    const cx = x + w / 2, cy = y + h - 30;
    R(ctx, cx - 10, cy - 12, 7, 22, '#f0f3f6'); R(ctx, cx + 3, cy - 12, 7, 22, '#f0f3f6');
    R(ctx, cx - 3, cy - 10, 6, 18, '#1b2030');
    R(ctx, cx - 2, cy - 8, 1, 14, '#3f8fe0');
    O(ctx, cx, cy + 6, 1.6, Math.floor((t.time || 0) * 2) % 2 ? '#7fc8ff' : '#2a5a90');
    if (has('kofDisc')) {
      R(ctx, x + 4, cy - 6, 10, 13, '#b62026'); R(ctx, x + 5, cy - 5, 8, 11, '#e2564d');
      X(ctx, 'KOF', x + 9, cy - 2, 5, '#fff3c4', 'center', true);
    }
    /* 手柄 ×2 */
    R(ctx, x + w - 16, cy + 2, 12, 6, '#2a2a3a'); R(ctx, x + w - 14, cy + 1, 3, 2, '#4a4a6a');
    R(ctx, x + 2, cy + 10, 12, 5, '#2a2a3a');
    /* 屏幕微光 */
    R(ctx, x + 4, y - 4, w - 8, 3, night ? 'rgba(120,190,255,.35)' : 'rgba(120,190,255,.18)');
    X(ctx, 'ES5', cx, cy + 12, 5, '#5a6d86', 'center', true);
  }

  /* 站前小广场：图纸右下的 S1 / S2 方向牌、站前钟与绿化（左侧半条） */
  function plazaSmall(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(ctx, x, y, w, h, '#c9c6b4');
    for (let j = 0; j < h; j += 16) for (let i = 0; i < w; i += 16)
      R(ctx, x + i, y + j, 15, 15, (i / 16 + j / 16) % 2 ? '#d5d1bd' : '#cbc8b6');
    R(ctx, x, y + 8, w, 2, 'rgba(255,255,255,.35)');
    /* 方向牌 */
    panelSmall(ctx, x + 3, y + 3, w - 6, 22, '#12325c', S1C());
    X(ctx, 'S1 线 谷园方向', x + w / 2, y + 5, 7, '#dff1ff', 'center', true);
    X(ctx, 'S2 线 中华门方向 · 换乘', x + w / 2, y + 15, 6, '#ffd0b8', 'center');
    /* 站前钟 + 绿化 + 护栏 */
    O(ctx, x + 14, y + 42, 8, '#e9eef4'); O(ctx, x + 14, y + 42, 6, '#fff');
    L(ctx, x + 14, y + 42, x + 14, y + 37, INK, 1); L(ctx, x + 14, y + 42, x + 18, y + 44, INK, 1);
    for (let i = 0; i < 3; i++) {
      const tx = x + 44 + i * 44;
      O(ctx, tx, y + 46, 6, '#3e7a4a'); O(ctx, tx - 2, y + 42, 4, '#4d8f58');
      R(ctx, tx - 1, y + 52, 2, 6, '#6a4a2a');
    }
    for (let i = 0; i < w; i += 12) { R(ctx, x + i, y + 30, 1, 5, '#a8b4be'); O(ctx, x + i, y + 30, 1.5, '#dfe7ee'); }
    R(ctx, x, y + 35, w, 2, '#e8d25a');
    X(ctx, '站前广场 · 迂龙路', x + w / 2, y + h - 10, 6, '#5a5f78', 'center', true);
  }

  /* ---------------- prop 分发 ---------------- */
  function prop(ctx, p, t) {
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    switch (p.kind) {
      case 'yl2TramCorridor': corridor(ctx, p, t); break;
      case 'yl2Court': court(ctx, p, t); break;
      case 'yl2MetroHq': metroHq(ctx, p, t); break;
      case 'yl2UnderpassGate': underpassGate(ctx, p, t); break;
      case 'yl2Graffiti': graffitiWall(ctx, p, t); break;
      case 'yl2FacadeWardrobe': facadeWardrobe(ctx, p, t); break;
      case 'yl2FacadePaynow': facadePaynow(ctx, p, t); break;
      case 'yl2Slogan': slogan(ctx, p, t); break;
      case 'yl2PlazaSmall': plazaSmall(ctx, p, t); break;
      case 'yl2WdFloor': wdFloor(ctx, x, y, w, h, p.floor, t); break;
      case 'yl2WdWall': wdWall(ctx, x, y, w, h, p.floor, t); break;
      case 'yl2WdLamp': wdLamp(ctx, x, y, w, h, t); break;
      case 'yl2WdZone': wdZone(ctx, p); break;
      case 'yl2WdRack': wdRack(ctx, x, y, w, h, p.seed || 0, t, p.slot); break;
      case 'yl2WdHanger': wdHanger(ctx, x, y, w, h, p.seed || 0, p.slot); break;
      case 'yl2WdTable': wdTable(ctx, x, y, w, h); break;
      case 'yl2WdMannequin': wdMannequin(ctx, p, t); break;
      case 'yl2WdMirror': wdMirror(ctx, p); break;
      case 'yl2WdFitting': wdFitting(ctx, x, y, w, h, p.idx || 0, t); break;
      case 'yl2WdEsc': wdEsc(ctx, x, y, w, h, p.up, t); break;
      case 'yl2WdCounter': wdCounter(ctx, x, y, w, h, { paynow: p.paynow, floor: p.floor }, t); break;
      case 'yl2WdBasket': wdBasket(ctx, x, y, w, h); break;
      case 'yl2WdPoster': wdPoster(ctx, x, y, w, h, p.floor); break;
      case 'yl2WdSale': wdSale(ctx, p); break;
      case 'yl2WdLine': wdLine(ctx, p); break;
      case 'yl2WdDisplay': wdDisplay(ctx, p); break;
      case 'yl2WdPeople': wdPeople(ctx, x, y, w, h, t); break;
      case 'yl2WdGown': wdGown(ctx, x, y, w, h); break;
      case 'yl2PnFloor': pnFloor(ctx, x, y, w, h); break;
      case 'yl2PnWall': pnWall(ctx, x, y, w, h); break;
      case 'yl2PnLamp': pnLamp(ctx, x, y, w, h); break;
      case 'yl2PnDiscRack': pnDiscRack(ctx, x, y, w, h, p.seed || 0); break;
      case 'yl2PnEs5': pnEs5(ctx, x, y, w, h, t); break;
      case 'yl2PnTv': pnTv(ctx, x, y, w, h, t); break;
      case 'yl2PnPoster': pnPoster(ctx, x, y, w, h, p.es5); break;
      case 'yl2Es5Unit': es5Unit(ctx, p, t); break;
      default: break;
    }
  }

  /* ---------------- 场景构建 ---------------- */
  function build(id) {
    if (id === 'wardrobe:2') return wardrobeFloorScene(2);
    if (id === 'wardrobe:1' || id === 'shop:y_wardrobe') return wardrobeFloorScene(1);
    if (id === 'shop:y_paynow') return paynowScene();
    return wardrobeFloorScene(1);
  }

  /* ================================================================
     七、玩法：站台买票上车 / 扶梯换层 / 试衣间 / 家里装 ES5 打拳皇
     ================================================================ */
  function tramRide(pt) {
    const St = PC.State, UI = PC.UI, d = St.d(), Main = PC.Main;
    const side = (pt && pt.side) === 'right' ? '② 右侧站台' : '① 左侧站台';
    const c = tramClock(PC.YulongV315._t || 0);
    UI.showDialog({
      title: '🚋 迂龙有轨电车 · ' + side,
      text: '两条钢轨竖着穿过街区，左右各一座雨棚站台。\n' +
        '票价 ¥2　·　LINE 1 / AIR L1　·　下一站 中华门 ZHONGHUA　·　海滩线终点 海滩站。\n' +
        '道口停车杆随列车进站落下，红灯亮起；车停稳后屏蔽门与车门对齐。\n' +
        '现金 ' + U.money(d.money) + '　·　' + c.label + '　·　下一班 ' + mmss(c.countdown),
      options: [
        { label: '🎫 买票上车 · 海滩线（¥2 · 11 分钟）', onPick: () => {
          if (d.money < 2) return '差两块钱，车已经叮当开过去了。';
          Main.rideTram('beach'); return '__close';
        } },
        { label: '🎫 买票坐一圈 · 中华门方向（¥2）', onPick: () => {
          if (d.money < 2) return '差两块钱，车已经叮当开过去了。';
          d.money -= 2; d.minute += 11;
          St.change('mood', 8); St.change('knowledge', 2);
          St.addItem('yTramTicket'); St.logMsg('在' + side + '买票，坐了一圈迂龙有轨电车 1号线 → 中华门方向');
          PC.Audio.sfx('coin'); St.save(); UI.updateHUD();
          return '叮当——沿着钢轨慢慢走了一圈，道口杆在车后抬了起来。心情 +8，学识 +2，电车票 +1';
        } },
        { label: '🕒 只看时刻表 / 道口信号', onPick: () => {
          setTimeout(() => UI.showDialog({
            title: '🕒 迂龙有轨 · 运行时刻',
            text: 'LINE 1 / AIR L1　·　迂龙有轨电车 1 号线\n' +
              '28 秒一轮：候车 → 进站（停车杆落下 / 红灯亮）→ 停站开门 → 关门离站 → 杆抬起。\n' +
              '站序：景迂路 → 迂龙路（本站）→ 中华门 → 癸年路 → 爱民路 → 沁公园 → 海滩站。\n' +
              '票价 ¥2　·　首班 06:00　·　末班 22:40　·　左右站台均可购票上车。',
            options: [{ label: '收好', onPick: () => '__close' }]
          }), 40);
          return '__close';
        } },
        { label: '先不上', onPick: () => '__close' }
      ]
    });
  }
  function wardrobeFloor(pt) {
    const to = (pt && pt.to) === 2 ? 2 : 1;
    PC.Main.setScene('wardrobe:' + to);
    PC.UI.toast(to === 2 ? '🛗 自动扶梯上 2F · 礼服 / 精选区' : '🛗 自动扶梯下 1F · 男女装自助挑选');
    PC.Audio.sfx('scene');
    PC.State.logMsg('霍尔德比：乘自动扶梯到 ' + to + 'F');
  }
  function fittingRoom(pt) {
    /* v3.18.0：不再只是弹一句「试了一件」，而是进独立试衣间场景；
       镜子点仍直接打开衣柜，方便随手换。 */
    if (PC.AvatarScenes && PC.AvatarScenes.enterFitting) PC.AvatarScenes.enterFitting(pt);
    else PC.AvatarUI.open('fitting');
  }
  function homeEs5() {
    const St = PC.State, UI = PC.UI, d = St.d();
    const hasEs5 = has('es5'), hasDisc = has('kofDisc'), ins = installed();
    if (!hasEs5) {
      UI.showDialog({
        title: '🎮 电视柜 · 空位',
        text: '电视柜上还空着一块，正好放得下一台主机。\n' +
          '迂龙路上排「PAY NOW 游趣」在卖 EnjoyStation 5 (ES5) 和拳皇吴铭玄实体光碟版。\n' +
          '买回家拆箱装好，就能在自家客厅打拳皇了。',
        options: [{ label: '记下地址，回头去买', onPick: () => '__close' }]
      });
      return;
    }
    if (!ins) {
      UI.showDialog({
        title: '📦 ES5 · 到货了，还没拆箱',
        text: '纸箱上印着 EnjoyStation 5，旁边躺着 ' + (hasDisc ? '一张拳皇吴铭玄实体光碟。' : '一根手柄线（光碟还没买）。') + '\n' +
          '拆箱、接上电视、插好手柄，大概十分钟。',
        options: [
          { label: '🔧 拆箱安装 ES5（心情 +6）', onPick: () => {
            d.flags = d.flags || {}; d.flags.es5Installed = true;
            St.change('mood', 6); PC.Audio.sfx('ok'); St.save(); UI.updateHUD();
            St.logMsg('在家拆箱安装 EnjoyStation 5 (ES5) 游戏机');
            setTimeout(() => PC.Main.setScene('home'), 60);
            return '接好线，蓝灯亮了。主机稳稳立在电视柜上 —— 心情 +6。';
          } },
          { label: '先放着', onPick: () => '__close' }
        ]
      });
      return;
    }
    if (!hasDisc) {
      UI.showDialog({
        title: '🎮 ES5 · 已安装',
        text: '主机蓝灯亮着，手柄就放在旁边，但光碟架是空的。\n' +
          '去「PAY NOW 游趣」买一张《拳皇吴铭玄 实体光碟版》放进机器就能开局。',
        options: [{ label: '知道了', onPick: () => '__close' }]
      });
      return;
    }
    UI.showDialog({
      title: '🥊 客厅 · ES5 × 拳皇吴铭玄 实体光碟版',
      text: '光碟推进去，电视亮起 KOF 吴铭玄的标题画面。\n' +
        '不用去电玩城，在家沙发上就能排位 / 约战 / 剧情 / 天梯。\n' +
        '实体光碟版 · DISC EDITION　·　安装状态：✓ 已装好',
      options: [
        { label: '▶ 启动拳皇吴铭玄（在家开打）', onPick: () => {
          UI.closeDialog();
          setTimeout(() => { if (PC.KOF && PC.KOF.open) PC.KOF.open(); }, 60);
          St.logMsg('在家用 ES5 + 拳皇吴铭玄实体光碟版 启动 KOF');
          return '__close';
        } },
        { label: '擦擦机器（心情 +1）', onPick: () => {
          St.change('mood', 1); PC.Audio.sfx('use'); St.save(); UI.updateHUD(); return '机身擦得发亮。心情 +1';
        } },
        { label: '等会儿再玩', onPick: () => '__close' }
      ]
    });
  }

  PC.YulongV315 = {
    prop, build, tramClock, tramRide, wardrobeFloor, fittingRoom, homeEs5,
    has, installed, ad, PERIOD
  };
})();
