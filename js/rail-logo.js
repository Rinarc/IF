/* rail-logo.js —— 渊迂轨道交通 · 像素版统一标识
 *
 * v3.15.5：用户把 logo 重画成像素版并要求「照着做」。
 * 这里不再用矢量多边形，而是把用户那张 711×692 像素图按 19px 网格
 * 逐格取样，还原成 37×38 的字符矩阵（1 字符 = 1 像素格），
 * 再用 1px 离屏 canvas + nearest-neighbor 缩放绘制 —— 阶梯锯齿、配色、
 * M 的倒 V 与下方梯形缺口、菱形环四个尖，全部与原图逐格一致。
 *
 * 调色板取自原图主色：
 *   D (0,0,194)      深蓝：菱形环 + M 下半两侧 / 斜边
 *   F (0,0,236)      亮蓝：M 上半主体
 *   B (72,165,234)   浅蓝：方块底
 *   b (94,169,234)   更浅蓝：方块内高光边 / 倒 V 边 / 下方缺口
 *   . 透明（原图深棕底与黑框不画进游戏，标识可叠在任何底色上）
 *
 *   PC.RailLogo.draw(ctx, cx, cy, size, opt)
 *     size        外接边长（正方形）
 *     opt.plain   紧凑模式：只取中心 23×23 的「方块 + M」子图（无菱形尖）
 *     opt.caption 下方附一行机构名
 *   size < 20 时自动切紧凑模式，避免极小标识糊成点阵。
 *   PC.RailLogo.canvas(size, opt) 返回可直接 drawImage 的离屏 canvas。
 */
(function () {
  const PC = window.PC = window.PC || {};

  /* 37 行 × 38 列，按用户像素版逐格取样 */
  const MATRIX = [
    '......................................',
    '.................DDD..................',
    '................DD.DD.................',
    '...............DD...DD................',
    '..............DD.....DD...............',
    '.............DD.......DD..............',
    '.......BBBBBBBBBBBBBBBBBBBBBBB........',
    '.......BBBBBBBBBBBBBBBBBBBBBBB........',
    '.......BbFFFFFFbBBBBBbFFFFFFbB........',
    '.......BBFFFFFFbBBBBBbFFFFFFBB........',
    '.......BBFFFFFFFbBBBbFFFFFFFBB........',
    '.......BBDFFFFFFBBBBbFFFFFFDBB........',
    '......DBBDDFFFFFFbBbFFFFFFFDBBD.......',
    '.....DDBBDDFFFFFFFBbFFFFFFDDBBDD......',
    '....DD.BBDDDFFFFFFbFFFFFFDDDBB.DD.....',
    '...DD..BBDDDFFFFFFFFFFFFFDDDBB..DD....',
    '..DD...BBDDDDFFFFFFFFFFFDDDDBB...DD...',
    '.DD....BBDDDDFFFFFFFFFFFDDDDBB....DD..',
    '..DD...BBDDDDDFFFFFFFFFDDDDDBB...DD...',
    '...DD..BBDDDDDFBFFFFFFFDDDDDBB..DD....',
    '....DD.BBDDDDDDbFFFFFbDDDDDDBB.DD.....',
    '.....DDBBDDDDDDbbFFFFbDDDDDDBBDD......',
    '......DBBDDDDDDbbFFFbbDDDDDDBBD.......',
    '.......BBDDDDDDbbbbbbbDDDDDDBB........',
    '.......BBDDDDDDbbbbbbbDDDDDDBB........',
    '.......BBDDDDDDbbbbbbbDDDDDDBB........',
    '.......BBDDDDDDbbbbbbbDDDDDDBB........',
    '.......BBBBBBBBbbbbbbbBBBBBBBB........',
    '.......BBBBBBBBbbbbbbbBBBBBBBB........',
    '.............DD.......DD..............',
    '..............DD.....DD...............',
    '...............DD...DD................',
    '................DD.DD.................',
    '.................DDD..................',
    '..................D...................',
    '......................................',
    '......................................'
  ];
  const COLORS = { D: '#0000c2', F: '#0000ec', B: '#48a5ea', b: '#5ea9ea' };
  const cache = {};

  function sprite(compact) {
    const k = compact ? 'compact' : 'full';
    if (cache[k]) return cache[k];
    /* 紧凑模式 = 原图第 6~28 行、第 7~29 列，正好 23×23 的「方块 + M」 */
    const rows = compact ? MATRIX.slice(6, 29).map(r => r.slice(7, 30)) : MATRIX;
    const c = document.createElement('canvas');
    c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let i = 0; i < line.length; i++) {
        const col = COLORS[line[i]];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(i, r, 1, 1);
      }
    }
    return cache[k] = c;
  }

  function draw(ctx, cx, cy, size, opt) {
    if (!ctx || !size || size <= 0) return;
    opt = opt || {};
    const compact = !!opt.plain || size < 20;
    const sp = sprite(compact);
    const w = Math.max(1, Math.round(size));
    const h = Math.max(1, Math.round(size * sp.height / sp.width));
    const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    (ctx.drawImage || function () {}).call(ctx, sp, 0, 0, sp.width, sp.height, x, y, w, h);
    ctx.restore();
    if (opt.caption) {
      ctx.save();
      ctx.font = '600 ' + Math.max(7, Math.round(size * .1)) + 'px "WenQuanYi Micro Hei",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = opt.captionColor || '#0b49ab';
      ctx.fillText(opt.caption, cx, y + h + Math.max(2, size * .04));
      ctx.restore();
    }
  }

  function canvas(size, opt) {
    const c = document.createElement('canvas');
    const sp = sprite(!!(opt && opt.plain) || size < 20);
    c.width = Math.ceil(size * 1.35);
    c.height = Math.ceil(size * 1.35 * sp.height / sp.width + (opt && opt.caption ? size * .25 : 0));
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(g, c.width / 2, (c.height - (opt && opt.caption ? size * .2 : 0)) / 2, size, opt);
    return c;
  }

  PC.RailLogo = { draw: draw, canvas: canvas, MATRIX: MATRIX, COLORS: COLORS,
    PAL: { D: [0, 0, 194], F: [0, 0, 236], B: [72, 165, 234], b: [94, 169, 234] } };
})();
