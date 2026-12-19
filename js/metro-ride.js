/* ==================================================================
   metro-ride.js —— v3.18.9 · 真正像现实里的「坐一段地铁」
   · 车门上方双 LCD：左侧到站信息屏（下一站 / 本站 / 开门侧 / 倒计时 /
     站序点亮 / 中英双语），右侧动态线路图屏（站名 + 当前站高亮 + 换乘）
   · LED 走字屏按「发车 → 区间运行 → 即将到站 → 到站开门」换文案
   · 车厢内饰：分段纵向座椅 / 优先席 / 扶手横杆与吊环 / 塞拉门与开门指示 /
     贯通道 / 空调出风口 / 广播喇叭 / 监控 / 紧急设备 / 防滑地板与黄线 /
     窗外隧道灯流动，到站时窗外真的出现站台与候车乘客
   · 交互：看屏、看线路图、看车门、紧急通话器；到站阶段自动播报
   所有绘制走 PC.World.prop 的前缀路由（mr*），不碰战斗 / 音乐 / 存档。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U;
  const T = 16;

  /* ---------------- 站表（沿用街区既有地名，不另编新站） ---------------- */
  const ST = (cn, en, tr) => ({ cn, en, tr: tr || '' });
  /* 3.9 站表跟着线路图走：S1 到迂龙路、S2 到落华城，不再把落华城塞进
     1 号线或有轨电车的站序里（那是之前线路图乱掉的根因）。 */
  const ST_SG = ST('曙光路', 'SHUGUANG LU', '换乘 S1 / S2 线');
  const ST_YN = ST('迂龙南路', 'YULONG NANLU', '换乘 S1 / S2 线');
  const ST_YL = ST('迂龙路', 'YULONG ROAD', '换乘 S1 / S2 · 有轨 1 号线');
  const ST_LH = ST('落华城', 'LUOHUA CITY', '换乘 S1 / S2 线 · 红灯长廊');
  const ST_JY = ST('景迂路', 'JINGYU LU', '');
  const ST_HT = ST('海滩站', 'HAITAN', '终点站 · 左边是海');
  const L1 = [ST_SG, ST_YN, ST_YL];
  const BEACH = [ST_YL, ST_JY, ST_HT];

  let ride = null, startedAt = 0, lastPhase = '', lastStop = -1;
  let arriveAt = 0, lastAnnounce = '';
  let scrollX = 0, lastTm = null;

  function routeOf(r) {
    if (!r) return L1.slice();
    if (r.id === 'tram' || r.to === 'beach' || r.from === 'beach')
      return r.to === 'yulong' ? BEACH.slice().reverse() : BEACH.slice();
    /* S2 落华城方向：从曙光路始发或迂龙路始发，反向回程 */
    if (r.id === 's2' || r.to === 'luohua' || r.from === 'luohua') {
      const a = r.from === 'street' ? [ST_SG, ST_YN, ST_LH] : [ST_YL, ST_YN, ST_LH];
      return r.to === 'luohua' ? a.slice() : a.slice().reverse();
    }
    /* S1 迂龙路方向：落华城始发时经过迂龙南路 */
    if (r.id === 's1' && r.from === 'luohua') return [ST_LH, ST_YN, ST_YL];
    const a = L1.slice();
    return r.to === 'yulong' ? a : a.slice().reverse();
  }
  function lineColor() { return (ride && ride.car) || '#4fb8a8'; }
  function lineNo() {
    if (!ride) return '1 号线';
    return ride.no || (ride.en && ride.en.indexOf('AIR') >= 0 ? '有轨 1 号线' :
      ride.id === 's1' ? 'S1 线' : ride.id === 's2' ? 'S2 线' : '1 号线');
  }
  function isTram() { return !!(ride && (ride.id === 'tram' || ride.id === 'tramBeach' || ride.to === 'beach')); }

  function begin(r) {
    ride = Object.assign({}, r || {});
    startedAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    lastPhase = ''; lastStop = -1; arriveAt = 0; lastAnnounce = '';
    scrollX = 0; lastTm = null;
  }
  function progress() {
    if (PC.Main && PC.Main.rideProgress) { try { return U.clamp(PC.Main.rideProgress(), 0, 1); } catch (e) {} }
    if (!ride || !ride.secs) return .35;                 // 单独 render 的兜底
    return U.clamp((performance.now() - startedAt) / (ride.secs * 1000), 0, 1);
  }
  function arrived() {
    if (PC.Main && PC.Main.rideArrived) { try { return !!PC.Main.rideArrived(); } catch (e) {} }
    return progress() >= 1;
  }
  function phase() {
    const p = progress();
    if (arrived()) return 'arrived';
    if (p < .14) return 'depart';
    if (p < .68) return 'running';
    return 'approach';
  }
  /* v3.18.9：发车加速 → 区间匀速 → 进站减速 → 到站停稳。
     窗外的隧道灯速度、吊环摆幅、走字屏节奏都读这个值。 */
  function speed() {
    const p = progress(), ph = phase();
    if (ph === 'arrived') return 0;
    if (ph === 'depart') return .25 + .55 * (p / .14);
    if (ph === 'running') return 1;
    return .8 - .62 * ((p - .68) / .32);
  }
  function stateLabel() {
    const ph = phase();
    return ph === 'arrived' ? '停站中 DWELL' : ph === 'depart' ? '启动 DEPARTING'
      : ph === 'running' ? '运行中 RUNNING' : '减速进站 APPROACHING';
  }
  /* 到站后车门不是瞬间弹开，而是 ~0.75s 渐进滑开 */
  function doorOpen() {
    if (!arrived()) return 0;
    if (!arriveAt) arriveAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    return U.clamp(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - arriveAt) / 750, 0, 1);
  }
  function announce() { return lastAnnounce; }
  /* 累计「行驶距离」：发车加速、区间匀速、进站减速，窗外灯带与走字屏共用 */
  function scrollStep(t) {
    const tm = t.time || 0;
    if (lastTm !== null && tm > lastTm && tm - lastTm < 1) scrollX += (tm - lastTm) * 145 * speed();
    lastTm = tm;
  }
  function stops() { return routeOf(ride); }
  function stopIndex() {
    const s = stops(), p = progress();
    if (arrived()) return s.length - 1;
    return U.clamp(Math.floor(p * (s.length - 1) + .38), 0, s.length - 2);
  }
  function nextStop() { const s = stops(); return s[U.clamp(stopIndex() + 1, 0, s.length - 1)]; }
  function currentStop() { return stops()[stopIndex()]; }
  function doorSide() { return ride && ride.to === 'street' ? '右' : '左'; }
  function etaMin() {
    const m = (ride && ride.mins) || 6;
    return Math.max(1, Math.ceil((1 - progress()) * m));
  }
  function clock() {
    try { return PC.State.timeStr(); } catch (e) { return '08:00'; }
  }
  function temp() {
    try { return PC.State.tempAt(ride && ride.to ? ride.to : 'street') + '°C'; } catch (e) { return '17°C'; }
  }
  function info() {
    const s = stops(), i = stopIndex(), nx = nextStop(), ph = phase();
    return {
      line: lineNo(), en: (ride && ride.en) || 'LINE 1 / AB', color: lineColor(),
      dest: (ride && ride.to) || 'yulong',
      from: s[0].cn, to: s[s.length - 1].cn, destEn: s[s.length - 1].en,
      current: s[i].cn, next: nx.cn, nextEn: nx.en, nextTr: nx.tr,
      phase: ph, arrived: arrived(), doorSide: doorSide(), eta: etaMin(),
      progress: progress(), carNo: carNo(), stops: s.map(x => x.cn + ' ' + x.en)
    };
  }
  function carNo() {
    try { return 'Y1 0' + (1 + ((PC.State.d().day || 1) % 6)) + ' / 03'; } catch (e) { return 'Y1 0001 / 03'; }
  }

  /* ---------------- 自动播报（阶段变化只播一次） ---------------- */
  /* onPhase 直接按阶段 + 站序生成播报文案，保证与 LCD 高亮的站同步 */
  function chime() {
    try {
      PC.Audio.sfx('click');
      setTimeout(() => PC.Audio.beep(880, .12, 'sine', .028), 90);
      setTimeout(() => PC.Audio.beep(1174, .16, 'sine', .026), 220);
    } catch (e) {}
  }
  function onPhase() {
    const ph = phase(), i = stopIndex(), nx = nextStop(), s = stops();
    /* 到站播报一次 */
    if (ph === 'arrived' && lastPhase !== 'arrived') {
      lastPhase = ph; lastStop = i; arriveAt = performance.now();
      const msg = '🚉 ' + s[s.length - 1].cn + ' 到了 · ' + doorSide() + '侧车门开启，请先下后上';
      lastAnnounce = msg;
      try { PC.Audio.sfx('ok'); } catch (e) {}
      /* 车门滑开时的那声叮咚 */
      setTimeout(() => { try { PC.Audio.sfx('doorBell'); } catch (e) {} }, 130);
      try { PC.UI.toast(msg); } catch (e) {}
      try { PC.State.logMsg('到站广播：' + msg); } catch (e) {}
      return msg;
    }
    /* 每过一站播报一次「下一站」，与 LCD 高亮的站序严格同步 */
    if (i !== lastStop) {
      lastStop = i; lastPhase = ph;
      const msg = (ph === 'depart' ? '🚇 车门关闭，列车启动 · ' : '📢 下一站 ') +
        nx.cn + ' ' + nx.en + (nx.tr ? ' · ' + nx.tr : '') +
        (ph === 'approach' ? ' · ' + doorSide() + '侧开门，请准备下车' : ' · 请扶好站稳');
      lastAnnounce = msg; chime();
      try { PC.UI.toast(msg); } catch (e) {}
      try { PC.State.logMsg('车厢广播：' + msg.replace(/^[^\s]+\s/, '')); } catch (e) {}
      return msg;
    }
    if (ph === lastPhase) return null;
    lastPhase = ph;
    let msg = ph === 'depart' ? '🚇 车门关闭，列车启动 · 请勿倚靠车门'
      : ph === 'approach' ? '🔔 列车即将到站 · 请提前做好下车准备'
      : '📢 列车运行中 · 请扶好站稳';
    lastAnnounce = msg; chime();
    try { PC.UI.toast(msg); } catch (e) {}
    try { PC.State.logMsg('车厢广播：' + msg.replace(/^[^\s]+\s/, '')); } catch (e) {}
    return msg;
  }

  /* ---------------- 文案 ---------------- */
  function stripText() {
    const ph = phase(), nx = nextStop(), cur = currentStop(), s = stops();
    const tips = '请勿倚靠车门　·　请给有需要的乘客让座　·　禁止吸烟　·　小心站台间隙　';
    if (ph === 'depart') return '◆ 列车即将启动　·　' + lineNo() + ' 开往 ' + s[s.length - 1].cn + ' ' + s[s.length - 1].en + '　◆　' + tips;
    if (ph === 'running') return '◆ 下一站　' + nx.cn + '  ' + nx.en + (nx.tr ? '　·　' + nx.tr : '') + '　◆　' + tips;
    if (ph === 'approach') return '◆ 列车运行前方　' + nx.cn + ' ' + nx.en + '　·　' + doorSide() + '侧开门　◆　' + tips;
    return '◆ 本站　' + s[s.length - 1].cn + ' ' + s[s.length - 1].en + ' 到了　·　' + doorSide() + '侧车门开启　·　请先下后上　◆　';
  }
  function noticeText() {
    const ph = phase();
    if (ph === 'arrived') return '列车已到站 / ARRIVED　·　车门开启　·　' + clock();
    if (ph === 'approach') return '即将到站 / APPROACHING　·　' + doorSide() + '侧开门　·　预计 ' + etaMin() + ' 分';
    return '本次列车开往 ' + stops()[stops().length - 1].cn + '　·　' + clock() + '　·　' + temp();
  }

  /* ---------------- 绘制小工具 ---------------- */
  function R(ctx, x, y, w, h, c) { D.rect(ctx, x, y, w, h, c); }
  function F(ctx, x, y, w, h, c, t) { D.frame(ctx, x, y, w, h, c, t || 1); }
  function TXT(ctx, s, x, y, sz, c, a, b) { D.text(ctx, s, x, y, sz, c, a, b); }
  function blink(tm, sp) { return (Math.sin((tm || 0) * (sp || 5)) + 1) / 2; }

  /* ================= ① 车门上方主 LCD 到站屏 ================= */
  function drawLCD(ctx, x, y, w, h, t) {
    const tm = t.time || 0, ph = phase(), s = stops(), i = stopIndex(), nx = nextStop();
    const col = lineColor(), arr = arrived();
    /* 金属外壳 + 内屏 */
    R(ctx, x, y, w, h, '#10131c'); F(ctx, x, y, w, h, '#39404f', 1);
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#061421');
    /* ① 顶部线路色带 + 线路信息行 */
    R(ctx, x + 2, y + 2, w - 4, 5, col);
    R(ctx, x + 2, y + 7, w - 4, 1, 'rgba(255,255,255,.35)');
    TXT(ctx, '● ' + lineNo() + (isTram() ? ' AIR' : ''), x + 6, y + 9, 7, col, 'left', true);
    TXT(ctx, '开往 ' + s[s.length - 1].cn + ' / TO ' + s[s.length - 1].en, x + 6, y + 17, 6, '#9fd0ff');
    TXT(ctx, carNo(), x + w - 6, y + 9, 6, '#7f8ba0', 'right');
    TXT(ctx, '● ' + stateLabel(), x + w - 6, y + 17, 6, '#7fe0c8', 'right');
    R(ctx, x + 4, y + 24, w - 8, 1, '#1d4a5e');
    /* ② 主体左半：下一站 / 本站 大字 */
    const half = Math.floor(w * .55);
    const head = arr ? '本站  THIS STOP' : ph === 'approach' ? '即将到达  ARRIVING' : '下一站  NEXT STOP';
    TXT(ctx, head, x + 8, y + 27, 6, arr ? '#7fe0c8' : '#ffd25a', 'left', true);
    TXT(ctx, arr ? s[s.length - 1].cn : nx.cn, x + 8, y + 34, 14, '#ffffff', 'left', true);
    TXT(ctx, arr ? s[s.length - 1].en : nx.en, x + 8, y + 50, 6, '#8fd8ff');
    if (nx.tr && !arr) TXT(ctx, '◇ ' + nx.tr, x + 8, y + 58, 6, '#ffd25a');
    /* ③ 主体右半：倒计时 / 车内时间 / 开门侧（到站闪烁） */
    const rx = x + half, rw = w - half - 4;
    R(ctx, rx, y + 26, rw, 38, '#071c2b');
    TXT(ctx, arr ? '已到站' : '预计 ' + etaMin() + ' 分', rx + 4, y + 28, 7, arr ? '#7fe0c8' : '#ffd25a', 'left', true);
    TXT(ctx, clock() + '  ' + temp(), rx + rw - 4, y + 37, 6, '#8fd8ff', 'right');
    const sideOn = arr || ph === 'approach';
    const sideC = sideOn ? (blink(tm, 6) > .35 ? '#7fe0c8' : '#2a5a50') : '#37506a';
    TXT(ctx, doorSide() + '侧开门', rx + 4, y + 46, 6, sideC, 'left', true);
    TXT(ctx, 'DOORS OPEN ' + (doorSide() === '左' ? 'LEFT' : 'RIGHT'), rx + 4, y + 55, 5, sideC);
    TXT(ctx, doorSide() === '左' ? '◀◀' : '▶▶', rx + rw - 4, y + 28, 10, sideC, 'right', true);
    /* ④ 站点序列：全宽横线 + 已过 / 当前 / 下一站高亮 */
    const sy = y + 67, sw = (w - 12) / s.length;
    R(ctx, x + 6, sy + 3, w - 12, 1, '#264a5c');
    s.forEach((q, k) => {
      const px = x + 6 + sw * k;
      const passed = k < i, cur = k === i, nxt = k === i + 1, end = arr && k === s.length - 1;
      const c = end ? '#7fe0c8' : cur ? col : nxt ? (blink(tm, 7) > .4 ? '#ffd25a' : '#8a6a24')
        : passed ? '#3c6a70' : '#597a95';
      D.circle(ctx, px + 3, sy + 3, cur || nxt || end ? 3 : 2, c);
      TXT(ctx, q.cn, px + 8, sy + 1, 6, cur || end ? '#fff' : nxt ? '#ffd25a' : passed ? '#4d7b85' : '#8fb0c8');
      TXT(ctx, q.en, px + 8, sy + 9, 5, passed ? '#3c6a70' : '#587e94');
    });
    R(ctx, x + 2, y + 2, w - 4, 1, 'rgba(255,255,255,.18)');
  }

  /* ================= ② 线路图 LCD ================= */
  function drawRoute(ctx, x, y, w, h, t) {
    const tm = t.time || 0, s = stops(), i = stopIndex(), col = lineColor(), arr = arrived();
    R(ctx, x, y, w, h, '#10131c'); F(ctx, x, y, w, h, '#39404f', 1);
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#081a26');
    R(ctx, x + 2, y + 2, w - 4, 4, col);
    TXT(ctx, '线路图 / ROUTE MAP', x + 6, y + 9, 6, '#9fd0ff', 'left', true);
    TXT(ctx, lineNo(), x + w - 6, y + 9, 6, col, 'right', true);
    /* 竖向站表：当前站高亮、下一站闪烁、已过站变暗、◇ 换乘 */
    const rowH = Math.floor((h - 26) / s.length), y0 = y + 20;
    R(ctx, x + 11, y0 + 4, 2, rowH * (s.length - 1), '#2b5a68');
    R(ctx, x + 11, y0 + 4, 2, rowH * (s.length - 1) * progress(), col);
    s.forEach((q, k) => {
      const ry = y0 + k * rowH;
      const passed = k < i, cur = k === i, nxt = k === i + 1, end = arr && k === s.length - 1;
      const c = end ? '#7fe0c8' : cur ? col : nxt ? (blink(tm, 7) > .4 ? '#ffd25a' : '#8a6a24')
        : passed ? '#3c6a70' : '#7d9fb5';
      if (cur || nxt || end) R(ctx, x + 5, ry, w - 10, rowH - 1, 'rgba(255,210,90,.08)');
      D.circle(ctx, x + 12, ry + 4, cur || nxt || end ? 3 : 2, c);
      TXT(ctx, q.cn, x + 20, ry, 7, cur || nxt || end ? '#fff' : passed ? '#547d88' : '#a9c8dc', 'left', true);
      TXT(ctx, q.en, x + 20, ry + 8, 5, passed ? '#426a76' : '#6f9bb2');
      if (q.tr) TXT(ctx, '◇', x + w - 9, ry + 1, 7, '#ffd25a', 'right');
    });
    R(ctx, x + 2, y + 2, w - 4, 1, 'rgba(255,255,255,.18)');
  }

  /* ================= ③ 贯穿车厢的 LED 走字屏 ================= */
  function drawStrip(ctx, x, y, w, h, t) {
    const tm = t.time || 0;
    R(ctx, x, y, w, h, '#0a0d18'); F(ctx, x, y, w, h, '#2b3448', 1);
    const strip = stripText();
    ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 1, w - 6, h - 2); ctx.clip();
    ctx.font = '7px "Courier New","WenQuanYi Micro Hei",monospace';
    const sw = Math.max(200, ctx.measureText(strip).width), so = (scrollX * .2 + tm * 8) % sw;
    TXT(ctx, strip, x + 4 - so, y + 3, 7, arrived() ? '#7fe0c8' : '#ffd25a');
    TXT(ctx, strip, x + 4 - so + sw, y + 3, 7, arrived() ? '#7fe0c8' : '#ffd25a');
    ctx.restore();
    if (PC.RailLogo) try { PC.RailLogo.draw(ctx, x + w - 8, y + h / 2, Math.min(10, h - 2)); } catch (e) {}
  }

  /* ================= ③-b 车厢广播字幕（与播报同步） ================= */
  function drawAnnounce(ctx, x, y, w, h, t) {
    const tm = t.time || 0;
    R(ctx, x, y, w, h, 'rgba(6,16,30,.92)');
    R(ctx, x, y, 2, h, lineColor());
    R(ctx, x, y + h - 1, w, 1, 'rgba(127,224,200,.45)');
    /* 小喇叭：播报时轻微闪 */
    R(ctx, x + 6, y + 5, 3, 5, '#ffd25a');
    D.circle(ctx, x + 11, y + 7, 2.5, blink(tm, 6) > .4 ? '#ffd25a' : '#8a6a24');
    const msg = (lastAnnounce || '车厢广播 / ON-BOARD ANNOUNCEMENT') + '　◆　';
    ctx.save(); ctx.beginPath(); ctx.rect(x + 16, y + 1, w - 18, h - 2); ctx.clip();
    ctx.font = '7px "Courier New","WenQuanYi Micro Hei",monospace';
    const mw = Math.max(90, ctx.measureText(msg).width), mo = (tm * 20) % mw;
    TXT(ctx, msg, x + 16 - mo, y + 4, 7, '#7fe0c8');
    TXT(ctx, msg, x + 16 - mo + mw, y + 4, 7, '#7fe0c8');
    ctx.restore();
  }

  /* ================= ④ 车窗：隧道灯流动 / 到站出现站台 ================= */
  function drawWindow(ctx, x, y, w, h, t) {
    const tm = t.time || 0, arr = arrived(), ph = phase();
    R(ctx, x, y, w, h, '#20283a'); F(ctx, x, y, w, h, '#5a6478', 2);
    R(ctx, x + 3, y + 3, w - 6, h - 6, '#050b1c');
    if (arr || ph === 'approach' && progress() > .82) {
      const open = arr ? doorOpen() : 0;
      /* 到站：窗外是站台——立柱、屏蔽门、站名带、候车剪影 */
      R(ctx, x + 3, y + 3, w - 6, h - 6, '#203048');
      R(ctx, x + 3, y + h - 12, w - 6, 9, '#7a8296');
      R(ctx, x + 3, y + h - 13, w - 6, 2, '#ffd25a');
      R(ctx, x + 3, y + 8, w - 6, 7, '#0b2b44');
      TXT(ctx, (arr ? stops()[stops().length - 1].cn : nextStop().cn) + '  ' +
        (arr ? stops()[stops().length - 1].en : nextStop().en), x + w / 2, y + 9, 7, '#ffd25a', 'center', true);
      /* 站台屏蔽门：随车门一起滑开 */
      for (let i = 0; i < 3; i++) {
        const qx = x + 10 + i * (w - 20) / 2;
        R(ctx, qx, y + 18, 3, h - 32, '#9aa6bd');
        const gw = (w - 20) / 2 - 10, slide = open * (gw / 2 - 3);
        R(ctx, qx + 5, y + 20, gw / 2 - slide, h - 34, 'rgba(160,210,235,.18)');
        R(ctx, qx + 5 + gw / 2 + slide, y + 20, gw / 2 - slide, h - 34, 'rgba(160,210,235,.18)');
        D.circle(ctx, qx + 5 + gw / 2, y + 22, 2, open > .5 ? '#4caf7d' : '#ffd25a');
      }
      /* 上下车的乘客剪影：开门后缓慢走动 */
      for (let i = 0; i < 3; i++) {
        const qx = x + 16 + i * (w - 32) / 2 + Math.sin(tm * 1.3 + i) * 3 * open;
        D.circle(ctx, qx, y + h - 22, 3, '#e8c9a0');
        R(ctx, qx - 3, y + h - 19, 6, 9, i % 2 ? '#4b6a8a' : '#8a5b6a');
      }
    } else {
      /* 隧道：一格一格的灯带向后掠过，还有电缆与接缝 */
      const off = scrollX % 44;
      R(ctx, x + 3, y + 3, w - 6, 3, '#101c33');
      R(ctx, x + 3, y + h - 7, w - 6, 2, '#16223c');
      for (let i = -1; i < Math.ceil(w / 22) + 1; i++) {
        const lx = x + 6 + i * 22 + off;
        if (lx > x + 2 && lx < x + w - 10) {
          R(ctx, lx, y + 9, 9, 3, 'rgba(255,228,160,.78)');
          R(ctx, lx + 2, y + 13, 5, 1, 'rgba(255,228,160,.28)');
        }
      }
      for (let i = 0; i < Math.ceil(w / 34); i++) {
        const lx = x + 8 + i * 34 + off * .6;
        if (lx < x + w - 6) R(ctx, lx, y + h - 12, 2, 6, 'rgba(120,160,210,.35)');
      }
    }
    R(ctx, x + 3, y + h - 5, w - 6, 2, lineColor());
    R(ctx, x + w / 2 - 1, y + 3, 2, h - 6, '#3b4358');
    R(ctx, x + 3, y + 3, w - 6, 1, 'rgba(255,255,255,.30)');
  }

  /* ================= ⑤ 顶棚：灯带 / 空调 / 喇叭 / 监控 ================= */
  function drawCeiling(ctx, x, y, w, h, t) {
    const tm = t.time || 0;
    R(ctx, x, y, w, h, '#d9dee6');
    R(ctx, x, y + h - 4, w, 4, '#9aa3b2');
    for (let i = 0; i < w; i += 70) {
      R(ctx, x + i + 8, y + 4, 48, 5, '#f2f8ff');
      R(ctx, x + i + 12, y + 9, 40, 2, 'rgba(230,244,255,.55)');
      R(ctx, x + i + 8, y + 13, 48, 1, 'rgba(59,59,143,.25)');
    }
    for (let i = 0; i < w; i += 110) {
      R(ctx, x + i + 16, y + 16, 30, 7, '#aeb6c4');
      for (let j = 0; j < 5; j++) R(ctx, x + i + 18 + j * 5, y + 17, 2, 5, '#6b7382');
    }
    /* 广播喇叭：播报时亮一下 */
    for (let i = 0; i < w; i += 170) {
      const on = (tm * 1.1 + i) % 5 < .35;
      R(ctx, x + i + 60, y + 19, 12, 6, '#6b7382');
      D.circle(ctx, x + i + 66, y + 22, 3, on ? '#ffd25a' : '#3f4656');
    }
    /* 监控探头 */
    for (let i = 0; i < w; i += 250) {
      R(ctx, x + i + 90, y + 24, 3, 5, '#8f92b5');
      R(ctx, x + i + 93, y + 28, 12, 5, '#3b3b46');
      D.circle(ctx, x + i + 103, y + 30, 1.6, Math.floor(tm * 2) % 2 ? '#e2564d' : '#5b4fb3');
    }
  }

  /* ================= ⑥ 分段纵向座椅 / 优先席 ================= */
  function drawSeat(ctx, x, y, w, h, t, p) {
    const pr = !!(p && p.priority), col = pr ? '#d9a83a' : lineColor();
    R(ctx, x, y + 3, w, h - 3, '#1b2433');
    R(ctx, x + 2, y + 2, w - 4, h - 8, col);
    R(ctx, x + 2, y + 2, w - 4, 3, pr ? '#ffe3a0' : '#8ee0d2');
    R(ctx, x + 2, y + h - 8, w - 4, 4, '#2a2a3e');
    /* 座位分隔：每 22px 一个独立座 */
    for (let i = 22; i < w - 4; i += 22) {
      R(ctx, x + 2 + i, y + 4, 2, h - 12, 'rgba(10,20,35,.55)');
      D.circle(ctx, x + 2 + i + 1, y + 6, 1, '#eaf4ff');
    }
    /* 座椅下方裙板 + 支脚 */
    R(ctx, x + 3, y + h - 4, w - 6, 3, '#8f92b5');
    for (let i = 8; i < w - 6; i += 30) R(ctx, x + i, y + h - 1, 4, 3, '#5b6072');
    if (pr) {
      R(ctx, x + 2, y + 2, w - 4, 4, '#ffd25a');
      TXT(ctx, '爱心专座 PRIORITY', x + 5, y + 10, 5, '#5a2a10', 'left', true);
    }
  }

  /* ================= ⑦ 扶手：横杆 + 竖杆 + 三角吊环 ================= */
  function drawPole(ctx, x, y, w, h, t) {
    const tm = t.time || 0;
    R(ctx, x, y, w, h, '#c9cdd6');
    R(ctx, x + 1, y, 1, h, 'rgba(255,255,255,.8)');
    D.circle(ctx, x + w / 2, y + 5, 3, '#ffd25a');
    R(ctx, x - 2, y + h - 4, w + 4, 4, '#8f92b5');
  }
  function drawRings(ctx, x, y, w, h, t) {
    const tm = t.time || 0, ph = phase();
    R(ctx, x + 4, y + 3, w - 8, 3, '#c9cdd6');
    R(ctx, x + 4, y + 3, w - 8, 1, 'rgba(255,255,255,.85)');
    const n = Math.max(4, Math.floor((w - 20) / 26));
    for (let i = 0; i < n; i++) {
      const rx = x + 12 + i * (w - 24) / n;
      const amp = .25 + 2.1 * speed();
      const sway = Math.sin(tm * (1.1 + 1.4 * speed()) + i * .8) * amp;
      D.line(ctx, rx, y + 6, rx + sway, y + 15, '#c9cdd6', 1);
      ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx + sway - 4, y + 22); ctx.lineTo(rx + sway, y + 15); ctx.lineTo(rx + sway + 4, y + 22);
      ctx.stroke();
      D.circle(ctx, rx + sway, y + 15, 1.4, '#fff3c4');
    }
  }

  /* ================= ⑧ 塞拉门 ================= */
  function drawDoor(ctx, x, y, w, h, t, p) {
    const tm = t.time || 0, arr = arrived(), ph = phase();
    const open = doorOpen();
    R(ctx, x, y, w, h, '#2b3446'); F(ctx, x, y, w, h, '#8f92b5', 1);
    const dw = (w / 2 - 3) * (1 - open * .82);
    /* 门玻璃：窗外站台 / 隧道 */
    [[x + 2, dw], [x + w - 2 - dw, dw]].forEach(q => {
      R(ctx, q[0], y + 4, q[1], h - 10, '#8fb8cf');
      R(ctx, q[0] + 2, y + 6, q[1] - 4, h - 14, arr ? '#28405c' : '#101c33');
      R(ctx, q[0] + 2, y + 6, q[1] - 4, 2, 'rgba(255,255,255,.5)');
      if (arr) { R(ctx, q[0] + 4, y + h - 16, q[1] - 8, 2, '#ffd25a'); }
      else for (let i = 0; i < 3; i++) R(ctx, q[0] + 4 + i * 12, y + 12, 6, 2, 'rgba(255,228,160,.55)');
    });
    if (open > .1) {
      R(ctx, x + w / 2 - dw / 2, y + 4, dw, h - 10, '#0b1030');
      R(ctx, x + w / 2 - dw / 2, y + h - 10, dw, 4, '#ffd25a');
      R(ctx, x + w / 2 - 8, y + h - 8, 16, 2, 'rgba(255,255,255,.4)');
    }
    /* 门框密封条、门号、开门指示灯 */
    R(ctx, x, y, w, 4, '#3b3b46');
    R(ctx, x, y + h - 6, w, 3, '#3b3b46');
    const led = arr ? '#4caf7d' : ph === 'approach' ? (blink(tm, 6) > .5 ? '#ffd25a' : '#8a6a24') : '#e2564d';
    D.circle(ctx, x + w / 2, y + 6, 2.5, led);
    TXT(ctx, 'DOOR ' + (p && p.no ? p.no : '01'), x + 4, y + h - 6, 6, '#ffd25a', 'left', true);
    TXT(ctx, open > .6 ? '车门开启 / OPEN' : '请勿倚靠 / STAND CLEAR', x + w / 2, y + h + 2, 6,
      open > .6 ? '#7fe0c8' : '#ffd25a', 'center');
    /* 门区黄线 */
    R(ctx, x, y + h + 9, w, 2, '#ffd25a');
  }

  /* ================= ⑨ 地板 / 标识 / 贯通道 / 电视 ================= */
  function drawFloor(ctx, x, y, w, h, t) {
    D.dither(ctx, x, y, w, h, 'rgba(40,48,70,.25)', .22, 7);
    for (let i = 0; i < w; i += 24) D.line(ctx, x + i, y, x + i, y + h, 'rgba(59,59,143,.14)', 1);
    R(ctx, x, y + 4, w, 3, '#ffd25a');
    R(ctx, x, y + h - 5, w, 3, 'rgba(255,210,90,.65)');
  }
  function drawSigns(ctx, x, y, w, h, t, p) {
    const tm = t.time || 0;
    const ic = (p && p.icon) || 'info';
    const small = h < 40, sz = small ? 5 : 6, cy = small ? y + 15 : y + 19;
    R(ctx, x, y, w, h, '#f4f1e4'); F(ctx, x, y, w, h, '#3b3b8f', 1);
    R(ctx, x + 2, y + 2, w - 4, 8, '#e2564d');
    TXT(ctx, (p && p.top) || 'NOTICE', x + w / 2, y + 3, sz, '#fff', 'center', true);
    if (ic === 'wheel') {
      D.circle(ctx, x + w / 2, cy, 6, '#2a5aa8');
      D.circle(ctx, x + w / 2, cy, 3.5, '#f4f1e4');
      TXT(ctx, '轮椅专用', x + w / 2, cy + 8, sz, '#3b3b8f', 'center', true);
    } else if (ic === 'phone') {
      R(ctx, x + w / 2 - 4, cy - 6, 8, 11, '#3b3b8f');
      D.circle(ctx, x + w / 2, cy - 1, 2, blink(tm, 4) > .5 ? '#e2564d' : '#f4f1e4');
      TXT(ctx, '紧急通话', x + w / 2, cy + 8, sz, '#3b3b8f', 'center', true);
    } else if (ic === 'ext') {
      R(ctx, x + w / 2 - 3, cy - 6, 6, 13, '#e2564d');
      R(ctx, x + w / 2 - 5, cy - 8, 10, 2, '#3b3b46');
      TXT(ctx, '灭火器', x + w / 2, cy + 8, sz, '#3b3b8f', 'center', true);
    } else if (ic === 'hammer') {
      R(ctx, x + w / 2 - 5, cy, 10, 3, '#e2564d');
      R(ctx, x + w / 2 - 1, cy - 4, 2, 10, '#8f92b5');
      TXT(ctx, '安全锤', x + w / 2, cy + 8, sz, '#3b3b8f', 'center', true);
    } else {
      D.circle(ctx, x + w / 2, cy, 6, '#e2564d');
      D.line(ctx, x + w / 2 - 4, cy + 4, x + w / 2 + 4, cy - 4, '#fff', 2);
      TXT(ctx, (p && p.label) || '禁止倚靠', x + w / 2, cy + 8, sz, '#3b3b8f', 'center', true);
    }
  }

  function drawGangway(ctx, x, y, w, h, t) {
    R(ctx, x, y, w, h, '#1b1f2e'); F(ctx, x, y, w, h, '#5b6072', 2);
    for (let i = 0; i < h; i += 7) R(ctx, x + 2, y + i, w - 4, 3, i % 14 ? '#3b4054' : '#2a2e40');
    R(ctx, x + w / 2 - 1, y, 2, h, '#8f92b5');
    TXT(ctx, '车厢连接 / GANGWAY', x + w / 2, y + h + 2, 6, '#8f92b5', 'center');
  }
  function drawTV(ctx, x, y, w, h, t) {
    const tm = t.time || 0;
    R(ctx, x, y, w, h, '#10131c'); F(ctx, x, y, w, h, '#39404f', 1);
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#071625');
    const k = Math.floor(tm / 4) % 3;
    if (k === 2 || arrived()) {
      R(ctx, x + 4, y + 4, w - 8, 5, lineColor());
      TXT(ctx, arrived() ? '本站 ' + stops()[stops().length - 1].cn : '下一站 ' + nextStop().cn,
        x + 6, y + 12, 9, '#fff', 'left', true);
      TXT(ctx, noticeText(), x + 6, y + 26, 6, '#8fd8ff');
    } else {
      R(ctx, x + 4, y + 4, w - 8, 12, k ? '#8a5b3b' : '#e2564d');
      TXT(ctx, k ? 'M-Coffee 蓝草 7折' : '无限極人生 · 创造你的路', x + 6, y + 19, 7, '#ffd25a', 'left', true);
      TXT(ctx, 'INFINITY LIVES / YUANYU', x + 6, y + 29, 5, '#7f7bc0');
    }
    if (h >= 64) {
      R(ctx, x + 4, y + 38, w - 8, 1, '#1d4a5e');
      stops().forEach((q, k) => TXT(ctx, (k === stopIndex() ? '●' : k < stopIndex() ? '✓' : '○') + q.cn,
        x + 6, y + 42 + k * 8, 6, k === stopIndex() ? '#ffd25a' : '#8fb0c8'));
    }
    R(ctx, x + 4, y + h - 7, (w - 8) * ((tm / 4) % 1), 2, lineColor());
  }

  /* ---------------- prop 路由 ---------------- */
  function prop(ctx, p, t) {
    if (!D) return;
    scrollStep(t);
    const x = p.x * T, y = p.y * T, w = (p.w || 1) * T, h = (p.h || 1) * T;
    switch (p.kind) {
      case 'mrCeiling': drawCeiling(ctx, x, y, w, h, t); break;
      case 'mrWindow':  drawWindow(ctx, x, y, w, h, t); break;
      case 'mrLcd':     drawLCD(ctx, x, y, w, h, t); break;
      case 'mrRoute':   drawRoute(ctx, x, y, w, h, t); break;
      case 'mrStrip':   drawStrip(ctx, x, y, w, h, t); break;
      case 'mrAnnounce':drawAnnounce(ctx, x, y, w, h, t); break;
      case 'mrSeat':    drawSeat(ctx, x, y, w, h, t, p); break;
      case 'mrPole':    drawPole(ctx, x, y, w, h, t); break;
      case 'mrRings':   drawRings(ctx, x, y, w, h, t); break;
      case 'mrDoor':    drawDoor(ctx, x, y, w, h, t, p); break;
      case 'mrFloor':   drawFloor(ctx, x, y, w, h, t); break;
      case 'mrSigns':   drawSigns(ctx, x, y, w, h, t, p); break;
      case 'mrGangway': drawGangway(ctx, x, y, w, h, t); break;
      case 'mrTv':      drawTV(ctx, x, y, w, h, t); break;
    }
  }

  /* ---------------- 交互弹窗 ---------------- */
  function screenDialog() {
    const I = info(), nx = nextStop();
    PC.UI.showDialog({
      title: '🖥 车厢到站显示屏 · ' + I.line,
      text: '【' + I.line + ' / ' + I.en + '】开往 ' + I.to + ' ' + (ride && ride.en ? '' : '') + '\n' +
        (I.arrived ? '本次列车：' + I.from + ' → ' + I.to + '（已到达）'
          : '当前区间：' + I.current + '　→　' + I.next) + '\n' +
        (I.arrived ? '列车已到站 · ' + I.doorSide + '侧车门开启 · 请先下后上\n'
          : '下一站：' + nx.cn + ' ' + nx.en + '　·　预计约 ' + I.eta + ' 分钟\n' +
            (nx.tr ? '可换乘：' + nx.tr + '\n' : '') + I.doorSide + '侧开门\n') +
        '车厢号 ' + I.carNo + '　·　车内 ' + clock() + '　·　室外 ' + temp() + '\n' +
        '站序：' + I.stops.map((s, k) => (k === stopIndex() ? '●' : k < stopIndex() ? '✓' : '○') + s).join('　') + '\n\n' +
        '车厢广播：' + (lastAnnounce || '列车运行中，请扶好站稳') + '\n' +
        '运行状态：' + stateLabel() + '　·　屏上滚动：请勿倚靠车门 / 请给有需要的乘客让座 / 禁止吸烟 / 小心站台间隙',
      options: [
        { label: '看完整线路图', onPick: () => { mapDialog(); return '__keep'; } },
        { label: '听一遍车厢广播', onPick: () => { chime(); PC.UI.toast(stripText().slice(0, 46)); return '__keep'; } },
        { label: '扶好站稳', onPick: () => '车有点晃，扶住上方的三角吊环。' }
      ]
    });
  }
  function mapDialog() {
    const I = info(), s = stops();
    PC.UI.showDialog({
      title: '🗺 ' + I.line + ' · 车厢线路图',
      text: s.map((q, k) => (k === stopIndex() ? '● ' : k < stopIndex() ? '✓ ' : '○ ') +
        q.cn + ' ' + q.en + (q.tr ? '　◇ ' + q.tr : '')).join('\n') +
        '\n\n终点：' + I.to + '　·　全程约 ' + ((ride && ride.mins) || 6) + ' 分钟　·　票价 2 元\n' +
        '● 当前站　○ 未到站　✓ 已过站　◇ 换乘站',
      options: [
        { label: '回到到站屏', onPick: () => { screenDialog(); return '__keep'; } },
        { label: '合上线路图', onPick: () => null }
      ]
    });
  }
  function doorDialog() {
    const I = info();
    PC.UI.showDialog({
      title: '🚪 ' + (I.arrived ? '车门已开启' : '车门 · 请勿倚靠'),
      text: I.arrived
        ? '列车已到达 ' + I.to + '，' + I.doorSide + '侧车门开启。\n黄色安全线内请勿停留，请先下后上。\n走到车门按 A 下车。'
        : '列车运行中，车门保持关闭。\n本站开门侧：' + I.doorSide + '侧。\n门上方指示灯红色代表车门未开启，到站转绿。\n「小心站台间隙 / MIND THE GAP」',
      options: [
        { label: I.arrived ? '下车' : '再等等', onPick: () => { if (I.arrived) PC.Main.alight(); return null; } },
        { label: '看车门指示灯', onPick: () => '红色 = 车门关闭　·　绿色 = 车门开启　·　闪烁黄 = 即将到站' }
      ]
    });
  }
  function emergencyDialog() {
    PC.UI.showDialog({
      title: '🆘 紧急通话器 / 安全设备',
      text: '车门旁设有紧急通话器，仅在紧急情况使用，可与司机通话。\n' +
        '座椅下方有灭火器，窗边有安全锤，非紧急情况请勿擅动。\n' +
        '车厢两端是贯通道，列车运行中请勿倚靠或穿越。',
      options: [
        { label: '记住了', onPick: () => '「道路千万条，安全第一条。」' },
        { label: '看看禁烟标识', onPick: () => '车厢内全面禁烟，含电子烟。' }
      ]
    });
  }

  PC.MetroRide = {
    begin, prop, onPhase, screenDialog, mapDialog, doorDialog, emergencyDialog,
    progress, arrived, phase, speed, stateLabel, doorOpen, announce, scrollStep,
    info, stops, stopIndex, nextStop, currentStop,
    stripText, noticeText, doorSide, lineNo, lineColor, carNo,
    drawLCD, drawRoute, drawStrip, drawWindow, drawAnnounce,
    get ride() { return ride; }
  };
})();
