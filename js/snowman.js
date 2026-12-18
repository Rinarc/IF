/* ==================================================================
   snowman.js —— v3.18.16 · 积雪堆 + 玩家自己塑造的雪人
   · 冬季在街区固定位置放几处「大堆积雪」：白茫茫但局部、带像素纹理，
     不整屏提亮（延续 v3.18.15 柔雪的克制）。
   · 每堆积雪旁有交互点，按 A 打开塑造页面：
       ① 一块方形白砖，涂抹哪里就消掉哪里（雕刻）
       ② 下一步：给雪人添加帽子 / 眼睛 / 鼻子 / 围巾 / 明信片 / 小物，
          选中装饰后点网格放置，可撤销 / 清空
       ③ 命名 + 完成：完美还原到游戏实景（同一套绘制函数，只换像素比例），
          写进存档 d.snowmen，刷新 / 导出导入都保留
   · 完成后可「晒到極刻」：生成一张雪人明信片小图，作为帖子配图发到时间线。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 网格：16 宽 × 20 高，初始是一整块方形白砖 */
  const GW = 16, GH = 20, CELL = 12;          // 编辑器每格 12 CSS px
  const PIX = 3;                              // 实景每格 3 像素 → 48×60px 雪人

  /* 固定积雪堆（世界坐标 px；sx/sy 是雪人脚底位置，紧挨着雪堆） */
  const PILES = [
    { id: 's1', scene: 'street', name: '曙光路 · 东侧草地雪堆', x: 8 * 16, y: 59 * 16, w: 74, h: 30, sx: 13 * 16, sy: 61 * 16 },
    { id: 's2', scene: 'street', name: '曙光路 · 池边雪堆', x: 54 * 16, y: 59 * 16, w: 78, h: 32, sx: 60 * 16, sy: 61 * 16 },
    { id: 's3', scene: 'street', name: '曙光路 · 西北角雪堆', x: 80 * 16, y: 55 * 16, w: 68, h: 28, sx: 76 * 16, sy: 57 * 16 },
    { id: 'y1', scene: 'yulong', name: '迂龙路 · 西侧草地雪堆', x: 4 * 16, y: 17 * 16, w: 76, h: 30, sx: 10 * 16, sy: 19 * 16 },
    { id: 'y2', scene: 'yulong', name: '迂龙路 · 法院前雪堆', x: 84 * 16, y: 17 * 16, w: 80, h: 32, sx: 79 * 16, sy: 19 * 16 },
    { id: 'p1', scene: 'park', name: '林景园 · 门口雪堆', x: 20 * 16, y: 39 * 16, w: 74, h: 30, sx: 26 * 16, sy: 41 * 16 }
  ];
  const byScene = id => PILES.filter(p => p.scene === id);
  const pileById = id => PILES.find(p => p.id === id);

  /* ---------------- 装饰目录 ---------------- */
  /* 每个装饰占 w×h 格，点网格时以左上角落位；全部由 drawGlyph 按 u 缩放绘制，
     所以编辑器 / 实景 / 分享图三处像素完全一致。 */
  const DECOS = [
    { k: 'hat', n: '帽子', items: [
      { s: 'red', n: '红绒帽', w: 8, h: 3 }, { s: 'top', n: '黑礼帽', w: 8, h: 4 },
      { s: 'beanie', n: '蓝毛线帽', w: 8, h: 3 }, { s: 'bucket', n: '铁皮水桶', w: 8, h: 3 },
      { s: 'antler', n: '鹿角', w: 8, h: 4 } ] },
    { k: 'eyes', n: '眼睛', items: [
      { s: 'coal', n: '黑豆眼', w: 6, h: 1 }, { s: 'button', n: '蓝纽扣眼', w: 6, h: 1 },
      { s: 'shades', n: '墨镜', w: 7, h: 2 }, { s: 'happy', n: '笑眼', w: 6, h: 1 } ] },
    { k: 'nose', n: '鼻子', items: [
      { s: 'carrot', n: '胡萝卜', w: 4, h: 1 }, { s: 'redball', n: '红球鼻', w: 2, h: 1 },
      { s: 'cone', n: '蓝色锥鼻', w: 4, h: 1 } ] },
    { k: 'mouth', n: '嘴巴', items: [
      { s: 'smile', n: '微笑', w: 5, h: 2 }, { s: 'coal', n: '煤球嘴', w: 5, h: 2 } ] },
    { k: 'scarf', n: '围巾', items: [
      { s: 'red', n: '红围巾', w: 10, h: 3 }, { s: 'blue', n: '蓝围巾', w: 10, h: 3 },
      { s: 'plaid', n: '格纹围巾', w: 10, h: 3 } ] },
    { k: 'buttons', n: '纽扣', items: [
      { s: 'coal', n: '三颗煤扣', w: 2, h: 8 }, { s: 'gold', n: '金扣', w: 2, h: 8 } ] },
    { k: 'arms', n: '手臂', items: [
      { s: 'twig', n: '树枝手', w: 14, h: 3 }, { s: 'gloves', n: '手套手', w: 14, h: 3 } ] },
    { k: 'card', n: '明信片 / 信', items: [
      { s: 'postcard', n: '明信片', w: 5, h: 4 }, { s: 'photo', n: '拍立得', w: 5, h: 5 },
      { s: 'letter', n: '小信封', w: 5, h: 3 } ] },
    { k: 'extra', n: '小物', items: [
      { s: 'flag', n: '小旗', w: 4, h: 4 }, { s: 'cocoa', n: '热可可', w: 3, h: 3 },
      { s: 'camera', n: '小相机', w: 4, h: 3 }, { s: 'headphone', n: '耳机', w: 8, h: 2 },
      { s: 'badge', n: '徽章', w: 3, h: 3 }, { s: 'snowball', n: '雪球', w: 3, h: 3 },
      { s: 'candy', n: '糖葫芦', w: 3, h: 6 } ] }
  ];
  const itemOf = (k, s) => {
    const g = DECOS.find(x => x.k === k);
    return g ? g.items.find(x => x.s === s) : null;
  };

  /* ---------------- 基础绘制 ---------------- */
  function R(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  function snowColor(gx, gy, edge) {
    const n = U.noise2(gx, gy, 61);
    if (edge) return n > .5 ? '#f4faff' : '#e6f1fb';
    return n > .88 ? '#ffffff' : n > .55 ? '#eef5fc' : n > .22 ? '#e2edf8' : '#d6e5f3';
  }
  /* 画雪人本体：mask 为长度 GW*GH 的 '0'/'1' 字符串，(x,y) 左上角，u 每格像素 */
  function drawBody(ctx, mask, x, y, u) {
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      if (mask[gy * GW + gx] !== '1') continue;
      const left = mask[gy * GW + gx - 1] !== '1' && gx > 0;
      const up = mask[(gy - 1) * GW + gx] !== '1' && gy > 0;
      const down = mask[(gy + 1) * GW + gx] !== '1' && gy < GH - 1;
      const edge = up || (gx === 0) || left;
      R(ctx, x + gx * u, y + gy * u, u, u, snowColor(gx, gy, edge));
      if (down) R(ctx, x + gx * u, y + (gy + 1) * u - Math.max(1, u * .22), u, Math.max(1, u * .22), 'rgba(160,190,220,.34)');
      if (u >= 6 && U.noise2(gx, gy, 83) > .91) R(ctx, x + gx * u + u * .2, y + gy * u + u * .2, Math.max(1, u * .22), Math.max(1, u * .22), '#ffffff');
    }
  }
  /* 单个装饰：全部按「格 × u」画，三处复用 */
  function drawGlyph(ctx, d, x, y, u) {
    const it = itemOf(d.k, d.s); if (!it) return;
    const g = (a, b, w, h, c) => R(ctx, x + a * u, y + b * u, w * u, h * u, c);
    const K = d.k, S = d.s;
    if (K === 'hat') {
      if (S === 'red') { g(1, 1, 6, 2, '#d0443f'); g(0, 2, 8, 1, '#b83533'); g(1, 0, 6, 1, '#f4faff'); g(6, 0, 2, 1, '#ffffff'); }
      else if (S === 'top') { g(2, 0, 4, 3, '#20263a'); g(0, 3, 8, 1, '#20263a'); g(2, 2, 4, 1, '#c2453f'); }
      else if (S === 'beanie') { g(1, 0, 6, 2, '#3f6fb5'); g(1, 2, 6, 1, '#2b4f8a'); g(2, 0, 4, 1, '#7fb0e8'); g(3, 0, 2, 1, '#f4faff'); }
      else if (S === 'bucket') { g(1, 0, 6, 3, '#8c9dad'); g(1, 2, 6, 1, '#6d7f90'); g(2, 0, 4, 1, '#b6c4d0'); g(0, 0, 1, 3, '#6d7f90'); }
      else if (S === 'antler') { g(1, 2, 2, 1, '#8a6a4a'); g(5, 2, 2, 1, '#8a6a4a'); g(1, 0, 1, 3, '#8a6a4a'); g(0, 0, 1, 1, '#a8825c'); g(6, 0, 1, 3, '#8a6a4a'); g(7, 1, 1, 1, '#a8825c'); g(2, 1, 1, 1, '#a8825c'); g(5, 1, 1, 1, '#a8825c'); }
    } else if (K === 'eyes') {
      if (S === 'coal') { g(1, 0, 1, 1, '#26304a'); g(4, 0, 1, 1, '#26304a'); }
      else if (S === 'button') { g(1, 0, 1, 1, '#3f6fb5'); g(4, 0, 1, 1, '#3f6fb5'); }
      else if (S === 'shades') { g(0, 0, 3, 1, '#20263a'); g(4, 0, 3, 1, '#20263a'); g(3, 0, 1, 1, '#20263a'); g(0, 1, 1, 1, '#5b6a86'); }
      else if (S === 'happy') { g(1, 0, 1, 1, '#26304a'); g(4, 0, 1, 1, '#26304a'); g(0, 0, 1, 1, '#26304a'); g(5, 0, 1, 1, '#26304a'); }
    } else if (K === 'nose') {
      if (S === 'carrot') { g(0, 0, 2, 1, '#e8863a'); g(2, 0, 1, 1, '#d56e28'); g(3, 0, 1, 1, '#f0a052'); }
      else if (S === 'redball') { g(0, 0, 2, 1, '#d0443f'); }
      else if (S === 'cone') { g(0, 0, 4, 1, '#4b8fb5'); g(3, 0, 1, 1, '#7fb0d8'); }
    } else if (K === 'mouth') {
      if (S === 'smile') { g(0, 0, 1, 1, '#4a5468'); g(1, 1, 3, 1, '#4a5468'); g(4, 0, 1, 1, '#4a5468'); }
      else { g(1, 0, 1, 1, '#26304a'); g(2, 1, 1, 1, '#26304a'); g(3, 0, 1, 1, '#26304a'); }
    } else if (K === 'scarf') {
      const c = S === 'red' ? '#d0443f' : S === 'blue' ? '#3f6fb5' : '#c98a3a';
      const c2 = S === 'red' ? '#a83232' : S === 'blue' ? '#2b4f8a' : '#8a6540';
      g(0, 0, 10, 1, c); g(0, 1, 10, 1, c2);
      if (S === 'plaid') { g(2, 0, 1, 2, '#f4faff'); g(6, 0, 1, 2, '#f4faff'); }
      g(7, 2, 2, 1, c);
    } else if (K === 'buttons') {
      const c = S === 'gold' ? '#ffd25a' : '#26304a';
      g(0, 1, 2, 1, c); g(0, 4, 2, 1, c); g(0, 7, 2, 1, c);
    } else if (K === 'arms') {
      if (S === 'twig') { g(0, 1, 4, 1, '#8a6a4a'); g(10, 1, 4, 1, '#8a6a4a'); g(0, 0, 1, 1, '#a8825c'); g(13, 0, 1, 1, '#a8825c'); g(3, 2, 1, 1, '#a8825c'); }
      else { g(0, 1, 3, 1, '#d0443f'); g(11, 1, 3, 1, '#d0443f'); g(3, 1, 2, 1, '#a83232'); g(9, 1, 2, 1, '#a83232'); }
    } else if (K === 'card') {
      if (S === 'postcard') { g(0, 0, 5, 4, '#f6efd8'); g(0, 0, 5, 1, '#e8dfc4'); g(4, 0, 1, 1, '#c2453f'); g(1, 1, 3, 1, '#b9b09a'); g(1, 2, 2, 1, '#c9c1a8'); }
      else if (S === 'photo') { g(0, 0, 5, 5, '#f4faff'); g(0, 0, 5, 1, '#e6eef8'); g(1, 1, 3, 3, '#4b8fb5'); g(1, 3, 3, 1, '#7fb0d8'); }
      else { g(0, 0, 5, 3, '#f6efd8'); g(0, 0, 5, 1, '#e3d8ba'); g(2, 1, 1, 1, '#c2453f'); }
    } else if (K === 'extra') {
      if (S === 'flag') { g(0, 0, 1, 4, '#8a6a4a'); g(1, 0, 3, 2, '#d0443f'); g(1, 2, 2, 1, '#f4faff'); }
      else if (S === 'cocoa') { g(0, 1, 3, 2, '#f4faff'); g(0, 2, 3, 1, '#b9c8d8'); g(1, 0, 1, 1, '#ffffff'); g(2, 1, 1, 1, '#8a5a3a'); }
      else if (S === 'camera') { g(0, 1, 4, 2, '#3a4258'); g(1, 0, 2, 1, '#3a4258'); g(2, 1, 1, 1, '#7fb0d8'); }
      else if (S === 'headphone') { g(0, 0, 2, 2, '#26304a'); g(6, 0, 2, 2, '#26304a'); g(2, 0, 4, 1, '#26304a'); }
      else if (S === 'badge') { g(0, 0, 3, 3, '#ffd25a'); g(1, 1, 1, 1, '#d0443f'); }
      else if (S === 'snowball') { g(0, 1, 3, 2, '#f4faff'); g(1, 0, 1, 1, '#ffffff'); g(0, 2, 3, 1, '#d6e5f3'); }
      else if (S === 'candy') { g(1, 0, 1, 6, '#b98a52'); g(0, 1, 3, 1, '#c2453f'); g(0, 3, 3, 1, '#c2453f'); g(0, 5, 3, 1, '#c2453f'); }
    }
  }
  function drawSnowman(ctx, rec, x, y, u) {
    drawBody(ctx, rec.mask, x, y, u);
    (rec.decos || []).forEach(d => drawGlyph(ctx, d, x + d.x * u, y + d.y * u, u));
  }

  /* ---------------- 存档 ---------------- */
  function ensure(d) {
    if (!d.snowmen) d.snowmen = [];
    if (!d.snowmenSeq) d.snowmenSeq = 1;
    return d.snowmen;
  }
  function at(pileId) { return ensure(St.d()).find(m => m.pile === pileId) || null; }
  function save(rec) {
    const d = St.d(), list = ensure(d);
    const old = list.findIndex(m => m.pile === rec.pile);
    if (old >= 0) { rec.id = list[old].id; list[old] = rec; }
    else { rec.id = 'sm' + (d.snowmenSeq++); list.push(rec); }
    St.save();
    if (PC.UI) PC.UI.toast('⛄ 「' + rec.name + '」立在' + pileById(rec.pile).name + '旁边了');
    PC.Audio.sfx('ach');
    return rec;
  }
  function remove(pileId) {
    const d = St.d(); d.snowmen = ensure(d).filter(m => m.pile !== pileId); St.save();
  }

  /* ---------------- 实景：积雪堆 + 已完成的雪人 ---------------- */
  function winter() { return PC.Seasons && PC.Seasons.current().id === 'winter'; }
  function drawPiles(ctx, scene, t) {
    if (!winter() || scene.indoor) return;
    byScene(scene.id).forEach(p => {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      /* 底部蓝灰影：雪堆是「堆起来的」，不是刷白地面 */
      ctx.fillStyle = 'rgba(150,178,208,.34)';
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * .42, w * .54, h * .44, 0, 0, Math.PI * 2); ctx.fill();
      /* 三层白堆，边缘略参差 */
      const layers = [
        { dx: .06, dy: .40, ww: .88, hh: .58, c: '#f0f8ff' },
        { dx: .14, dy: .22, ww: .72, hh: .60, c: '#f8fcff' },
        { dx: .26, dy: .06, ww: .48, hh: .56, c: '#ffffff' }
      ];
      layers.forEach(L => {
        ctx.fillStyle = L.c;
        ctx.beginPath();
        ctx.ellipse(x + w * (L.dx + L.ww / 2), y + h * (L.dy + L.hh / 2),
          w * L.ww / 2, h * L.hh / 2, 0, 0, Math.PI * 2); ctx.fill();
      });
      /* 白茫茫里的些许像素纹理：蓝灰点、亮雪粒、短横纹 */
      for (let i = 0; i < 76; i++) {
        const n1 = U.noise2(i, p.x | 0, 7), n2 = U.noise2(i, p.y | 0, 13), n3 = U.noise2(i, 5, 19);
        const px = x + 4 + n1 * (w - 8), py = y + h * .12 + n2 * h * .78;
        R(ctx, px, py, n3 > .82 ? 3 : 2, 1,
          n3 > .88 ? '#ffffff' : n3 > .55 ? 'rgba(196,216,238,.72)' : 'rgba(214,230,246,.55)');
      }
      /* 迎光顶边 */
      R(ctx, x + w * .30, y + h * .10, w * .40, 1, 'rgba(255,255,255,.82)');
      R(ctx, x + w * .12, y + h * .44, w * .76, 1, 'rgba(178,204,232,.48)');
    });
  }
  function drawInScene(ctx, scene, t) {
    if (!winter() || scene.indoor) return;
    const list = ensure(St.d());
    byScene(scene.id).forEach(p => {
      const rec = list.find(m => m.pile === p.id); if (!rec) return;
      const x = p.sx - GW * PIX / 2, y = p.sy - GH * PIX;
      /* 脚下小雪影，把雪人「放」在地上 */
      ctx.fillStyle = 'rgba(150,178,208,.30)';
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy + 1, 15, 3, 0, 0, Math.PI * 2); ctx.fill();
      drawSnowman(ctx, rec, x, y, PIX);
    });
  }

  /* ---------------- 分享明信片 ---------------- */
  function postcard(rec) {
    /* 横版明信片：手机信息流里能整张看见雪人，不被裁成半截 */
    const u = 4, W = 300, H = 160;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8fa9c6'); g.addColorStop(.6, '#c5d7e8'); g.addColorStop(1, '#e8f1fa');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 44; i++) {
      const h1 = U.noise2(i, 2, 5), h2 = U.noise2(i, 3, 9);
      R(x, h1 * W, h2 * H * .9, 2, 2, 'rgba(214,226,240,.72)');
    }
    x.fillStyle = '#f1f7fd'; x.fillRect(0, H - 24, W, 24);
    x.fillStyle = 'rgba(170,196,224,.6)'; x.fillRect(0, H - 25, W, 1);
    drawSnowman(x, rec, 20, H - 24 - GH * u, u);
    /* 右侧手写感文字区 */
    x.fillStyle = '#2a3550'; x.font = 'bold 15px "Courier New","WenQuanYi Micro Hei",monospace';
    x.fillText('⛄ ' + rec.name, 112, 46);
    x.font = '11px "Courier New","WenQuanYi Micro Hei",monospace';
    x.fillStyle = '#40587a';
    x.fillText(pileById(rec.pile).name, 112, 68);
    x.fillText('D' + rec.day + ' ' + (rec.time || '') + ' · 一格一格抠出来的', 112, 86);
    x.fillText((rec.decos || []).length + ' 样装饰 · ' +
      rec.mask.split('').filter(z => z === '1').length + ' 格雪', 112, 104);
    /* v3.18.17 @用户名：这是玩家自己做的雪人 */
    const at = PC.Identity ? PC.Identity.at() : '@你';
    x.fillStyle = '#c2453f'; x.font = 'bold 12px "Courier New","WenQuanYi Micro Hei",monospace';
    x.fillText(String(at).slice(0, 18), 112, 128);
    x.fillStyle = '#c2453f'; x.fillRect(262, 116, 26, 16);
    x.fillStyle = '#f6efd8'; x.fillRect(264, 118, 22, 12);
    return c.toDataURL('image/jpeg', .84);
  }
  function share(rec) {
    if (!PC.Social) return { ok: false, msg: '極刻还没加载' };
    const url = postcard(rec);
    const q = PC.Social.post(St.d(),
      '我在' + pileById(rec.pile).name + '堆了个雪人「' + rec.name + '」，' +
      (rec.decos || []).length + ' 样装饰，一格一格抠出来的。' +
      (PC.Identity ? ' ' + PC.Identity.at() + ' 作品' : '') +
      (PC.Seasons ? ' ' + PC.Seasons.buzz() : ''),
      { photo: url, topic: PC.Seasons ? PC.Seasons.topic() : '今天的雪' });
    St.save();
    if (PC.UI) PC.UI.toast(q ? '⛄ 雪人晒到極刻了，去刷刷看' : '发布失败，稍后再试');
    return { ok: !!q, msg: q ? '已晒到極刻' : '发布失败' };
  }

  /* ---------------- 编辑器 ---------------- */
  let E = null;
  const fresh = () => '1'.repeat(GW * GH);
  function open(pileId, from) {
    const pile = pileById(pileId); if (!pile) return;
    if (!winter()) { if (PC.UI) PC.UI.toast('雪都化了，等明年冬天再来堆吧'); return; }
    E = { pile, step: 1, mask: from ? from.mask.slice() : fresh(),
      decos: from ? (from.decos || []).map(d => Object.assign({}, d)) : [],
      name: from ? from.name : '', brush: 1, erase: false, pick: null, cat: 'hat' };
    const ov = $('snowmanEditor'); if (!ov) return;
    ov.classList.remove('hidden');
    render();
  }
  function close() {
    E = null;
    const ov = $('snowmanEditor'); if (ov) { ov.classList.add('hidden'); ov.innerHTML = ''; }
  }
  function paintCanvas() {
    const cv = $('smCanvas'); if (!cv || !E) return;
    const x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height);
    /* 底：暗蓝方格，看得清哪一块被抠掉 */
    x.fillStyle = '#1a2740'; x.fillRect(0, 0, cv.width, cv.height);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      if ((gx + gy) % 2 === 0) { x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(gx * CELL, gy * CELL, CELL, CELL); }
    }
    drawBody(x, E.mask, 0, 0, CELL);
    E.decos.forEach(d => drawGlyph(x, d, d.x * CELL, d.y * CELL, CELL));
    /* 网格线 */
    x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1;
    for (let i = 0; i <= GW; i++) { x.beginPath(); x.moveTo(i * CELL + .5, 0); x.lineTo(i * CELL + .5, GH * CELL); x.stroke(); }
    for (let j = 0; j <= GH; j++) { x.beginPath(); x.moveTo(0, j * CELL + .5); x.lineTo(GW * CELL, j * CELL + .5); x.stroke(); }
  }
  function render() {
    const ov = $('snowmanEditor'); if (!ov || !E) return;
    const steps = ['① 塑形 · 涂抹哪里就消掉哪里', '② 装饰 · 点格子放上去', '③ 命名 · 立到街上'];
    let h = '<div class="sm-dim"></div><div class="sm-box">';
    h += '<div class="sm-head"><span>⛄ 堆雪人 · ' + E.pile.name + '</span><button data-sm="quit">×</button></div>';
    h += '<div class="sm-steps">' + steps.map((s, i) =>
      '<span class="' + (i + 1 === E.step ? 'on' : i + 1 < E.step ? 'done' : '') + '">' + s + '</span>').join('') + '</div>';
    h += '<div class="sm-main"><div class="sm-stage"><canvas id="smCanvas" width="' + (GW * CELL) + '" height="' + (GH * CELL) + '"></canvas>' +
      '<div class="sm-cap">' + (E.step === 1 ? '一整块方形雪砖：按住拖动，把不要的地方抠掉'
        : E.step === 2 ? '选中下面的装饰，再点网格把它放到雪人身上'
        : '这就是你捏出来的样子') + '</div></div>';
    h += '<div class="sm-side">';
    if (E.step === 1) {
      h += '<div class="sm-t">笔刷</div><div class="sm-chips">' +
        '<button data-sm="brush:1" class="' + (E.brush === 1 ? 'on' : '') + '">1 格</button>' +
        '<button data-sm="brush:2" class="' + (E.brush === 2 ? 'on' : '') + '">2 格</button>' +
        '<button data-sm="erase" class="' + (E.erase ? 'on' : '') + '">' + (E.erase ? '正在补雪' : '补雪（橡皮）') + '</button></div>';
      h += '<div class="sm-t">偷懒</div><div class="sm-chips">' +
        '<button data-sm="preset:classic">经典雪人轮廓</button>' +
        '<button data-sm="preset:cat">猫形雪人</button>' +
        '<button data-sm="reset">还原成方砖</button></div>';
      h += '<div class="sm-hint">雪保留 <b>' + E.mask.split('').filter(c => c === '1').length + '</b> 格。' +
        '抠出头、身子、底座的感觉最像；全抠光可不行。</div>';
    } else if (E.step === 2) {
      h += '<div class="sm-t">装饰种类</div><div class="sm-cats">' +
        DECOS.map(g => '<button data-sm="cat:' + g.k + '" class="' + (E.cat === g.k ? 'on' : '') + '">' + g.n + '</button>').join('') + '</div>';
      const g = DECOS.find(z => z.k === E.cat) || DECOS[0];
      h += '<div class="sm-t">' + g.n + ' · 选一个再点网格</div><div class="sm-chips">' +
        g.items.map(it => '<button data-sm="pick:' + g.k + ':' + it.s + '" class="' +
          (E.pick && E.pick.k === g.k && E.pick.s === it.s ? 'on' : '') + '">' + it.n + '</button>').join('') + '</div>';
      h += '<div class="sm-hint">已放 <b>' + E.decos.length + '</b> 样：帽子、眼睛、鼻子、围巾、明信片、小物都能往身上贴。' +
        '同一格可以叠好几层。</div>';
      h += '<div class="sm-chips"><button data-sm="undo">撤销上一个</button><button data-sm="cleardecos">清空装饰</button></div>';
    } else {
      h += '<div class="sm-t">给雪人起个名</div>' +
        '<input id="smName" class="sm-input" maxlength="12" value="' + (E.name || '').replace(/"/g, '') + '" placeholder="比如：小雪 / 豆沙包先生">';
      h += '<div class="sm-hint">雪保留 <b>' + E.mask.split('').filter(c => c === '1').length + '</b> 格，' +
        '<b>' + E.decos.length + '</b> 样装饰。完成后会立在' + E.pile.name + '旁边，' +
        '刷新、导出导入存档都还在。</div>';
      h += '<div class="sm-hint">完成后还能按 A 把它晒到極刻里。</div>';
    }
    h += '</div></div>';
    h += '<div class="sm-foot">' +
      (E.step > 1 ? '<button data-sm="prev">← 上一步</button>' : '<button data-sm="quit">先不堆了</button>') +
      (E.step < 3 ? '<button class="sm-go" data-sm="next">' + (E.step === 1 ? '下一步 · 加装饰 →' : '下一步 · 完成 →') + '</button>'
        : '<button class="sm-go" data-sm="finish">✓ 完成，立到街上</button>') +
      '</div></div>';
    ov.innerHTML = h;
    paintCanvas();
  }
  function cellAt(e) {
    const cv = $('smCanvas'); if (!cv) return null;
    const r = cv.getBoundingClientRect();
    return { gx: clamp(Math.floor((e.clientX - r.left) / r.width * GW), 0, GW - 1),
      gy: clamp(Math.floor((e.clientY - r.top) / r.height * GH), 0, GH - 1) };
  }
  function applyAt(e) {
    if (!E) return;
    const c = cellAt(e); if (!c) return;
    if (E.step === 2) {
      if (!E.pick) { if (PC.UI) PC.UI.toast('先选一样装饰，再点网格'); return; }
      E.decos.push({ k: E.pick.k, s: E.pick.s, x: clamp(c.gx, 0, GW - E.pick.w), y: clamp(c.gy, 0, GH - E.pick.h) });
      PC.Audio.sfx('click'); paintCanvas(); render(); return;
    }
    if (E.step !== 1) return;
    const b = E.brush, v = E.erase ? '1' : '0';
    for (let dy = 0; dy < b; dy++) for (let dx = 0; dx < b; dx++) {
      const gx = c.gx + dx, gy = c.gy + dy;
      if (gx < GW && gy < GH) E.mask = E.mask.slice(0, gy * GW + gx) + v + E.mask.slice(gy * GW + gx + 1);
    }
    paintCanvas();
    const hint = document.querySelector('.sm-hint b');
    if (hint) hint.textContent = E.mask.split('').filter(z => z === '1').length;
  }
  function preset(kind) {
    /* 经典雪人：两个圆球 + 底座；猫形：圆头带两只角 */
    let m = '0'.repeat(GW * GH);
    const put = (gx, gy) => { if (gx >= 0 && gx < GW && gy >= 0 && gy < GH) m = m.slice(0, gy * GW + gx) + '1' + m.slice(gy * GW + gx + 1); };
    const ball = (cx, cy, rx, ry) => {
      for (let gy = Math.floor(cy - ry); gy <= Math.ceil(cy + ry); gy++)
        for (let gx = Math.floor(cx - rx); gx <= Math.ceil(cx + rx); gx++)
          if (((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2 <= 1.05) put(gx, gy);
    };
    if (kind === 'cat') {
      ball(8, 9, 6, 6); put(3, 3); put(4, 4); put(11, 3); put(12, 4);
      ball(8, 16, 7, 3);
    } else {
      ball(8, 5.5, 4.4, 4.2);      // 头
      ball(8, 13, 6.5, 5.6);      // 身
      for (let gx = 2; gx <= 13; gx++) for (let gy = 18; gy <= 19; gy++) put(gx, gy);
    }
    E.mask = m; E.decos = E.decos.filter(() => false);
  }
  function next() {
    if (E.step === 1) {
      const n = E.mask.split('').filter(c => c === '1').length;
      if (n < 24) { if (PC.UI) PC.UI.toast('雪抠得太少了，至少留 24 格'); return; }
      E.step = 2; render(); return;
    }
    if (E.step === 2) { E.step = 3; render(); return; }
  }
  function finish() {
    const inp = $('smName');
    const name = String((inp && inp.value) || '').trim().slice(0, 12) || '无名雪人';
    const rec = { pile: E.pile.id, name, mask: E.mask, decos: E.decos.slice(),
      day: St.d().day, time: St.timeStr(), w: GW, h: GH };
    const pile = E.pile;
    save(rec); close();
    /* 完成即给一次「晒到極刻」的机会 */
    if (PC.UI && PC.UI.showDialog) PC.UI.showDialog({
      title: '⛄ ' + name + ' 立好了',
      text: '它就在' + pile.name + '旁边，一格一格完全按你抠的样子还原，\n' +
        '以后按 A 还能看、重堆、或者晒一张明信片到極刻。',
      options: [
        { label: '📷 晒到極刻', onPick: () => { share(rec); return null; } },
        { label: '就这样，去街上看看', onPick: () => null }
      ]
    });
    return rec;
  }
  function action(a) {
    if (!E) return;
    if (a === 'quit') { close(); return; }
    if (a === 'prev') { E.step = Math.max(1, E.step - 1); render(); return; }
    if (a === 'next') { next(); return; }
    if (a === 'finish') { finish(); return; }
    if (a === 'erase') { E.erase = !E.erase; render(); return; }
    if (a === 'reset') { E.mask = fresh(); E.decos = []; render(); return; }
    if (a === 'undo') { E.decos.pop(); render(); return; }
    if (a === 'cleardecos') { E.decos = []; render(); return; }
    if (a.indexOf('brush:') === 0) { E.brush = Number(a.slice(6)); render(); return; }
    if (a.indexOf('preset:') === 0) { preset(a.slice(7)); render(); return; }
    if (a.indexOf('cat:') === 0) { E.cat = a.slice(4); E.pick = null; render(); return; }
    if (a.indexOf('pick:') === 0) {
      const q = a.slice(5).split(':'), it = itemOf(q[0], q[1]);
      if (it) E.pick = { k: q[0], s: q[1], w: it.w, h: it.h };
      render(); return;
    }
  }
  function init() {
    const ov = $('snowmanEditor'); if (!ov) return;
    ov.addEventListener('click', e => {
      const b = e.target.closest('[data-sm]'); if (b) action(b.dataset.sm);
    });
    let down = false;
    ov.addEventListener('pointerdown', e => {
      if (!e.target.closest('#smCanvas')) return;
      down = true; ov.setPointerCapture && e.target.setPointerCapture && e.target.setPointerCapture(e.pointerId);
      applyAt(e); e.preventDefault();
    });
    ov.addEventListener('pointermove', e => { if (down && E && E.step === 1) { applyAt(e); e.preventDefault(); } });
    ov.addEventListener('pointerup', () => { down = false; });
    ov.addEventListener('pointercancel', () => { down = false; });
    document.addEventListener('keydown', e => {
      if (!E) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }, true);
  }

  /* ---------------- 交互点注入（build 末尾调用，幂等，缓存场景也安全） ---------------- */
  function decorate(id, s) {
    const mine = byScene(id);
    if (!winter()) {
      if (s.points.some(p => p.type === 'snowman')) s.points = s.points.filter(p => p.type !== 'snowman');
      return;
    }
    mine.forEach(p => {
      if (s.points.some(q => q.id === 'snowman_' + p.id)) return;
      s.points.push({ id: 'snowman_' + p.id, type: 'snowman', pile: p.id,
        x: p.sx + 36, y: p.sy - 6,
        label: '⛄ 在' + p.name + '旁堆雪人', tag: '⛄ 堆雪人' });
    });
  }

  /* ---------------- 交互点入口 ---------------- */
  function handle(pt) {
    if (!winter()) { if (PC.UI) PC.UI.toast('雪都化了，等明年冬天再来堆吧'); return; }
    const pile = pileById(pt.pile); if (!pile) return;
    const rec = at(pile.id);
    if (!rec) { open(pile.id); return; }
    if (PC.UI && PC.UI.showDialog) PC.UI.showDialog({
      title: '⛄ ' + rec.name,
      text: 'D' + rec.day + ' 你在这堆积雪旁捏的雪人，' +
        (rec.decos || []).length + ' 样装饰，一直留到现在。\n' +
        '要给它拍张明信片发到極刻，还是拆了重堆？',
      options: [
        { label: '📷 晒到極刻', onPick: () => { share(rec); return null; } },
        { label: '✏ 接着改 / 重堆', onPick: () => { open(pile.id, rec); return null; } },
        { label: '🧹 拆掉', onPick: () => { remove(pile.id); if (PC.UI) PC.UI.toast('雪人拆了，雪堆还在'); return null; } },
        { label: '就这样', onPick: () => null }
      ]
    });
  }

  PC.Snowman = { PILES, DECOS, GW, GH, PIX, byScene, pileById, itemOf,
    ensure, at, save, remove, winter, decorate, drawPiles, drawInScene, postcard, share,
    open, close, handle, action, next, finish, fresh, drawSnowman, drawGlyph,
    get E() { return E; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
