/* kof-sprite.js —— 拳皇吴铭玄 · 像素角色引擎 v3
   ------------------------------------------------------------------
   v2 的毛病：躯干贴图里预画了袖子/肩，四肢又用另一套基准画粗线，
   两者不共坐标系，于是头飘、胳膊从肩上长出来、腿从胸口分叉。
   v3 彻底改成「一张骨架 + 八种部件贴图」：
     · 唯一原点 (CX, FOOT)，所有关节点都是相对脚底的 (x, y)，向上为负；
     · 躯干贴图只画衣服，不再含任何四肢；
     · 上臂／前臂／大腿／小腿是独立贴图，按关节角度旋转 + 按实际骨长拉伸；
     · 头贴图底边锚在脖子接口，随躯干同一个 lean 旋转；
     · 每个关节补同色圆点消接缝，鞋单独保持水平贴地；
     · KO 用 root 整体旋转，人不会被拆散。
   这样任何 pose 的肩→肘→腕、髋→膝→踝都必然连续。
   ------------------------------------------------------------------ */
(function () {
  const PC = window.PC = window.PC || {};
  const CW = 256, CH = 190, CX = 128, FOOT = 176;
  const cache = new Map(), texCache = new Map();

  function off(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    return { c, x };
  }
  function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function O(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath(); c.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); c.fill();
  }
  function tex(w, h, fn) { const o = off(w, h); fn(o.x, w, h); return o.c; }

  /* ================= 部件贴图 ================= */
  /* 头：30×32，锚点 = 底边中心(15,32)，即脖子接口 */
  function headTex(P) {
    return tex(30, 32, (c) => {
      const SK = P.skin, SH = P.skinShadow || '#c99a72', HA = P.hair;
      R(c, 11, 25, 8, 7, SH); R(c, 12, 25, 6, 5, SK);              // 脖子
      R(c, 4, 3, 22, 23, SK);                                       // 脸
      R(c, 4, 3, 22, 2, SH); R(c, 4, 23, 22, 3, SH);
      R(c, 2, 10, 3, 10, SK); R(c, 25, 10, 3, 10, SK);              // 耳
      R(c, 2, 13, 1, 4, SH); R(c, 27, 13, 1, 4, SH);
      R(c, 3, 1, 24, 8, HA);                                        // 发顶
      R(c, 2, 5, 4, 15, HA); R(c, 24, 5, 4, 14, HA);
      R(c, 6, 2, 5, 12, HA); R(c, 19, 2, 5, 11, HA);                // 中分刘海
      R(c, 11, 2, 3, 10, HA); R(c, 16, 2, 3, 9, HA); R(c, 13, 1, 2, 6, HA);
      R(c, 5, 2, 3, 1, P.hairHi || '#3a3a4a'); R(c, 21, 2, 3, 1, P.hairHi || '#3a3a4a');
      R(c, 7, 5, 1, 7, P.hairHi || '#333340'); R(c, 22, 5, 1, 6, P.hairHi || '#333340');
      R(c, 7, 12, 6, 1, '#3a2a26'); R(c, 17, 12, 6, 1, '#3a2a26'); // 眉
      R(c, 7, 14, 6, 3, '#f4efe4'); R(c, 17, 14, 6, 3, '#f4efe4'); // 眼白
      R(c, 9, 14, 3, 3, '#20202c'); R(c, 19, 14, 3, 3, '#20202c');
      R(c, 9, 14, 1, 1, '#fff'); R(c, 19, 14, 1, 1, '#fff');
      R(c, 7, 17, 6, 1, '#8a5c48'); R(c, 17, 17, 6, 1, '#8a5c48');
      R(c, 14, 17, 2, 3, SH); R(c, 12, 21, 6, 1, '#9a6350'); R(c, 13, 22, 4, 1, SH);
      R(c, 3, 6, 1, 14, P.rim || 'rgba(150,190,255,.55)');
      R(c, 26, 7, 1, 10, P.rimWarm || 'rgba(255,190,120,.35)');
    });
  }
  /* 躯干：50×58，锚点 = (25,4) 肩线中心；只画衣服，不含四肢 */
  function torsoTex(P) {
    return tex(50, 58, (c) => {
      const BODY = P.body, SLEEVE = P.sleeve || '#24304f';
      /* 背包体（两侧露出） */
      R(c, 0, 10, 6, 38, '#15151e'); R(c, 44, 10, 6, 38, '#15151e');
      R(c, 1, 12, 2, 34, '#2b2b3a'); R(c, 47, 12, 2, 34, '#2b2b3a');
      R(c, 2, 38, 4, 3, '#3a3a4a'); R(c, 44, 38, 4, 3, '#3a3a4a');
      /* 肩线圆角（袖子由手臂部件接上） */
      R(c, 6, 2, 38, 10, SLEEVE);
      R(c, 4, 5, 8, 16, SLEEVE); R(c, 38, 5, 8, 16, SLEEVE);
      R(c, 5, 7, 2, 12, 'rgba(255,255,255,.10)');
      R(c, 43, 7, 2, 12, 'rgba(0,0,0,.22)');
      /* 前片 */
      R(c, 11, 4, 28, 48, BODY);
      R(c, 11, 4, 28, 2, 'rgba(255,255,255,.26)');
      R(c, 11, 49, 28, 5, '#8e9298'); R(c, 11, 49, 28, 1, '#c9ccd0');
      for (let i = 0; i < 7; i++) R(c, 12 + i * 4, 50, 2, 4, '#7f8389');
      R(c, 14, 28, 1, 15, 'rgba(0,0,0,.08)'); R(c, 37, 24, 1, 18, 'rgba(0,0,0,.07)');
      R(c, 19, 42, 8, 1, 'rgba(255,255,255,.16)');
      /* 红黑双条 V 领：只在领口 4 步，细线，不拖到胸口 */
      for (let i = 0; i < 4; i++) {
        const y = 4 + i * 1.7, lx = 14 + i * 1.9, rx = 36 - i * 1.9;
        R(c, lx, y, 3, 1.6, '#1b2440'); R(c, lx + .5, y, 2, .8, P.trim || '#c23a44');
        R(c, rx - 3, y, 3, 1.6, '#1b2440'); R(c, rx - 2.5, y, 2, .8, P.trim || '#c23a44');
      }
      R(c, 24, 11, 3, 1.6, '#1b2440');
      R(c, 25, 22, 1.5, 27, 'rgba(0,0,0,.15)');
      [24, 36, 47].forEach(y => { O(c, 25, y, 2.2, '#191922'); R(c, 24, y - 1, 1, 1, '#5a5a66'); });
      /* 左胸红金团徽 */
      R(c, 15, 23, 7, 8, '#b8282a'); R(c, 16, 24, 5, 6, '#d43a32');
      O(c, 18.5, 26.5, 2.2, '#ffd25a'); R(c, 16, 29, 5, 1, '#ffd25a');
      R(c, 17, 30, 3, 1, '#f0b03a');
      /* 右胸：吴铭玄蓝金圆校徽 / 对手街机金标 */
      if (!P.noBadge) {
        O(c, 34, 27, 8, '#eae5d8'); O(c, 34, 27, 6.6, '#1f3a6b'); O(c, 34, 27, 5.2, '#274a86');
        R(c, 32, 24, 2, 5, '#ffd25a'); R(c, 32, 28, 5, 2, '#ffd25a');
        R(c, 35, 25, 2, 2, '#ffe9a0');
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2;
          O(c, 34 + Math.cos(a) * 7.2, 27 + Math.sin(a) * 7.2, .7, '#ffd25a'); }
      } else {
        O(c, 34, 27, 7.5, '#1a1a28'); O(c, 34, 27, 6, P.trim || '#8a8a9f');
        R(c, 31, 25, 6, 2, '#ffd25a'); R(c, 32, 28, 5, 2, '#ffd25a'); R(c, 35, 24, 2, 3, '#fff3c4');
      }
      /* 背包带 */
      R(c, 8, 6, 4, 43, '#17171f'); R(c, 38, 6, 4, 43, '#17171f');
      R(c, 9, 6, 1, 43, '#34343f'); R(c, 39, 6, 1, 43, '#34343f');
      R(c, 8, 31, 4, 3, '#8f92a5'); R(c, 38, 31, 4, 3, '#8f92a5');
      R(c, 11, 4, 1, 45, P.rim || 'rgba(150,190,255,.42)');
      R(c, 38, 4, 1, 45, P.rimWarm || 'rgba(255,190,120,.28)');
    });
  }
  /* 侧脸贴图：朝 +x 的 3/4 侧脸，30×32，锚点仍是底边中心。
     只画一只眼、鼻梁前突、后脑勺被头发包住 —— 对打时两人才像「互相侧身站着」。 */
  function headSideTex(P) {
    return tex(30, 32, (c) => {
      const SK = P.skin, SH = P.skinShadow || '#c99a72', HA = P.hair;
      R(c, 10, 25, 9, 7, SH); R(c, 11, 25, 7, 5, SK);              // 脖子
      R(c, 4, 3, 20, 23, SK);                                       // 头主体
      R(c, 4, 3, 20, 2, SH); R(c, 4, 23, 20, 3, SH);
      R(c, 2, 7, 4, 14, SK);                                        // 后脑勺
      R(c, 24, 10, 3, 11, SK); R(c, 26, 14, 2, 4, SK);              // 鼻梁 / 鼻尖
      R(c, 24, 21, 3, 2, SK);                                       // 下巴
      O(c, 11, 15, 3, SK); O(c, 11, 15, 1.6, SH);                    // 耳
      R(c, 2, 1, 23, 8, HA); R(c, 2, 5, 6, 17, HA);                  // 后脑发
      R(c, 8, 4, 13, 5, HA); R(c, 19, 5, 6, 8, HA);                  // 顶发 / 额前刘海
      R(c, 3, 2, 15, 1, P.hairHi || '#3a3a4a');
      R(c, 20, 6, 1, 6, P.hairHi || '#333340');
      R(c, 2, 8, 1, 13, P.rim || 'rgba(150,190,255,.55)');
      R(c, 26, 15, 1, 4, P.rimWarm || 'rgba(255,190,120,.35)');
      R(c, 16, 12, 7, 1, '#3a2a26');                                 // 单眉
      R(c, 17, 14, 5, 3, '#f4efe4'); R(c, 19, 14, 2.5, 3, '#20202c');
      R(c, 19, 14, 1, 1, '#fff');
      R(c, 17, 17, 5, 1, '#8a5c48');
      R(c, 25, 17, 1, 3, SH); R(c, 22, 21, 3, 1, '#9a6350');
      R(c, 8, 24, 16, 1, SH);
    });
  }
  /* 侧身躯干：背（背包）在左、胸腹在右，50×58，锚点仍是肩线中心 */
  function torsoSideTex(P) {
    return tex(50, 58, (c) => {
      const BODY = P.body, SLEEVE = P.sleeve || '#24304f';
      R(c, 0, 8, 12, 42, '#15151e');                                // 背包在后
      R(c, 1, 10, 2, 38, '#2b2b3a'); R(c, 2, 40, 8, 3, '#3a3a4a');
      R(c, 6, 2, 12, 15, SLEEVE);                                   // 后肩
      R(c, 14, 4, 26, 48, BODY);                                    // 前片（偏右）
      R(c, 14, 4, 26, 2, 'rgba(255,255,255,.26)');
      R(c, 32, 2, 12, 15, SLEEVE);                                  // 前肩
      R(c, 33, 4, 2, 11, 'rgba(255,255,255,.10)');
      R(c, 14, 49, 26, 5, '#8e9298'); R(c, 14, 49, 26, 1, '#c9ccd0');
      for (let i = 0; i < 6; i++) R(c, 15 + i * 4, 50, 2, 4, '#7f8389');
      R(c, 16, 27, 1, 16, 'rgba(0,0,0,.08)'); R(c, 36, 24, 1, 18, 'rgba(0,0,0,.07)');
      /* V 领斜向前胸 */
      for (let i = 0; i < 6; i++) {
        const y = 4 + i * 1.9, lx = 16 + i * 1.2;
        R(c, lx, y, 3, 1.7, '#1b2440'); R(c, lx + .5, y, 2, .8, P.trim || '#c23a44');
        R(c, 33 - i * .8, y, 3, 1.7, '#1b2440');
        R(c, 33 - i * .8 + .5, y, 2, .8, P.trim || '#c23a44');
      }
      [24, 36, 47].forEach(y => { O(c, 26, y, 2.2, '#191922'); R(c, 25, y - 1, 1, 1, '#5a5a66'); });
      /* 胸前两枚徽章（侧视只露一个叠一个） */
      R(c, 19, 23, 6, 7, '#b8282a'); R(c, 20, 24, 4, 5, '#d43a32');
      O(c, 22, 26, 1.8, '#ffd25a');
      if (!P.noBadge) {
        O(c, 32, 27, 7, '#eae5d8'); O(c, 32, 27, 5.6, '#1f3a6b');
        R(c, 30, 24, 2, 5, '#ffd25a'); R(c, 30, 28, 5, 2, '#ffd25a');
      } else {
        O(c, 32, 27, 6.5, '#1a1a28'); O(c, 32, 27, 5, P.trim || '#8a8a9f');
        R(c, 30, 25, 5, 2, '#ffd25a');
      }
      /* 一条背包带斜向后 */
      R(c, 12, 6, 4, 43, '#17171f'); R(c, 13, 6, 1, 43, '#34343f');
      R(c, 12, 31, 4, 3, '#8f92a5');
      R(c, 14, 4, 1, 45, P.rim || 'rgba(150,190,255,.42)');
      R(c, 39, 4, 1, 45, P.rimWarm || 'rgba(255,190,120,.28)');
    });
  }
  /* 上臂 / 前臂：横向贴图，锚点 (0, h/2)，末端自带袖口罗纹 */
  function armTex(w, h, P, cuff) {
    return tex(w, h, (c) => {
      const SL = P.sleeve || '#24304f';
      R(c, 0, 0, w, h, '#0d1020');
      R(c, 0, 1, w, h - 2, SL);
      R(c, 0, 1, w, 2, 'rgba(255,255,255,.14)');
      R(c, 0, h - 3, w, 2, 'rgba(0,0,0,.32)');
      if (cuff) { R(c, w - 4, 1, 4, h - 2, '#1b2440'); R(c, w - 4, 2, 1, h - 4, '#7f889c'); }
    });
  }
  /* 手：12×12，锚点 (0,6) */
  function handTex(open, P) {
    return tex(12, 12, (c) => {
      const SK = P.skin, SH = P.skinShadow || '#c99a72';
      if (open) {
        R(c, 1, 3, 8, 7, SK); R(c, 1, 3, 8, 1, '#fff0d8');
        for (let i = 0; i < 4; i++) R(c, 7, 1 + i * 2.6, 4, 2, SK);
        R(c, 1, 9, 8, 1, SH);
      } else {
        /* 方块拳，不再像悬浮圆球 */
        R(c, 1, 3, 10, 8, SH); R(c, 2, 3, 8, 7, SK);
        R(c, 0, 4, 2, 5, '#1b2440');                 // 腕口接袖
        R(c, 3, 4, 7, 1, '#f6dfc2');
        R(c, 4, 6, 6, 1, SH); R(c, 4, 8, 5, 1, SH);  // 指节
        R(c, 9, 4, 2, 2, SK);                        // 拇指
      }
    });
  }
  /* 大腿 / 小腿：横向贴图，锚点 (0,h/2) */
  function legTex(w, h, P, sock) {
    return tex(w, h, (c) => {
      const PT = P.pants || '#1c2742';
      R(c, 0, 0, w, h, '#0d1020'); R(c, 0, 1, w, h - 2, PT);
      R(c, 0, 1, w, 2, 'rgba(255,255,255,.10)');
      R(c, 0, h - 3, w, 2, 'rgba(0,0,0,.30)');
      if (sock) { R(c, w - 4, 1, 4, h - 2, '#d9d9e8'); R(c, w - 4, 1, 1, h - 2, '#f4f2e8'); }
    });
  }
  /* 鞋：18×9，锚点上端中心，始终水平绘制 */
  function shoeTex() {
    return tex(18, 9, (c) => {
      R(c, 0, 0, 18, 9, '#0d0d16');
      R(c, 1, 1, 15, 6, '#191922');
      R(c, 1, 6, 16, 2, '#e9e5da');                 // 白底
      R(c, 2, 3, 12, 2, '#2a2a38');
      R(c, 4, 2, 3, 1, '#c9ccd0'); R(c, 8, 2, 3, 1, '#c9ccd0');
      R(c, 13, 3, 4, 2, '#14141e');                // 鞋头
    });
  }
  function textures(P, side) {
    const k = (P.id || 'wmx') + (side ? '|side' : '');
    if (!texCache.has(k)) texCache.set(k, {
      head: side ? headSideTex(P) : headTex(P),
      torso: side ? torsoSideTex(P) : torsoTex(P),
      upper: armTex(16, 11, P, false), fore: armTex(18, 10, P, true),
      fist: handTex(false, P), palm: handTex(true, P),
      thigh: legTex(24, 14, P, false), shin: legTex(24, 12, P, true),
      shoe: shoeTex()
    });
    return texCache.get(k);
  }

  /* ================= 骨架姿态 =================
     所有坐标 = 相对脚底 (0,0) 的偏移，向上为负。
     肩/肘/腕、髋/膝/踝各自成对，绘制时按实际骨长拉伸部件贴图。 */
  function pt(x, y) { return { x, y }; }
  const BASE = {
    hip: pt(0, -52), sh: pt(0, -96),
    sB: pt(-13, -92), sF: pt(13, -92),
    eB: pt(-17, -78), wB: pt(-19, -62),
    eF: pt(17, -78), wF: pt(19, -62),
    kB: pt(-7, -30), aB: pt(-9, -8),
    kF: pt(7, -30), aF: pt(9, -8),
    lean: 0, head: 0, root: 0, rootDrop: 0, shiftX: 0, bob: 0, crouch: 0,
    stretchX: 1, stretchY: 1, lunge: 0, twist: 0,
    fistB: 'fist', fistF: 'fist'
  };
  function pose(name, f, side) {
    const ph = (f % 8) / 8 * Math.PI * 2, s = Math.sin(ph), cs = Math.cos(ph);
    const d = JSON.parse(JSON.stringify(BASE));
    const q = (arr) => arr[f % arr.length];
    switch (name) {
      case 'idle':
        if (side) {
          /* 格斗架势：前臂护面、后臂收腰、前后弓步 */
          d.sh.y += s * 1.1; d.hip.y += s * .4; d.lean = s * .5; d.head = s * .5;
          d.sF = pt(11, -92); d.eF = pt(21, -86); d.wF = pt(19 + s * 1.2, -92 + s);
          d.sB = pt(-11, -92); d.eB = pt(-19, -80); d.wB = pt(-13 - s, -68 - s);
          d.kF = pt(9, -30); d.aF = pt(15, -8);
          d.kB = pt(-9, -30); d.aB = pt(-15, -8);
          d.bob = Math.abs(s) * 1.2;
        } else {
          d.sh.y += s * 1.2; d.hip.y += s * .5; d.lean = s * .7; d.head = s * .8;
          d.wF = pt(19 + s * 1.5, -62 + s * 1.2); d.wB = pt(-19 - s * 1.5, -62 - s);
          d.eF = pt(17, -78 + s * .6); d.eB = pt(-17, -78 - s * .6);
        }
        break;
      case 'walk': {
        if (side) {
          /* 侧身滑步，架势不散 */
          d.lean = 3;
          d.sF = pt(11, -92); d.eF = pt(21, -86); d.wF = pt(19, -92);
          d.sB = pt(-11, -92); d.eB = pt(-19, -80); d.wB = pt(-13, -68);
          d.kF = pt(9 + s * 8, -30 - Math.max(0, s) * 5);
          d.aF = pt(15 + s * 14, -8 - Math.max(0, s) * 6);
          d.kB = pt(-9 - s * 8, -30 - Math.max(0, -s) * 5);
          d.aB = pt(-15 - s * 14, -8 - Math.max(0, -s) * 6);
          d.head = -s;
          break;
        }
        const sw = s;
        d.lean = 4; d.hip.y += Math.abs(sw) * 2; d.bob = Math.abs(sw) * 2;
        d.kF = pt(7 + sw * 11, -30 - Math.max(0, sw) * 7);
        d.aF = pt(9 + sw * 18, -8 - Math.max(0, sw) * 9);
        d.kB = pt(-7 - sw * 11, -30 - Math.max(0, -sw) * 7);
        d.aB = pt(-9 - sw * 18, -8 - Math.max(0, -sw) * 9);
        d.eF = pt(17, -78); d.wF = pt(19 - sw * 13, -62 + Math.abs(sw) * 4);
        d.eB = pt(-17, -78); d.wB = pt(-19 + sw * 13, -62 + Math.abs(sw) * 4);
        d.head = -sw; break; }
      case 'dash':
        d.lean = 14; d.sh.y = -93; d.hip.y = -50;
        d.sB = pt(-14, -89); d.sF = pt(14, -89);
        d.eF = pt(27, -79); d.wF = pt(40, -76);
        d.eB = pt(-27, -77); d.wB = pt(-38, -64);
        d.kF = pt(20, -32); d.aF = pt(38, -12);
        d.kB = pt(-17, -27); d.aB = pt(-32, -6); break;
      case 'crouch':
        d.hip.y = -34; d.sh.y = -76; d.sB = pt(-13, -72); d.sF = pt(13, -72);
        d.eB = pt(-16, -60); d.wB = pt(-18, -47);
        d.eF = pt(16, -60); d.wF = pt(18, -47);
        d.kB = pt(-13, -20); d.aB = pt(-15, -8);
        d.kF = pt(13, -20); d.aF = pt(15, -8);
        d.lean = 5; break;
      case 'jump':
        d.sh.y = -99; d.hip.y = -55; d.lean = -3;
        d.eB = pt(-13, -104); d.wB = pt(-11, -120);
        d.eF = pt(13, -104); d.wF = pt(11, -120);
        d.kB = pt(-12, -36); d.aB = pt(-18, -18);
        d.kF = pt(13, -36); d.aF = pt(18, -20); break;
      case 'block':
        d.lean = -4; d.eF = pt(9, -82); d.wF = pt(3, -98);
        d.eB = pt(-9, -82); d.wB = pt(-2, -96);
        d.fistF = 'palm'; d.fistB = 'palm'; break;
      case 'lp': { const v = q([0, 1, 1, .45]);
        d.eF = pt(17 + v * 10, -84 - v * 2); d.wF = pt(19 + v * 30, -88 - v * 5);
        d.eB = pt(-17, -78); d.wB = pt(-20, -63); d.lean = v * 3; break; }
      case 'hp': { const v = q([0, .35, 1, 1, .7, .2]);
        d.sF = pt(13 - v * 2, -92); d.eF = pt(20 + v * 12, -88 - v * 3);
        d.wF = pt(19 + v * 44, -90 - v * 9);
        d.eB = pt(-20, -76); d.wB = pt(-26, -62); d.lean = v * 10; d.sh.y -= v * 2; break; }
      case 'lk': { const v = q([0, 1, 1, .4, 0]);
        d.kF = pt(10 + v * 12, -32 - v * 7); d.aF = pt(12 + v * 36, -26 - v * 14);
        d.eF = pt(17, -80); d.wF = pt(20, -66); d.lean = -v * 4; break; }
      case 'hk': { const v = q([0, .25, .8, 1, 1, .6, .15]);
        d.kF = pt(12 + v * 15, -34 - v * 11); d.aF = pt(14 + v * 52, -46 - v * 24);
        d.eB = pt(-20, -80); d.wB = pt(-25, -68);
        d.eF = pt(12, -84); d.wF = pt(6, -100);
        d.lean = -v * 8; break; }
      case 'hit':
        d.lean = -13 - s * 2; d.head = -9; d.sh.y = -94;
        d.eF = pt(19, -78); d.wF = pt(27, -70);
        d.eB = pt(-20, -78); d.wB = pt(-29, -72);
        d.kF = pt(9, -30); d.aF = pt(15, -8); d.kB = pt(-9, -30); d.aB = pt(-15, -8); break;
      case 'ko':
        d.root = 66; d.rootDrop = 30; d.shiftX = 14; d.lean = 6; d.head = 12;
        d.eF = pt(20, -84); d.wF = pt(32, -80);
        d.eB = pt(-18, -82); d.wB = pt(-30, -78);
        d.kF = pt(16, -28); d.aF = pt(28, -12); d.kB = pt(-8, -28); d.aB = pt(-20, -8); break;
      case 'wave': { const v = q([0, .25, .55, .8, 1, 1]);
        d.eF = pt(14, -88); d.wF = pt(6 + v * 26, -92);
        d.eB = pt(-14, -88); d.wB = pt(-6 - v * 26, -92);
        d.fistF = 'palm'; d.fistB = 'palm'; d.lean = v * 6;
        d.kB = pt(-9, -30); d.aB = pt(-13, -8); break; }
      case 'dragon': { const v = q([0, .2, .5, .8, 1, 1, .6]);
        d.sh.y = -100; d.lean = -v * 8;
        d.sF = pt(13, -96); d.eF = pt(16, -110 - v * 8);
        d.wF = pt(18 + v * 8, -112 - v * 26);
        d.eB = pt(-18, -80); d.wB = pt(-22, -64);
        d.kF = pt(10, -32); d.aF = pt(14, -14); d.kB = pt(-10, -30); d.aB = pt(-14, -8); break; }
      case 'tornado': { const a = (f % 8) / 8 * Math.PI * 2;
        d.lean = Math.sin(a) * 9;
        d.kF = pt(12 + Math.cos(a) * 10, -34 - Math.sin(a) * 6);
        d.aF = pt(18 + Math.cos(a) * 32, -34 + Math.sin(a) * 16);
        d.eF = pt(19, -84); d.wF = pt(24, -98);
        d.eB = pt(-19, -82); d.wB = pt(-26, -68); break; }
      case 'super': { const v = q([0, .2, .45, .7, .85, 1, 1, 1, .7, .3]);
        d.lean = -v * 5; d.sh.y = -98;
        d.eF = pt(20, -92); d.wF = pt(28 + v * 12, -104 - v * 14);
        d.eB = pt(-20, -92); d.wB = pt(-28 - v * 12, -104 - v * 14);
        d.fistF = 'palm'; d.fistB = 'palm'; break; }
      case 'win':
        d.eF = pt(15, -96); d.wF = pt(16, -124);
        d.eB = pt(-17, -78); d.wB = pt(-19, -62); d.head = -3; break;
    }
    amplify(d, name, f, side);
    return d;
  }

  /* ================= 动作张力放大器 v5 =================
     用户要「动作幅度再激烈再大一点」。不改骨架连续性，只在统一的
     关节点解算之后，对整个姿态做一次夸张化：
       · 攻击帧：前手/前脚沿朝向再伸出，后手后拉做对抗；
       · 整体前倾 lean 放大，肩髋前移，身体微扭；
       · 蓄力帧（前半）后仰压扁，爆发帧（后半）前冲拉长 —— 挤压拉伸；
       · lunge 给整个人一个瞬时前冲位移（由 drawFrame 的 translate 生效）。
     全部是同一套骨架的仿射变换，肩→肘→腕、髋→膝→踝仍然连着。 */
  const AMP = {
    lp:     { reach: 20, lean: 1.8, twist: 3,  sx: 1.10, sy: .96, lunge: 10 },
    hp:     { reach: 34, lean: 1.9, twist: 6,  sx: 1.15, sy: .93, lunge: 17 },
    lk:     { reach: 28, lean: 1.5, twist: -3, sx: 1.10, sy: .96, lunge: 12 },
    hk:     { reach: 46, lean: 2.0, twist: -7, sx: 1.18, sy: .90, lunge: 21 },
    wave:   { reach: 30, lean: 1.5, twist: 2,  sx: 1.10, sy: .95, lunge: 12 },
    dragon: { reach: 34, lean: 1.8, twist: 5,  sx: 1.13, sy: 1.08, lunge: 16 },
    tornado:{ reach: 36, lean: 1.7, twist: -8, sx: 1.14, sy: .96, lunge: 18 },
    super:  { reach: 40, lean: 1.6, twist: 4,  sx: 1.16, sy: 1.04, lunge: 20 },
    dash:   { reach: 18, lean: 1.5, twist: 2,  sx: 1.20, sy: .88, lunge: 14 },
    jump:   { reach: 12, lean: 1.2, twist: 0,  sx: 1.04, sy: 1.10, lunge: 6 },
    hit:    { reach: 14, lean: 1.6, twist: -5, sx: .94,  sy: 1.07, lunge: -12 },
    ko:     { reach: 8,  lean: 1.2, twist: 0,  sx: 1.06, sy: .88, lunge: -6 },
    block:  { reach: 6,  lean: 1.2, twist: 0,  sx: .96,  sy: 1.04, lunge: -4 },
    crouch: { reach: 4,  lean: 1.1, twist: 0,  sx: 1.02, sy: .92, lunge: 0 },
    idle:   { reach: 3,  lean: 1.15, twist: 0, sx: 1.01, sy: 1.01, lunge: 0 },
    walk:   { reach: 6,  lean: 1.2, twist: 0,  sx: 1.04, sy: 1.00, lunge: 4 },
    win:    { reach: 8,  lean: 1.1, twist: 0,  sx: 1.03, sy: 1.06, lunge: 0 }
  };
  function amplify(d, name, f, side) {
    const A = AMP[name] || AMP.idle;
    const n = FRAMES[name] || 1;
    const u = n > 1 ? (f % n) / (n - 1) : .5;          // 0 = 蓄力 / 1 = 爆发
    const burst = Math.sin(u * Math.PI);                 // 中段最强
    const wind = (u < .35 ? -.45 : u > .6 ? 1 : .25);    // 前段后仰、后段前冲

    /* ① 肢体沿朝向伸展：前手前脚再伸，后手后脚再拉 */
    const R = A.reach * (0.45 + burst * .55);
    d.wF = pt(d.wF.x + R, d.wF.y - R * .18);
    d.eF = pt(d.eF.x + R * .45, d.eF.y - R * .10);
    d.aF = pt(d.aF.x + R * 1.05, d.aF.y - R * .34);
    d.kF = pt(d.kF.x + R * .50, d.kF.y - R * .18);
    d.wB = pt(d.wB.x - R * .55, d.wB.y + R * .10);
    d.eB = pt(d.eB.x - R * .30, d.eB.y + R * .06);
    d.aB = pt(d.aB.x - R * .45, d.aB.y + R * .10);
    d.kB = pt(d.kB.x - R * .22, d.kB.y + R * .06);

    /* ② 整体前倾 / 肩髋前移 / 身体扭转 */
    d.lean = (d.lean || 0) * 1.08 + wind * 2.4;      // 上半身倾角收敛，不再像折断
    d.twist = A.twist * burst * .30;                  // 整体旋转只留一点点
    d.sh.x += 1.5 + burst * 2;
    d.hip.x += 1.2 + burst * 1.8;                    // 肩髋同步位移
    d.sh.y -= burst * 1.5;
    d.head = (d.head || 0) * 1.15 - wind * 1.5;

    /* ③ 挤压拉伸 + 瞬时前冲 */
    d.stretchX = 1 + (A.sx - 1) * (.42 + burst * .42) + (wind > 0 ? .018 : -.01);
    d.stretchY = 1 + (A.sy - 1) * (.42 + burst * .42) - (wind > 0 ? .016 : -.01);
    d.lunge = A.lunge * wind * .62;
    d.bob = (d.bob || 0) + burst * 1.5;
  }

  /* ================= 绘制 ================= */
  function limb(c, a, b, T, jointCol, jr) {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.max(6, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    c.save(); c.translate(a.x, a.y); c.rotate(ang);
    c.imageSmoothingEnabled = false;
    c.scale(len / T.width, 1);
    c.drawImage(T, 0, -T.height / 2);
    c.restore();
    O(c, a.x, a.y, jr || T.height / 2 - 1, jointCol);
  }
  function drawFrame(name, frame, P, side) {
    const o = off(CW, CH), c = o.x, T = textures(P, side), d = pose(name, frame, side);
    const rad = (d.lean || 0) * Math.PI / 180;
    /* 地面影：压扁椭圆，不再像脚踩黑球 */
    c.globalAlpha = .22; c.fillStyle = '#000';
    c.beginPath(); c.ellipse(CX, FOOT + 1, 26, 6, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;

    c.save();
    c.translate(CX + (d.shiftX || 0) + (d.lunge || 0), FOOT + (d.root ? -52 : 0));
    c.rotate(((d.root || 0) + (d.twist || 0)) * Math.PI / 180);
    c.scale(d.stretchX || 1, d.stretchY || 1);
    c.translate(0, (d.root ? 52 : 0) + (d.rootDrop || 0));
    c.imageSmoothingEnabled = false;

    /* lean 只作用于躯干以上的点，用统一旋转函数，保证头/肩/臂一致 */
    function rp(p) {
      if (!d.lean) return p;
      const x = p.x, y = p.y - d.sh.y;               // 以肩为旋转中心
      return pt(d.sh.x + x * Math.cos(rad) - y * Math.sin(rad),
                d.sh.y + x * Math.sin(rad) + y * Math.cos(rad));
    }
    const hip = pt(d.hip.x, d.hip.y + d.bob);
    const sB = rp(d.sB), sF = rp(d.sF), eB = rp(d.eB), wB = rp(d.wB),
          eF = rp(d.eF), wF = rp(d.wF);
    const kB = pt(d.kB.x, d.kB.y + d.bob), aB = pt(d.aB.x, d.aB.y + d.bob),
          kF = pt(d.kF.x, d.kF.y + d.bob), aF = pt(d.aF.x, d.aF.y + d.bob);
    const SL = P.sleeve || '#24304f', PT = P.pants || '#1c2742';
    const SL_B = side ? '#131c33' : '#1b2740', PT_B = side ? '#0f1628' : '#172038';

    /* 后腿 / 后臂 */
    limb(c, hip, kB, T.thigh, PT_B, 6); limb(c, kB, aB, T.shin, PT_B, 5);
    c.save(); c.translate(aB.x - 3, aB.y - 2); c.drawImage(T.shoe, 0, 0); c.restore();
    limb(c, sB, eB, T.upper, SL_B, 5); limb(c, eB, wB, T.fore, SL_B, 4);
    c.drawImage(T[d.fistB], wB.x - 4, wB.y - 5);

    /* 躯干：锚点肩线中心，随 lean 旋转 */
    c.save(); c.translate(d.sh.x, d.sh.y); c.rotate(rad);
    c.drawImage(T.torso, -25, -4); c.restore();
    /* 髋部补一小块裤腰，消除躯干下摆与大腿的缝 */
    O(c, hip.x, hip.y + 2, 11, PT);

    /* 头：锚点 = 脖子接口，和躯干共用 lean */
    const neck = rp(pt(0, d.sh.y + 4));
    c.save(); c.translate(neck.x, neck.y); c.rotate(rad + (d.head || 0) * Math.PI / 180);
    c.drawImage(T.head, -15, -32); c.restore();

    /* 前腿 / 前臂 */
    limb(c, hip, kF, T.thigh, PT, 6); limb(c, kF, aF, T.shin, PT, 5);
    c.save(); c.translate(aF.x - 3, aF.y - 2); c.drawImage(T.shoe, 0, 0); c.restore();
    limb(c, sF, eF, T.upper, SL, 5); limb(c, eF, wF, T.fore, SL, 4);
    c.drawImage(T[d.fistF], wF.x - 4, wF.y - 5);

    /* 双侧轮廓光（细，不糊结构） */
    c.restore();
    return o.c;
  }

  const FRAMES = {
    idle: 8, walk: 8, dash: 4, crouch: 3, jump: 5, block: 3,
    lp: 4, hp: 6, lk: 5, hk: 7, hit: 4, ko: 5,
    wave: 6, dragon: 7, tornado: 8, super: 10, win: 4
  };
  function get(poseName, frame, pal) {
    const n = FRAMES[poseName] || 1, fr = ((frame % n) + n) % n;
    const k = poseName + '|' + fr + '|' + (pal.id || 'wmx');
    if (!cache.has(k)) cache.set(k, drawFrame(poseName, fr, pal, false));
    return cache.get(k);
  }
  /* 战斗专用：侧身对打版（头像 / VS / Cut-in 仍用正面 get） */
  function getSide(poseName, frame, pal) {
    const n = FRAMES[poseName] || 1, fr = ((frame % n) + n) % n;
    const k = poseName + '|' + fr + '|' + (pal.id || 'wmx') + '|S';
    if (!cache.has(k)) cache.set(k, drawFrame(poseName, fr, pal, true));
    return cache.get(k);
  }
  const WMX = {
    id: 'wmx', name: '吴铭玄', skin: '#e8c39a', skinShadow: '#c99a72',
    hair: '#191922', hairHi: '#363646', body: '#b9bcc0', sleeve: '#24304f',
    pants: '#1c2742', trim: '#c23a44', rim: 'rgba(150,190,255,.55)', rimWarm: 'rgba(255,190,120,.35)'
  };
  function rivalPal(r, i) {
    const cols = ['#4a8f7a', '#e9e0cc', '#f0b73a', '#8a5b3b', '#c9a227', '#7a2a4a'];
    return {
      id: 'r' + i, skin: r.skin || '#e8c39a', skinShadow: '#b98a68',
      hair: r.hair || '#191922', hairHi: '#3a3a48', body: r.color || cols[i % 6],
      sleeve: '#2a2a48', pants: '#1a1a30', trim: '#8a8a9f',
      rim: 'rgba(150,190,255,.45)', rimWarm: 'rgba(255,150,120,.32)', noBadge: true
    };
  }

  PC.KOFSprite = {
    get, getSide, W: CW, H: CH, CX, FOOT, FRAMES, WMX, rivalPal,
    poses: Object.keys(FRAMES),
    /* 给调试用：返回某 pose 的骨架关节点，方便验证连续性 */
    _pose: pose
  };
})();
