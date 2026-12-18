/* entities.js —— 玩家 / NPC / 交互提示 */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, D = PC.Draw, A = PC.Art, P = PC.PAL, W = PC.World, C = PC.CFG;

  function createPlayer(scene) {
    const sp = W.freeSpot ? W.freeSpot(scene, scene.spawn.x, scene.spawn.y) : scene.spawn;
    return {
      x: sp.x, y: sp.y, dir: 0, frame: 0, anim: 0,
      /* v3.18.20 手感：速度用 px/s 存着做起步/刹车缓动，stepDist 让脚步声按距离触发 */
      vx: 0, vy: 0, stepDist: 0,
      moving: false, run: false, colors: { body: '#4caf7d', hair: '#3a2c3e', pants: '#2a2a5e', badge: '#ffd25a' }
    };
  }

  /* ---------------- v3.18.20 移动手感 ----------------
     ① 速度缓动：起步约 60ms 提到全速、松手约 45ms 收住，不再「一按就满速 / 一松就定住」。
     ② 方向迟滞：斜走 45° 附近不会在左右朝向之间反复横跳。
     ③ 动画 / 脚步 / 统计都看「实际走出去的距离」，贴墙时不再原地踏步、不再空响脚步。
     ④ 脚步按累计步距触发（走 20px / 跑 26px 一步），与帧率彻底无关。
     ⑤ 撞墙的那一轴速度会被压掉，离开墙角时不会突然窜出去。 */
  const ACC_TAU = .058, BRAKE_TAU = .044;   // 起步 / 刹车时间常数
  function updatePlayer(p, input, dt, scene) {
    /* v3.18.0：形象界面 / 性别选择层打开时，别让摇杆带着主角在背后乱走 */
    if (PC.AvatarUI && PC.AvatarUI.isOpen && PC.AvatarUI.isOpen()) return;
    dt = Math.min(dt || .016, .05);
    /* 兼容旧存档式 / 外部手工构造的 player：缺速度字段时按静止起步 */
    if (!isFinite(p.vx)) p.vx = 0;
    if (!isFinite(p.vy)) p.vy = 0;
    if (!isFinite(p.stepDist)) p.stepDist = 0;
    let dx = input.dx || 0, dy = input.dy || 0;
    const len = Math.hypot(dx, dy);
    p.moving = false;
    const idle = len <= .12;
    if (!idle && len > 1) { dx /= len; dy /= len; }
    /* 跑步档由摇杆迟滞 / Shift 决定，这里不再二次卡阈值，免得两处互搏 */
    p.run = !idle && !!input.run;
    const bodySp = 1 + (PC.Body && PC.Body.speedBonus ? PC.Body.speedBonus() : 0);
    const sp = (p.run ? C.RUN : C.WALK) * bodySp;
    const tx = idle ? 0 : dx * sp, ty = idle ? 0 : dy * sp;
    /* 反向或松手用更短的刹车常数，转身干脆但不生硬 */
    const braking = idle || (p.vx * tx + p.vy * ty) < 0;
    const k = 1 - Math.exp(-dt / (braking ? BRAKE_TAU : ACC_TAU));
    p.vx += (tx - p.vx) * k; p.vy += (ty - p.vy) * k;
    if (Math.abs(p.vx) < 1.2) p.vx = 0;
    if (Math.abs(p.vy) < 1.2) p.vy = 0;

    const x0 = p.x, y0 = p.y;
    const mx = p.vx * dt, my = p.vy * dt;
    if (mx || my) W.move(scene, p, mx, my);
    const gx = p.x - x0, gy = p.y - y0;
    const dist = Math.hypot(gx, gy);
    /* 被墙挡住的轴把速度泄掉，贴墙走依旧顺滑 */
    if (Math.abs(mx) > .2 && Math.abs(gx) < Math.abs(mx) * .45) p.vx *= .3;
    if (Math.abs(my) > .2 && Math.abs(gy) < Math.abs(my) * .45) p.vy *= .3;

    if (dist < .35) {                       // 真没走动：静止帧、不累计脚步
      p.frame = 0; p.anim = 0; p.moving = false;
      return;
    }
    p.moving = true;
    /* 方向迟滞：当前轴要被另一轴超出 18% 才换向，45° 附近不再左右横跳 */
    const horiz = p.dir === 2 || p.dir === 3, vert = p.dir === 0 || p.dir === 1;
    const ax = Math.abs(gx), ay = Math.abs(gy);
    const useH = horiz ? !(ay > ax * 1.18) : vert ? (ax > ay * 1.18) : (ax > ay);
    if (useH) p.dir = gx > 0 ? 3 : 2;
    else p.dir = gy > 0 ? 0 : 1;
    /* 动画跟实际速度走：半推摇杆时步频也慢下来 */
    const vlen = Math.hypot(p.vx, p.vy);
    p.anim += dt * (p.run ? 12 : 8) * U.clamp(vlen / C.WALK, .35, 2);
    p.frame = Math.floor(p.anim) % 2;
    /* 脚步：按走过的距离触发，60fps 和 144fps 听到的节奏一样 */
    p.stepDist = (p.stepDist || 0) + dist;
    const stepLen = p.run ? 26 : 20;
    if (p.stepDist >= stepLen) { p.stepDist %= stepLen; PC.Audio.sfx('step'); }
  }

  function updateNPCs(scene, dt, t) {
    scene.npcs.forEach(n => {
      if (n.stationary) { n.dir = 0; return; }
      if (n.wait > 0) { n.wait -= dt; return; }
      const target = n.path[n.pi];
      if (!target) return;
      const ddx = target.x - n.x, ddy = target.y - n.y, d = Math.hypot(ddx, ddy);
      if (d < 3) {
        n.pi = (n.pi + 1) % n.path.length;
        n.wait = U.rand(.4, 1.8);
        n.frame = 0;
        return;
      }
      const vx = ddx / d, vy = ddy / d, sp = 32 * Math.min(dt, .05);
      if (!W.collide(scene, W.boxAt(n.x + vx * sp, n.y))) n.x += vx * sp;
      if (!W.collide(scene, W.boxAt(n.x, n.y + vy * sp))) n.y += vy * sp;
      if (Math.abs(vx) > Math.abs(vy)) n.dir = vx > 0 ? 3 : 2; else n.dir = vy > 0 ? 0 : 1;
      n.anim = (n.anim || 0) + dt * 7; n.frame = Math.floor(n.anim) % 2;
    });
  }

  function nearest(scene, p, r) {
    let best = null, bd = r === undefined ? C.INTERACT_R : r;
    scene.points.forEach(pt => {
      const d = U.dist(p.x, p.y, pt.x, pt.y);
      if (d < bd) { bd = d; best = pt; }
    });
    scene.npcs.forEach(n => {
      if (n.stationary) return;
      const d = U.dist(p.x, p.y, n.x, n.y);
      if (d < Math.min(bd, C.INTERACT_R)) {
        bd = d;
        best = { id: 'npc_' + n.id, type: 'npc', x: n.x, y: n.y, label: '和 ' + n.name + ' 聊聊', data: n };
      }
    });
    return best;
  }

  function draw(ctx, scene, p, t) {
    const list = scene.npcs.map(n => ({ e: n, npc: true })).concat([{ e: p, npc: false }]);
    list.sort((a, b) => a.e.y - b.e.y);
    list.forEach(o => {
      const e = o.e;
      // 脚下光圈
      D.rect(ctx, e.x - 5, e.y - 1, 10, 1, o.npc ? 'rgba(20,20,50,.22)' : 'rgba(255,210,90,.65)');
      if (!o.npc) {
        D.rect(ctx, e.x - 6, e.y - 17, 12, 1, P.gold);
        /* v3.18.0：主角形象（性别 / 衣服 / 发型 / 配饰）全部由 Avatar 引擎绘制 */
        if (PC.Avatar && PC.Avatar.drawPlayer) PC.Avatar.drawPlayer(ctx, e, { skin: '#f2c39a' });
        else A.person(ctx, e.x - 6, e.y - 15, e.dir, e.frame, e.colors, 1);
      } else {
        A.person(ctx, e.x - 6, e.y - 15, e.dir, e.frame,
          { body: e.color, hair: e.hair || '#2a2a3e', skin: e.skin || '#f2c39a' }, 1);
        if (U.dist(e.x, e.y, p.x, p.y) < 70 && !(t.targetId && t.targetId === 'npc_' + e.id)) {
          D.rect(ctx, e.x - 18, e.y - 26, 36, 8, 'rgba(16,18,48,.72)');
          D.text(ctx, e.name.slice(0, 5), e.x, e.y - 25, 6, '#ffe9a8', 'center');
        }
      }
    });
  }

  function drawHint(ctx, p, pt, t, cam, vw) {
    if (!pt) return;
    const VW = vw || C.VIEW_W;
    cam = cam || { x: 0, y: 0 };
    const sx = p.x - cam.x, sy = p.y - cam.y, hx = pt.x - cam.x, hy = pt.y - cam.y;
    const bob = Math.sin(t.time * 4) * 1;
    // 交互点高亮
    D.rect(ctx, hx - 9, hy - 9, 18, 18, 'rgba(255,210,90,.18)');
    D.frame(ctx, hx - 9, hy - 9, 18, 18, P.gold, 1);
    // 气泡
    const label = pt.label || '交互';
    const k = C.TEXT_SCALE || 1;
    ctx.font = Math.round(8 * k) + 'px "Courier New","WenQuanYi Micro Hei",monospace';
    const tw = Math.min(200 * k, VW - 8, ctx.measureText(label).width + 18 * k);
    const bx = U.clamp(sx - tw / 2, 4, VW - tw - 4);
    /* v3.18.20：走到画面上沿时气泡不再被裁掉；A/E 小字也留得下 */
    const VH = VW * (C.VIEW_H / C.VIEW_W);
    const by = U.clamp(sy - 36 + bob, 15 * k, VH - 17 * k - 6);
    D.box(ctx, bx, by, tw, 17 * k, '#16183a', P.gold);
    D.text(ctx, label, bx + tw / 2, by + 4, 8 * k, '#fff3c4', 'center');
    D.text(ctx, 'A/E', bx + tw / 2, by - 9, 7 * k, P.gold, 'center', true);
  }

  PC.Entities = { createPlayer, updatePlayer, updateNPCs, nearest, draw, drawHint };
})();
