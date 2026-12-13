/* ================================================================
   kof-lobby.js —— v3.18.7 · 拳皇吴铭玄大厅动态层（红色主调）
     · 赤月：带经纬网格的红月、缓慢自转的高光纬线、环绕火星
     · 上升火星 / 斜向速度线 / 赤金查克拉光斑 / 地面脉冲环 / 星屑 / 流云
     · 周期性自动爆发、彗尾扫光、模式切换时的粒子爆发与按钮涟漪
     · 角色卡 / 隐藏的数据接口 / 跑马灯 / 赛季倒计时由 PC.KOF.renderMenu 喂进来
   不碰 kof.js 的战斗逻辑，只挂在大厅 DOM 上。
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const $ = id => document.getElementById(id);
  let cv, ctx, raf = 0, last = 0, running = false;
  let parts = [], lines = [], orbs = [], bursts = [], ripples = [], stars = [], clouds = [], streaks = [];
  let lastAuto = 0;
  let W = 960, H = 540, t0 = 0, tab = 'match';

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------------- 粒子 ---------------- */
  function seed() {
    parts = []; lines = []; orbs = []; stars = []; clouds = []; streaks = [];
    for (let i = 0; i < 92; i++) parts.push(newEmber(true));
    for (let i = 0; i < 16; i++) lines.push({
      x: rnd(-.2, 1.2), y: rnd(-.2, 1.2), len: rnd(.06, .26),
      sp: rnd(.02, .07), a: rnd(.015, .05), gold: Math.random() < .2
    });
    for (let i = 0; i < 7; i++) orbs.push({
      x: rnd(.08, .92), y: rnd(.12, .88), r: rnd(24, 78),
      ph: rnd(0, 6.28), sp: rnd(.3, .8)
    });
    for (let i = 0; i < 90; i++) stars.push({ x: rnd(0, 1), y: rnd(0, 1),
      s: Math.random() < .12 ? 2 : 1, ph: rnd(0, 6.28), sp: rnd(.6, 2.2),
      gold: Math.random() < .12 });
    for (let i = 0; i < 6; i++) clouds.push({ x: rnd(0, 1), y: rnd(.1, .85),
      w: rnd(.12, .34), sp: rnd(.006, .018), a: rnd(.025, .06) });
    /* 彗尾扫光：斜着划过夜空的红金光带 */
    for (let i = 0; i < 5; i++) streaks.push({ x: rnd(-.3, 1.1), y: rnd(0, 1),
      len: rnd(.14, .34), sp: rnd(.10, .22), a: rnd(.10, .24), gold: Math.random() < .35 });
  }
  function newEmber(anywhere) {
    return {
      x: rnd(0, W), y: anywhere ? rnd(0, H) : H + rnd(2, 30),
      vx: rnd(-.18, .18), vy: rnd(-.72, -.22),
      life: rnd(90, 260), max: 260, sz: Math.random() < .3 ? 2 : 1,
      gold: Math.random() < .32, ph: rnd(0, 6.28)
    };
  }
  /* 参考图右上那颗带经纬网格的巨大月亮/星球 */
  function drawMoon(ctx2, t) {
    const cx = W * .70, cy = H * .30, r = Math.min(W, H) * .29;
    const g = ctx2.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r);
    g.addColorStop(0, 'rgba(255,150,110,.24)');
    g.addColorStop(.55, 'rgba(220,45,35,.13)');
    g.addColorStop(1, 'rgba(90,10,20,.03)');
    ctx2.fillStyle = g; ctx2.beginPath(); ctx2.arc(cx, cy, r, 0, 6.283); ctx2.fill();
    ctx2.save(); ctx2.beginPath(); ctx2.arc(cx, cy, r, 0, 6.283); ctx2.clip();
    ctx2.strokeStyle = 'rgba(255,160,130,.15)'; ctx2.lineWidth = 1;
    for (let i = -5; i <= 5; i++) {
      const yy = cy + i * r / 5.2;
      ctx2.beginPath(); ctx2.ellipse(cx, yy, Math.sqrt(Math.max(0, r * r - (yy - cy) * (yy - cy))),
        Math.abs(i) * 1.6 + 3, 0, 0, Math.PI); ctx2.stroke();
    }
    for (let i = -5; i <= 5; i++) {
      const xx = cx + i * r / 5.2;
      const hh = Math.sqrt(Math.max(0, r * r - (xx - cx) * (xx - cx)));
      ctx2.beginPath(); ctx2.ellipse(cx, cy, Math.abs(i) * 1.4 + 3, hh, 0, 0, 6.283); ctx2.stroke();
    }
    /* 缓慢转动的纬线高光 */
    const yy = cy + Math.sin(t * .35) * r * .55;
    ctx2.strokeStyle = 'rgba(255,215,170,.28)'; ctx2.lineWidth = 2;
    ctx2.beginPath(); ctx2.ellipse(cx, yy, Math.sqrt(Math.max(0, r * r - (yy - cy) * (yy - cy))), 6, 0, 0, Math.PI); ctx2.stroke();
    ctx2.restore();
    ctx2.strokeStyle = 'rgba(255,150,120,.28)'; ctx2.lineWidth = 2;
    ctx2.beginPath(); ctx2.arc(cx, cy, r, 0, 6.283); ctx2.stroke();
    /* 赤月外圈的三层呼吸光环 */
    for (let i = 0; i < 3; i++) {
      const k = (t * .20 + i / 3) % 1;
      ctx2.globalAlpha = (1 - k) * .22;
      ctx2.strokeStyle = i % 2 ? '#ffd25a' : '#ff5a45';
      ctx2.lineWidth = 2;
      ctx2.beginPath(); ctx2.arc(cx, cy, r + 8 + k * 60, 0, 6.283); ctx2.stroke();
    }
    ctx2.globalAlpha = 1;
    /* 环绕火星：绕着赤月缓缓转 */
    for (let i = 0; i < 14; i++) {
      const a = t * (.32 + (i % 4) * .07) + i * .45, rr = r + 12 + (i % 5) * 13;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * .82;
      ctx2.globalAlpha = .25 + .45 * Math.abs(Math.sin(t * 1.6 + i));
      ctx2.fillStyle = i % 3 ? '#ff6a45' : '#ffd25a';
      ctx2.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
    }
    ctx2.globalAlpha = 1;
  }
  function burst(x, y, col, n) {
    n = n || 26;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), s = rnd(.8, 5.2);
      bursts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.1,
        life: rnd(16, 40), max: 40, sz: Math.random() < .35 ? 2 : 1,
        col: col || (Math.random() < .42 ? '#ffcf3f' : '#ff5a45') });
    }
  }

  /* ---------------- 尺寸 ---------------- */
  function resize() {
    const box = $('kfMenu'); if (!cv || !box) return;
    const r = box.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, Math.round(r.width)); H = Math.max(220, Math.round(r.height));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    seed();
  }

  /* ---------------- 绘制 ---------------- */
  function draw(ts) {
    if (!running || !ctx) return;
    /* 首帧 raf 时间戳可能略早于 start() 里记的 performance.now()，夹到非负，避免负 dt 让涟漪半径变负 */
    const t = ts / 1000, dt = Math.min(Math.max((ts - last) / 1000 || .016, 0), .05);
    last = ts; if (!t0) t0 = t;
    ctx.clearRect(0, 0, W, H);

    /* 赤月 + 流云 + 星屑（红色主调夜空） */
    drawMoon(ctx, t);
    /* 彗尾扫光：斜向划过的红金光带 */
    ctx.save();
    for (const s of streaks) {
      s.x += s.sp * dt; if (s.x > 1.5) { s.x = -.5; s.y = rnd(0, 1); }
      const x = s.x * W, y = s.y * H;
      ctx.save(); ctx.translate(x, y); ctx.rotate(.30);
      const gr = ctx.createLinearGradient(0, 0, s.len * W, 0);
      gr.addColorStop(0, 'rgba(255,90,60,0)');
      gr.addColorStop(.6, s.gold ? 'rgba(255,215,150,' + s.a + ')' : 'rgba(255,70,50,' + s.a + ')');
      gr.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, s.len * W, 2);
      ctx.globalAlpha = .5; ctx.fillRect(0, 3, s.len * W * .7, 1);
      ctx.restore();
    }
    ctx.restore();
    for (const c of clouds) {
      c.x += c.sp * dt; if (c.x > 1.2) c.x = -.4;
      const x = c.x * W, y = c.y * H, w = c.w * W;
      const g2 = ctx.createLinearGradient(x, y, x + w, y);
      g2.addColorStop(0, 'rgba(255,90,70,0)');
      g2.addColorStop(.5, 'rgba(255,160,130,' + c.a.toFixed(3) + ')');
      g2.addColorStop(1, 'rgba(255,90,70,0)');
      ctx.fillStyle = g2; ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x + w * .2, y + 5, w * .6, 1);
    }
    for (const st of stars) {
      const a = .18 + .5 * Math.abs(Math.sin(t * st.sp + st.ph));
      ctx.fillStyle = st.gold ? 'rgba(255,224,160,' + a.toFixed(3) + ')'
        : 'rgba(255,150,130,' + a.toFixed(3) + ')';
      ctx.fillRect(Math.round(st.x * W), Math.round(st.y * H), st.s, st.s);
    }

    /* 斜向速度线：缓慢横移，街机标题画面的冲击感 */
    ctx.save();
    for (const l of lines) {
      l.x += l.sp * dt;
      if (l.x > 1.35) { l.x = -.35; l.y = rnd(-.1, 1.1); }
      const x = l.x * W, y = l.y * H;
      ctx.save(); ctx.translate(x, y); ctx.rotate(.35);
      ctx.fillStyle = l.gold ? 'rgba(255,207,63,' + l.a + ')' : 'rgba(255,90,70,' + l.a + ')';
      ctx.fillRect(0, 0, l.len * W, l.sz || 1);
      ctx.restore();
    }
    ctx.restore();

    /* 查克拉光斑：呼吸式柔光 */
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const o of orbs) {
      const k = .55 + .45 * Math.sin(t * o.sp + o.ph);
      const r = o.r * (1 + k * .18);
      const g = ctx.createRadialGradient(o.x * W, o.y * H, 0, o.x * W, o.y * H, r);
      g.addColorStop(0, 'rgba(255,110,80,' + (.065 * k).toFixed(3) + ')');
      g.addColorStop(.5, 'rgba(180,30,25,' + (.035 * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(8,8,12,0)');
      ctx.fillStyle = g; ctx.fillRect(o.x * W - r, o.y * H - r, r * 2, r * 2);
    }
    ctx.restore();

    /* 地面脉冲环 */
    for (let i = 0; i < 2; i++) {
      const pulse = (t * .55 + i * .5) % 1;
      ctx.save(); ctx.globalAlpha = (1 - pulse) * .34;
      ctx.strokeStyle = i ? '#ffd25a' : '#ff5a45'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(W * .5, H * .97, 60 + pulse * 240, 8 + pulse * 26, 0, 0, 6.283); ctx.stroke();
      ctx.restore();
    }

    /* 上升火星 */
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx + Math.sin(t * 1.3 + p.ph) * .22; p.y += p.vy; p.life--;
      if (p.y < -8 || p.life <= 0) parts[i] = newEmber(false);
      else {
        const a = clamp(p.life / 70, 0, 1) * (.30 + .25 * Math.sin(t * 3 + p.ph));
        ctx.fillStyle = p.gold
          ? 'rgba(255,224,160,' + a.toFixed(3) + ')'
          : 'rgba(255,110,80,' + a.toFixed(3) + ')';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      }
    }

    /* 点击 / 切模式爆发 */
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.x += p.vx; p.y += p.vy; p.vy += .16; p.vx *= .97; p.life--;
      if (p.life <= 0) { bursts.splice(i, 1); continue; }
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.col;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      ctx.globalAlpha = 1;
    }

    /* 周期性自动爆发：没人点也一直在动 */
    if (t - lastAuto > 2.4) {
      lastAuto = t;
      const x = rnd(W * .12, W * .88), y = rnd(H * .12, H * .78);
      burst(x, y, Math.random() < .5 ? '#ff5a45' : '#ffd25a', 16);
      ripples.push({ x, y, r: rnd(60, 140), t: 0, gold: Math.random() < .5 });
    }

    /* 按钮涟漪 */
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.t = Math.max(0, r.t + dt);
      const u = r.t / .48;
      if (u >= 1) { ripples.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = (1 - u) * .7;
      ctx.strokeStyle = r.gold ? '#ffd25a' : '#ff5a45'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(1, 6 + u * r.r), 0, 6.283); ctx.stroke();
      ctx.restore();
    }

    raf = requestAnimationFrame(draw);
  }

  /* ---------------- 大厅数值 ---------------- */
  const SKILLS = [
    { c: '拳', k: 'A', t: '轻拳 · 起手最快，可取消进重拳', col: '#bfe9ff' },
    { c: '崩', k: 'B', t: '重拳 · 浮空，接升龙或必杀', col: '#f0b8ec' },
    { c: '蹴', k: 'D', t: '重脚 · 远距离牵制，浮空追击', col: '#9ff2f5' },
    { c: '奥', k: 'MAX', t: '汾阳乱舞 · 满气全屏分身连击', col: '#ffcf3f' }
  ];
  function update(d) {
    if (!d) return;
    const K = PC.KOF;
    /* 角色卡 */
    const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
    set('kfcTitle', K && K.tierOf ? K.TIERS[K.tierOf(d.lp)].name + ' · ' + (d.wins + d.losses ? Math.round(d.wins / (d.wins + d.losses) * 100) : 0) + '% 胜率' : '—');
    set('kfcPower', K && K.power ? K.power(d) : 0);
    set('kfcCombo', d.maxCombo || 0);
    set('kfcStreak', d.streak || 0);
    /* 养成条 */
    set('kgLv', d.level);
    set('kgCoin', d.coins);
    set('kgLp', d.lp);
    set('kgBest', d.maxCombo || 0);
    const exp = $('kgExp');
    if (exp) {
      const need = 60 + (d.level || 1) * 40;
      exp.style.width = clamp(((d.exp || 0) / need) * 100, 0, 100) + '%';
    }
    /* 难度画像：当前匹配档位点亮，可点看描述 */
    const diff = Math.min(4, Math.floor((d.streak || 0) / 2));
    const bar = $('kfDiffbar');
    if (bar && K && K.DIFFS) {
      bar.innerHTML = '<span class="dl">难度</span>' + K.DIFFS.map((x, i) =>
        '<button class="df' + (i === diff ? ' on' : '') + '" data-d="' + i + '" style="--dc:' + x.col + '">' +
        x.name + '</button>').join('') +
        '<span class="dh" id="kfDiffHint">' + K.DIFFS[diff].desc + '</span>';
      bar.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
        bar.querySelectorAll('.df').forEach(q => q.classList.toggle('on', q === b));
        const h = $('kfDiffHint'); if (h) h.textContent = K.DIFFS[+b.dataset.d].desc;
        if (PC.Audio && PC.Audio.sfx) { try { PC.Audio.sfx('click'); } catch (e) {} }
        const r = b.getBoundingClientRect(), w = cv && cv.getBoundingClientRect();
        if (w) burst(r.left + r.width / 2 - w.left, r.top + r.height / 2 - w.top, '#ffd25a', 12);
      });
    }
    /* 跑马灯 */
    const mq = $('kfMarqTxt');
    if (mq && !mq.dataset.on) {
      mq.dataset.on = '1';
      const msg = '　◆ 赛季 S1 进行中　·　' +
        '连胜越高，匹配到的对手越凶　·　' +
        '名人堂会读起手、接 5 段连、满气立刻开奥义　·　' +
        '搓招 ↓→+A 螺旋气功波 / →↓→+B 火焰升龙拳 / ↓←+C 旋风腿　·　' +
        '后退 = 纯后退，格挡请按 E　·　' +
        '拳皇吴铭玄 · 汾阳竞技场　';
      mq.textContent = msg + msg;
    }
    /* 赛季倒计时（实时，非游戏内时间） */
    const cd = $('kfSeason');
    if (cd) {
      const now = new Date(), end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const left = Math.max(0, end - now);
      cd.textContent = '赛季剩余 ' + Math.floor(left / 86400000) + '天 ' +
        Math.floor(left / 3600000) % 24 + '时';
    }
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    const menu = $('kfMenu'); if (!menu) return;
    menu.addEventListener('pointerdown', e => {
      const b = e.target.closest('.kf-mbtn, .kf-skillchip, .df, .kf-charbtn');
      if (!b || !cv) return;
      const r = b.getBoundingClientRect(), w = cv.getBoundingClientRect();
      const x = r.left + r.width / 2 - w.left, y = r.top + r.height / 2 - w.top;
      ripples.push({ x, y, r: Math.min(r.width, r.height) * 1.5, t: 0, gold: b.classList.contains('kf-mbtn') });
      burst(x, y, b.classList.contains('kf-mbtn') ? '#ffd25a' : '#ff5a45', 14);
    }, true);
    /* 技能格浮动详情 */
    const wrap = $('kfSkills');
    if (wrap) {
      wrap.innerHTML = SKILLS.map((s, i) =>
        '<div class="kf-skillchip" data-s="' + i + '" style="--sc:' + s.col + '">' + s.c +
        '<i>' + s.k + '</i></div>').join('');
      wrap.querySelectorAll('[data-s]').forEach(el => {
        el.addEventListener('pointerenter', () => {
          const tip = $('kfSkillTip'); if (tip) { tip.textContent = SKILLS[+el.dataset.s].t; tip.classList.add('on'); }
        });
        el.addEventListener('pointerleave', () => {
          const tip = $('kfSkillTip'); if (tip) tip.classList.remove('on');
        });
      });
    }
    /* 音效开关：直接切 PC.Audio.enabled，与全局一致 */
    const snd = $('kfSound');
    if (snd) snd.onclick = () => {
      const A = PC.Audio; if (!A) return;
      A.enabled = !A.enabled;
      snd.textContent = A.enabled ? '♪' : '×';
      snd.classList.toggle('off', !A.enabled);
      if (A.enabled && A.sfx) { try { A.sfx('click'); } catch (e) {} }
    };
    /* 角色档案按钮：给一句角色小传 */
    const cb = $('kfCharBtn');
    if (cb) cb.onclick = () => {
      const tip = $('kfSkillTip'), card = $('kfMenu');
      if (tip) { tip.textContent = '吴铭玄 · 汾阳中学毕业 · 灰棒球服 / 双肩包 / 左胸红金团徽'; tip.classList.add('on');
        clearTimeout(cb._t); cb._t = setTimeout(() => tip.classList.remove('on'), 2200); }
      if (card) card.setAttribute('data-flip', String((Number(card.getAttribute('data-flip')) || 0) + 1));
    };
    /* 在线人数轻微波动，像真在连着的服务器 */
    const on = $('kfOnline');
    setInterval(() => {
      if (!running || !on) return;
      const n = 1000 + Math.floor(Math.random() * 90) + Math.floor(Math.sin(Date.now() / 9000) * 18);
      on.textContent = n.toLocaleString();
    }, 4200);
    window.addEventListener('resize', () => { if (running) resize(); });
  }

  function setTab(id, x, y) {
    tab = id;
    if (x != null) burst(x, y, '#ffd25a', 30);
    const menu = $('kfMenu');
    if (menu) menu.setAttribute('data-tab', id);
  }

  function start() {
    if (running) return;
    cv = $('kfAmbient'); if (!cv) return;
    resize(); running = true; last = performance.now();
    const menu = $('kfMenu');
    if (menu && PC.KOF && PC.KOF.ui) menu.setAttribute('data-tab', PC.KOF.ui.tab || 'match');
    raf = requestAnimationFrame(draw);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  PC.KOFLobby = { start, stop, update, burst, setTab, resize, get tab() { return tab; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
