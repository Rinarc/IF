/* ==================================================================
   weather.js —— v3.18.18 · 轮转天气 + 三天预报 + 实景特效
   · 14 种天气按季节权重池轮转：连续不重样、同类不会一直赖着不走。
   · d.forecast 存「今天 / 明天 / 后天」三天，确定性生成（同存档刷新不变），
     跨天推进；实际天气从当天预报出发做短时波动，预报基本都说得准。
   · fx() 统一画雨 / 雷暴 / 台风 / 冰雹 / 雨夹雪 / 雾 / 降温的屏幕级粒子，
     室内不画；雪点、落叶、花瓣、热浪仍由 seasons.js 负责。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const W = () => PC.WEATHERS || [];
  const get = id => W().find(w => w.id === id) || W()[0];
  const idx = id => Math.max(0, W().findIndex(w => w.id === id));
  const all = () => W().slice();
  const isRainy = id => ['rain', 'midRain', 'heavyRain', 'thunder', 'typhoon', 'sleet', 'hail'].indexOf(id) >= 0;
  const isSnowy = id => ['snow', 'sleet', 'hail'].indexOf(id) >= 0;
  const isSevere = id => ['heavyRain', 'thunder', 'typhoon', 'hail'].indexOf(id) >= 0;

  /* ---------------- 按季权重池（重复项 = 权重） ---------------- */
  const POOL = {
    spring: ['sunny','sunny','sunny','cloudy','cloudy','overcast','fog','fog',
             'rain','rain','midRain','dusk','cold','hail','thunder'],
    summer: ['sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','dusk','cloudy','overcast',
             'rain','midRain','heavyRain','thunder','thunder','typhoon','hail','fog'],
    autumn: ['cloudy','cloudy','cloudy','overcast','overcast','sunny','sunny','fog','fog',
             'rain','midRain','heavyRain','cold','cold','dusk','typhoon','hail'],
    winter: ['snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','sleet','sleet','hail',
             'cold','cold','overcast','cloudy','fog','sunny','midRain','rain']
  };
  const poolOf = sid => (POOL[sid] || POOL.spring).slice();
  function seasonId() { return PC.Seasons ? PC.Seasons.current().id : 'spring'; }

  /* 确定性哈希：同一存档、同一天、同一序号永远给同一结果 */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function pickFrom(pool, seed) {
    if (!pool.length) return W()[0].id;
    const n = typeof seed === 'number' ? seed : Math.floor(Math.random() * 1e9);
    return pool[n % pool.length];
  }
  /* 轮转：池内等概率起点 + 步进，连续不重样、同类不连着超过 2 次 */
  let lastId = '', runKind = '', runLen = 0;
  function roll(opts) {
    opts = opts || {};
    const pool = opts.pool || poolOf(seasonId());
    let id = pickFrom(pool, opts.seed);
    const kindOf = x => get(x).kind;
    for (let k = 0; k < 24; k++) {
      const kd = kindOf(id);
      const bad = id === lastId || (kd === runKind && runLen >= 3 && pool.length > 2);
      if (!bad) break;
      id = opts.seed === undefined ? pool[U.randInt(0, pool.length - 1)]
        : pickFrom(pool, opts.seed + (k + 1) * 7919);
    }
    const kd = kindOf(id);
    if (kd === runKind) runLen++; else { runKind = kd; runLen = 1; }
    lastId = id;
    return id;
  }

  /* ---------------- 三天预报（写进存档，跨天推进） ---------------- */
  function makeDay(d, dayNo, salt) {
    const sid = seasonId(), pool = poolOf(sid);
    const seed = hash(String(dayNo) + '|' + sid + '|' + (d.identity && d.identity.uid || 'YK') + '|' + (salt || ''));
    let id = pool[seed % pool.length];
    /* 相邻两天不重样，且尽量不同 kind */
    const prev = d.__fprev;
    if (prev && (prev === id || get(prev).kind === get(id).kind)) {
      const cand = pool.filter(x => x !== prev && get(x).kind !== get(prev).kind);
      const list = cand.length ? cand : pool.filter(x => x !== prev);
      if (list.length) id = list[Math.floor(seed / 97) % list.length];
    }
    d.__fprev = id;
    const w = get(id), base = w.temp + (PC.Seasons ? PC.Seasons.current().tempShift : 0);
    const jit = (seed >>> 9) % 5 - 2;
    return {
      day: dayNo, id, name: w.name, kind: w.kind, level: w.level,
      hi: base + 2 + (jit > 0 ? jit : 0), lo: base - 3 + (jit < 0 ? jit : 0),
      temp: base + jit, pop: w.pop, wind: w.wind,
      desc: w.desc, warn: w.warn || '', icon: w.icon
    };
  }
  function ensure(d) {
    d = d || St.d();
    if (!Array.isArray(d.forecast) || d.forecast.length !== 3 || d.forecastDay !== d.day ||
        d.forecast.some(f => !f || !get(f.id))) {
      /* 从今天起连排三天；__fprev 只用于生成期，不写进存档 */
      const tmp = { __fprev: null, identity: d.identity };
      const list = [0, 1, 2].map(k => makeDay(tmp, d.day + k, d.day + ''));
      d.forecast = list; d.forecastDay = d.day;
      if (d.wxStep === undefined) d.wxStep = 0;
    }
    return d.forecast;
  }
  function forecast(d) { return ensure(d).slice(); }
  function advanceDay(d) {
    /* 注意：systems.newDay 已经把 d.day++ 了，这里绝不能走 ensure 的「按日子重建」分支 */
    if (!Array.isArray(d.forecast) || d.forecast.length !== 3) ensure(d);
    const f = d.forecast;
    /* 跨天：今天变昨天丢掉，补一个新的第三天 */
    const tmp = { __fprev: f[2].id, identity: d.identity };
    d.forecast = [f[1], f[2], makeDay(tmp, d.day + 2, d.day + '')];
    d.forecastDay = d.day; d.wxStep = 0;
    return d.forecast;
  }

  /* ---------------- 实际天气：从当天预报出发轮着来 ---------------- */
  /* 同一天气组内的短时波动（预报主天气占 3/5，其余是同组邻近天气） */
  const DRIFT = {
    rain:      ['rain','midRain','rain','heavyRain','rain'],
    midRain:   ['midRain','rain','midRain','heavyRain','midRain'],
    heavyRain: ['heavyRain','midRain','thunder','heavyRain','midRain'],
    thunder:   ['thunder','heavyRain','thunder','midRain','thunder'],
    typhoon:   ['typhoon','heavyRain','typhoon','midRain','thunder'],
    hail:      ['hail','sleet','hail','midRain','hail'],
    sleet:     ['sleet','snow','sleet','rain','sleet'],
    snow:      ['snow','snow','sleet','snow','cold'],
    cloud:     ['cloudy','overcast','cloudy','sunny','cloudy'],
    fog:       ['fog','cloudy','fog','overcast','fog'],
    clear:     ['sunny','cloudy','sunny','dusk','sunny'],
    cold:      ['cold','overcast','cold','cloudy','cold']
  };
  /* 逐小时预报与实际天气切换同源（同一条 DRIFT 序列） */
  function hours(d) {
    d = d || St.d();
    const f = ensure(d)[0];
    const seq = DRIFT[f.id] || DRIFT[get(f.id).kind] || [f.id];
    const step = d.wxStep || 0;
    return [0, 1, 2, 3, 4, 5].map(i => {
      const id = seq[(step + i) % seq.length], w = get(id);
      return { id, name: w.name, pop: w.pop, temp: f.temp + (i % 3) - 1 };
    });
  }
  function nextIdx(d) {
    d = d || St.d();
    const f = ensure(d)[0];
    const seq = DRIFT[f.id] || DRIFT[get(f.id).kind] || [f.id];
    d.wxStep = (d.wxStep || 0) + 1;
    /* 多数时候就照预报来，偶尔切到同组的邻近天气，形成「轮着来」 */
    const id = seq[d.wxStep % seq.length];
    const w = get(id);
    const base = w.temp + (PC.Seasons ? PC.Seasons.current().tempShift : 0);
    return { idx: idx(id), id, temp: base + (((d.wxStep * 37) % 5) - 2) };
  }
  /* 开局 / 季节权重抽样（旧接口 PC.Seasons.weatherIdx 走这里） */
  function seasonIdx(seed) {
    return idx(roll(seed === undefined ? {} : { seed }));
  }

  /* ---------------- 实景特效 ---------------- */
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  function fx(ctx, t, Wd, Ht, scene, wid) {
    if (scene && scene.indoor) return;
    const id = wid || (St && St.weather().id), w = get(id), tm = (t && t.time) || 0;
    const k = w.kind, lv = w.level || 0;
    ctx.save();

    /* 雨丝：四档密度 / 长度 / 斜度 / 速度 */
    if (k === 'rain' || k === 'storm' || k === 'sleet') {
      const cfg = {
        1: { n: 34, len: 8,  sp: 150, tilt: 2, a: .40 },
        2: { n: 68, len: 12, sp: 220, tilt: 4, a: .50 },
        3: { n: 108, len: 17, sp: 300, tilt: 7, a: .60 },
        4: { n: 130, len: 20, sp: 360, tilt: 13, a: .62 }
      }[Math.max(1, lv)] || { n: 34, len: 8, sp: 150, tilt: 2, a: .40 };
      const windy = k === 'storm' && lv >= 4;
      ctx.strokeStyle = 'rgba(190,215,255,' + cfg.a + ')';
      ctx.lineWidth = lv >= 3 ? 1.4 : 1;
      for (let i = 0; i < cfg.n; i++) {
        const h1 = U.noise2(i, 1, 3), h2 = U.noise2(i, 2, 4);
        const x = ((h1 * Wd + tm * cfg.sp) % (Wd + 20) + Wd + 20) % (Wd + 20) - 10;
        const y = ((h2 * Ht + tm * cfg.sp * 1.9) % (Ht + cfg.len) + Ht + cfg.len) % (Ht + cfg.len) - cfg.len;
        const tw = windy ? Math.sin(tm * 3 + i) * 5 : 0;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x - cfg.tilt + tw, y + cfg.len); ctx.stroke();
      }
      /* 大雨 / 台风：地面溅起的水花点 */
      if (lv >= 3) {
        for (let i = 0; i < 22; i++) {
          const x = U.noise2(i, 9, 61) * Wd, y = Ht * (.62 + U.noise2(i, 8, 67) * .36);
          const ph = (tm * 5 + i * .7) % 1;
          R(ctx, x, y - ph * 5, 2, 1, 'rgba(210,230,255,' + (.30 * (1 - ph)).toFixed(2) + ')');
        }
      }
    }

    /* 雷暴：顶部压一层暗云，偶发全屏闪白 + 一道折线闪电（克制，不晃瞎眼） */
    if (id === 'thunder') {
      const cg = ctx.createLinearGradient(0, 0, 0, Ht * .55);
      cg.addColorStop(0, 'rgba(18,26,58,.30)'); cg.addColorStop(1, 'rgba(18,26,58,0)');
      ctx.fillStyle = cg; ctx.fillRect(0, 0, Wd, Ht * .55);
      const cyc = (tm * .55) % 7;
      if (cyc < .16) {
        const a = (1 - cyc / .16) * .30;
        ctx.fillStyle = 'rgba(240,248,255,' + a.toFixed(3) + ')';
        ctx.fillRect(0, 0, Wd, Ht);
        const bx = Wd * (.18 + U.noise2(Math.floor(tm / 7), 3, 11) * .6);
        ctx.strokeStyle = 'rgba(240,248,255,.70)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx - 9, Ht * .22);
        ctx.lineTo(bx + 6, Ht * .34); ctx.lineTo(bx - 4, Ht * .58); ctx.stroke();
      }
    }
    /* 台风：横扫的风线 + 整体斜吹 */
    if (id === 'typhoon') {
      ctx.strokeStyle = 'rgba(220,236,255,.26)'; ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const y = (U.noise2(i, 4, 23) * Ht + Math.sin(tm * 2 + i) * 5) % Ht;
        const x = ((U.noise2(i, 5, 29) * Wd + tm * 420) % (Wd + 80)) - 40;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + (i % 4) * 8, y - 2); ctx.stroke();
      }
    }
    /* 冰雹：白色小方块，弹跳一下 */
    if (k === 'hail') {
      for (let i = 0; i < 46; i++) {
        const h1 = U.noise2(i, 1, 37), h2 = U.noise2(i, 2, 41);
        const y = ((h2 * Ht + tm * 250) % (Ht + 8)) - 4;
        const x = ((h1 * Wd + tm * 22 + Math.sin(tm * 4 + i) * 4) % Wd + Wd) % Wd;
        const sz = h1 > .7 ? 3 : 2;
        R(ctx, x, y, sz, sz, 'rgba(232,242,252,.78)');
        R(ctx, x, y, 1, 1, 'rgba(255,255,255,.92)');
      }
    }
    /* 雨夹雪：雨丝之上补一层暗白小点（与柔雪同色调） */
    if (k === 'sleet') {
      for (let i = 0; i < 22; i++) {
        const h1 = U.noise2(i, 7, 53), h2 = U.noise2(i, 8, 59);
        const x = ((h1 * Wd + Math.sin(tm * .6 + i) * 6 + tm * 3) % Wd + Wd) % Wd;
        const y = ((h2 * Ht + tm * 34) % (Ht + 4)) - 2;
        R(ctx, x, y, 1, 1, 'rgba(196,208,222,.68)');
      }
    }
    /* 雾：几层水平雾带缓慢横移，越靠下越浓；不整屏刷白 */
    if (k === 'fog') {
      for (let L = 0; L < 4; L++) {
        const by = Ht * (.30 + L * .18);
        const off = ((tm * (4 + L * 3)) % (Wd + 120)) - 60;
        const g = ctx.createLinearGradient(0, by - 12, 0, by + 14);
        g.addColorStop(0, 'rgba(214,226,240,0)');
        g.addColorStop(.5, 'rgba(214,226,240,' + (.10 + L * .025).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(214,226,240,0)');
        ctx.fillStyle = g;
        for (let j = -1; j < 4; j++) ctx.fillRect(off + j * (Wd * .55), by - 12, Wd * .52, 26);
      }
    }
    /* 降温：细白点随风慢慢飘 */
    if (k === 'cold') {
      ctx.fillStyle = 'rgba(235,245,255,.55)';
      for (let i = 0; i < 34; i++) {
        const x = (U.noise2(i, 5, 6) * Wd + tm * 18) % Wd;
        const y = (U.noise2(i, 7, 8) * Ht + tm * 28) % Ht;
        R(ctx, x, y, 1, 1, 'rgba(235,245,255,.55)');
      }
    }
    ctx.restore();
  }

  /* ---------------- 天气图形（手机预报 / 图标共用） ---------------- */
  function iconSVG(id, size, color) {
    const w = get(id), k = w.kind, c = color || '#fff';
    const s = size || 32;
    const sun = '<circle cx="12" cy="11" r="4.4" fill="' + c + '" opacity=".92"/>' +
      '<g stroke="' + c + '" stroke-width="1.4" stroke-linecap="round" opacity=".8">' +
      '<path d="M12 2v2.4M12 17.6V20M3 11h2.4M18.6 11H21M5.6 4.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 4.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/></g>';
    const cloud = '<path d="M9 20h13a4 4 0 0 0 .3-8 6 6 0 0 0-11.5-1.6A4.2 4.2 0 0 0 9 20z" fill="' + c + '" opacity=".82"/>';
    const rain = '<g stroke="' + c + '" stroke-width="1.7" stroke-linecap="round" opacity=".9">' +
      '<path d="M11 23l-1.6 4M17 23l-1.6 4M23 23l-1.6 4"/></g>';
    let body = '';
    if (k === 'clear') body = sun;
    else if (k === 'cloud') body = sun.replace('cx="12" cy="11"', 'cx="9" cy="9"') + cloud;
    else if (k === 'fog') body = cloud + '<g stroke="' + c + '" stroke-width="1.5" stroke-linecap="round" opacity=".8"><path d="M7 24h18M10 28h15"/></g>';
    else if (k === 'rain' || k === 'storm') body = cloud + rain;
    else if (k === 'hail') body = cloud + '<g fill="' + c + '" opacity=".92"><rect x="10" y="23" width="2.6" height="2.6" rx=".5"/><rect x="16" y="25" width="2.6" height="2.6" rx=".5"/><rect x="22" y="23" width="2.6" height="2.6" rx=".5"/></g>';
    else if (k === 'snow' || k === 'sleet') body = cloud +
      '<g fill="' + c + '" opacity=".9"><circle cx="11" cy="25" r="1.4"/><circle cx="17" cy="27" r="1.4"/><circle cx="23" cy="25" r="1.4"/></g>';
    else body = sun + cloud;
    if (k === 'storm') body += '<path d="M17 18l-4 5h3l-2 5 6-6h-3l2-4z" fill="' + c + '" opacity=".95"/>';
    if (w.level >= 3 && (k === 'rain' || k === 'storm')) {
      body += '<g stroke="' + c + '" stroke-width="1.4" stroke-linecap="round" opacity=".75"><path d="M7 23l-1.4 3M27 23l-1.4 3"/></g>';
    }
    return '<svg class="wx-svg" viewBox="0 0 32 32" width="' + s + '" height="' + s + '" aria-hidden="true">' + body + '</svg>';
  }
  /* 生活指数：按当天预报 + 当前天气给一句话 */
  function tips(d) {
    const f = ensure(d)[0], w = get(f.id);
    const rain = isRainy(f.id), severe = isSevere(f.id);
    return [
      { k: '☂', n: '带伞', v: rain ? (severe ? '一定要带，最好别出门' : '建议带伞') : '不用带', hot: rain },
      { k: '衣', n: '穿衣', v: f.hi >= 24 ? '短袖 / 防晒' : f.lo <= 0 ? '羽绒 + 围巾' : f.lo <= 8 ? '外套 / 薄毛衣' : '薄外套刚好' },
      { k: '行', n: '通勤', v: severe ? '优先地铁，避开露天' : w.kind === 'fog' ? '慢点走，注意车灯' : '照常' },
      { k: '洗', n: '洗车', v: rain ? '过两天再说' : '适合' }
    ];
  }

  PC.Weather = { POOL, poolOf, all, get, idx, isRainy, isSnowy, isSevere,
    roll, seasonIdx, ensure, forecast, hours, advanceDay, nextIdx, fx, iconSVG, tips, hash };
})();
