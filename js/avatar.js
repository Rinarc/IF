/* ================================================================
   avatar.js —— v3.18.0 · 主角形象引擎
   · 状态：d.avatar（性别 / 已购 / 当前穿戴 / 已解锁发型发色 / 三套搭配预设）
   · 绘制：完全自绘 12×16 像素小人，男女两套体型与标志形象；
     依次画 下装 → 鞋 → 上衣 → 手臂 → 腰带 → 头 → 发型 → 帽子 → 配饰
   · 街区里的玩家、试衣间镜子、两套购买界面共用同一个 paint()，
     所以「看到的样式」和「走出去的样子」永远一致
   · 不改动 art.js / entities.js 里 NPC 的画法
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const DATA = PC.AvatarData, D = PC.Draw, A = PC.Art, St = PC.State;
  const $ = id => document.getElementById(id);
  const SLOTS = DATA.SLOTS.map(s => s.id).concat(['hair', 'hairColor']);

  /* ---------------- 存档 ---------------- */
  function blank() {
    return {
      gender: '', chosen: false,
      eq: { top: '', bottom: '', hat: '', shoes: '', belt: '', acc: '', hair: '', hairColor: '' },
      owned: [], hairs: [], colors: [], receipts: [], presets: [null, null, null]
    };
  }
  function ensure(d) {
    d = d || (St && St.d ? St.d() : null);
    if (!d) return blank();
    if (!d.avatar || typeof d.avatar !== 'object') d.avatar = blank();
    const a = d.avatar, b = blank();
    if (a.gender !== 'm' && a.gender !== 'f') a.gender = '';
    if (typeof a.chosen !== 'boolean') a.chosen = false;
    if (!a.eq || typeof a.eq !== 'object') a.eq = b.eq;
    SLOTS.forEach(k => { if (typeof a.eq[k] !== 'string') a.eq[k] = ''; });
    if (!Array.isArray(a.owned)) a.owned = [];
    if (!Array.isArray(a.hairs)) a.hairs = [];
    if (!Array.isArray(a.colors)) a.colors = [];
    if (!Array.isArray(a.receipts)) a.receipts = [];
    if (!Array.isArray(a.presets)) a.presets = [null, null, null];
    while (a.presets.length < 3) a.presets.push(null);
    return a;
  }
  function save() { try { St.save(); } catch (e) { } }
  function state() { return ensure(St.d()); }
  function log(t) { try { St.logMsg(t); } catch (e) { } }
  function toast(t) { try { PC.UI.toast(t); } catch (e) { } }

  /* 选性别：把标志形象整套穿上，并记为已拥有（脱下来还能再穿回去） */
  function setGender(g) {
    const a = state(), def = DATA.DEFAULTS[g] || DATA.DEFAULTS.m;
    a.gender = g; a.chosen = true;
    Object.keys(def).forEach(k => { a.eq[k] = def[k]; });
    Object.keys(def).forEach(k => {
      const id = def[k]; if (!id) return;
      const arr = k === 'hair' ? a.hairs : k === 'hairColor' ? a.colors : a.owned;
      if (arr.indexOf(id) < 0) arr.push(id);
    });
    save(); log('选定了主角形象：' + (g === 'f' ? '女 · 樱色短外套' : '男 · 曙光路工装夹克'));
    return a;
  }

  /* ---------------- 解析当前穿戴 ---------------- */
  function resolve(o) {
    o = o || {};
    const a = o.avatar || state();
    const eq = Object.assign({}, a.eq, o.eq || {});
    const gender = o.gender || a.gender || 'm';
    const it = id => DATA.item(id);
    const hair = DATA.hair(eq.hair) || DATA.hair(DATA.DEFAULTS[gender].hair);
    const hc = DATA.color(eq.hairColor) || DATA.color(DATA.DEFAULTS[gender].hairColor);
    return {
      gender, eq,
      top: it(eq.top), bottom: it(eq.bottom), hat: it(eq.hat),
      shoes: it(eq.shoes), belt: it(eq.belt), acc: it(eq.acc),
      hair, hairColor: hc ? hc.col : '#3a2c3e',
      skin: o.skin || '#f2c39a'
    };
  }
  function shade(c, n) { try { return A.shade(c, n); } catch (e) { return c; } }

  /* ================================================================
     v3.18.2 · 主角像素精绘（更细，但一点没变大）
     对外契约完全不变：仍占 12×16 个逻辑单位，sc / x / y / dir 原样，
     所有调用处（街区小人、立绘、选择卡、镜子、模特、图标）都不用改。
     内部把每一格拆成 2×2 子像素（24×32 网格），用半格笔触画眉眼、
     发丝、领口、纽扣、缝线、鞋带、褶皱与高光，像素笔触数约 ×4。
     小尺寸（sc < 2，即街区里那个小人）自动回退整格，避免半像素
     被 Draw.rect 的 Math.round 吃掉，保持干净不糊。
     ================================================================ */
  const SUB = 2;
  function makePens(ctx, x, y, sc, fine) {
    const s = sc / SUB;
    /* v3.18.12：体型只作用于躯干段（子像素 v 10~27），脸与脚不变；
       widen=0（默认体型）时下面的分支完全不进，像素逐格与历史版本一致。 */
    const shp = (PC.Body && PC.Body.shape) ? PC.Body.shape() : null;
    const widen = shp ? shp.widen : 0;
    /* Q：以「子像素」为单位（0.5 逻辑格）；fine=false 时量化回整格 */
    const Q = (u, v, w, h, c) => {
      if (!c) return;
      let a = u, b = v, cw = w, ch = h;
      if (!fine) {
        a = Math.round(a / SUB) * SUB; b = Math.round(b / SUB) * SUB;
        cw = Math.max(SUB, Math.round(cw / SUB) * SUB);
        ch = Math.max(SUB, Math.round(ch / SUB) * SUB);
      }
      if (widen && b >= 10 && b <= 27) {
        const k = 1 + widen;
        const nx = 12 + (a - 12) * k;
        cw *= k;
        D.rect(ctx, x + nx * s, y + b * s, cw * s, ch * s, c);
        return;
      }
      D.rect(ctx, x + a * s, y + b * s, cw * s, ch * s, c);
    };
    /* R：兼容原来的 12×16 逻辑坐标 */
    const R = (dx, dy, w, h, c) => Q(dx * SUB, dy * SUB, w * SUB, h * SUB, c);
    return { Q, R };
  }

  function paint(ctx, x, y, dir, frame, o, sc) {
    if (!ctx) return;
    sc = sc || 1; o = o || {};
    const detailOn = o.detail !== false && (!PC.Avatar || PC.Avatar.DETAIL !== false);
    const fine = sc >= SUB && detailOn;
    const pens = makePens(ctx, x, y, sc, fine), Q = pens.Q, R = pens.R;
    const r = resolve(o);
    const INK = '#1b1c3a', female = r.gender === 'f';
    const top = r.top, bottom = r.bottom, hat = r.hat, shoes = r.shoes;
    const belt = r.belt, acc = r.acc, hair = r.hair;
    const skin = r.skin, hcol = r.hairColor, hdark = shade(hcol, -34);
    const main = top ? top.col : (female ? '#e89ab0' : '#4caf7d');
    const trim = top ? top.col2 : shade(main, -30);
    const pants = bottom ? bottom.col : '#2a2a5e';
    const pants2 = bottom ? bottom.col2 : shade(pants, -24);
    const shoeC = shoes ? shoes.col : '#26263a';
    const shoe2 = shoes ? shoes.col2 : '#f4f1e4';
    const step = frame ? 1 : 0;
    const HI = 'rgba(255,255,255,.30)', HI2 = 'rgba(255,255,255,.16)';
    const SH = 'rgba(18,16,42,.20)', SH2 = 'rgba(18,16,42,.10)';

    /* ---- 影子：中间实、两端虚 ---- */
    R(2, 15, 8, 1, 'rgba(10,10,30,.30)');
    if (fine) { Q(6, 30, 12, 1, 'rgba(10,10,30,.16)'); Q(4, 31, 16, 1, 'rgba(10,10,30,.07)'); }

    /* ---- 下装 / 腿 ---- */
    const skirt = bottom && bottom.kind === 'skirt';
    if (skirt) {
      R(3, 11, 6, 2, pants2);
      R(2, 12, 8, 2, pants);
      R(1, 14, 10, 1, shade(pants, 12));
      [3, 7].forEach(q => R(q, 13, 1, 2, pants2));
      R(3 + step, 14, 2, 1, skin); R(7 - step, 14, 2, 1, skin);
      if (fine) {
        /* 百褶：半格宽的明暗交替 + 裙摆滚边 + 格纹 */
        [5, 9, 13, 17].forEach(u => Q(u, 24, 1, 6, SH2));
        Q(5, 24, 14, 1, HI2); Q(3, 28, 18, 1, shade(pants, 20));
        Q(2, 29, 20, 1, 'rgba(10,10,30,.22)');
        if (bottom && bottom.kind === 'check') {
          [6, 10, 14, 18].forEach(u => Q(u, 24, 1, 6, 'rgba(255,255,255,.22)'));
          Q(4, 26, 16, 1, 'rgba(255,255,255,.16)');
        }
        Q(6, 14, 2, 1, HI2); Q(16, 14, 2, 1, SH2);
      }
    } else {
      const short = bottom && bottom.kind === 'shorts';
      R(2 + step, 12, 3, short ? 2 : 3, INK); R(7 - step, 12, 3, short ? 2 : 3, INK);
      R(2 + step, 12, 2, short ? 2 : 3, pants); R(7 - step, 12, 2, short ? 2 : 3, pants);
      if (short) { R(2 + step, 14, 2, 1, skin); R(7 - step, 14, 2, 1, skin); }
      if (bottom && bottom.kind === 'track') { R(2 + step, 12, 1, 3, pants2); R(9 - step, 12, 1, 3, pants2); }
      if (bottom && bottom.kind === 'overall') { R(3, 9, 2, 3, pants2); R(7, 9, 2, 3, pants2); }
      if (fine) {
        /* 裤缝 / 膝盖褶 / 侧边高光 / 裤脚卷边 */
        Q((2 + step) * 2 + 1, 24, 1, 6, HI2);
        Q((7 - step) * 2 + 1, 24, 1, 6, HI2);
        Q((2 + step) * 2 + 4, 24, 1, 6, SH2);
        Q((7 - step) * 2 + 4, 24, 1, 6, SH2);
        Q((2 + step) * 2, 27, 4, 1, SH2); Q((7 - step) * 2, 27, 4, 1, SH2);
        Q((2 + step) * 2, 29, 4, 1, shade(pants, 16));
        Q((7 - step) * 2, 29, 4, 1, shade(pants, 16));
        if (bottom && bottom.kind === 'overall') {
          Q(6, 18, 1, 6, HI2); Q(14, 18, 1, 6, HI2);
          Q(8, 18, 1, 1, '#ffd25a'); Q(16, 18, 1, 1, '#ffd25a');
        }
      }
    }

    /* ---- 鞋子 ---- */
    const sk = shoes ? shoes.kind : 'sneaker';
    const bootH = sk === 'boot' ? 2 : 1;
    [[1 + step, 3], [7 - step, 3]].forEach((q, i) => {
      const sx = q[0], sw = q[1];
      R(sx, 15 - bootH - 1, sw, bootH + 1, INK);
      R(sx, 15 - bootH, sw, bootH, shoeC);
      R(sx, 15, sw, 1, sk === 'sneaker' || sk === 'dress' ? shoe2 : shade(shoeC, -28));
      if (sk === 'sneaker') R(sx + 1, 15 - bootH, 1, 1, shoe2);
      if (sk === 'boot') R(sx, 14, sw, 1, shoe2);
      if (sk === 'sandal') R(sx, 14, sw, 1, skin);
      if (fine) {
        const u = sx * 2, ww = sw * 2, vy = (15 - bootH) * 2;
        Q(u, vy, ww, 1, HI2);                    // 鞋面受光
        Q(u + 1, vy + 2, ww - 2, 1, SH2);       // 鞋面折线
        Q(u, 30, ww, 1, 'rgba(255,255,255,.34)'); // 鞋底白边
        if (sk === 'sneaker' || sk === 'boot') {
          /* 鞋带：两道半格横线，严格压在鞋面内，不越出脚底 */
          const vb = Math.min(vy + 4, 30);
          Q(u + 2, vy + 2, ww - 4, 1, shoe2);
          Q(u + 2, vb, ww - 4, 1, shoe2);
          Q(u + 1, vy + 2, 1, 1, shade(shoeC, -20));
        }
        Q(u + ww - 2, vy + 1, 1, bootH * 2 - 1, SH2); // 鞋头暗侧
      }
    });

    /* ---- 身体 / 上衣 ---- */
    const shoulder = female ? 1 : 0, bodyW = female ? 10 : 12;
    R(shoulder, 7, bodyW, 5, INK);
    R(shoulder, 7, bodyW, 4, main);
    const tk = top ? top.kind : 'tee';
    if (tk === 'stripe') { [8, 10].forEach(q => R(shoulder + 1, q, bodyW - 2, 1, trim)); }
    if (tk === 'jacket' || tk === 'suit' || tk === 'coat') {
      R(6, 7, 1, 4, trim);
      R(4, 7, 2, 1, shade(main, 18)); R(7, 7, 2, 1, shade(main, 18));
      R(3, 10, 2, 1, trim); R(8, 10, 2, 1, trim);
      if (tk === 'coat') { R(shoulder, 11, bodyW, 2, main); R(6, 11, 1, 2, trim); }
    }
    if (tk === 'cardigan') { R(6, 7, 1, 4, trim); R(shoulder + 1, 10, bodyW - 2, 1, trim); }
    if (tk === 'hoodie') {
      R(4, 6, 5, 2, shade(main, -22)); R(4, 10, 5, 1, trim);
      if (dir === 1) R(3, 6, 6, 2, shade(main, -18));
    }
    if (tk === 'tee' || tk === 'shirt' || tk === 'qipao' || tk === 'knit') {
      R(5, 7, 2, 1, skin);
      if (tk === 'shirt') R(6, 8, 1, 3, trim);
      if (tk === 'qipao') { R(5, 8, 1, 1, trim); R(6, 9, 1, 1, trim); }
      if (tk === 'knit') { [4, 8].forEach(q => R(q, 9, 1, 1, trim)); R(6, 10, 1, 1, trim); }
    }
    if (tk === 'tank') { R(4, 7, 4, 1, skin); }
    if (tk === 'vest') { R(3, 8, 2, 3, trim); R(8, 8, 2, 3, trim); R(6, 7, 1, 4, shade(main, -45)); }
    if (tk === 'rain') { R(2, 8, 1, 3, 'rgba(255,255,255,.45)'); R(9, 8, 1, 3, 'rgba(255,255,255,.30)'); }
    if (tk === 'suit') { R(5, 7, 2, 2, '#f4f1e4'); R(5, 8, 2, 1, trim); }

    if (fine) {
      const u0 = shoulder * 2, bw = bodyW * 2;
      /* 肩线 / 右侧体积阴影 / 下摆暗线 / 布料细点 */
      Q(u0 + 1, 14, bw - 2, 1, HI);
      Q(u0 + bw - 3, 15, 2, 8, SH2);
      Q(u0 + 1, 22, bw - 2, 1, SH);
      Q(u0 + 2, 16, 1, 5, HI2);
      /* 领口：半格的罗纹边，比原来一整格细 */
      Q(10, 14, 4, 1, shade(skin, -26));
      Q(10, 15, 1, 1, HI); Q(13, 15, 1, 1, HI);
      /* 门襟与纽扣（1×1 子像素） */
      if (tk === 'jacket' || tk === 'suit' || tk === 'coat' || tk === 'cardigan' || tk === 'shirt') {
        Q(12, 15, 1, 8, SH);
        [17, 20].forEach(v => { Q(11, v, 1, 1, trim); Q(13, v, 1, 1, HI2); });
      }
      /* 口袋：半格描边 + 一道缝线 */
      if (tk === 'jacket' || tk === 'coat' || tk === 'shorts') {
        [6, 16].forEach(u => {
          Q(u, 20, 4, 1, HI2); Q(u, 20, 1, 2, SH2); Q(u + 3, 20, 1, 2, SH2);
        });
      }
      /* 缝线虚线：把大色块打碎成细像素点 */
      for (let v = 16; v < 22; v += 3) {
        Q(u0 + 1, v, 1, 1, HI2); Q(u0 + bw - 2, v, 1, 1, SH2);
      }
      if (tk === 'stripe') {
        [17, 21].forEach(v => Q(u0 + 2, v, bw - 4, 1, HI2));
      }
      if (tk === 'knit') {
        [7, 11, 15, 19].forEach(u => { Q(u, 17, 1, 1, HI2); Q(u + 2, 19, 1, 1, HI2); });
      }
      if (tk === 'vest') {
        Q(6, 16, 4, 1, 'rgba(255,255,255,.55)'); Q(16, 16, 4, 1, 'rgba(255,255,255,.55)');
        Q(6, 20, 4, 1, 'rgba(255,255,255,.35)'); Q(16, 20, 4, 1, 'rgba(255,255,255,.35)');
      }
      if (tk === 'rain') {
        Q(5, 16, 1, 6, 'rgba(255,255,255,.42)'); Q(18, 16, 1, 6, 'rgba(255,255,255,.30)');
      }
      if (tk === 'hoodie') {
        Q(8, 12, 10, 1, HI2); Q(9, 13, 8, 1, SH2);
        Q(9, 20, 6, 1, HI2);  // 袋鼠兜
      }
      if (tk === 'suit') { Q(10, 15, 4, 1, '#fff'); Q(11, 16, 2, 1, trim); }
      if (tk === 'qipao') { Q(11, 16, 1, 1, '#ffd25a'); Q(12, 18, 1, 1, '#ffd25a'); }
    }

    /* ---- 手臂 ---- */
    const sleeve = tk === 'tank' ? skin : main;
    R(shoulder - 1, 8, 2, 3, INK); R(shoulder - 1, 8, 2, 2, sleeve);
    R(shoulder + bodyW - 1, 8, 2, 3, INK); R(shoulder + bodyW - 1, 8, 2, 2, sleeve);
    if (top && (tk === 'jacket' || tk === 'coat' || tk === 'cardigan')) {
      R(shoulder - 1, 10, 2, 1, trim); R(shoulder + bodyW - 1, 10, 2, 1, trim);
    }
    R(shoulder - 1, 11, 2, 1, skin); R(shoulder + bodyW - 1, 11, 2, 1, skin);
    if (fine) {
      const lu = (shoulder - 1) * 2, ru = (shoulder + bodyW - 1) * 2;
      Q(lu + 1, 16, 1, 4, HI2); Q(ru + 1, 16, 1, 4, HI2);
      Q(lu + 3, 16, 1, 4, SH2); Q(ru + 3, 16, 1, 4, SH2);
      /* 手指分隔 */
      Q(lu + 2, 22, 1, 2, shade(skin, -24)); Q(ru + 2, 22, 1, 2, shade(skin, -24));
      Q(lu + 1, 22, 1, 1, HI); Q(ru + 1, 22, 1, 1, HI);
    }

    /* ---- 性别标志细节 ---- */
    if (female) {
      if (!top || (tk !== 'suit' && tk !== 'qipao')) { R(5, 7, 2, 1, '#b62026'); R(6, 8, 1, 1, '#ffd25a'); }
      if (skirt) R(5, 12, 1, 2, shade(pants, 22));
      if (fine) { Q(11, 14, 2, 1, HI); Q(12, 16, 1, 1, '#fff3c4'); }
    } else {
      R(3, 8, 2, 2, '#ffd25a'); R(3, 8, 2, 1, '#ffe6a0');
      if (fine) { Q(7, 16, 3, 1, '#fff3c4'); Q(7, 19, 3, 1, shade('#ffd25a', -34)); Q(8, 17, 1, 1, '#fff'); }
    }

    /* ---- 腰带 ---- */
    if (belt) {
      const bk = belt.kind;
      R(shoulder + 1, 11, bodyW - 2, 1, bk === 'chain' ? '#c9c6b4' : belt.col);
      R(5, 11, 2, 1, bk === 'leather' ? '#ffd25a' : belt.col2);
      if (bk === 'bag') { R(9, 11, 3, 2, belt.col); R(10, 11, 1, 1, belt.col2); }
      if (bk === 'tool') { [3, 5, 8].forEach(q => R(q, 11, 1, 2, belt.col2)); }
      if (bk === 'ribbon') { R(4, 11, 1, 1, belt.col2); R(7, 11, 1, 1, belt.col2); }
      if (fine) {
        Q(shoulder * 2 + 2, 22, bodyW * 2 - 4, 1, HI2);
        Q(shoulder * 2 + 2, 23, bodyW * 2 - 4, 1, SH2);
        Q(11, 22, 2, 2, '#fff3c4'); Q(11, 22, 2, 1, HI);
        if (bk === 'bag') { Q(18, 22, 6, 1, HI2); Q(20, 23, 2, 1, belt.col2); }
        if (bk === 'chain') { [6, 10, 14, 18].forEach(u => Q(u, 22, 1, 2, '#fff')); }
      }
    }

    /* ---- 头：脸 ---- */
    R(2, 0, 8, 7, INK);
    R(3, 1, 6, 5, skin);
    if (dir === 0) {
      R(4, 3, 1, 1, INK); R(7, 3, 1, 1, INK);
      R(5, 5, 2, 1, '#b56a5a');
      if (female) { R(3, 4, 1, 1, 'rgba(226,86,77,.35)'); R(8, 4, 1, 1, 'rgba(226,86,77,.35)'); }
    } else if (dir === 2 || dir === 3) {
      const ex = dir === 2 ? 4 : 7;
      R(ex, 3, 1, 1, INK); R(dir === 2 ? 3 : 8, 5, 1, 1, '#b56a5a');
    }
    if (fine) {
      /* 半格五官：眉 1px、瞳孔 1px、高光 1px、鼻影、唇线、耳、下巴 */
      Q(6, 2, 12, 1, HI2);                       // 额头发际高光
      Q(6, 11, 12, 1, shade(skin, -22));         // 下巴阴影
      Q(5, 6, 1, 3, skin); Q(18, 6, 1, 3, skin); // 耳
      Q(5, 8, 1, 1, shade(skin, -26)); Q(18, 8, 1, 1, shade(skin, -26));
      if (dir === 0) {
        Q(8, 5, 2, 1, hdark); Q(14, 5, 2, 1, hdark);        // 眉
        Q(8, 6, 2, 2, '#fff'); Q(14, 6, 2, 2, '#fff');       // 眼白
        Q(9, 6, 1, 2, INK); Q(15, 6, 1, 2, INK);             // 瞳孔（正视，不对眼）
        Q(9, 6, 1, 1, '#fff'); Q(15, 6, 1, 1, '#fff');       // 眼神光
        Q(11, 8, 1, 1, shade(skin, -30));                     // 鼻
        Q(11, 10, 2, 1, '#b56a5a'); Q(11, 11, 2, 1, shade(skin, -16));
        Q(6, 8, 2, 1, 'rgba(226,86,77,.30)'); Q(16, 8, 2, 1, 'rgba(226,86,77,.30)');
      } else if (dir === 2 || dir === 3) {
        const ex = dir === 2 ? 8 : 14;
        Q(ex, 5, 3, 1, hdark); Q(ex, 6, 2, 2, '#fff');
        Q(ex + (dir === 2 ? 0 : 1), 6, 1, 2, INK);
        Q(ex + (dir === 2 ? 0 : 1), 6, 1, 1, '#fff');
        Q(dir === 2 ? 6 : 16, 10, 2, 1, '#b56a5a');
      } else {
        Q(6, 4, 12, 1, shade(hcol, -10));        // 背面发际
      }
    }

    /* ---- 发型 ---- */
    drawHair(R, Q, dir, hair ? hair.kind : 'spiky', hcol, hdark, female, fine);

    /* ---- 帽子（盖在头发上） ---- */
    if (hat) drawHat(R, Q, hat.kind, hat.col, hat.col2, fine);

    /* ---- 配饰 ---- */
    if (acc) drawAcc(R, Q, dir, acc.kind, acc.col, acc.col2, main, fine);
  }

  function drawHair(R, Q, dir, kind, col, dark, female, fine) {
    const HI2 = 'rgba(255,255,255,.20)', HI = 'rgba(255,255,255,.34)';
    if (dir === 1) {
      R(3, 1, 6, 5, col); R(2, 2, 1, 4, dark); R(9, 2, 1, 4, dark);
      if (['long', 'twin', 'braid', 'bob'].indexOf(kind) >= 0) { R(1, 3, 2, 6, col); R(9, 3, 2, 6, col); }
      if (kind === 'bun') R(5, -2, 3, 3, col);
      if (fine) {
        /* 背面发丝用发色自身的明暗，别用灰白，免得像栅栏 */
        const glint = shade(col, 26), strand = shade(col, 13);
        Q(7, 3, 10, 1, glint);
        [8, 12, 16].forEach(u => Q(u, 4, 1, 8, strand));
        Q(6, 11, 12, 1, dark);
        if (['long', 'twin', 'braid', 'bob'].indexOf(kind) >= 0) {
          [3, 19].forEach(u => { Q(u, 6, 1, 12, glint); Q(u + 2, 6, 1, 12, dark); });
        }
      }
      return;
    }
    R(2, 0, 8, 2, col);
    R(2, 2, 1, 2, dark); R(9, 2, 1, 2, dark);
    switch (kind) {
      case 'buzz':
        R(2, 0, 8, 1, col); R(3, 1, 6, 1, dark); break;
      case 'spiky':
        [[2, -1], [4, -2], [6, -1], [8, -2], [9, -1]].forEach(q => R(q[0], q[1], 1, 2, col));
        R(2, 1, 8, 1, dark); break;
      case 'middle':
        R(2, 0, 4, 3, col); R(7, 0, 3, 3, col); R(5, 0, 2, 1, dark); break;
      case 'slick':
        R(2, 0, 8, 2, col); R(3, 0, 5, 1, shade(col, 40)); R(9, 1, 1, 2, dark); break;
      case 'curly':
        [[2, -1], [4, -2], [6, -2], [8, -1], [10, 0]].forEach(q => R(q[0], q[1], 2, 2, col));
        R(2, 1, 2, 2, dark); R(9, 1, 2, 2, dark); break;
      case 'long':
        R(1, 1, 2, 8, col); R(9, 1, 2, 8, col); R(1, 8, 1, 1, dark); R(10, 8, 1, 1, dark);
        R(3, 0, 6, 1, shade(col, 26)); break;
      case 'twin':
        R(0, 1, 2, 5, col); R(10, 1, 2, 5, col); R(0, 6, 2, 1, dark); R(10, 6, 2, 1, dark);
        R(1, 0, 1, 1, '#e2564d'); R(10, 0, 1, 1, '#e2564d'); break;
      case 'bun':
        R(5, -2, 3, 3, col); R(5, -2, 2, 1, shade(col, 30)); R(2, 1, 1, 3, dark); R(9, 1, 1, 3, dark); break;
      case 'bob':
        R(1, 1, 2, 5, col); R(9, 1, 2, 5, col); R(2, 0, 8, 3, col); R(3, 2, 6, 1, dark); break;
      case 'braid':
        R(1, 1, 2, 7, col); R(9, 1, 2, 4, col);
        [3, 5, 7].forEach(q => R(1, q, 2, 1, dark)); R(1, 8, 2, 1, '#e2564d'); break;
      case 'afro':
        R(0, -2, 12, 4, col); R(1, -3, 4, 1, col); R(7, -3, 4, 1, col);
        R(0, 1, 2, 2, dark); R(10, 1, 2, 2, dark); break;
      case 'mohawk':
        R(2, 0, 8, 1, dark); R(5, -3, 2, 5, col); R(5, -3, 1, 2, shade(col, 40)); break;
      default:
        R(3, 0, 6, 1, shade(col, 24));
    }
    if (female && ['spiky', 'buzz', 'slick'].indexOf(kind) < 0) R(3, 0, 2, 1, shade(col, 30));
    if (fine) {
      /* 发丝：一缕缕半格高光 + 发梢分叉 + 鬓角 */
      Q(6, 0, 12, 1, shade(col, 24));
      [7, 10, 13, 16].forEach((u, i) => {
        Q(u, 1, 1, (i % 2 ? 3 : 2), HI2);
        Q(u + 1, 2, 1, 1, shade(col, 16));
      });
      Q(4, 4, 1, 4, dark); Q(19, 4, 1, 4, dark);
      if (['long', 'twin', 'braid', 'bob', 'afro'].indexOf(kind) >= 0) {
        [3, 19].forEach(u => { Q(u, 4, 1, 12, shade(col, 22)); Q(u + 2, 4, 1, 12, dark); });
        Q(2, 16, 3, 1, dark); Q(19, 16, 3, 1, dark);
      }
      if (kind === 'braid') [7, 11, 15].forEach(v => Q(3, v, 3, 1, shade(col, 18)));
      if (kind === 'curly') [3, 7, 11, 15, 19].forEach(u => Q(u, 0, 1, 1, HI));
      if (kind === 'mohawk') Q(11, -5, 1, 8, HI2);
    }
  }

  function drawHat(R, Q, kind, col, col2, fine) {
    const HI2 = 'rgba(255,255,255,.26)', SH2 = 'rgba(18,16,42,.20)';
    switch (kind) {
      case 'cap': case 'base':
        R(2, -1, 8, 2, col); R(1, 1, 10, 1, col2); R(4, -1, 4, 1, shade(col, 24));
        if (kind === 'base') R(5, -1, 2, 1, col2); break;
      case 'bucket':
        R(2, -1, 8, 2, col); R(0, 1, 12, 1, col2); R(1, 0, 10, 1, col); break;
      case 'beanie':
        R(2, -1, 8, 3, col); R(2, 2, 8, 1, col2); R(5, -2, 2, 1, shade(col, 30)); break;
      case 'beret':
        R(2, -1, 8, 2, col); R(1, 0, 10, 1, col); R(8, -2, 2, 1, col2); break;
      case 'straw':
        R(0, 0, 12, 1, col); R(2, -2, 8, 3, col); R(2, 0, 8, 1, col2); break;
      case 'tophat':
        R(3, -5, 6, 5, col); R(1, 0, 10, 1, col); R(3, -1, 6, 1, col2); break;
      case 'band': case 'bandana':
        R(2, 1, 8, 1, col); R(3, 1, 2, 1, col2);
        if (kind === 'bandana') { R(2, 0, 8, 2, col); R(4, 0, 3, 1, col2); } break;
      case 'ears':
        R(2, -2, 2, 3, col); R(8, -2, 2, 3, col); R(2, -1, 1, 1, col2); R(9, -1, 1, 1, col2);
        R(2, 0, 8, 1, col); break;
    }
    if (fine) {
      Q(5, -1, 14, 1, HI2);                    // 帽顶一道受光
      Q(4, 1, 16, 1, SH2);                     // 帽檐下阴影
      [6, 10, 14].forEach(u => Q(u, 0, 1, 2, HI2)); // 缝线
      if (kind === 'cap' || kind === 'base') { Q(10, 0, 4, 1, col2); Q(2, 2, 20, 1, shade(col2, -22)); }
      if (kind === 'straw') { [4, 8, 12, 16].forEach(u => Q(u, -2, 1, 4, 'rgba(255,255,255,.22)')); }
      if (kind === 'tophat') { Q(6, -9, 12, 1, HI2); Q(6, -2, 12, 1, col2); }
      if (kind === 'beanie') { [5, 9, 13, 17].forEach(u => Q(u, 0, 1, 4, 'rgba(255,255,255,.16)')); }
      if (kind === 'ears') { Q(4, -4, 2, 2, col2); Q(18, -4, 2, 2, col2); }
    }
  }

  function drawAcc(R, Q, dir, kind, col, col2, main, fine) {
    const HI2 = 'rgba(255,255,255,.26)', SH2 = 'rgba(18,16,42,.18)';
    switch (kind) {
      case 'scarf':
        R(2, 6, 8, 2, col); R(3, 6, 2, 1, col2); R(8, 7, 2, 3, col); R(8, 9, 2, 1, col2); break;
      case 'glasses':
        if (dir !== 1) { R(3, 3, 3, 2, col); R(7, 3, 3, 2, col); R(6, 3, 1, 1, col2); } break;
      case 'necklace':
        R(4, 7, 4, 1, col); R(5, 8, 2, 1, col2); break;
      case 'backpack':
        if (dir === 1) { R(3, 7, 6, 5, col); R(4, 8, 4, 1, col2); }
        else { R(0, 8, 1, 4, col); R(11, 8, 1, 4, col); } break;
      case 'handbag':
        R(11, 11, 3, 3, col); R(11, 11, 3, 1, col2); R(12, 10, 1, 1, col); break;
      case 'watch':
        R(11, 10, 2, 1, col); R(11, 10, 1, 1, col2); break;
      case 'earring':
        R(2, 4, 1, 2, col); R(9, 4, 1, 2, col); break;
      case 'pin':
        R(3, 8, 2, 2, col); R(4, 9, 1, 1, col2); break;
    }
    if (fine) {
      if (kind === 'scarf') {
        Q(4, 12, 16, 1, HI2); Q(4, 15, 16, 1, SH2);
        [6, 10, 14].forEach(u => Q(u, 13, 1, 2, HI2));
        Q(17, 16, 3, 5, HI2); Q(17, 20, 3, 1, col2);
      }
      if (kind === 'glasses' && dir !== 1) {
        Q(6, 6, 6, 1, HI2); Q(14, 6, 6, 1, HI2);
        Q(7, 7, 1, 1, 'rgba(255,255,255,.55)'); Q(15, 7, 1, 1, 'rgba(255,255,255,.55)');
      }
      if (kind === 'necklace') { Q(9, 15, 6, 1, HI2); Q(11, 16, 2, 1, '#fff3c4'); }
      if (kind === 'backpack') {
        Q(7, 15, 10, 1, HI2); Q(8, 17, 8, 1, col2);
        Q(9, 20, 6, 1, SH2);
      }
      if (kind === 'handbag') { Q(22, 22, 6, 1, HI2); Q(23, 23, 4, 1, col2); Q(24, 20, 2, 1, HI2); }
      if (kind === 'watch') { Q(22, 20, 4, 1, HI2); }
      if (kind === 'earring') { Q(4, 8, 1, 1, '#fff'); Q(19, 8, 1, 1, '#fff'); }
      if (kind === 'pin') { Q(6, 16, 4, 1, HI2); Q(8, 18, 1, 1, '#fff'); }
    }
  }

  /* ---------------- 对外绘制 API ---------------- */
  function draw(ctx, x, y, dir, frame, o, sc) { paint(ctx, x, y, dir, frame, o, sc); }

  /* 街区里的玩家：接口与 A.person 对齐，entities.js 直接换过来 */
  function drawPlayer(ctx, p, o) {
    paint(ctx, p.x - 6, p.y - 15, p.dir, p.frame, o || {}, 1);
  }

  /* 大立绘：购买界面 / 性别选择 / 镜子 */
  function drawPreview(canvas, o, dir) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const sc = Math.max(2, Math.min(W / 16, H / 21));
    const cx = W / 2, cy = H * .53;
    /* 背光 */
    const g = ctx.createRadialGradient(cx, cy - sc * 2, sc, cx, cy, sc * 13);
    g.addColorStop(0, 'rgba(127,224,200,.16)'); g.addColorStop(1, 'rgba(127,224,200,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 地台 */
    ctx.fillStyle = 'rgba(255,210,90,.16)';
    ctx.fillRect(cx - sc * 6, cy + sc * 8.2, sc * 12, sc * .6);
    paint(ctx, cx - 6 * sc, cy - 8 * sc, dir || 0, 0, o || {}, sc);
  }

  /* 头部特写：理发店预览（把整个人上移，只露出头肩） */
  function drawHead(canvas, o, dir) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const sc = Math.max(2, Math.min(W / 15, H / 11));
    const cx = W / 2, cy = H * .46;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    const g = ctx.createRadialGradient(cx, cy, sc, cx, cy, sc * 11);
    g.addColorStop(0, 'rgba(195,191,255,.18)'); g.addColorStop(1, 'rgba(195,191,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    paint(ctx, cx - 6 * sc, cy - 3 * sc, dir || 0, 0, o || {}, sc);
    ctx.restore();
  }

  /* 单品小图标：列表里每一行都能「看到样式」——同样用 24×32 细网格 */
  function drawItemIcon(canvas, it) {
    if (!canvas || !it) return;
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const s = Math.max(2, Math.floor(Math.min(W / 14, H / 18)));
    const X = (W - 12 * s) / 2, Y = (H - 16 * s) / 2;
    const fine = s >= SUB && (!PC.Avatar || PC.Avatar.DETAIL !== false);
    const pens = makePens(ctx, X, Y, s, fine), Q = pens.Q, R = pens.R;
    const col = it.col || '#4caf7d', col2 = it.col2 || col, INK = '#1b1c3a';
    const dark = shade(col, -32);
    const HI2 = 'rgba(255,255,255,.26)', HI = 'rgba(255,255,255,.34)', SH2 = 'rgba(18,16,42,.18)';
    const fake = { gender: 'm', eq: { top: '', bottom: '', hat: '', shoes: '', belt: '', acc: '', hair: '', hairColor: '' }, skin: '#f2c39a' };
    fake.eq[it.slot] = it.id;
    /* 先画一个淡灰人台，再把这一件叠上去，样式一眼可辨 */
    ctx.globalAlpha = .22; paint(ctx, X, Y, 0, 0, fake, s); ctx.globalAlpha = 1;
    switch (it.slot) {
      case 'top':
        R(1, 6, 10, 5, col); R(0, 7, 2, 3, col); R(10, 7, 2, 3, col); R(5, 6, 2, 1, col2);
        if (it.kind === 'stripe') { R(2, 8, 8, 1, col2); R(2, 10, 8, 1, col2); }
        if (it.kind === 'jacket' || it.kind === 'suit') R(6, 7, 1, 4, col2);
        if (it.kind === 'hoodie') R(4, 5, 4, 2, dark);
        if (fine) {
          Q(3, 12, 18, 1, HI2); Q(3, 21, 18, 1, SH2);
          Q(3, 13, 1, 8, HI2); Q(20, 13, 1, 8, SH2);
          Q(6, 14, 4, 1, HI2); Q(14, 14, 4, 1, HI2);
          Q(10, 12, 4, 1, shade(col2, -20));
          if (it.kind === 'jacket' || it.kind === 'suit') {
            Q(12, 13, 1, 8, SH2); Q(11, 16, 1, 1, '#fff3c4'); Q(11, 19, 1, 1, '#fff3c4');
            Q(4, 20, 4, 1, HI2); Q(16, 20, 4, 1, HI2);
          }
          if (it.kind === 'stripe') { Q(4, 17, 16, 1, HI2); Q(4, 21, 16, 1, HI2); }
          if (it.kind === 'knit') [5, 9, 13, 17].forEach(u => Q(u, 16, 1, 1, HI2));
          if (it.kind === 'hoodie') { Q(8, 10, 8, 1, HI2); Q(9, 20, 6, 1, HI2); }
          if (it.kind === 'vest') { Q(6, 16, 4, 1, 'rgba(255,255,255,.5)'); Q(14, 16, 4, 1, 'rgba(255,255,255,.5)'); }
          if (it.kind === 'rain') { Q(4, 16, 1, 6, 'rgba(255,255,255,.45)'); Q(19, 16, 1, 6, HI2); }
        }
        break;
      case 'bottom':
        if (it.kind === 'skirt') { R(3, 10, 6, 2, col); R(2, 12, 8, 3, col); R(5, 12, 1, 3, col2); }
        else { R(2, 10, 3, 5, col); R(7, 10, 3, 5, col); R(2, 10, 8, 1, col2); }
        if (fine) {
          Q(4, 20, 16, 1, HI2); Q(4, 29, 16, 1, SH2);
          if (it.kind === 'skirt') {
            [7, 11, 15, 19].forEach(u => Q(u, 24, 1, 6, SH2));
            Q(4, 29, 16, 1, shade(col, 20));
            if (it.kind === 'check') { Q(5, 26, 14, 1, HI2); [6, 10, 14, 18].forEach(u => Q(u, 24, 1, 6, HI2)); }
          } else {
            Q(5, 21, 1, 8, HI2); Q(15, 21, 1, 8, HI2);
            Q(9, 21, 1, 8, SH2); Q(19, 21, 1, 8, SH2);
            Q(4, 27, 4, 1, SH2); Q(14, 27, 4, 1, SH2);
            Q(4, 29, 4, 1, shade(col, 16)); Q(14, 29, 4, 1, shade(col, 16));
            if (it.kind === 'track') { Q(4, 21, 1, 8, col2); Q(19, 21, 1, 8, col2); }
          }
        }
        break;
      case 'hat':
        R(2, 4, 8, 3, col); R(1, 7, 10, 1, col2);
        if (it.kind === 'tophat') R(3, 0, 6, 5, col);
        if (it.kind === 'ears') { R(2, 1, 2, 3, col); R(8, 1, 2, 3, col); }
        if (it.kind === 'band' || it.kind === 'bandana') { R(1, 6, 10, 2, col); R(4, 6, 3, 1, col2); }
        if (fine) {
          Q(5, 8, 14, 1, HI2); Q(4, 13, 16, 1, SH2);
          [6, 10, 14].forEach(u => Q(u, 9, 1, 4, HI2));
          Q(2, 14, 20, 1, shade(col2, -22));
          if (it.kind === 'tophat') { Q(6, 0, 12, 1, HI2); Q(6, 10, 12, 1, col2); }
          if (it.kind === 'straw') [5, 9, 13, 17].forEach(u => Q(u, 8, 1, 5, HI2));
          if (it.kind === 'beanie') [5, 9, 13, 17].forEach(u => Q(u, 9, 1, 4, HI2));
          if (it.kind === 'ears') { Q(4, 2, 2, 2, col2); Q(18, 2, 2, 2, col2); }
        }
        break;
      case 'shoes':
        R(1, 11, 4, 3, col); R(7, 11, 4, 3, col); R(1, 13, 4, 1, col2); R(7, 13, 4, 1, col2);
        if (it.kind === 'boot') { R(1, 9, 4, 2, col); R(7, 9, 4, 2, col); }
        if (fine) {
          [[2, 8], [14, 8]].forEach(q => {
            const u = q[0], w = q[1];
            Q(u, 22, w, 1, HI2); Q(u, 26, w, 1, 'rgba(255,255,255,.34)');
            Q(u + 1, 23, w - 2, 1, col2); Q(u + 1, 25, w - 2, 1, SH2);
            Q(u + w - 1, 22, 1, 5, SH2);
          });
          if (it.kind === 'boot') { Q(3, 19, 4, 1, HI2); Q(15, 19, 4, 1, HI2); }
        }
        break;
      case 'belt':
        R(1, 9, 10, 2, col); R(5, 9, 2, 2, col2);
        if (it.kind === 'bag') R(8, 10, 3, 3, col);
        if (fine) {
          Q(2, 18, 20, 1, HI2); Q(2, 21, 20, 1, SH2);
          Q(10, 18, 4, 4, shade(col2, 10)); Q(10, 18, 4, 1, HI);
          if (it.kind === 'bag') { Q(16, 20, 6, 1, HI2); Q(18, 21, 2, 1, col2); }
          if (it.kind === 'chain') [4, 8, 12, 16].forEach(u => Q(u, 18, 1, 4, HI2));
        }
        break;
      case 'acc':
        if (it.kind === 'scarf') { R(2, 5, 8, 2, col); R(8, 7, 2, 4, col); }
        else if (it.kind === 'glasses') { R(2, 6, 4, 2, col); R(8, 6, 4, 2, col); R(6, 6, 2, 1, col2); }
        else if (it.kind === 'backpack') { R(3, 7, 6, 7, col); R(4, 8, 4, 1, col2); }
        else if (it.kind === 'handbag') { R(4, 9, 6, 5, col); R(6, 8, 2, 1, col2); }
        else if (it.kind === 'earring') { R(2, 6, 1, 3, col); R(9, 6, 1, 3, col); }
        else { R(4, 7, 4, 4, col); R(5, 8, 2, 2, col2); }
        if (fine) {
          if (it.kind === 'scarf') { Q(4, 10, 16, 1, HI2); Q(16, 14, 4, 1, HI2); Q(4, 13, 16, 1, SH2); }
          if (it.kind === 'glasses') { Q(4, 12, 8, 1, HI2); Q(16, 12, 8, 1, HI2); Q(5, 13, 1, 1, '#fff'); Q(17, 13, 1, 1, '#fff'); }
          if (it.kind === 'backpack') { Q(6, 14, 12, 1, HI2); Q(8, 16, 8, 1, col2); Q(7, 26, 10, 1, SH2); }
          if (it.kind === 'handbag') { Q(8, 18, 12, 1, HI2); Q(12, 16, 4, 1, HI2); }
          if (it.kind === 'earring') { Q(4, 12, 1, 1, '#fff'); Q(18, 12, 1, 1, '#fff'); }
          if (it.kind === 'necklace') { Q(8, 14, 8, 1, HI2); Q(11, 15, 2, 1, '#fff3c4'); }
          if (it.kind === 'pin') { Q(8, 14, 8, 1, HI2); Q(11, 16, 1, 1, '#fff'); }
        }
        break;
    }
  }

  /* 发型 / 发色图标 */
  function drawHairIcon(canvas, hair, colorId) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const s = Math.max(1, Math.floor(Math.min(W / 15, H / 12)));
    const o = { gender: 'f', eq: { top: 'top_tee', bottom: '', hat: '', shoes: '', belt: '', acc: '',
      hair: hair ? hair.id : 'hair_long', hairColor: colorId || 'hc_black' }, skin: '#f2c39a' };
    paint(ctx, (W - 12 * s) / 2, (H - 16 * s) / 2 + 3 * s, 0, 0, o, s);
  }
  function drawColorIcon(canvas, c) {
    if (!canvas || !c) return;
    const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const s = Math.max(1, Math.floor(Math.min(W / 15, H / 12)));
    const o = { gender: 'f', eq: { top: 'top_tee', bottom: '', hat: '', shoes: '', belt: '', acc: '',
      hair: 'hair_bob', hairColor: c.id }, skin: '#f2c39a' };
    paint(ctx, (W - 12 * s) / 2, (H - 16 * s) / 2 + 3 * s, 0, 0, o, s);
  }

  /* ---------------- 购买 / 穿戴 / 保存 ---------------- */
  function owns(id) { const a = state(); return a.owned.indexOf(id) >= 0; }
  function buy(id) {
    const it = DATA.item(id); if (!it) return { ok: false, msg: '没有这件' };
    const a = state(), d = St.d();
    if (owns(id)) return { ok: false, msg: '已经买过了' };
    if (d.money < it.price) return { ok: false, msg: '钱不够，还差 ' + (it.price - d.money) + ' 元' };
    St.change('money', -it.price);
    a.owned.push(id); a.eq[it.slot] = id;
    /* v3.18.1 · 购物小票：收银台能翻回最近买过什么 */
    a.receipts.unshift({ id, name: it.name, price: it.price, slot: it.slot,
      day: d.day, minute: Math.floor(d.minute), shop: '霍尔德比 HONER WARDROBE' });
    if (a.receipts.length > 30) a.receipts.length = 30;
    save();
    log('🧾 霍尔德比小票 ·「' + it.name + '」¥' + it.price + ' · 已装进购物袋，顺手穿上了');
    try { PC.Audio.sfx('coin'); } catch (e) { }
    return { ok: true, msg: '买下「' + it.name + '」 −' + it.price + ' 元 · 已装进购物袋 🛍' };
  }
  function equip(slot, id) {
    const a = state();
    if (SLOTS.indexOf(slot) < 0) return { ok: false, msg: '没有这个槽位' };
    if (id && !owns(id) && slot !== 'hair' && slot !== 'hairColor') return { ok: false, msg: '还没买这件' };
    a.eq[slot] = id || ''; save();
    return { ok: true, msg: id ? '穿上「' + (DATA.item(id) || {}).name + '」' : '脱下了' };
  }
  function unequip(slot) { return equip(slot, ''); }
  function cut(id) {
    const h = DATA.hair(id); if (!h) return { ok: false, msg: '没有这个发型' };
    const a = state(), d = St.d();
    if (a.hairs.indexOf(id) < 0) {
      if (d.money < h.price) return { ok: false, msg: '钱不够，还差 ' + (h.price - d.money) + ' 元' };
      St.change('money', -h.price); a.hairs.push(id);
      log('转角理发店：剪了「' + h.name + '」' + h.price + ' 元');
      try { PC.Audio.sfx('coin'); } catch (e) { }
    }
    a.eq.hair = id; save();
    return { ok: true, msg: '剪好了「' + h.name + '」' };
  }
  function dye(id) {
    const c = DATA.color(id); if (!c) return { ok: false, msg: '没有这个颜色' };
    const a = state(), d = St.d();
    if (a.colors.indexOf(id) < 0) {
      if (d.money < c.price) return { ok: false, msg: '钱不够，还差 ' + (c.price - d.money) + ' 元' };
      St.change('money', -c.price); a.colors.push(id);
      log('转角理发店：染了「' + c.name + '」' + c.price + ' 元');
      try { PC.Audio.sfx('coin'); } catch (e) { }
    }
    a.eq.hairColor = id; save();
    return { ok: true, msg: '染好了「' + c.name + '」' };
  }
  function savePreset(i) {
    const a = state(); i = Number(i);
    if (i < 0 || i > 2) return { ok: false, msg: '只有三套空位' };
    a.presets[i] = Object.assign({}, a.eq); save();
    return { ok: true, msg: '搭配 ' + (i + 1) + ' 已保存' };
  }
  function loadPreset(i) {
    const a = state(), p = a.presets[Number(i)];
    if (!p) return { ok: false, msg: '这一格还是空的' };
    SLOTS.forEach(k => { if (typeof p[k] === 'string') a.eq[k] = p[k]; });
    save(); return { ok: true, msg: '换上了搭配 ' + (Number(i) + 1) };
  }
  function randomOwned() {
    const a = state();
    DATA.SLOTS.forEach(s => {
      const pool = a.owned.filter(id => (DATA.item(id) || {}).slot === s.id);
      a.eq[s.id] = pool.length ? pool[Math.floor(Math.random() * pool.length)] : '';
    });
    save(); return { ok: true, msg: '从衣柜里随手搭了一套' };
  }
  function receipts(limit) {
    const r = state().receipts || [];
    return r.slice(0, Math.max(1, limit || 8));
  }
  function summary() {
    const a = state(), r = resolve();
    return {
      gender: a.gender, chosen: a.chosen, owned: a.owned.length,
      hairs: a.hairs.length, colors: a.colors.length,
      eq: Object.assign({}, a.eq),
      desc: [r.top && r.top.name, r.bottom && r.bottom.name, r.hat && r.hat.name,
        r.shoes && r.shoes.name, r.belt && r.belt.name, r.acc && r.acc.name,
        r.hair && r.hair.name].filter(Boolean).join(' · ')
    };
  }

  /* ---------------- 进游戏选性别 ---------------- */
  function needChoose() { const a = state(); return !a.chosen || !a.gender; }
  function startOrChoose(cb) {
    if (!needChoose()) { if (cb) cb(); return false; }
    if (PC.AvatarUI && PC.AvatarUI.chooseLayer) PC.AvatarUI.chooseLayer(cb);
    else { setGender('m'); if (cb) cb(); }
    return true;
  }
  function choose(g, cb) {
    if (g !== 'm' && g !== 'f') g = 'm';
    setGender(g);
    if (PC.AvatarUI && PC.AvatarUI.closeChoose) PC.AvatarUI.closeChoose();
    if (cb) cb();
    else if (PC.AvatarUI && PC.AvatarUI._pendingStart) {
      const f = PC.AvatarUI._pendingStart; PC.AvatarUI._pendingStart = null; f();
    }
    toast(g === 'f' ? '欢迎回来 · 樱色短外套已经挂好了' : '欢迎回来 · 工装夹克已经挂好了');
    return state();
  }

  PC.Avatar = {
    ensure, state, save, blank, SLOTS, resolve,
    setGender, needChoose, startOrChoose, choose,
    draw, drawPlayer, paint, drawPreview, drawHead, drawItemIcon, drawHairIcon, drawColorIcon,
    owns, buy, equip, unequip, cut, dye, savePreset, loadPreset, randomOwned, receipts, summary,
    /* v3.18.2：细网格开关，默认开；关掉会回到 12×16 的老观感（尺寸仍不变） */
    DETAIL: true,
    setDetail(v) { this.DETAIL = v !== false; return this.DETAIL; }
  };
})();
