/* ==================================================================
   hardware-sport.js —— v3.18.12 · 硬件运动（全面升级 / 扩大 / 精绘）
   原来 30×18 的通用 interior 换成 48×28 的专属大馆，六个分区：
     前台更衣 / 自由重量 / 有氧 / 瑜伽拉伸 / 游泳 / 功能训练
   20 台器材每台都能练，接 PC.Body 的身体机制；跑步机履带、泳池水波、
   风扇、心率屏、战绳、金属高光都会动。prop 前缀 hw* 由 PC.World.prop 路由。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;

  const INK = '#141c26', CREAM = '#f4f1e4', GOLD = '#ffd25a', GOLD2 = '#ffe6a8';
  const GREEN = '#4caf7d', GREEN_L = '#9be0b4', GREEN_D = '#1f4a37';
  const BLUE = '#4fb8e8', BLUE_D = '#164a6b', CYAN = '#7fe0c8';
  const STEEL = '#9aa6bd', STEEL_D = '#4b5568', RED = '#e2564d', WOOD = '#8a6a3e';

  function R(c, x, y, w, h, k) { D.rect(c, x, y, w, h, k); }
  function F(c, x, y, w, h, k, t) { D.frame(c, x, y, w, h, k, t || 1); }
  function X(c, s, x, y, z, k, a, b) { D.text(c, s, x, y, z, k, a, b); }
  function L(c, x1, y1, x2, y2, k, w) { D.line(c, x1, y1, x2, y2, k, w || 1); }
  function O(c, x, y, r, k) { D.circle(c, x, y, r, k); }
  function poly(c, pts, k) {
    c.fillStyle = k; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath(); c.fill();
  }
  function glow(c, x, y, r, k) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, k); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  function grad(c, x, y, w, h, a, b, vert) {
    const g = c.createLinearGradient(x, y, vert === false ? x + w : x, vert === false ? y : y + h);
    g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function tm(t) { const v = t && (typeof t.now === 'number' ? t.now : t.time); return isFinite(v) ? v : 0; }
  /* 金属渐变高光：器材的立体感 */
  function metal(c, x, y, w, h, a, b) { grad(c, x, y, w, h, a || STEEL, b || STEEL_D); }
  /* 地胶 / 分区底板 */
  function zone(c, p, col) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, col);
    F(c, x, y, w, h, 'rgba(10,20,28,.30)', 1);
    for (let i = 1; i < p.w; i++) L(c, x + i * T, y, x + i * T, y + h, 'rgba(255,255,255,.035)');
    for (let j = 1; j < p.h; j++) L(c, x, y + j * T, x + w, y + j * T, 'rgba(0,0,0,.06)');
  }

  /* ================================================================
     一、训练器材表（20 台，四类：上肢 / 下肢 / 核心 / 全身）
     ================================================================ */
  const EQ = [
    /* 自由重量 · 上肢 */
    { id: 'dumbbell', name: '哑铃架', cat: 'upper', zone: '自由重量', muscle: 5, lower: 0, fat: 1.0, sta: 7, fit: 3,
      desc: '从 2kg 一路排到 30kg，金属哑铃片会反光', done: '各重量试举一组，手臂有点发胀' },
    { id: 'bench', name: '卧推凳', cat: 'upper', zone: '自由重量', muscle: 6, lower: 0, fat: 1.1, sta: 8, fit: 3,
      desc: '可调角度的皮面卧推凳，配一根奥林匹克杆', done: '推了一组空杆，胸和肩都醒了' },
    { id: 'barbell', name: '杠铃推举台', cat: 'upper', zone: '自由重量', muscle: 6, lower: 1, fat: 1.0, sta: 8, fit: 3,
      desc: '立架上一排彩片：红 / 蓝 / 黄 / 绿', done: '站姿推举一组，肩膀热了' },
    { id: 'pullup', name: '引体向上架', cat: 'upper', zone: '自由重量', muscle: 6, lower: 0, fat: 1.0, sta: 8, fit: 3,
      desc: '带配重辅助的单杠，地面垫了厚胶', done: '拉了几个，背阔肌有感觉' },
    { id: 'kettle', name: '壶铃区', cat: 'upper', zone: '自由重量', muscle: 4, lower: 2, fat: 1.3, sta: 7, fit: 3,
      desc: '铸铁壶铃按重量从矮到高排好', done: '摆荡十几下，腰和手一起酸' },
    /* 有氧 · 下肢 */
    { id: 'treadmill', name: '跑步机', cat: 'lower', zone: '有氧', muscle: 2, lower: 7, fat: 2.2, sta: 10, fit: 4,
      desc: '履带在滚，屏幕显示配速与心率', done: '慢跑了两公里，腿有点软' },
    { id: 'elliptical', name: '椭圆机', cat: 'lower', zone: '有氧', muscle: 2, lower: 6, fat: 2.0, sta: 9, fit: 4,
      desc: '双扶手联动，膝盖负担小', done: '椭圆机踏了二十分钟' },
    { id: 'bike', name: '动感单车', cat: 'lower', zone: '有氧', muscle: 2, lower: 6, fat: 2.0, sta: 9, fit: 4,
      desc: '飞轮带阻力旋钮，车座可调', done: '跟了一节骑行节奏，大腿发热' },
    { id: 'squat', name: '深蹲架', cat: 'lower', zone: '有氧', muscle: 4, lower: 8, fat: 1.6, sta: 11, fit: 4,
      desc: '安全销、挂钩、杠铃杆一应俱全', done: '深蹲一组，下楼时腿在抖' },
    { id: 'jumpbox', name: '跳箱', cat: 'lower', zone: '功能训练', muscle: 2, lower: 8, fat: 1.8, sta: 10, fit: 4,
      desc: '三级软式跳箱，从低到高叠着', done: '跳了十几轮，爆发力练到了' },
    { id: 'stair', name: '爬楼机', cat: 'lower', zone: '有氧', muscle: 2, lower: 6, fat: 2.0, sta: 9, fit: 4,
      desc: '台阶一圈圈往下转，永远爬不完', done: '爬了五十层，喘得说不出话' },
    /* 瑜伽 / 核心 */
    { id: 'yoga', name: '瑜伽垫', cat: 'core', zone: '瑜伽拉伸', muscle: 2, lower: 1, fat: 1.2, sta: 5, fit: 3,
      desc: '三张垫子并排，墙边有把杆与瑜伽砖', done: '跟着做完一套拜日式，人松了' },
    { id: 'ball', name: '瑜伽球', cat: 'core', zone: '瑜伽拉伸', muscle: 3, lower: 1, fat: 1.2, sta: 6, fit: 3,
      desc: '大球、半球、弹力带挂了一整架', done: '核心卷腹一组，肚子发紧' },
    { id: 'balance', name: '平衡垫', cat: 'core', zone: '瑜伽拉伸', muscle: 2, lower: 3, fat: 1.0, sta: 5, fit: 3,
      desc: '软垫加平衡盘，站上去就晃', done: '单脚站了半天，脚踝在较劲' },
    { id: 'rope', name: '战绳', cat: 'core', zone: '功能训练', muscle: 4, lower: 3, fat: 1.8, sta: 10, fit: 4,
      desc: '两条粗麻绳锚在墙根，甩起来整片地都在动', done: '甩了四组波浪，心率直接拉满' },
    { id: 'stretch', name: '拉伸架', cat: 'core', zone: '瑜伽拉伸', muscle: 1, lower: 2, fat: .8, sta: 4, fit: 2,
      desc: '带扶手的拉伸台，旁边贴着动作图', done: '把腿筋拉开，走路轻了些' },
    /* 游泳 / 全身 */
    { id: 'pool', name: '恒温泳池', cat: 'swim', zone: '游泳', muscle: 4, lower: 4, fat: 2.4, sta: 12, fit: 5,
      desc: '四条泳道、水线、出发台，水面一直在晃', done: '游了四个来回，全身都用到的那种累' },
    { id: 'diving', name: '出发跳台', cat: 'swim', zone: '游泳', muscle: 3, lower: 4, fat: 1.8, sta: 9, fit: 4,
      desc: '高低两级出发台，配救生圈与救生杆', done: '练了几次出发蹬台，弹蹬更有劲' },
    /* 其它 */
    { id: 'punch', name: '拳击沙袋', cat: 'upper', zone: '功能训练', muscle: 5, lower: 1, fat: 1.6, sta: 9, fit: 4,
      desc: '悬挂式重沙袋，链条会晃', done: '打了三组组合拳，肩背都热了' },
    { id: 'rowing', name: '划船机', cat: 'upper', zone: '有氧', muscle: 5, lower: 3, fat: 1.8, sta: 9, fit: 4,
      desc: '风阻划船机，滑轨与拉力屏都在', done: '划了一千五百米，背和腿一起酸' }
  ];
  const CAT = { upper: '上肢 / 力量', lower: '下肢 / 有氧', core: '核心 / 柔韧', swim: '全身 / 游泳' };
  const byId = id => EQ.find(e => e.id === id);

  /* ================================================================
     二、逐台器材精绘（每台都有自己的建模，会动的用 t.time）
     ================================================================ */
  function screen(c, x, y, w, h, lines, on) {
    R(c, x, y, w, h, '#0b1622'); F(c, x, y, w, h, STEEL_D, 1);
    if (on) glow(c, x + w / 2, y + h / 2, w * .8, 'rgba(79,184,232,.16)');
    lines.forEach((l, i) => X(c, l, x + 3, y + 3 + i * 8, 6, i === 0 ? CYAN : '#8fb8d0'));
  }
  function dumbbellRack(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    R(c, x, y + 4, w, h - 4, '#243444'); F(c, x, y + 4, w, h - 4, STEEL_D, 1);
    [0, 1, 2].forEach((row, i) => {
      const ry = y + 10 + i * (h - 18) / 3;
      R(c, x + 3, ry + 12, w - 6, 3, STEEL_D);
      R(c, x + 3, ry + 12, w - 6, 1, STEEL);
      for (let k = 0; k < 4; k++) {
        const dx = x + 10 + k * (w - 20) / 3, r = 3 + i * .7;
        R(c, dx - 8, ry + 8, 3, 5, '#3c4a5e');
        O(c, dx, ry + 10, r, k % 2 ? '#d99b1f' : '#4caf7d');
        O(c, dx, ry + 10, r * .6, '#1b2430');
        R(c, dx + 5, ry + 8, 3, 5, '#3c4a5e');
        /* 金属高光缓慢扫过 */
        if (Math.floor(q * .7 + k) % 5 === 0) R(c, dx - 1, ry + 8, 1, 2, 'rgba(255,255,255,.55)');
      }
    });
    X(c, 'DUMBBELL  2–30kg', x + w / 2, y + h - 9, 6, GOLD2, 'center', true);
  }
  function benchPress(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 4, y + 14, w - 8, 12, '#3a4a5c'); R(c, x + 4, y + 14, w - 8, 3, '#5e7084');
    grad(c, x + 8, y + 16, w - 16, 8, '#26313f', '#141c26');
    R(c, x + 8, y + 16, w - 16, 1, 'rgba(255,255,255,.18)');
    /* 立架 + 杠铃杆 */
    R(c, x + 6, y + 2, 3, h - 8, STEEL_D); R(c, x + w - 9, y + 2, 3, h - 8, STEEL_D);
    R(c, x + 2, y + 8, w - 4, 3, STEEL); R(c, x + 2, y + 8, w - 4, 1, '#d8e2f0');
    [[8, '#e2564d'], [w - 14, '#e2564d'], [13, '#4fb8e8'], [w - 19, '#4fb8e8']].forEach(q => {
      O(c, x + q[0], y + 9.5, 5, q[1]); O(c, x + q[0], y + 9.5, 2, '#1b2430');
    });
    X(c, 'BENCH PRESS', x + w / 2, y + h - 8, 6, CYAN, 'center', true);
  }
  function barbellRig(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 4, y + 3, 3, h - 6, STEEL_D); R(c, x + w - 7, y + 3, 3, h - 6, STEEL_D);
    R(c, x + 2, y + 6, w - 4, 3, STEEL);
    ['#e2564d', '#4fb8e8', '#ffd25a', '#4caf7d'].forEach((k, i) => {
      const dx = x + 10 + i * 9;
      O(c, dx, y + h - 12, 6, k); O(c, dx, y + h - 12, 4, '#26313f');
      O(c, dx, y + h - 12, 1.5, STEEL);
    });
    X(c, 'OLYMPIC PLATES', x + w / 2, y + 4, 6, GOLD2, 'center', true);
  }
  function pullupBar(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 3, y + 4, 3, h - 6, STEEL_D); R(c, x + w - 6, y + 4, 3, h - 6, STEEL_D);
    R(c, x + 3, y + 6, w - 6, 3, STEEL); R(c, x + 3, y + 6, w - 6, 1, '#dbe6f2');
    for (let i = 0; i < 3; i++) R(c, x + 10 + i * 12, y + 9, 2, 9, '#3b4a5e');
    R(c, x + 6, y + h - 8, w - 12, 5, '#2a3b33');
    X(c, 'PULL-UP', x + w / 2, y + h - 20, 6, CYAN, 'center', true);
  }
  function kettlebells(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 2, y + h - 10, w - 4, 5, '#2c3a48');
    [0, 1, 2, 3].forEach((i) => {
      const dx = x + 10 + i * (w - 20) / 3, r = 5 + i * .8, cy = y + h - 16 - r;
      poly(c, [[dx - 3, cy], [dx + 3, cy], [dx + 3, cy - 4], [dx - 3, cy - 4]], '#3b4a5e');
      O(c, dx, cy + r, r, i % 2 ? '#d99b1f' : '#4caf7d');
      O(c, dx, cy + r, r * .55, '#1b2430');
      X(c, (4 + i * 4) + 'kg', dx, cy + r + 2, 5, '#fff', 'center', true);
    });
    X(c, 'KETTLEBELL', x + w / 2, y + 4, 6, GOLD2, 'center', true);
  }
  function treadmill(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    R(c, x + 4, y + h - 16, w - 8, 12, '#26313f'); F(c, x + 4, y + h - 16, w - 8, 12, STEEL_D, 1);
    /* 履带滚动条纹 */
    R(c, x + 7, y + h - 14, w - 14, 8, '#111820');
    for (let i = 0; i < 9; i++) {
      const sx = x + 7 + ((i * 8 + q * 26) % (w - 14));
      R(c, sx, y + h - 14, 2, 8, 'rgba(155,224,180,.22)');
    }
    R(c, x + 7, y + h - 14, w - 14, 1, 'rgba(255,255,255,.2)');
    /* 立柱 / 扶手 / 屏幕 */
    R(c, x + 5, y + 6, 3, h - 20, STEEL_D); R(c, x + w - 8, y + 6, 3, h - 20, STEEL_D);
    R(c, x + 5, y + 9, w - 10, 2, STEEL);
    screen(c, x + w / 2 - 15, y + 2, 30, 13, ['PACE 6:20  HR ' + (118 + Math.floor(q) % 22), 'DIST 2.4 km'], true);
    X(c, 'TREADMILL', x + w / 2, y + h - 4, 5.5, CYAN, 'center', true);
  }
  function cardio(c, p, t, kind) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    const base = y + h - 10;
    R(c, x + 4, base, w - 8, 5, STEEL_D);
    if (kind === 'bike') {
      O(c, x + w * .38, y + h - 22, 9, '#2a3644'); O(c, x + w * .38, y + h - 22, 6, '#121a24');
      O(c, x + w * .38, y + h - 22, 2, STEEL);
      /* 飞轮转动 */
      const a = q * 3;
      L(c, x + w * .38, y + h - 22, x + w * .38 + Math.cos(a) * 6, y + h - 22 + Math.sin(a) * 6, CYAN, 1);
      R(c, x + w * .58, y + 10, 8, 4, '#26313f');
      R(c, x + w * .32, y + 8, 3, h - 24, STEEL_D);
      screen(c, x + w * .55, y + 2, 24, 10, ['RPM 88'], true);
    } else if (kind === 'elliptical') {
      R(c, x + w / 2 - 1, y + 8, 2, h - 20, STEEL_D);
      const sw = Math.sin(q * 2.4) * 6;
      L(c, x + w / 2, y + 14, x + 8, y + h - 18, STEEL, 2);
      L(c, x + w / 2, y + 14, x + w - 8, y + h - 18, STEEL, 2);
      R(c, x + 6 + sw, y + h - 18, 8, 3, '#3b4a5e');
      R(c, x + w - 14 - sw, y + h - 18, 8, 3, '#3b4a5e');
      screen(c, x + w / 2 - 12, y + 2, 24, 10, ['STRIDE 12'], true);
    } else if (kind === 'stair') {
      for (let i = 0; i < 4; i++) {
        const sy = y + 12 + i * 7 + (q * 8 % 7);
        R(c, x + 7, sy, w - 14, 5, i % 2 ? '#3b4a5e' : '#2a3644');
        R(c, x + 7, sy, w - 14, 1, STEEL);
      }
      R(c, x + w - 8, y + 4, 3, h - 10, STEEL_D);
      screen(c, x + 4, y + 2, 26, 10, ['FLOOR ' + (12 + Math.floor(q) % 40)], true);
    } else if (kind === 'rowing') {
      R(c, x + 4, y + h - 18, w - 8, 3, STEEL);
      O(c, x + 8, y + h - 20, 6, '#2a3644'); O(c, x + 8, y + h - 20, 3, STEEL_D);
      R(c, x + w * .55, y + h - 20, 10, 4, '#3b4a5e');
      const pull = Math.sin(q * 2.6) * 5;
      L(c, x + 12, y + h - 20, x + w * .55 + pull, y + h - 20, CYAN, 1);
      screen(c, x + w * .58, y + 4, 24, 11, ['1500 m', '2:05 /500m'], true);
    }
    X(c, ({ bike: 'SPIN BIKE', elliptical: 'ELLIPTICAL', stair: 'STAIR CLIMBER', rowing: 'ROWING' })[kind],
      x + w / 2, y + h - 5, 5.5, CYAN, 'center', true);
  }
  function squatRack(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 5, y + 3, 4, h - 6, STEEL_D); R(c, x + w - 9, y + 3, 4, h - 6, STEEL_D);
    R(c, x + 3, y + 9, w - 6, 3, STEEL); R(c, x + 3, y + 9, w - 6, 1, '#dbe6f2');
    [7, w - 13].forEach(q => { O(c, x + q, y + 10.5, 6, '#e2564d'); O(c, x + q, y + 10.5, 2.5, '#1b2430'); });
    [5, w - 9].forEach(q => R(c, x + q, y + 18, 4, 3, '#4b5568'));   // 安全销
    R(c, x + 8, y + h - 8, w - 16, 5, '#2a3b33');
    X(c, 'SQUAT RACK', x + w / 2, y + 4, 6, GOLD2, 'center', true);
  }
  function yogaZone(c, p, t, kind) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    if (kind === 'mat') {
      for (let i = 0; i < 3; i++) {
        const mx = x + 6 + i * (w - 12) / 3;
        R(c, mx, y + 8, (w - 16) / 3, h - 18, i % 2 ? '#3d6a7f' : '#4b7f8f');
        F(c, mx, y + 8, (w - 16) / 3, h - 18, 'rgba(255,255,255,.20)', 1);
        R(c, mx + 3, y + 11, (w - 16) / 3 - 6, 1, 'rgba(255,255,255,.22)');
        R(c, mx + 3, y + h - 12, (w - 16) / 3 - 6, 1, 'rgba(0,0,0,.18)');
      }
      R(c, x + 4, y + 4, w - 8, 2, '#8a6a3e');   // 把杆
      X(c, 'YOGA / STRETCH', x + w / 2, y + h - 6, 5.5, '#d6fff4', 'center', true);
    } else if (kind === 'ball') {
      const cols = ['#4fb8e8', '#e2564d', '#ffd25a', '#4caf7d'];
      for (let i = 0; i < 4; i++) {
        const bx = x + 9 + i * (w - 18) / 3, by = y + h - 14 - i % 2 * 4;
        O(c, bx, by, 7 + (i % 2) * 2, cols[i]);
        O(c, bx - 2, by - 2, 2, 'rgba(255,255,255,.45)');
        L(c, bx - 6, by + 3, bx + 6, by + 3, 'rgba(0,0,0,.18)', 1);
      }
      R(c, x + 4, y + 6, w - 8, 2, STEEL_D);
      [0, 1, 2].forEach(i => L(c, x + 10 + i * 8, y + 8, x + 10 + i * 8, y + 16, '#9be0b4', 1));
      X(c, 'BALL / BAND', x + w / 2, y + h - 5, 5.5, '#d6fff4', 'center', true);
    } else if (kind === 'balance') {
      O(c, x + w * .35, y + h - 13, 9, '#3d6a7f'); O(c, x + w * .35, y + h - 13, 5, '#2a4f61');
      O(c, x + w * .7, y + h - 13, 8, '#4caf7d'); O(c, x + w * .7, y + h - 13, 4, '#2f6b4c');
      const a = Math.sin(q * 1.8) * 2;
      L(c, x + w * .35, y + 6 + a, x + w * .35, y + h - 22, 'rgba(127,224,200,.5)', 1);
      X(c, 'BALANCE', x + w / 2, y + h - 4, 5.5, '#d6fff4', 'center', true);
    } else {
      R(c, x + 6, y + h - 14, w - 12, 8, '#3b4a5e');
      R(c, x + 6, y + h - 14, w - 12, 2, STEEL);
      R(c, x + w / 2 - 1, y + 6, 2, h - 20, STEEL_D);
      R(c, x + 8, y + 10, w - 16, 2, STEEL);
      X(c, 'STRETCH', x + w / 2, y + h - 5, 5.5, '#d6fff4', 'center', true);
    }
  }
  function pool(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    F(c, x, y, w, h, '#d8e4e8', 3);
    grad(c, x + 3, y + 3, w - 6, h - 6, '#1f6f9c', '#0d3a5c');
    /* 水面波纹 / 泳道线 */
    for (let j = 0; j < 4; j++) {
      const ly = y + 3 + (j + 1) * (h - 6) / 5;
      for (let i = 0; i < w; i += 8) {
        const wob = Math.sin(q * 2 + i * .12 + j) * 1.4;
        R(c, x + i + 3, ly + wob, 4, 2, j % 2 ? '#ffd25a' : '#e2564d');
      }
      R(c, x + 3, ly + 4, w - 6, 1, 'rgba(255,255,255,.10)');
    }
    for (let i = 0; i < 22; i++) {
      const wx = x + 5 + ((i * 37 + q * 9) % (w - 10));
      const wy = y + 6 + ((i * 23) % (h - 12));
      R(c, wx, wy, 4, 1, 'rgba(200,240,255,.28)');
    }
    /* 池边瓷砖与出发台 */
    F(c, x, y, w, h, '#eef4f6', 2);
    [0, 1, 2, 3].forEach(i => {
      R(c, x + 8 + i * (w - 20) / 3, y - 6, 8, 7, '#d8e4e8');
      R(c, x + 8 + i * (w - 20) / 3, y - 6, 8, 2, '#4fb8e8');
      X(c, String(i + 1), x + 12 + i * (w - 20) / 3, y - 4, 6, INK, 'center', true);
    });
    O(c, x + w - 12, y + h - 12, 5, '#e2564d'); O(c, x + w - 12, y + h - 12, 2.5, '#eef4f6');
    X(c, '25m  ·  4 LANES  ·  28°C', x + w / 2, y + h - 11, 6, 'rgba(240,250,255,.85)', 'center', true);
  }
  function functional(c, p, t, kind) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    if (kind === 'rope') {
      R(c, x + 6, y + h - 10, w - 12, 5, '#2c3a48');
      O(c, x + w / 2, y + h - 12, 3, STEEL);
      for (let i = 0; i < 2; i++) {
        c.strokeStyle = i ? '#d99b1f' : '#c9a97e'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(x + w / 2, y + h - 12);
        for (let k = 1; k <= 6; k++) {
          const xx = x + w / 2 + (i ? 1 : -1) * k * (w - 14) / 12;
          c.lineTo(xx, y + h - 12 - Math.sin(q * 5 + k * .9 + i * 2) * (3 + k));
        }
        c.stroke();
      }
      X(c, 'BATTLE ROPE', x + w / 2, y + 4, 6, GOLD2, 'center', true);
    } else if (kind === 'box') {
      [0, 1, 2].forEach(i => {
        const bw = w - 10 - i * 6, bx = x + 5 + i * 3, by = y + h - 10 - (i + 1) * 12;
        R(c, bx, by, bw, 11, i % 2 ? '#3b4a5e' : '#4caf7d');
        F(c, bx, by, bw, 11, INK, 1);
        R(c, bx + 1, by + 1, bw - 2, 2, 'rgba(255,255,255,.2)');
        X(c, ['40', '60', '75'][i] + 'cm', bx + bw / 2, by + 3, 6, CREAM, 'center', true);
      });
    } else if (kind === 'punch') {
      R(c, x + w / 2 - 1, y + 2, 2, 10, STEEL_D);
      const sw = Math.sin(q * 1.6) * 3;
      R(c, x + w / 2 - 6 + sw, y + 12, 12, h - 22, '#8a3b34');
      R(c, x + w / 2 - 6 + sw, y + 12, 12, 2, '#c2604f');
      R(c, x + w / 2 - 6 + sw, y + h - 14, 12, 3, '#5a2620');
      L(c, x + w / 2 + sw, y + 12, x + w / 2 + sw, y + 16, GOLD2, 1);
      X(c, 'HEAVY BAG', x + w / 2, y + h - 5, 5.5, GOLD2, 'center', true);
    }
  }
  function sign(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#0f2430'); F(c, x, y, w, h, GREEN, 2);
    R(c, x + 2, y + 2, w - 4, 2, 'rgba(155,224,180,.35)');
    X(c, p.text || 'ZONE', x + w / 2, y + h / 2 - 3, p.size || 7, p.color || GOLD2, 'center', true);
    if (p.sub) X(c, p.sub, x + w / 2, y + h / 2 + 6, 5, CYAN, 'center');
  }
  function counter(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    grad(c, x, y + 6, w, h - 6, '#3a5a48', '#1f3a2c');
    R(c, x, y + 4, w, 5, WOOD); R(c, x, y + 4, w, 1, '#c9a97e');
    F(c, x, y + 4, w, h - 4, GREEN_D, 1);
    R(c, x + 3, y + h - 7, w - 6, 1, 'rgba(155,224,180,.3)');
    /* 收银机 + 会员卡 + 小屏 */
    R(c, x + 4, y - 2, 8, 6, '#243444'); F(c, x + 4, y - 2, 8, 6, STEEL_D, 1);
    R(c, x + 5, y - 1, 6, 2, Math.floor(q) % 2 ? CYAN : BLUE);
    R(c, x + w - 12, y, 9, 4, '#e2564d'); X(c, 'VIP', x + w - 8, y + 1, 5, CREAM, 'center', true);
    X(c, 'HARDWARE SPORT · 前台', x + w / 2, y + h - 5, 6, GOLD2, 'center', true);
  }
  function lockers(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#2b4a5b'); F(c, x, y, w, h, STEEL_D, 1);
    for (let i = 0; i < 3; i++) {
      const lx = x + 2 + i * (w - 4) / 3;
      R(c, lx, y + 2, (w - 4) / 3 - 2, h - 4, '#3c6070');
      F(c, lx, y + 2, (w - 4) / 3 - 2, h - 4, '#1c3642', 1);
      for (let k = 0; k < 3; k++) R(c, lx + 4, y + 6 + k * 3, (w - 4) / 3 - 10, 1, 'rgba(200,230,240,.3)');
      O(c, lx + (w - 4) / 3 - 6, y + h / 2, 1.5, GOLD);
    }
    X(c, 'LOCKER', x + w / 2, y + h - 9, 6, '#d6fff4', 'center', true);
  }
  function mirror(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    grad(c, x, y, w, h, '#7fa5b8', '#3c5d70', false);
    F(c, x, y, w, h, STEEL, 2);
    /* 斜向反光缓慢移动 */
    const off = (q * 14) % (w + h);
    R(c, x + off - h, y, 6, h, 'rgba(255,255,255,.16)');
    R(c, x + off - h + 10, y, 2, h, 'rgba(255,255,255,.10)');
    X(c, 'MIRROR WALL', x + w / 2, y + h - 10, 5.5, '#eaf6ff', 'center', true);
  }
  function board(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    R(c, x, y, w, h, '#0a1a24'); F(c, x, y, w, h, CYAN, 1);
    glow(c, x + w / 2, y + h / 2, w * .7, 'rgba(127,224,200,.12)');
    const b = PC.Body && PC.Body.info ? PC.Body.info() : null;
    X(c, 'BODY STATUS · 身体数据', x + 5, y + 5, 6, GOLD2);
    if (b) {
      X(c, '饥饿 ' + b.hunger + '/100  ·  ' + b.hungerName, x + 5, y + 17, 6, '#eaf6ff');
      X(c, '体型 ' + b.shape + '  ·  体脂 ' + b.fat, x + 5, y + 27, 6, '#eaf6ff');
      X(c, '肌肉 ' + b.muscle + '  ·  下肢 ' + b.lower, x + 5, y + 37, 6, '#eaf6ff');
      X(c, '移速加成 ' + b.speedPct + '  ·  今日可练 ' + b.trainLeft + ' 组', x + 5, y + 47, 6, CYAN);
      /* 饥饿条 */
      R(c, x + 5, y + 59, w - 10, 5, '#1b3440');
      R(c, x + 5, y + 59, (w - 10) * b.hunger / 100, 5, b.hunger < 40 ? RED : GREEN_L);
    }
    X(c, 'HARDWARE SPORT  ·  ' + (Math.floor(q) % 2 ? 'OPEN' : 'OPEN 24H'), x + 5, y + h - 11, 5.5, '#8fb8d0');
  }
  function lamp(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    glow(c, x + w / 2, y + h / 2, w * 1.5, 'rgba(214,245,221,.13)');
    R(c, x + w / 2 - 10, y + 2, 20, 3, STEEL_D);
    R(c, x + w / 2 - 9, y + 5, 18, 3, '#d6f5dd');
    R(c, x + w / 2 - 9, y + 5, 18, 1, '#fff');
    if (Math.sin(q * 3 + p.x) > .9) R(c, x + w / 2 - 9, y + 5, 18, 1, '#fff');
  }
  function fan(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, a = tm(t) * 6;
    O(c, x + w / 2, y + h / 2, w * .42, '#26313f');
    for (let i = 0; i < 4; i++) {
      const an = a + i * Math.PI / 2;
      L(c, x + w / 2, y + h / 2,
        x + w / 2 + Math.cos(an) * w * .38, y + h / 2 + Math.sin(an) * w * .38, '#9be0b4', 2);
    }
    O(c, x + w / 2, y + h / 2, 2, GOLD);
  }
  function waterStation(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 2, y + 2, w - 4, h - 4, '#2b4a5b'); F(c, x + 2, y + 2, w - 4, h - 4, STEEL, 1);
    O(c, x + w / 2, y + 6, 5, '#4fb8e8'); O(c, x + w / 2, y + 6, 3, '#bfe8ff');
    R(c, x + 4, y + h - 8, w - 8, 4, '#1c3642');
    X(c, 'WATER', x + w / 2, y + h - 7, 5, CYAN, 'center', true);
  }
  function scale(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x + 2, y + 3, w - 4, h - 6, '#2b3a48'); F(c, x + 2, y + 3, w - 4, h - 6, STEEL, 1);
    R(c, x + 5, y + 6, w - 10, 7, '#0b1622');
    const b = PC.Body && PC.Body.info ? PC.Body.info() : null;
    X(c, b ? String(Math.round(52 + b.fat * .55 + b.muscle * .35)) + '.0 kg' : '--.- kg',
      x + w / 2, y + 8, 6, CYAN, 'center', true);
    X(c, 'SCALE', x + w / 2, y + h - 9, 5, GOLD2, 'center', true);
  }
  function poster(c, p) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    R(c, x, y, w, h, '#12303b'); F(c, x, y, w, h, GREEN, 2);
    poly(c, [[x + 5, y + h - 8], [x + w / 2, y + 8], [x + w - 5, y + h - 8]], 'rgba(155,224,180,.18)');
    X(c, p.text || 'TRAIN HARD', x + w / 2, y + h / 2 - 3, 7, GOLD2, 'center', true);
    if (p.sub) X(c, p.sub, x + w / 2, y + h / 2 + 8, 5.5, CYAN, 'center');
  }

  /* ================================================================
     三、prop 分发（PC.World.prop 按 hw 前缀路由进来）
     ================================================================ */
  function prop(c, p, t) {
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T, q = tm(t);
    switch (p.kind) {
      case 'hwZone': zone(c, p, p.color || '#26363f'); break;
      case 'hwSign': sign(c, p); break;
      case 'hwCounter': counter(c, p, t); break;
      case 'hwLocker': lockers(c, p); break;
      case 'hwMirror': mirror(c, p, t); break;
      case 'hwBoard': board(c, p, t); break;
      case 'hwLamp': lamp(c, p, t); break;
      case 'hwFan': fan(c, p, t); break;
      case 'hwWater': waterStation(c, p); break;
      case 'hwScale': scale(c, p); break;
      case 'hwPoster': poster(c, p); break;
      case 'hwDumbbell': dumbbellRack(c, p, t); break;
      case 'hwBench': benchPress(c, p, t); break;
      case 'hwBarbell': barbellRig(c, p); break;
      case 'hwPullup': pullupBar(c, p); break;
      case 'hwKettle': kettlebells(c, p); break;
      case 'hwTreadmill': treadmill(c, p, t); break;
      case 'hwBike': cardio(c, p, t, 'bike'); break;
      case 'hwElliptical': cardio(c, p, t, 'elliptical'); break;
      case 'hwStair': cardio(c, p, t, 'stair'); break;
      case 'hwRowing': cardio(c, p, t, 'rowing'); break;
      case 'hwSquat': squatRack(c, p); break;
      case 'hwYoga': yogaZone(c, p, t, 'mat'); break;
      case 'hwBall': yogaZone(c, p, t, 'ball'); break;
      case 'hwBalance': yogaZone(c, p, t, 'balance'); break;
      case 'hwStretch': yogaZone(c, p, t, 'stretch'); break;
      case 'hwPool': pool(c, p, t); break;
      case 'hwRope': functional(c, p, t, 'rope'); break;
      case 'hwBox': functional(c, p, t, 'box'); break;
      case 'hwPunch': functional(c, p, t, 'punch'); break;
      default: break;
    }
  }

  /* ================================================================
     四、场景构建：48×28 大馆，六分区，20 台器材交互点
     ================================================================ */
  function base(id, w, h, ground) {
    const g = [], sol = [];
    for (let y = 0; y < h; y++) { g.push(new Array(w).fill(ground || 'roomFloor')); sol.push(new Array(w).fill(0)); }
    return { id, w, h, ground: g, solid: sol,
      buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: w * T / 2, y: h * T / 2 }, label: '', shop: null, indoor: true, floorColor: '#26363f' };
  }
  function solid(s, r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      if (s.solid[y] && x >= 0 && x < s.w) s.solid[y][x] = 1;
  }
  function P(s, o) { s.props.push(o); }
  function PT(s, id, type, tx, ty, label, extra) {
    s.points.push(Object.assign({ id, type, x: tx * T + 8, y: ty * T + 8, label, taken: false }, extra || {}));
  }
  /* 器材道具 + 训练点（点放在器材正下方的可走格） */
  function equip(s, kind, eqId, x, y, w, h, solidRect) {
    P(s, { kind, x, y, w, h });
    if (solidRect) solid(s, { x, y, w, h });
    const e = byId(eqId);
    PT(s, 'hw_' + eqId, 'hwTrain', x + Math.floor(w / 2), y + h, '🏋 ' + e.name + ' · ' + CAT[e.cat], { eq: eqId });
  }

  function build() {
    const s = base('shop:hardware', 48, 28, 'roomFloor');
    s.shop = PC.SHOP_BY_ID.hardware;
    s.label = '硬件运动 · 综合健身馆（六个分区）';
    for (let x = 0; x < s.w; x++) { s.solid[0][x] = 1; s.solid[1][x] = 1; s.solid[s.h - 1][x] = 1; }
    for (let y = 0; y < s.h; y++) { s.solid[y][0] = 1; s.solid[y][s.w - 1] = 1; }
    /* 墙 / 踢脚 / 地胶 */
    P(s, { kind: 'wall', x: 0, y: 0, w: 48, h: 2, color: '#1d3a2c', trim: GREEN });
    P(s, { kind: 'kickline', x: 0, y: 26, w: 48, h: 1, color: GREEN_D });
    const zones = [
      { x: 1, y: 2, w: 12, h: 11, color: '#2d4038', text: '01 前台 / 更衣', sub: 'RECEPTION' },
      { x: 14, y: 2, w: 13, h: 11, color: '#33404a', text: '02 自由重量', sub: 'FREE WEIGHTS' },
      { x: 28, y: 2, w: 19, h: 11, color: '#2c3f47', text: '03 有氧区', sub: 'CARDIO' },
      { x: 1, y: 14, w: 15, h: 12, color: '#2c4448', text: '04 瑜伽拉伸', sub: 'YOGA / CORE' },
      { x: 17, y: 14, w: 18, h: 12, color: '#223f52', text: '05 恒温泳池', sub: 'SWIMMING' },
      { x: 36, y: 14, w: 11, h: 12, color: '#3a3b34', text: '06 功能训练', sub: 'FUNCTIONAL' }
    ];
    zones.forEach(z => {
      P(s, { kind: 'hwZone', x: z.x, y: z.y, w: z.w, h: z.h, color: z.color });
      P(s, { kind: 'hwSign', x: z.x + 1, y: z.y, w: 8, h: 2, text: z.text, sub: z.sub, size: 6.5 });
    });
    /* 灯 / 风扇 / 镜墙 / 海报 */
    [[7, 3], [20, 3], [37, 3], [8, 15], [26, 15], [41, 15]].forEach(q => P(s, { kind: 'hwLamp', x: q[0], y: q[1], w: 2, h: 1 }));
    P(s, { kind: 'hwFan', x: 45, y: 3, w: 2, h: 2 });
    P(s, { kind: 'hwFan', x: 14, y: 14, w: 2, h: 2 });
    P(s, { kind: 'hwMirror', x: 28, y: 3, w: 5, h: 2 });
    P(s, { kind: 'hwMirror', x: 1, y: 14, w: 3, h: 2 });
    P(s, { kind: 'hwPoster', x: 43, y: 3, w: 3, h: 4, text: '先试举', sub: '再谈价' });
    P(s, { kind: 'hwPoster', x: 33, y: 14, w: 2, h: 3, text: 'SWIM', sub: '28°C' });

    /* 01 前台 / 更衣 */
    P(s, { kind: 'hwCounter', x: 3, y: 3, w: 8, h: 2 }); solid(s, { x: 3, y: 3, w: 8, h: 2 });
    P(s, { kind: 'hwLocker', x: 2, y: 6, w: 5, h: 4 }); solid(s, { x: 2, y: 6, w: 5, h: 4 });
    P(s, { kind: 'hwBoard', x: 8, y: 6, w: 5, h: 5 }); solid(s, { x: 8, y: 6, w: 5, h: 5 });
    P(s, { kind: 'hwScale', x: 3, y: 11, w: 3, h: 2 }); solid(s, { x: 3, y: 11, w: 3, h: 2 });
    P(s, { kind: 'hwWater', x: 10, y: 11, w: 2, h: 2 }); solid(s, { x: 10, y: 11, w: 2, h: 2 });
    PT(s, 'hwBodyBoard', 'hwBoard', 9, 11, '⚖ 身体数据屏 · 饥饿 / 体型 / 移速');
    PT(s, 'counter', 'counter', 7, 5, '打开 硬件运动 货架 · 哑铃 / 护腕 / 跑步鞋');
    PT(s, 'job_hardware', 'jobs', 11, 5, '💼 在 硬件运动 打个工', { ctx: 'hardware' });

    /* 02 自由重量 */
    equip(s, 'hwDumbbell', 'dumbbell', 15, 4, 4, 5, true);
    equip(s, 'hwKettle', 'kettle', 20, 4, 4, 5, false);
    equip(s, 'hwBench', 'bench', 15, 11, 6, 2, true);
    equip(s, 'hwBarbell', 'barbell', 21, 9, 5, 4, false);
    equip(s, 'hwPullup', 'pullup', 22, 4, 4, 4, false);
    /* 03 有氧 */
    equip(s, 'hwTreadmill', 'treadmill', 29, 5, 5, 4, true);
    equip(s, 'hwTreadmill', 'stair', 35, 5, 4, 4, false);
    equip(s, 'hwElliptical', 'elliptical', 40, 4, 4, 4, false);
    equip(s, 'hwBike', 'bike', 29, 11, 5, 2, true);
    equip(s, 'hwRowing', 'rowing', 35, 10, 5, 3, false);
    equip(s, 'hwSquat', 'squat', 41, 9, 5, 4, false);
    /* 04 瑜伽拉伸 */
    equip(s, 'hwYoga', 'yoga', 2, 17, 6, 4, true);
    equip(s, 'hwBall', 'ball', 9, 16, 6, 4, false);
    equip(s, 'hwBalance', 'balance', 2, 22, 5, 3, false);
    equip(s, 'hwStretch', 'stretch', 9, 21, 6, 4, false);
    /* 05 恒温泳池 */
    P(s, { kind: 'hwPool', x: 18, y: 17, w: 16, h: 8 }); solid(s, { x: 18, y: 17, w: 16, h: 8 });
    PT(s, 'hw_pool', 'hwTrain', 24, 25, '🏊 恒温泳池 · 全身 / 游泳', { eq: 'pool' });
    PT(s, 'hw_diving', 'hwTrain', 31, 16, '🏊 出发跳台 · 全身 / 游泳', { eq: 'diving' });
    /* 06 功能训练 */
    equip(s, 'hwRope', 'rope', 37, 16, 9, 4, true);
    equip(s, 'hwBox', 'jumpbox', 37, 21, 5, 4, false);
    equip(s, 'hwPunch', 'punch', 43, 21, 3, 5, false);

    /* 人 */
    s.npcs.push({ name: '教练', color: GREEN, x: 6 * T, y: 5 * T + 8, stationary: true, dir: 0, frame: 0, id: 'hw_coach' });
    s.npcs.push({ name: '前台', color: '#4fb8e8', x: 11 * T, y: 5 * T + 8, stationary: true, dir: 0, frame: 0, id: 'hw_desk' });
    s.npcs.push({ name: '举铁的常客', color: '#e2564d', x: 19 * T, y: 10 * T, stationary: true, dir: 1, frame: 0, id: 'hw_lifter' });
    s.npcs.push({ name: '泳池边的人', color: '#ffd25a', x: 33 * T, y: 16 * T, stationary: true, dir: 0, frame: 0, id: 'hw_swimmer' });
    PT(s, 'exit', 'exit', 24, 27, '离开 硬件运动 · 回到曙光路');
    s.spawn = { x: 24 * T, y: 25 * T };
    return s;
  }

  /* ================================================================
     五、训练面板（UI.openPanel，事件委托落在 panelBody 的 data-train）
     ================================================================ */
  function panelHTML(eqId) {
    const B = PC.Body, e = byId(eqId), b = B ? B.info() : null;
    let h = '<div class="hw-panel">';
    if (!e) {
      h += '<div class="hw-p-head">🏋 硬件运动 · 综合健身馆</div>' +
        '<p class="hw-p-desc">六个分区，20 台器材，每台都是小游戏：' +
        '跑步机要按住配速光标、举重像捞锦鲤抓时机、瑜伽要稳住重心。' +
        '走到任意一台前按 A 直接开玩；表现决定这一组练得多到位，' +
        '身体机制按天结算，一天最多 3 组。</p>';
    } else {
      h += '<div class="hw-p-head">🏋 ' + e.name + ' <small>' + CAT[e.cat] + ' · ' + e.zone + '区</small></div>' +
        '<p class="hw-p-desc">' + e.desc + '</p>' +
        '<div class="hw-p-eff"><span>肌肉 +' + e.muscle + '</span><span>下肢 +' + e.lower +
        '</span><span>体脂 −' + e.fat + '</span><span>体力 −' + e.sta + '</span></div>';
      if (b) h += '<div class="hw-p-eff"><span>今日可练 ' + b.trainLeft + ' 组</span>' +
        '<span>下一档下肢 ' + (b.nextMilestone || '已满') + '</span>' +
        '<span>当前移速 ' + b.speedPct + '</span></div>';
      /* v3.18.13：每台器材都是小游戏，按钮直接开覆盖层 */
      const F = PC.FitnessGames, gm = F ? F.gameFor(e.id) : null;
      if (gm) h += '<div class="hw-p-game"><b>🎮 ' + (F.MODE_NAME[gm.mode] || '') +
        '</b><span>' + gm.tip + '</span></div>';
      h += '<button class="hw-p-btn" data-fg="' + e.id + '">▶ 开始小游戏 · ' + e.name + ' →</button>';
    }
    if (b) {
      h += '<div class="hw-p-stat">' +
        '<div>饥饿 <b>' + b.hunger + '</b>/100 · ' + b.hungerName + '</div>' +
        '<div class="hw-p-bar"><i style="width:' + b.hunger + '%"></i></div>' +
        '<div>体型 <b>' + b.shape + '</b>　体脂 ' + b.fat + '　肌肉 ' + b.muscle +
        '　下肢 ' + b.lower + '　移速 ' + b.speedPct + '</div>' +
        '<div class="hw-p-tip">饥饿按天缓慢下降（3 天不吃才到一半）· 下肢每 10 点 +0.01 移速，最多 +0.10</div></div>';
      if (b.log && b.log.length) {
        h += '<div class="hw-p-log">最近身体记录<br>' + b.log.slice(0, 4).map(l => 'D' + l.d + ' ' + l.t).join('<br>') + '</div>';
      }
    }
    h += '<div class="hw-p-all">全部器材 · 点任意一台查看样式与效果</div><div class="hw-p-grid">';
    EQ.forEach(q => h += '<button class="hw-p-eq' + (q.id === eqId ? ' on' : '') +
      '" data-eq="' + q.id + '"><b>' + q.name + '</b><small>' + CAT[q.cat] + '</small></button>');
    h += '</div></div>';
    return h;
  }
  function openPanel(eqId) {
    const e = byId(eqId);
    PC.UI.openPanel('🏋 硬件运动 · ' + (e ? e.name : '综合健身馆'), panelHTML(eqId),
      '<span>20 台器材 · 六分区</span><span>身体机制按天结算</span>');
  }
  function doTrain(eqId) {
    const e = byId(eqId);
    const r = PC.Body ? PC.Body.train(e) : { ok: false, msg: '身体机制未加载' };
    PC.UI.toast(r.msg);
    PC.Audio.sfx(r.ok ? 'ok' : 'error');
    if (r.up) PC.Audio.sfx('ach');
    openPanel(eqId);
    PC.UI.updateHUD();
    return r;
  }

  PC.HardwareSport = {
    EQ, CAT, byId, build, prop, panelHTML, openPanel, doTrain
  };
})();
