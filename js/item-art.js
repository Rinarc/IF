/* ==================================================================
   item-art.js —— v3.18.21 · 给每件商品画一张自己的像素小图
   · 16×16 逻辑格 ×2 = 32×32 canvas，纯 fillRect 逐格画，不依赖字体/emoji
   · 商品 id 决定哈希：配色、形体变体、标签条纹、高光与细节点缀都不同，
     所以 90 多件商品件件长得不一样，但同一件永远长得一样。
   · 形体按 tag 分模板：食物 / 书刊 / 卡券 / 游戏 / 衣服 / 装备 /
     运动 / 服务票据 / 大额大件；再叠一层 id 专属的细节。
   API：
     PC.ItemArt.paint(canvas, id)    画到指定 canvas
     PC.ItemArt.paintAll(root)       批量画 root 下所有 [data-art]
     PC.ItemArt.dataURL(id)          给想要的界面直接取图
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const G = 16, S = 2;                 // 逻辑 16×16，每格 2px
  const PAL = [
    ['#e2564d', '#ffd9d4', '#a8413f'], ['#4b8fd0', '#d9ecff', '#2b5f96'],
    ['#4caf7d', '#d9f5e4', '#2b7551'], ['#d99b1f', '#fff0c4', '#996615'],
    ['#8f6bc0', '#eadcff', '#5f3f8c'], ['#4fb8a8', '#d9f7ee', '#2c7d72'],
    ['#e08a55', '#ffe3c9', '#a85d30'], ['#c05b86', '#ffdde9', '#8a3a5c'],
    ['#7d8fb5', '#e3e9f7', '#4b5a7e'], ['#8ab84a', '#eaf7ce', '#557e29']
  ];
  const INK = '#26265a', EDGE = '#1b1c3a', PAPER = '#f4f1e4', SHINE = 'rgba(255,255,255,.62)';

  function hash(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  const bit = (h, n) => (h >> n) & 1;

  function shape(tag, h) {
    if (tag === 'food') return ['cup', 'bottle', 'bowl', 'wrap'][h % 4];
    if (tag === 'read') return ['book', 'book', 'scroll'][h % 3];
    if (tag === 'card') return 'card';
    if (tag === 'game') return ['disc', 'cart', 'pad'][h % 3];
    if (tag === 'clothes') return ['tee', 'pants', 'shoe', 'coat'][h % 4];
    if (tag === 'gear') return ['phone', 'buds', 'umbrella', 'trinket'][h % 4];
    if (tag === 'sport') return ['dumbbell', 'band', 'ball'][h % 3];
    if (tag === 'service') return 'ticket';
    if (tag === 'luxury') return ['box', 'phone', 'tower'][h % 3];
    return 'crate';
  }

  function draw(ctx, id) {
    const it = (PC.ITEMS && PC.ITEMS[id]) || {};
    const h = hash(String(id || '?'));
    const pal = PAL[h % PAL.length], hi = PAL[(h >>> 4) % PAL.length];
    const C = pal[0], L = pal[1], D = pal[2], A = hi[0];
    const px = (x, y, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x * S, y * S, w * S, hh * S); };
    const line = (x1, y1, x2, y2, c) => { px(x1, y1, x2 - x1 + 1, y2 - y1 + 1, c); };
    const frame = (x, y, w, hh, c) => {
      px(x, y, w, 1, c); px(x, y + hh - 1, w, 1, c);
      px(x, y, 1, hh, c); px(x + w - 1, y, 1, hh, c);
    };
    ctx.clearRect(0, 0, G * S, G * S);
    /* 台面：每件商品都有一小片投影与底座，像货架上的实拍小图 */
    px(2, 13, 12, 1, 'rgba(38,38,90,.16)');
    px(3, 14, 10, 1, 'rgba(38,38,90,.09)');
    const s = shape(it.tag, h);

    if (s === 'cup' || s === 'bottle') {
      const tall = s === 'bottle', top = tall ? 2 : 4, bx = tall ? 6 : 4, bw = tall ? 5 : 8;
      if (tall) { px(7, 1, 3, 1, D); px(7, 2, 3, 2, C); }
      px(bx, top, bw, 9 - (tall ? 0 : 0), L);
      frame(bx, top, bw, 9, EDGE);
      px(bx + 1, top + 3, bw - 2, 5, C);                    // 液面/杯身主色
      px(bx + 1, top + 3, 1, 4, SHINE);                     // 高光
      px(bx, top + 2, bw, 1, A);                            // 标签条
      px(bx + 1, top + 5, Math.max(2, bw - 3), 1, PAPER);
      if (!tall) { px(bx + bw, top + 1, 1, 6, D); px(bx + bw + 1, top + 1, 1, 1, D); }
      if (bit(h, 7)) px(bx + 2, top + 1, 1, 2, PAPER);       // 吸管 / 水汽
    } else if (s === 'bowl' || s === 'wrap') {
      px(3, 7, 10, 5, C); frame(3, 7, 10, 5, EDGE);
      px(4, 6, 8, 1, L); px(4, 8, 8, 1, A);
      px(4, 10, 8 - (bit(h, 5) ? 3 : 0), 1, PAPER);
      if (s === 'bowl') { px(5, 5, 2, 1, L); px(9, 4, 2, 1, L); }
      else { px(3, 7, 1, 5, D); px(12, 7, 1, 5, D); px(6, 7, 4, 1, D); }
    } else if (s === 'book' || s === 'scroll') {
      px(3, 3, 10, 10, C); frame(3, 3, 10, 10, EDGE);
      px(4, 4, 8, 8, L); px(3, 3, 1, 10, D);
      px(5, 5, 6, 1, A); px(5, 7, 5, 1, 'rgba(38,38,90,.35)');
      px(5, 9, 4, 1, 'rgba(38,38,90,.22)');
      if (s === 'scroll') { px(2, 3, 1, 10, PAPER); px(13, 3, 1, 10, PAPER); }
      if (bit(h, 9)) px(9, 4, 3, 3, A);
    } else if (s === 'card') {
      px(2, 4, 12, 8, C); frame(2, 4, 12, 8, EDGE);
      px(3, 5, 10, 2, A); px(3, 9, 6, 1, L); px(3, 10, 4, 1, 'rgba(255,255,255,.55)');
      px(10, 8, 3, 3, D); px(11, 9, 1, 1, L);              // 芯片
      if (bit(h, 12)) px(2, 12, 12, 1, D);
    } else if (s === 'disc') {
      ctx.fillStyle = L; ctx.beginPath(); ctx.arc(8 * S, 8 * S, 5 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C; ctx.beginPath(); ctx.arc(8 * S, 8 * S, 4 * S, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(8 * S, 8 * S, 1.4 * S, 0, Math.PI * 2); ctx.fill();
      px(6, 3, 4, 1, SHINE); px(4, 9, 2, 1, A);
    } else if (s === 'cart') {
      px(3, 3, 10, 10, C); frame(3, 3, 10, 10, EDGE);
      px(4, 4, 8, 4, A); px(5, 9, 6, 2, D); px(4, 12, 8, 1, L);
      px(5, 5, 4, 1, L);
    } else if (s === 'pad') {
      px(2, 6, 12, 5, C); frame(2, 6, 12, 5, EDGE);
      px(3, 5, 3, 2, C); px(10, 5, 3, 2, C);
      px(4, 8, 2, 1, L); px(5, 7, 1, 3, L); px(10, 8, 2, 2, A);
    } else if (s === 'tee' || s === 'coat') {
      px(5, 3, 6, 2, C); px(3, 5, 10, 2, C); px(4, 7, 8, 6, C);
      frame(4, 7, 8, 6, EDGE); px(3, 5, 1, 3, D); px(12, 5, 1, 3, D);
      px(6, 3, 4, 2, EDGE); px(6, 7, 4, 1, L);
      if (s === 'coat') { px(7, 5, 2, 8, D); px(6, 9, 1, 1, A); px(9, 9, 1, 1, A); }
      else px(6 + (bit(h, 11) ? 1 : 0), 9, 3, 2, A);
    } else if (s === 'pants' || s === 'shoe') {
      if (s === 'pants') {
        px(4, 3, 8, 9, C); frame(4, 3, 8, 9, EDGE); px(7, 6, 2, 6, EDGE);
        px(4, 3, 8, 1, D); px(5, 5, 2, 1, A);
      } else {
        px(2, 8, 12, 4, C); frame(2, 8, 12, 4, EDGE); px(2, 11, 12, 1, D);
        px(5, 6, 6, 3, L); px(5, 7, 3, 1, A); px(4, 9, 6, 1, PAPER);
      }
    } else if (s === 'phone' || s === 'tower') {
      const bx = s === 'tower' ? 5 : 5, bw = s === 'tower' ? 6 : 6;
      px(bx, 2, bw, 12, C); frame(bx, 2, bw, 12, EDGE);
      px(bx + 1, 4, bw - 2, 8, INK);
      px(bx + 1, 4, bw - 2, 2, A);
      px(bx + 2, 13, 2, 1, PAPER);
      if (s === 'tower') { px(bx + 1, 7, 1, 4, SHINE); px(bx + 4, 3, 1, 10, D); }
    } else if (s === 'buds' || s === 'trinket' || s === 'umbrella') {
      if (s === 'umbrella') {
        px(2, 6, 12, 2, C); px(3, 5, 10, 1, C); px(5, 4, 6, 1, L);
        px(7, 8, 2, 5, EDGE); px(9, 12, 2, 1, EDGE); px(4, 7, 2, 1, A);
      } else if (s === 'buds') {
        px(3, 4, 3, 3, C); px(10, 4, 3, 3, C);
        px(4, 7, 1, 4, L); px(11, 7, 1, 4, L);
        px(5, 10, 6, 3, A); frame(5, 10, 6, 3, EDGE);
      } else {
        px(5, 3, 6, 6, C); frame(5, 3, 6, 6, EDGE);
        px(7, 9, 2, 4, D); px(6, 5, 4, 2, A);
      }
    } else if (s === 'dumbbell' || s === 'band' || s === 'ball') {
      if (s === 'ball') {
        ctx.fillStyle = C; ctx.beginPath(); ctx.arc(8 * S, 8 * S, 5 * S, 0, Math.PI * 2); ctx.fill();
        px(6, 4, 4, 1, L); px(5, 8, 6, 1, A); px(6, 11, 4, 1, D);
      } else if (s === 'band') {
        px(3, 6, 10, 4, C); frame(3, 6, 10, 4, EDGE); px(5, 7, 6, 2, A); px(4, 6, 1, 4, D);
      } else {
        px(6, 7, 4, 2, L); px(3, 5, 2, 6, C); px(11, 5, 2, 6, C);
        px(3, 5, 2, 1, L); px(11, 5, 2, 1, L); px(2, 6, 1, 4, D); px(13, 6, 1, 4, D);
      }
    } else if (s === 'ticket') {
      px(2, 5, 12, 6, PAPER); frame(2, 5, 12, 6, EDGE);
      px(3, 6, 10, 1, A); px(3, 8, 7, 1, C); px(3, 9, 5, 1, 'rgba(38,38,90,.3)');
      px(11, 8, 2, 2, D);
    } else if (s === 'box' || s === 'crate') {
      px(3, 5, 10, 8, C); frame(3, 5, 10, 8, EDGE);
      px(3, 5, 10, 2, L); px(7, 5, 2, 8, A);
      px(5, 9, 2, 2, PAPER); px(9, 9, 2, 1, PAPER);
    }
    /* 每件专属的细节点缀：位置/数量/颜色都由 id 决定 */
    const dx = 4 + (h % 8), dy = 3 + ((h >> 3) % 8);
    if (bit(h, 15)) px(dx, dy, 1, 1, PAPER);
    if (bit(h, 16)) px(13 - (h % 4), 12, 2, 1, A);
    /* 左上与右下的小切角，统一成「货架标签」的观感 */
    px(0, 0, 2, 1, 'rgba(255,255,255,.5)'); px(14, 15, 2, 1, 'rgba(38,38,90,.18)');
  }

  function paint(cv, id) {
    if (!cv) return false;
    if (cv.width !== G * S) cv.width = G * S;
    if (cv.height !== G * S) cv.height = G * S;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    draw(ctx, id);
    return true;
  }
  function paintAll(root) {
    const host = root || document;
    const list = host.querySelectorAll ? host.querySelectorAll('canvas[data-art]') : [];
    for (let i = 0; i < list.length; i++) paint(list[i], list[i].dataset.art);
    return list.length;
  }
  function dataURL(id) {
    const cv = document.createElement('canvas'); cv.width = G * S; cv.height = G * S;
    paint(cv, id); return cv.toDataURL();
  }
  PC.ItemArt = { paint, paintAll, dataURL, hash, shape, COLS: G, SCALE: S };
})();
