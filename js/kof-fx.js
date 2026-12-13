/* kof-fx.js —— 拳皇吴铭玄 · 特效引擎 v2
   ------------------------------------------------------------------
   分层：back（地面气焰/裂痕）→ 角色残影 → 角色 → front（火花/气弹/冲击环）
   → HUD → screen（白闪/速度线/色差/暗角/Cut-in）。
   全部程序化像素绘制，不依赖任何图片文件。
   ------------------------------------------------------------------ */
(function () {
  const PC = window.PC = window.PC || {};
  const TAU = Math.PI * 2;
  let ctx = null, W = 640, H = 360, GY = 306;
  let parts = [], rings = [], slashes = [], ghosts = [], trails = [], damages = [];
  let ann = null, banner = null;
  let beams = [];
  let screen = { flash: 0, chroma: 0, shake: 0, slow: 0, vignette: .35, speed: 0, lines: 0 };
  let cutin = null;

  function init(c, w, h, gy) { ctx = c; W = w; H = h; GY = gy; }
  function reset() { parts = []; rings = []; slashes = []; ghosts = []; trails = []; damages = [];
    ann = null; banner = null; beams = [];
    screen = { flash: 0, chroma: 0, shake: 0, slow: 0, vignette: .35, speed: 0, lines: 0 }; cutin = null; }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function R(x, y, w, h, c, a) {
    if (!ctx) return; ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1;
  }
  function O(x, y, r, c, a) {
    if (!ctx) return; ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  function T(s, x, y, size, c, align, bold, a) {
    if (!ctx) return; ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = c;
    ctx.textAlign = align || 'left';
    ctx.font = (bold ? 'bold ' : '') + size + 'px "WenQuanYi Micro Hei","PingFang SC",monospace';
    ctx.fillText(s, Math.round(x), Math.round(y)); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }

  /* ---------------- 发射器 ---------------- */
  function spawn(n, fn) { for (let i = 0; i < n; i++) parts.push(fn(i)); }
  function chakra(x, y, col, n, pow) {
    spawn(n || 3, () => ({ x: x + rnd(-14, 14), y: y + rnd(-8, 8), vx: rnd(-24, 24),
      vy: rnd(-70, -20) * (pow || 1), life: rnd(.35, .8), t: 0, s: rnd(1.5, 3.4),
      c: col || '#8fd8ff', type: 'chakra', spin: rnd(-6, 6) }));
  }
  function spark(x, y, big, col) {
    const n = big ? 26 : 12;
    spawn(n, i => { const a = i / n * TAU + rnd(-.2, .2), sp = rnd(70, big ? 250 : 150);
      return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 18,
        life: rnd(.2, .48), t: 0, s: rnd(1.5, big ? 4 : 2.6),
        c: i % 3 === 0 ? (col || '#fff3c4') : i % 3 === 1 ? '#ffb347' : '#fff', type: 'spark' }; });
    rings.push({ x, y, r: 4, vr: big ? 210 : 130, life: big ? .32 : .22, t: 0,
      c: col || '#fff3c4', w: big ? 2.5 : 1.6 });
    if (big) rings.push({ x, y, r: 2, vr: 150, life: .38, t: 0, c: '#8fd8ff', w: 1.6 });
    screen.flash = Math.max(screen.flash, big ? .55 : .22);
    screen.chroma = Math.max(screen.chroma, big ? .65 : .3);
    screen.shake = Math.max(screen.shake, big ? 9 : 4);
  }
  function guard(x, y) {
    spawn(9, i => { const a = -Math.PI / 2 + (i - 4) * .22;
      return { x, y, vx: Math.cos(a) * rnd(60, 130), vy: Math.sin(a) * rnd(60, 130),
        life: .3, t: 0, s: 2.4, c: '#9fd0ff', type: 'spark' }; });
    rings.push({ x, y, r: 10, vr: 90, life: .3, t: 0, c: '#6ab0ff', w: 2 });
  }
  function dust(x, y, dir) {
    spawn(10, i => ({ x: x + rnd(-8, 8), y: y + rnd(-2, 2), vx: rnd(-70, 70) - dir * 40,
      vy: rnd(-40, -8), life: rnd(.25, .55), t: 0, s: rnd(2, 5),
      c: i % 2 ? '#b9a88a' : '#8f8272', type: 'dust' }));
  }
  function flame(x, y, dir, tall) {
    spawn(tall ? 30 : 16, () => ({ x: x + rnd(-9, 9), y: y + rnd(-4, 6),
      vx: rnd(-30, 30) + dir * 20, vy: rnd(-190, -70), life: rnd(.3, .7), t: 0,
      s: rnd(3, 8), c: Math.random() < .5 ? '#ff9a3a' : '#ffd25a', type: 'flame' }));
    rings.push({ x, y, r: 6, vr: 150, life: .4, t: 0, c: '#ff9a3a', w: 3 });
    screen.flash = Math.max(screen.flash, .4); screen.speed = .5;
  }
  function wind(x, y, dir) {
    for (let i = 0; i < 5; i++) slashes.push({ x: x + dir * i * 10, y: y - i * 6,
      r: 16 + i * 5, life: .42, t: -i * .04, c: i % 2 ? '#cfe4ff' : '#8fd8ff', dir });
    spawn(18, () => ({ x: x + rnd(-26, 26), y: y + rnd(-30, 10), vx: rnd(-60, 60),
      vy: rnd(-120, 30), life: rnd(.3, .6), t: 0, s: rnd(1.5, 3.5),
      c: Math.random() < .5 ? '#dff0ff' : '#9fd0ff', type: 'wind' }));
  }
  function ghost(spriteCanvas, x, y, facing, tint) {
    if (ghosts.length > 8) ghosts.shift();
    ghosts.push({ img: spriteCanvas, x, y, facing, life: .26, t: 0, tint: tint || '#6ab0ff' });
  }
  function trail(x, y, c) { trails.push({ x, y, life: .22, t: 0, c: c || '#8fd8ff' }); }

  /* 螺旋气弹：旋转三层弧 + 尾迹粒子 + 地面投影 */
  function orb(x, y, dir, t, col) {
    const r = 19 + Math.sin(t * 20) * 2.2;
    for (let k = 4; k >= 1; k--) {
      const q = t * 11 + k * 1.7;
      for (let i = 0; i < 10; i++) {
        const a = q + i / 7 * TAU;
        O(x + Math.cos(a) * (r + k * 3.5), y + Math.sin(a) * (r + k * 3.5),
          2.8 - k * .42, k === 1 ? '#ffffff' : (col || '#8fd8ff'), .85 - k * .14);
      }
    }
    O(x, y, r, 'rgba(110,190,255,.30)');
    O(x, y, r - 4, '#bfe4ff', .92);
    O(x, y, r - 8, '#eaf8ff', .75);
    O(x - 4, y - 4, 6, '#ffffff');
    for (let i = 0; i < 4; i++) {
      const a = t * 14 + i * 1.57;
      R(x + Math.cos(a) * (r - 6) - 1, y + Math.sin(a) * (r - 6) - 1, 3, 3, '#fff', .85);
    }
    for (let i = 1; i <= 5; i++) {
      O(x - dir * i * 9, y + Math.sin(t * 18 - i) * 3, 7 - i * .9, (col || '#8fd8ff'), .28 / i);
    }
    O(x, GY + 2, r * .7, 'rgba(90,160,255,.18)');
    if (Math.random() < .6) trail(x - dir * 14, y + rnd(-8, 8), col);
  }
  function orbBurst(x, y, col) {
    spark(x, y, true, col || '#bfe4ff');
    rings.push({ x, y, r: 6, vr: 420, life: .45, t: 0, c: '#eaf8ff', w: 4 });
    spawn(22, i => { const a = i / 22 * TAU;
      return { x, y, vx: Math.cos(a) * rnd(120, 260), vy: Math.sin(a) * rnd(120, 260),
        life: .4, t: 0, s: rnd(2, 4), c: i % 2 ? '#8fd8ff' : '#fff', type: 'spark' }; });
  }

  /* 超必杀 Cut-in：斜向速度线 + 放大立绘 + 名字 */
  function cutIn(spriteCanvas, name) {
    cutin = { img: spriteCanvas, name: name || '吴铭玄', t: 0, life: .78 };
    screen.speed = .9; screen.chroma = .8; screen.flash = .7; screen.shake = 10;
  }
  function superWave(x, y) {
    rings.push({ x, y, r: 8, vr: 520, life: .6, t: 0, c: '#ffd25a', w: 5 });
    rings.push({ x, y, r: 4, vr: 360, life: .7, t: 0, c: '#ff6a3d', w: 3 });
    rings.push({ x, y, r: 2, vr: 250, life: .85, t: 0, c: '#8fd8ff', w: 2 });
    for (let i = 0; i < 5; i++) beam(x, y + rnd(-20, 20), i % 2 ? '#8fd8ff' : '#ffd25a', rnd(-1.2, -.2), rnd(120, 220), .3);
    spawn(56, i => { const a = i / 56 * TAU;
      return { x, y, vx: Math.cos(a) * rnd(150, 340), vy: Math.sin(a) * rnd(150, 340),
        life: .55, t: 0, s: rnd(2, 5), c: i % 3 ? '#ffd25a' : '#fff', type: 'spark' }; });
    screen.flash = 1; screen.chroma = 1; screen.shake = 14; screen.lines = 1;
  }
  /* 浮动伤害数字 */
  function damage(x, y, val, col, big) {
    damages.push({ x: x + rnd(-8, 8), y, v: Math.round(val), t: 0, life: .72,
      c: col || '#fff3c4', big: !!big });
  }
  /* 招式名横幅（网游式技能播报） */
  function announce(text, col) {
    ann = { text: text, c: col || '#cfe6ff', t: 0, life: 1.0 };
  }
  /* 对手专属奥义爆发 */
  function specialBurst(x, y, col) {
    rings.push({ x, y, r: 6, vr: 460, life: .5, t: 0, c: col, w: 4 });
    rings.push({ x, y, r: 2, vr: 280, life: .62, t: 0, c: '#fff', w: 2 });
    spawn(28, i => { const a = i / 28 * TAU;
      return { x, y, vx: Math.cos(a) * rnd(110, 300), vy: Math.sin(a) * rnd(110, 300),
        life: .5, t: 0, s: rnd(2, 4.5), c: i % 2 ? col : '#fff', type: 'spark' }; });
    screen.flash = Math.max(screen.flash, .5);
    screen.chroma = Math.max(screen.chroma, .6);
    screen.shake = Math.max(screen.shake, 8);
  }
  function koFlash() { screen.flash = .85; screen.chroma = .9; screen.slow = 1; screen.shake = 12;
    rings.push({ x: W / 2, y: H / 2, r: 10, vr: 700, life: .7, t: 0, c: '#fff', w: 6 }); }

  /* ============ v3.18.6 新增演出 ============ */
  /* 对局开始时从上方砸下来的「战斗开始」横幅 */
  function startBanner(text, sub) {
    banner = { text: text || '战 斗 开 始', sub: sub || 'FIGHT · ROUND 1', t: 0, life: 1.65 };
    screen.flash = Math.max(screen.flash, .38);
    screen.chroma = Math.max(screen.chroma, .5);
    screen.shake = Math.max(screen.shake, 6);
    screen.speed = Math.max(screen.speed, .7);
    rings.push({ x: W / 2, y: 78, r: 8, vr: 480, life: .5, t: 0, c: '#8fd8ff', w: 3 });
    rings.push({ x: W / 2, y: 78, r: 4, vr: 320, life: .6, t: 0, c: '#ffd25a', w: 2 });
    spawn(36, i => { const a = i / 36 * TAU;
      return { x: W / 2, y: 78, vx: Math.cos(a) * rnd(110, 330), vy: Math.sin(a) * rnd(70, 220),
        life: rnd(.35, .75), t: 0, s: rnd(2, 4),
        c: i % 3 === 0 ? '#ffd25a' : i % 3 === 1 ? '#8fd8ff' : '#fff', type: 'spark' }; });
  }
  /* 吴铭玄专属气焰：蓝金双层查克拉 + 脚下气环（在 aura() 里叠加） */
  function wmxAura(x, y, pow, t) {
    if (!ctx) return;
    const hot = pow >= 100;
    const c1 = hot ? '#ffd25a' : '#8fd8ff', c2 = hot ? '#ff8a3c' : '#3f8fd0';
    for (let i = 0; i < 4; i++) {
      const a = t * 2.4 + i * 1.57, rr = 20 + i * 6;
      O(x + Math.cos(a) * rr, y - 50 + Math.sin(a * 1.4) * 24, 2.2 + (hot ? 1 : 0), c1, .28 - i * .045);
    }
    for (let i = 0; i < 3; i++) {
      const a = t * 1.7 + i * 2.1;
      R(x + Math.cos(a) * 26 - 1, y - 30 - Math.sin(t * 3 + i) * 22, 2, 8, c2, .22);
    }
    /* 脚下气环 */
    ctx.globalAlpha = .18 + (hot ? .12 : 0) + Math.sin(t * 6) * .05;
    ctx.strokeStyle = c1; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 2, 26 + Math.sin(t * 4) * 3, 7, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
    if (hot && Math.random() < .5) chakra(x + rnd(-20, 20), y - 40, '#ffd25a', 1, 1.3);
    else if (Math.random() < .18) chakra(x + rnd(-16, 16), y - 46, '#8fd8ff', 1, .8);
  }
  /* 斜向光刃（大招多段用） */
  function beam(x, y, col, ang, len, life) {
    beams.push({ x, y, col: col || '#ffd25a', ang: ang === undefined ? -.5 : ang,
      len: len || 160, life: life || .34, t: 0 });
  }
  /* 「汾阳乱舞」全屏多段演出：金蓝双色环 + 交叉光刃 + 火柱 + 残影 + 色差慢镜 */
  function superSequence(x, y, facing) {
    const fx = facing || 1;
    rings.push({ x, y: y - 60, r: 6, vr: 620, life: .62, t: 0, c: '#fff3c4', w: 6 });
    rings.push({ x, y: y - 60, r: 4, vr: 440, life: .75, t: 0, c: '#8fd8ff', w: 3.5 });
    rings.push({ x, y: y - 60, r: 2, vr: 280, life: .9, t: 0, c: '#ff8a3c', w: 2 });
    for (let i = 0; i < 7; i++)
      beam(x + rnd(-60, 60), y - rnd(30, 130), i % 2 ? '#8fd8ff' : '#ffd25a',
        rnd(-1.3, -.15) * fx, rnd(90, 240), rnd(.22, .45));
    /* 地面火柱与上升金色气流 */
    for (let i = 0; i < 3; i++) flame(x + fx * i * 34 - 30, y - rnd(0, 20), fx, true);
    spawn(56, i => { const a = i / 56 * TAU;
      return { x, y: y - 60, vx: Math.cos(a) * rnd(120, 420), vy: Math.sin(a) * rnd(90, 320),
        life: rnd(.35, .8), t: 0, s: rnd(2, 6),
        c: i % 4 === 0 ? '#8fd8ff' : i % 3 === 0 ? '#fff' : '#ffd25a', type: 'spark' }; });
    screen.flash = 1; screen.chroma = 1; screen.shake = 16;
    screen.speed = 1; screen.lines = 1; screen.slow = 1;
    announce('汾 阳 乱 舞 · MAX', '#ffd25a');
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    const step = p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'chakra' || p.type === 'flame') p.vy -= 60 * dt;
      if (p.type === 'dust' || p.type === 'wind') p.vy += 150 * dt;
      if (p.type === 'spark') { p.vx *= Math.max(0, 1 - dt * 3); p.vy += 320 * dt; } };
    parts.forEach(step); parts = parts.filter(p => p.t < p.life);
    rings.forEach(r => { r.t += dt; r.r += r.vr * dt; }); rings = rings.filter(r => r.t < r.life);
    slashes.forEach(s => s.t += dt); slashes = slashes.filter(s => s.t < s.life && s.t >= 0);
    ghosts.forEach(g => g.t += dt); ghosts = ghosts.filter(g => g.t < g.life);
    trails.forEach(t => t.t += dt); trails = trails.filter(t => t.t < t.life);
    /* 交叉光刃 */
    beams.forEach(b => {
      const u = b.t / b.life, a = Math.max(0, 1 - u);
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang);
      ctx.globalAlpha = a * .85;
      ctx.fillStyle = b.col;
      ctx.fillRect(-b.len * (1 - u) * .5, -2.5 - a * 1.5, b.len * (1 + u * .8), 5 + a * 4);
      ctx.globalAlpha = a * .45; ctx.fillStyle = '#fff';
      ctx.fillRect(-b.len * (1 - u) * .5, -1, b.len * (1 + u * .8), 2);
      ctx.restore(); ctx.globalAlpha = 1;
    });
    damages.forEach(d => { d.t += dt; d.y -= 46 * dt; });
    damages = damages.filter(d => d.t < d.life);
    if (ann) { ann.t += dt; if (ann.t >= ann.life) ann = null; }
    if (cutin) { cutin.t += dt; if (cutin.t >= cutin.life) cutin = null; }
    if (banner) { banner.t += dt; if (banner.t >= banner.life) banner = null; }
    beams.forEach(b => b.t += dt); beams = beams.filter(b => b.t < b.life);
    screen.flash = Math.max(0, screen.flash - dt * 2.6);
    screen.chroma = Math.max(0, screen.chroma - dt * 2.2);
    screen.shake = Math.max(0, screen.shake - dt * 26);
    screen.speed = Math.max(0, screen.speed - dt * 1.8);
    screen.lines = Math.max(0, screen.lines - dt * 1.6);
    screen.slow = Math.max(0, screen.slow - dt * .8);
  }

  /* ---------------- 分层绘制 ---------------- */
  function aura(x, y, pal, pow, t) {
    if (!ctx) return;
    const glow = pow >= 100 ? '#ffb347' : (pal.id === 'wmx' ? '#8fd8ff' : '#c3b0ff');
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1, rr = 22 + i * 7;
      O(x + Math.cos(a) * rr, y - 52 + Math.sin(a * 1.3) * 22, 2.4, glow, .35 - i * .08);
    }
    O(x, y - 2, 20 + Math.sin(t * 5) * 2, glow, .09 + (pow >= 100 ? .09 : 0));
    if (pow >= 100 && Math.random() < .4) chakra(x + Math.cos(t * 8) * 20, y - 40, '#ffd25a', 1, 1.2);
    if (pal.id === 'wmx') wmxAura(x, y, pow, t);
  }
  function drawBack() {
    if (!ctx) return;
    /* 地面气焰与裂痕 */
    rings.filter(r => r.y > GY - 40).forEach(r => {
      ctx.globalAlpha = Math.max(0, 1 - r.t / r.life) * .5;
      ctx.strokeStyle = r.c; ctx.lineWidth = r.w; ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * .28, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    });
    trails.forEach(t => O(t.x, t.y, 5 * (1 - t.t / t.life), t.c, (1 - t.t / t.life) * .3));
  }
  function drawGhosts() {
    if (!ctx) return;
    ghosts.forEach(g => {
      const a = (1 - g.t / g.life) * .22;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(g.x, g.y);
      ctx.scale(g.facing, 1);
      const S = PC.KOFSprite;
      ctx.drawImage(g.img, -S.CX, -S.FOOT);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = g.tint; ctx.fillRect(-S.CX, -S.FOOT, S.W, S.H);
      ctx.restore();
    });
  }
  function drawFront() {
    if (!ctx) return;
    rings.forEach(r => {
      const a = Math.max(0, 1 - r.t / r.life);
      ctx.globalAlpha = a * .85; ctx.strokeStyle = r.c; ctx.lineWidth = r.w * a + .5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    });
    slashes.forEach(s => {
      const a = Math.max(0, 1 - s.t / s.life);
      ctx.globalAlpha = a * .8; ctx.strokeStyle = s.c; ctx.lineWidth = 3 * a + 1;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + s.t * 90, -.7, .7); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + s.t * 90, Math.PI - .7, Math.PI + .7); ctx.stroke();
      ctx.globalAlpha = 1;
    });
    damages.forEach(d => {
      const u = d.t / d.life, a = Math.max(0, 1 - u * u), sz = d.big ? 22 : 16;
      ctx.globalAlpha = a; ctx.textAlign = 'center';
      ctx.font = 'bold ' + sz + 'px "WenQuanYi Micro Hei",monospace';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,26,.9)';
      ctx.strokeText(d.v, Math.round(d.x), Math.round(d.y));
      ctx.fillStyle = d.big ? '#ffd25a' : d.c;
      ctx.fillText(d.v, Math.round(d.x), Math.round(d.y));
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    });
    parts.forEach(p => {
      const u = p.t / p.life, a = Math.max(0, 1 - u), s = p.s * (p.type === 'flame' ? a : 1);
      if (p.type === 'flame') {
        O(p.x, p.y, s, p.c, a * .8); O(p.x, p.y - s * .4, s * .55, '#fff3c4', a * .7);
      } else if (p.type === 'chakra') {
        O(p.x, p.y, s * a, p.c, a * .8); R(p.x - .5, p.y - s * 2, 1, s * 3, p.c, a * .35);
      } else if (p.type === 'wind') {
        R(p.x, p.y, s * 3, s, p.c, a * .7);
      } else if (p.type === 'dust') {
        O(p.x, p.y, s * (1 + u), p.c, a * .5);
      } else {
        R(p.x - s / 2, p.y - s / 2, s, s, p.c, a);
        if (s > 3) { R(p.x - s * 1.6, p.y - .5, s * 1.2, 1, p.c, a * .6);
                     R(p.x - .5, p.y - s * 1.6, 1, s * 1.2, p.c, a * .6); }
      }
    });
  }
  function drawScreen() {
    if (!ctx) return;
    /* 速度线 */
    if (screen.speed > .02) {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const y = (i * 37) % H, len = 60 + (i * 53) % 160;
        R(W - len - (i * 17) % 90, y, len, 1, i % 2 ? '#fff' : '#ffd25a', screen.speed * .35);
      }
    }
    if (screen.lines > .02) {
      for (let i = 0; i < 12; i++) {
        const x = i * W / 12 + Math.sin(i) * 20;
        ctx.globalAlpha = screen.lines * .25; ctx.fillStyle = i % 2 ? '#ffd25a' : '#fff';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 30, H); ctx.lineTo(x + 34, H);
        ctx.lineTo(x + 4, 0); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    /* 色差：左右各一层极淡红蓝错位 */
    if (screen.chroma > .02) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = screen.chroma * .13;
      ctx.fillStyle = '#ff3040'; ctx.fillRect(-3, 0, W, H);
      ctx.fillStyle = '#3060ff'; ctx.fillRect(3, 0, W, H);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    /* 白闪 */
    if (screen.flash > .01) { R(0, 0, W, H, '#fff', Math.min(.7, screen.flash * .7)); }
    /* 暗角 */
    const gr = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .9);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + screen.vignette + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    /* 招式名横幅 */
    if (ann) {
      const u = ann.t / ann.life;
      const slide = u < .16 ? (1 - u / .16) * 200 : u > .82 ? (u - .82) / .18 * 200 : 0;
      ctx.save(); ctx.translate(slide, 0);
      ctx.globalAlpha = Math.min(1, u * 6) * Math.min(1, (1 - u) * 5);
      ctx.fillStyle = 'rgba(8,14,32,.86)';
      ctx.beginPath(); ctx.moveTo(60, 158); ctx.lineTo(W - 50, 158);
      ctx.lineTo(W - 30, 196); ctx.lineTo(80, 196); ctx.closePath(); ctx.fill();
      ctx.fillStyle = ann.c; ctx.fillRect(60, 158, 5, 38);
      T(ann.text, 92, 184, 20, ann.c, 'left', true);
      T('SKILL', W - 56, 184, 9, '#8b9bc0', 'right');
      ctx.restore(); ctx.globalAlpha = 1;
    }
    /* v3.18.6 · 对局开始：上方「战斗开始」横幅演出 */
    if (banner) {
      const u = banner.t / banner.life;
      const drop = u < .14 ? (1 - u / .14) * -110 : u > .82 ? (u - .82) / .18 * 90 : 0;
      const a = Math.min(1, u * 9) * Math.min(1, (1 - u) * 5);
      ctx.save(); ctx.translate(0, drop); ctx.globalAlpha = a;
      /* 背景斜切横幅 */
      ctx.fillStyle = 'rgba(8,18,42,.9)';
      ctx.beginPath(); ctx.moveTo(78, 30); ctx.lineTo(W - 68, 30);
      ctx.lineTo(W - 40, 96); ctx.lineTo(50, 96); ctx.closePath(); ctx.fill();
      R(60, 30, W - 120, 3, '#ffd25a', .95);
      R(50, 93, W - 90, 2, '#3f8fd0', .9);
      R(78, 32, 5, 60, '#ffd25a');
      R(W - 73, 32, 5, 60, '#8fd8ff');
      /* 左右速度线 */
      for (let i = 0; i < 8; i++) {
        R(14, 36 + i * 8, 40 + (i % 3) * 22, 1, i % 2 ? '#8fd8ff' : '#ffd25a', .5);
        R(W - 54 - (i % 3) * 22, 36 + i * 8, 40 + (i % 3) * 22, 1, i % 2 ? '#ffd25a' : '#8fd8ff', .5);
      }
      T(banner.text, W / 2 + 2, 72 + 2, 36, '#0a1a38', 'center', true, .8);
      T(banner.text, W / 2, 72, 36, '#fff3d4', 'center', true);
      T(banner.sub, W / 2, 88, 10, '#8fd8e8', 'center', true);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    /* Cut-in */
    if (cutin) {
      const u = cutin.t / cutin.life;
      const slide = u < .18 ? (1 - u / .18) * 260 : u > .78 ? (u - .78) / .22 * 260 : 0;
      ctx.save(); ctx.translate(-slide, 0);
      R(0, 44, W, 218, 'rgba(8,14,34,.88)', .94);
      R(0, 44, W, 4, '#ffd25a'); R(0, 256, W, 4, '#3f8fd0');
      for (let i = 0; i < 30; i++) R(i * 24, 44, 2, 218, i % 3 ? 'rgba(255,210,90,.13)' : 'rgba(120,220,255,.2)');
      for (let i = 0; i < 6; i++) R(0, 62 + i * 34, W, 1, i % 2 ? 'rgba(255,210,90,.10)' : 'rgba(120,220,255,.12)');
      R(214, 52, 3, 196, '#ffd25a', .7);
      ctx.globalAlpha = .95;
      ctx.imageSmoothingEnabled = false;
      const S = PC.KOFSprite, k = 1.25;
      ctx.drawImage(cutin.img, 14, 46, S.W * k, S.H * k);
      ctx.globalAlpha = 1;
      T('吴 铭 玄', 232, 132 + 2, 46, '#7a3a08', 'left', true, .7);
      T('吴 铭 玄', 230, 132, 46, '#ffd25a', 'left', true);
      T('汾 阳 乱 舞 · MAX', 234, 166, 18, '#fff3c4', 'left', true);
      T('FENYANG RAMPAGE', 236, 190, 11, '#c3bfff', 'left');
      R(230, 202, 330, 2, '#b03a3a');
      T('无限極人生 / KOF \'WMX', 236, 226, 11, '#9f9fbf', 'left');
      ctx.restore();
    }
  }

  PC.KOFFX = {
    init, reset, update, aura, drawBack, drawGhosts, drawFront, drawScreen,
    chakra, spark, guard, dust, flame, wind, ghost, trail, orb, orbBurst,
    cutIn, superWave, koFlash, damage, announce, specialBurst,
    startBanner, superSequence, wmxAura, beam,
    get shake() { return screen.shake; },
    get slow() { return screen.slow; },
    flash(v) { screen.flash = Math.max(screen.flash, v); },
    shakeIt(v) { screen.shake = Math.max(screen.shake, v); },
    speed(v) { screen.speed = Math.max(screen.speed, v); },
    setVignette(v) { screen.vignette = v; },
    get state() { return screen; },
    get banner() { return banner; },
    get beams() { return beams.length; }
  };
})();
