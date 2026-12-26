/* ==================================================================
   luohua-indoor.js —— 3.7 · 落华城「店内」沉浸式内装
   延续 3.2 的标准，但不套通用 30×18 interior()：
   唐人街 × 江南水乡的老店内景自成一套 —— 青砖错缝地 / 木格窗 /
   朱漆梁架 / 宫灯 / 金边匾 / 条案账台 / 博古架 / 天井，再叠每家
   自己的家伙什与动态层。
   每家 3 个「细看」点：像素拍立得 + 氛围文字 + 店员台词 + 3 件可做小事，
   动作改状态、写日志（照旧喂極刻）、记进「落华城内景见闻」图鉴。
   存档 d.lhi = {visit,seen,acts}，在主存档里，导出导入自动带走。
   API：PC.LuohuaIndoor.prop / build / onEnter / look / openBook / boothMenu / exit
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;
  const $ = id => document.getElementById(id);
  const SIN = Math.sin, N = (x, y, s) => U.noise2(x, y, s || 7);

  /* 与落华城室外同一套色系，保证推门进去是同一个世界 */
  const C = {
    wall: '#eae3d3', wall2: '#d5cbb4', brick: '#8c887b', brick2: '#a49e8c',
    wood: '#8a3b2f', wood2: '#5d2a22', wood3: '#a5713f', wood4: '#6f482f',
    gold: '#d9b45b', goldLite: '#f2dc9e', ink: '#241f2e', paper: '#f7efd8',
    red: '#c8443a', red2: '#b62026', green: '#3f6b4a', plum: '#d4678f',
    teal: '#4fb8a8', water: '#2b5659', stone: '#9a978a', stoneLite: '#c6c1b0',
    lantern: '#c8443a', glow: '#ffd98a'
  };
  let ctx0 = null;
  function R(x, y, w, h, c) { D.rect(ctx0, x, y, w, h, c); }
  function L(x1, y1, x2, y2, c, t) { D.line(ctx0, x1, y1, x2, y2, c, t || 1); }
  function CIRC(x, y, r, c) { D.circle(ctx0, x, y, r, c); }
  function TXT(s, x, y, z, c, a, b) { D.text(ctx0, s, x, y, z, c, a, b); }
  function FR(x, y, w, h, c, t) { D.frame(ctx0, x, y, w, h, c, t || 1); }

  /* ---------------- 通用精绘构件（每一样都不是一个色块） ---------------- */
  function beam(x, y, w, time) {                       /* 朱漆梁 + 金线 + 斗拱 */
    R(x, y, w, 7, C.wood2); R(x, y, w, 2, C.wood);
    R(x, y + 5, w, 1, 'rgba(217,180,91,.55)');
    for (let i = 10; i < w - 8; i += 46) {
      R(x + i, y + 7, 12, 4, C.wood3);
      R(x + i - 3, y + 7, 3, 6, C.wood); R(x + i + 12, y + 7, 3, 6, C.wood);
      CIRC(x + i + 6, y + 11, 1.6, C.gold);
    }
  }
  function lattice(x, y, w, h, time, tint) {           /* 木格窗：窗棂 / 纸 / 反光 / 铜环 */
    R(x - 2, y - 2, w + 4, h + 4, C.wood2);
    R(x, y, w, h, tint || '#c9bba0');
    R(x + 2, y + 2, w - 4, h - 4, 'rgba(180,215,220,.34)');
    for (let i = 1; i < 4; i++) L(x + i * w / 4, y + 2, x + i * w / 4, y + h - 2, C.wood, 1);
    for (let j = 1; j < 3; j++) L(x + 2, y + j * h / 3, x + w - 2, y + j * h / 3, C.wood, 1);
    L(x + 2, y + 2, x + w - 3, y + h - 3, 'rgba(255,255,255,.22)', 1);
    R(x - 3, y + h, w + 6, 3, C.stoneLite);
    CIRC(x + w / 2 - 5, y + h / 2, 1.8, C.gold);
    CIRC(x + w / 2 + 5, y + h / 2, 1.8, C.gold);
  }
  function lantern(x, y, r, time, phase) {             /* 宫灯：穗 / 呼吸光晕 / 骨架 */
    const b = SIN(time * 1.3 + (phase || 0)) * 1.2;
    CIRC(x, y + b, r * 2.6, 'rgba(255,200,110,' + (.045 + (SIN(time * 2 + (phase || 0)) + 1) * .015).toFixed(3) + ')');
    L(x, y - r - 8, x, y - r - 2 + b, C.gold);
    R(x - r * .6, y - r - 2 + b, r * 1.2, 2, C.gold);
    CIRC(x, y + b, r, C.red); CIRC(x, y + b, r - 1.4, '#e06b52');
    R(x - r * .35, y - r + b, r * .7, r * 2, 'rgba(255,225,170,.24)');
    L(x - r * .8, y + b, x + r * .8, y + b, 'rgba(90,30,25,.32)');
    R(x - r * .6, y + r - 1 + b, r * 1.2, 2, C.gold);
    for (let k = -1; k <= 1; k++) L(x + k * 2.4, y + r + 1 + b, x + k * 2.6, y + r + 5 + b, C.gold, 1);
  }
  function plaque(x, y, w, cn, en, time) {             /* 金边木匾 */
    R(x - 1, y + 2, w + 2, 18, 'rgba(20,14,12,.40)');
    R(x, y, w, 18, C.wood2); R(x + 2, y + 2, w - 4, 14, C.wood);
    FR(x + 3, y + 3, w - 6, 12, C.gold, 1);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(d => CIRC(x + 6 + (d[0] > 0 ? w - 12 : 0), y + 9 + d[1] * 4, 1.3, C.goldLite));
    TXT(cn, x + w / 2, y + 1.5, 8.5, C.goldLite, 'center', true);
    if (en) TXT(en, x + w / 2, y + 11, Math.max(3, Math.min(4.6, (w - 14) / String(en).length)), 'rgba(242,220,158,.78)', 'center');
    R(x, y + 19, w, 2, 'rgba(255,220,150,' + (.05 + SIN(time * 1.6) * .025).toFixed(3) + ')');
  }
  function screen(x, y, w, h, time) {                  /* 屏风：四扇山水 */
    R(x - 2, y - 3, w + 4, h + 6, C.wood2);
    for (let i = 0; i < 4; i++) {
      const px = x + i * w / 4;
      R(px, y, w / 4 - 2, h, i % 2 ? '#e9dfc6' : '#f2e8d0');
      FR(px + 1, y + 1, w / 4 - 4, h - 2, 'rgba(120,95,60,.42)', 1);
      /* 远山、水纹、竹枝 */
      for (let k = 0; k < 3; k++) {
        const my = y + h * .42 + k * 9;
        L(px + 3, my, px + w / 4 - 5, my - 4 - k * 2, 'rgba(90,110,100,.28)', 1);
      }
      L(px + 2, y + h - 12, px + w / 4 - 4, y + h - 12, 'rgba(90,130,130,.30)', 1);
      if (i % 2 === 0) { L(px + 6, y + 8, px + 6, y + h - 8, 'rgba(63,107,74,.38)', 1);
        for (let k = 0; k < 3; k++) L(px + 6, y + 12 + k * 9, px + 11, y + 8 + k * 9, 'rgba(63,107,74,.34)', 1); }
      CIRC(px + w / 8, y + 13, 2, 'rgba(217,180,91,.35)');
    }
    R(x - 4, y + h + 2, w + 8, 3, C.wood);
  }
  function jar(x, y, w, h, col, label, time) {         /* 陶坛：红布封 / 纸签 / 高光 */
    CIRC(x + w / 2, y + h - 4, w / 2, col);
    CIRC(x + w / 2, y + h - 4, w / 2 - 1.4, 'rgba(255,255,255,.08)');
    R(x, y + h * .28, w, h * .72, col);
    R(x + 1, y + h * .28, 2, h * .68, 'rgba(255,255,255,.18)');
    R(x + w - 3, y + h * .28, 2, h * .68, 'rgba(40,28,20,.24)');
    R(x - 1, y + h * .18, w + 2, h * .16, col);
    CIRC(x + w / 2, y + h * .16, w * .45, '#b5342c');
    R(x + w * .2, y + h * .10, w * .6, 3, '#d4403c');
    R(x + 1, y + h * .52, w - 2, h * .22, C.paper);
    if (label) TXT(label, x + w / 2, y + h * .55, Math.min(5.5, w / 2), '#7a4b2c', 'center');
    R(x - 2, y + h - 5, w + 4, 2, 'rgba(40,28,20,.30)');
  }
  function bowl(x, y, r, soup, time) {                 /* 粗瓷 / 青花碗 */
    R(x - r, y, r * 2, r * .8, C.paper);
    CIRC(x, y, r, soup || '#f2e4c4');
    CIRC(x, y, r * .72, soup || '#f2e4c4');
    CIRC(x - r * .3, y - r * .3, r * .18, 'rgba(255,255,255,.55)');
    R(x - r, y + r * .5, r * 2, 1, 'rgba(90,110,130,.32)');
    for (let k = -1; k <= 1; k++) CIRC(x + k * r * .5, y + r * .85, .8, '#4b7fa8');
  }
  function steam(x, y, w, time, n, a, seed) {          /* 收敛的白气 */
    for (let k = 0; k < n; k++) {
      const ph = (time * .55 + k * .37 + (seed || 0)) % 1;
      const px = x + 3 + k * (w - 6) / Math.max(1, n - 1);
      R(px + SIN(ph * 6 + k) * 2, y - ph * 14, 3, 3,
        'rgba(255,250,235,' + ((1 - ph) * (a || .30)).toFixed(2) + ')');
      if (ph > .45) R(px + SIN(ph * 6 + k) * 2 + 1, y - ph * 14 - 3, 2, 2,
        'rgba(255,250,235,' + ((1 - ph) * (a || .30) * .5).toFixed(2) + ')');
    }
  }
  function person(x, y, col, time, hat) {              /* 小比例人物 */
    const b = SIN(time * 1.6 + x * .2) * .8;
    R(x - 4, y + 14 + b, 9, 2, 'rgba(0,0,0,.18)');
    R(x - 4, y + 3 + b, 8, 12, col);
    CIRC(x, y - 1 + b, 3.6, '#e8c9a8');
    R(x - 4, y - 5 + b, 8, 3, hat || C.ink);
    R(x - 6, y + 5 + b, 2, 7, col); R(x + 4, y + 5 + b, 2, 7, col);
    CIRC(x - 1.4, y - 1 + b, .8, C.ink); CIRC(x + 1.4, y - 1 + b, .8, C.ink);
  }

  /* ---------------- 每家店：氛围 / 店员 / 3 个细看点 ---------------- */
  const A = (l, k, v, s, m) => ({ l, k, v, s: s || 'bag', m });
  const KITS = {
    fish: {
      name: '华湖鱼获', en: 'HUA LAKE FISH', w: 24, h: 16, accent: '#8fb8c8',
      amb: '后堂是阴凉的青砖地，冰台化出的水顺着砖缝走，竹匾上还挂着今早的鱼。',
      clerk: ['今早的，还带着湖里的凉气。', '腌的要等三天，鲜的现在就能做。', '秤就在案板边上，自己看。'],
      spots: [
        { label: '冰台', title: '碎冰压着的银鱼', text: '一层碎冰、一层银鱼，冰面反着木格窗漏进来的光。鱼眼睛还是亮的。',
          acts: [A('摸一下碎冰', 'mood', 3, 'click', '指尖一凉，暑气退了半截'), A('帮着翻冰', 'stamina', 3, 'bag', '把鱼翻了个面，袖口湿了一小块'), A('问鱼的来路', 'knowledge', 4, 'screen', '店员指了指墙上的华湖水路小图')] },
        { label: '风干架', title: '一排风干鱼', text: '竹竿横过半间屋，五条鱼被穿成一样的高低，风从天井下来，它们一起轻轻晃。',
          acts: [A('数一数', 'knowledge', 2, 'click', '五条，其中一条尾巴缺了个角'), A('听摆动的声', 'mood', 4, 'bag', '竹竿吱呀，像船上的动静'), A('帮忙收一条', 'stamina', 4, 'bag', '踮脚取下最边上那条')] },
        { label: '账台', title: '带水渍的老账本', text: '木账台的角被磨圆了，摊开的账本上有几处被水洇过的字，写着今日的湖获。',
          acts: [A('翻一页', 'knowledge', 3, 'screen', '上一页记着去年今日，也是五条'), A('拨一下算盘', 'mood', 3, 'click', '算珠声音很脆'), A('替店员记账', 'stamina', 2, 'bag', '添了一行小字，被夸写得端正')] }
      ]
    },
    craft: {
      name: '华城文创', en: 'HUACHENG CRAFTS', w: 24, h: 16, accent: '#d4678f',
      amb: '一整面墙的明信片，画着城门、三座桥和夜里的河灯；油墨味混着木头的味道。',
      clerk: ['那张三桥的是新印的。', '印章可以自己盖，别盖歪了。', '书签在竹筒里，随便挑。'],
      spots: [
        { label: '明信片墙', title: '落华城十二景', text: '十二张明信片斜插在麻绳上，从庙门排到久稻河；角落那张画的是雪天的胜天桥。',
          acts: [A('挑一张看背面', 'knowledge', 4, 'screen', '背面印着一行小字：赠来过落华城的人'), A('把歪的扶正', 'mood', 3, 'click', '整排看起来齐了'), A('数桥', 'knowledge', 2, 'bag', '三座，形制还都不一样')] },
        { label: '印章台', title: '六枚铜木印章', text: '红印泥盒敞着，六枚印章分别刻着城门、荷灯、糖画、石桥、灯笼与一句「我在落华城等你」。',
          acts: [A('盖一个在纸角', 'mood', 5, 'click', '盖了个城门，朱红很正'), A('辨印文', 'knowledge', 3, 'screen', '认出最末一枚是行书'), A('擦干净印面', 'stamina', 2, 'bag', '把印面蹭得发亮')] },
        { label: '拓印台', title: '湿纸与棕刷', text: '石板上压着一张湿纸，棕刷搁在旁边，是拿来拓桥碑上的字的。',
          acts: [A('轻拍一下湿纸', 'mood', 3, 'click', '字口慢慢显出来'), A('读碑文', 'knowledge', 5, 'screen', '记下一行「绝江桥，重修于甲辰」'), A('帮忙压平', 'stamina', 3, 'bag', '把纸角压得服帖')] }
      ]
    },
    soup: {
      name: '落华汤铺', en: 'LUOHUA SOUP', w: 24, h: 16, accent: '#d99b1f',
      amb: '两口砂锅在小灶上咕嘟，药膳格子一格一格排着，白气把檐下那串金铃熏得发暗。',
      clerk: ['汤要慢慢等，急不得。', '今天这锅放了三片姜。', '长凳随便坐，碗自己端。'],
      spots: [
        { label: '砂锅灶', title: '两口咕嘟的砂锅', text: '左边清汤、右边浓汤，锅盖边一开一合地吐气，灶膛里的火是暗红的。',
          acts: [A('掀开一线', 'stamina', 3, 'click', '热气扑了满脸'), A('闻一闻', 'mood', 4, 'bag', '姜和骨头的味道分得清'), A('看火候', 'knowledge', 3, 'screen', '学会看锅盖缝里的气')] },
        { label: '药膳架', title: '九格木药屉', text: '九个抽屉，每个上都贴着泛黄的小签：陈皮、党参、玉竹、干姜……拉开来有干燥的草木香。',
          acts: [A('认药签', 'knowledge', 5, 'screen', '记住了陈皮和玉竹的样子'), A('拉开一格', 'mood', 3, 'click', '抽屉滑得很顺'), A('帮忙归位', 'stamina', 3, 'bag', '把错位的两格换了回来')] },
        { label: '长凳', title: '磨亮的条凳', text: '两条长凳面对面，中间一张矮桌，桌面上有几圈碗底留下的浅痕。',
          acts: [A('坐一会儿', 'stamina', 5, 'bag', '腿歇过来了'), A('听邻桌闲话', 'mood', 4, 'screen', '听见有人说明天有庙会'), A('擦桌面', 'stamina', 2, 'click', '把水痕抹掉了')] }
      ]
    },
    painting: {
      name: '糖画摊', en: 'SUGAR PAINTING', w: 22, h: 15, accent: '#e888a8',
      amb: '青石板台面被糖抹得发亮，小铜锅里的糖浆冒着细泡，转盘指针还在慢慢转。',
      clerk: ['转到什么画什么，不许挑。', '别碰石板，烫。', '糖凝了就能起，等一息。'],
      spots: [
        { label: '石板台', title: '会走线的铜勺', text: '铜勺在青石板上走，糖浆落成一条不断的细线，龙身刚转出半个弯。',
          acts: [A('看勺走完', 'mood', 5, 'screen', '一气呵成，尾巴收得漂亮'), A('猜图形', 'knowledge', 3, 'click', '猜是兔子，结果是个灯笼'), A('帮忙递竹签', 'stamina', 3, 'bag', '签子正好压在糖线中点')] },
        { label: '转盘', title: '六格彩绘转盘', text: '六格画着龙、兔、鱼、荷灯、城门和糖葫芦，指针停在两格之间，还在晃。',
          acts: [A('拨一下指针', 'mood', 4, 'click', '转了三圈，停在荷灯'), A('数格子', 'knowledge', 2, 'bag', '六格，少一格才画着桥'), A('擦转盘', 'stamina', 2, 'bag', '把糖渍擦干净了')] },
        { label: '成品架', title: '插着的糖画', text: '一排糖画插在草靶上，透光看过去是琥珀色，最边上那支的兔耳朵缺了一角。',
          acts: [A('对着灯看', 'mood', 4, 'screen', '糖壳里透出一点金'), A('数成品', 'knowledge', 2, 'click', '七支，三支是龙'), A('扶稳草靶', 'stamina', 2, 'bag', '草靶不再晃了')] }
      ]
    },
    dough: {
      name: '面人摊', en: 'DOUGH FIGURINE', w: 22, h: 15, accent: '#4b8fb5',
      amb: '彩面盒一格格开着，竹签架上站着一排小人，案板上还留着半团没捏完的面。',
      clerk: ['颜色自己配，别混太多。', '那个戴官帽的捏了半炷香。', '面干了就定住了。'],
      spots: [
        { label: '彩面盒', title: '六色小面团', text: '六格木盒里各卧着一团面，红黄绿蓝紫白，表面盖着湿布防干。',
          acts: [A('掀开湿布', 'mood', 3, 'click', '颜色比想象中更亮'), A('辨色', 'knowledge', 3, 'screen', '认出赭石是从红里调的'), A('揉一小团', 'stamina', 3, 'bag', '揉得圆圆的，手心染了点蓝')] },
        { label: '竹签架', title: '一排面人', text: '五个面人插在竹签上：官帽的、披风的、抱荷灯的、提灯笼的，还有一个没上色。',
          acts: [A('看官帽褶', 'knowledge', 4, 'screen', '帽翅是两片薄面压的'), A('替没上色的挑色', 'mood', 4, 'click', '挑了竹青'), A('摆正竹签', 'stamina', 2, 'bag', '五个排成一条线')] },
        { label: '案板', title: '半团没捏完的面', text: '案板上有半团面、一把竹刀和几粒芝麻大小的面点，看得出本来要捏只猫。',
          acts: [A('补个尾巴', 'mood', 5, 'bag', '猫忽然像了'), A('学用竹刀', 'knowledge', 3, 'screen', '学会压出一道细纹'), A('收拢案板', 'stamina', 2, 'click', '碎面都归到一处')] }
      ]
    },
    lantern: {
      name: '荷灯摊', en: 'RIVER LANTERN', w: 22, h: 15, accent: '#c05b86',
      amb: '纸荷灯一盏盏码在竹架上，糊纸台上摊着没干透的花瓣，浅水盆里浮着两盏试灯的。',
      clerk: ['放河灯往东走，桥下那片水稳。', '蜡烛别插歪。', '写愿的纸条在竹筒里。'],
      spots: [
        { label: '竹架', title: '二十盏纸荷灯', text: '五瓣粉纸一层层粘出荷花的样子，中心一点烛座，竹架隔成四层，每层五盏。',
          acts: [A('数一数', 'knowledge', 2, 'click', '四层，每层五盏'), A('摸纸边', 'mood', 4, 'bag', '纸边浆糊还没全干'), A('取一盏看看', 'stamina', 2, 'bag', '轻得几乎没有重量')] },
        { label: '水盆', title: '两盏试灯的荷灯', text: '浅水盆里浮着两盏，烛火把水面照出一圈晃动的暖黄，倒影跟着水纹碎了又聚。',
          acts: [A('看倒影', 'mood', 5, 'screen', '灯光在水里散成一小片星'), A('拨一下水', 'stamina', 2, 'click', '两盏碰在一起又分开'), A('记下烛座做法', 'knowledge', 3, 'screen', '原来是用一小片竹托')] },
        { label: '愿条竹筒', title: '一筒手写纸条', text: '竹筒里卷着许多细纸条，有的只写两个字，有的写满一行，墨色深浅都不一样。',
          acts: [A('抽一张读', 'mood', 4, 'screen', '写着「愿明年还来」'), A('也写一张', 'knowledge', 3, 'bag', '写了句很轻的话卷好放回去'), A('理齐纸条', 'stamina', 2, 'bag', '竹筒看着整齐多了')] }
      ]
    },
    dang: {
      name: '迂龙大排档', en: 'YULONG GRAND RESTAURANT', w: 30, h: 20, accent: '#ffb46a',
      amb: '金龙红柱、重檐金字匾，八盏大红灯笼一路挂进后堂；明档后厨三口锅的火一直没停。跑堂的收了菜单，把灯笼又调亮了一格。',
      clerk: ['三黄鸡 32，今天刚出的。', '客栈里边请，楼上还有座。', '灯笼底下那桌刚空。'],
      spots: [
        { label: '盘龙红柱', title: '两根金龙红柱', text: '重檐金字匾底下两根盘龙红柱，石狮蹲在门边，八盏大红灯笼一串挂到里头；和迂龙路本店是同一套老字号排场。',
          acts: [A('数灯笼', 'knowledge', 2, 'bag', '八盏，一路挂进去'), A('看盘龙纹', 'knowledge', 3, 'screen', '鳞是一片片刻的'), A('摸摸石狮', 'mood', 3, 'click', '被摸得发亮')] },
        { label: '明档后厨', title: '火一直没停的灶台', text: '玻璃后面三口锅，三黄鸡挂在明档，师傅颠勺的火苗窜得老高，今日爆款写着 32 元一份。',
          acts: [A('看一轮颠勺', 'mood', 4, 'screen', '火苗跟着锅走'), A('闻一下', 'stamina', 3, 'bag', '香味盖过一切'), A('读今日爆款', 'knowledge', 2, 'screen', '三黄鸡 32，今天刚出的')] },
        { label: '圆桌区', title: '灯笼底下的圆桌', text: '十几张圆桌铺着红布，转盘中间压着菜单，塑料凳随意歪着，楼上还有雅座。',
          acts: [A('坐下歇会儿', 'stamina', 5, 'bag', '灯笼在头顶晃'), A('转一下转盘', 'mood', 3, 'click', '转得很顺'), A('翻菜单', 'knowledge', 2, 'screen', '菜名一个比一个气派')] }
      ]
    },
    bun: {
      name: '陶氏华门小笼', en: 'TAO SHI XIAO LONG', w: 26, h: 17, accent: '#d9a026',
      amb: '三层竹蒸笼摞得比人还高，白气把梁上的老字号匾熏出一层温润的黄。',
      clerk: ['一屉十八个褶，少一个都不算。', '擀面案别靠太近，粉会飞。', '顶层刚起，小心烫。'],
      spots: [
        { label: '蒸笼塔', title: '三层竹蒸笼', text: '竹篾编得极密，每层边上都有磨得发亮的提耳；顶盖掀开一线，白气直往梁上走。',
          acts: [A('数褶子', 'knowledge', 5, 'screen', '真的十八个'), A('掀开一线', 'mood', 4, 'click', '白气扑了一脸'), A('端下一层', 'stamina', 4, 'bag', '比看着沉')] },
        { label: '擀面案', title: '撒粉的长案', text: '案板上一层薄粉，擀面杖横在中间，边上排着六个小剂子，每个都圆得差不多。',
          acts: [A('试着擀一张', 'stamina', 3, 'click', '擀成了椭圆，店员笑了'), A('看剂子', 'knowledge', 3, 'screen', '原来每个都称过'), A('拍掉手上的粉', 'mood', 3, 'bag', '掌心留下一点麦香')] },
        { label: '老字号匾', title: '被熏黄的一块匾', text: '「陶氏华门」四个金字边角发暗，匾下方挂着一块小木牌，记着这家开了多少年。',
          acts: [A('读小木牌', 'knowledge', 4, 'screen', '算下来比城门还早几年'), A('擦匾边', 'stamina', 2, 'bag', '金边亮了一小块'), A('听店员讲旧事', 'mood', 5, 'screen', '从前蒸笼要挑到河边去洗')] }
      ]
    },
    haw: {
      name: '落华城特色糖葫芦', en: 'CANDIED HAWTHORN', w: 22, h: 15, accent: '#4caf7d',
      amb: '熬糖的小铜锅亮得能照见人，草靶上插着刚挂好糖壳的串，空气里是焦糖和山楂的酸。',
      clerk: ['糖壳要趁脆吃。', '别拿最外头那串，风大。', '熬到起小泡就够了。'],
      spots: [
        { label: '熬糖锅', title: '起小泡的糖浆', text: '铜锅里的糖浆从大泡熬到细泡，颜色刚好是浅琥珀，锅沿挂着一圈将凝未凝的糖。',
          acts: [A('看火候', 'knowledge', 4, 'screen', '学会看泡由大转小'), A('闻焦糖', 'mood', 4, 'bag', '甜里带一点点焦'), A('搅半圈', 'stamina', 3, 'click', '糖浆拉出一条细丝')] },
        { label: '草靶', title: '六串糖葫芦', text: '草靶上六串，糖壳薄厚各不相同，最里那串挂得最匀，灯光穿过去是透亮的红。',
          acts: [A('对灯看糖壳', 'mood', 5, 'screen', '像六盏小小的红灯'), A('数山楂', 'knowledge', 2, 'click', '每串四颗'), A('取一串', 'stamina', 2, 'bag', '竹签有点扎手')] },
        { label: '石板', title: '试糖的青石板', text: '一小块青石板上抹了油，滴着三摊凝住的糖，用来试今天的糖脆不脆。',
          acts: [A('敲一下', 'mood', 4, 'click', '清脆一声，糖是脆的'), A('比三摊颜色', 'knowledge', 3, 'screen', '第三摊火候最好'), A('刮干净石板', 'stamina', 2, 'bag', '石板又亮了')] }
      ]
    },
    tangyuan: {
      name: '落华城汤圆', en: 'LUOHUA TANGYUAN', w: 22, h: 15, accent: '#4fb8d8',
      amb: '铜锅里的汤圆浮浮沉沉，糯米粉案上撒着薄粉，碗柜里一摞青花碗码得齐。',
      clerk: ['浮起来再等一息。', '馅今天换芝麻了。', '团圆牌是自己写的，别笑。'],
      spots: [
        { label: '铜锅', title: '浮沉的汤圆', text: '六颗白汤圆在锅里慢慢打转，浮上来又沉下去一点，水面被顶出一圈圈细纹。',
          acts: [A('数浮起的', 'knowledge', 3, 'screen', '四颗浮了，两颗还差一息'), A('看水纹', 'mood', 4, 'bag', '一圈叠一圈'), A('轻轻推一勺', 'stamina', 2, 'click', '锅底的都没粘')] },
        { label: '粉案', title: '撒粉的糯米案', text: '案上摊着一块揉好的糯米团，旁边一格芝麻馅，竹刀切出的剂子排得整整齐齐。',
          acts: [A('搓一颗', 'stamina', 4, 'bag', '搓得不算圆，但没裂'), A('看馅料', 'knowledge', 3, 'screen', '芝麻里拌了猪油和糖'), A('拍掉粉', 'mood', 3, 'click', '袖口白了一片')] },
        { label: '青花碗柜', title: '一摞青花碗', text: '碗柜里十二只青花碗，碗底都画着同一枝兰花，最上面那只 edge 有个小缺口。',
          acts: [A('数碗', 'knowledge', 2, 'click', '十二只，缺一只凑齐一桌'), A('看兰花纹', 'mood', 4, 'screen', '每只的兰叶走向都不太一样'), A('摞稳', 'stamina', 3, 'bag', '一摞碗稳稳当当')] }
      ]
    },
    wine: {
      name: '落花米酿', en: 'LUOHUA RICE WINE', w: 24, h: 16, accent: '#5b4fb3',
      amb: '陶坛沿墙堆到腰高，红布封口一盏盏压着，酒旗靠在门边，空气里有淡淡的甜。',
      clerk: ['封着的别动，要等节气。', '试饮的是最矮那坛。', '落花时节那批还剩两坛。'],
      spots: [
        { label: '陶坛架', title: '三层陶坛', text: '木架三层，每层四只陶坛，红布封口上的纸签写着不同的节气，最下一层颜色最深。',
          acts: [A('读纸签', 'knowledge', 5, 'screen', '认出「霜降」「惊蛰」「落花」'), A('数坛', 'knowledge', 2, 'click', '十二只，空着一格'), A('扶正一坛', 'stamina', 3, 'bag', '坛底重新落稳')] },
        { label: '试饮台', title: '小酒盏与提勺', text: '竹提勺搁在坛口，两只小酒盏并排放着，其中一只还剩半盏浅琥珀色的酒。',
          acts: [A('闻一闻', 'mood', 4, 'bag', '米香比酒气先到'), A('辨成色', 'knowledge', 3, 'screen', '清亮不浑，是新酿'), A('摆正酒盏', 'stamina', 2, 'click', '两只并成一条线')] },
        { label: '酒旗', title: '靠在门边的酒旗', text: '一面褪成浅紫的布旗，写着「釀」字，边角被风磨出了毛边，杆头挂着一小串干花。',
          acts: [A('摸布边', 'mood', 3, 'bag', '布已经很软了'), A('认字', 'knowledge', 3, 'screen', '是「釀」，不是「酒」'), A('把旗扶正', 'stamina', 2, 'bag', '旗面展开了一半')] }
      ]
    },
    tea: {
      name: '木语茶室', en: 'MUYU TEAHOUSE', w: 26, h: 18, accent: '#3f6b4a',
      amb: '两层茶楼的一层堂屋，木格窗把竹影切碎在地上，炭炉上的水刚起蟹眼。',
      clerk: ['二楼靠窗，看得见三桥。', '水刚开，别急着冲。', '今天的是雨前。'],
      spots: [
        { label: '茶案', title: '一整套粗陶茶器', text: '长条木案上排着壶、公道、六只小杯，杯底还留着上一泡的茶痕。',
          acts: [A('认茶器', 'knowledge', 5, 'screen', '分清了公道与品杯'), A('端起一杯', 'mood', 4, 'bag', '温温的，香很淡'), A('帮忙归位', 'stamina', 2, 'bag', '六只杯排成两行')] },
        { label: '竹影窗', title: '被切碎的竹影', text: '窗外的竹子被木格窗切成一格一格，风一过，地上的影子跟着挪，像水里晃的网。',
          acts: [A('看一会儿', 'mood', 5, 'screen', '心跟着慢下来'), A('数窗格', 'knowledge', 2, 'click', '四乘三，十二格'), A('推开半扇', 'stamina', 2, 'bag', '风进来得更敞了')] },
        { label: '楼梯', title: '通向二楼的木梯', text: '十三级木梯，每级中间都被踩得凹了一点，扶手尽头能看见二楼的一角灯笼。',
          acts: [A('数台阶', 'knowledge', 3, 'click', '十三级'), A('摸扶手', 'mood', 3, 'bag', '木头被摸得发亮'), A('上两级看看', 'stamina', 3, 'screen', '真能望见胜天桥的碑亭')] }
      ]
    },
    coffee: {
      name: 'M-Coffee 麦芬咖啡', en: 'M-COFFEE LUOHUA', w: 24, h: 16, accent: '#e0b878',
      amb: '古镇里的一间现代分店：暖灯、玻璃柜台、磨豆机，窗外仍是青瓦与灯笼。',
      clerk: ['古镇店有限定杯套。', '靠窗那桌能看见城门。', '豆子今天换了新的。'],
      spots: [
        { label: '玻璃柜台', title: '当季限定杯套', text: '柜里除了蛋糕，还压着一叠印着落华城三桥的纸杯套，只在这家分店发。',
          acts: [A('看杯套', 'knowledge', 3, 'screen', '三座桥画成了三色线'), A('挑一块蛋糕', 'mood', 4, 'bag', '最后一块是栗子味的'), A('帮忙补货', 'stamina', 3, 'bag', '托盘摆齐了')] },
        { label: '磨豆机', title: '会响一阵的机器', text: '铜色磨豆机每隔一会儿响一阵，豆仓里深浅不一，接豆的抽屉还带着温度。',
          acts: [A('听那一阵', 'mood', 3, 'click', '声音短促，屋里更静了'), A('看豆色', 'knowledge', 4, 'screen', '烘焙度比别家浅一点'), A('拉出抽屉', 'stamina', 2, 'bag', '抽屉有点沉')] },
        { label: '靠窗座', title: '看得见城门的桌', text: '一张小圆桌两把椅，窗外正好是对街的红灯笼城门，玻璃上映着屋里的暖灯。',
          acts: [A('坐下来', 'stamina', 5, 'bag', '歇得很舒服'), A('看城门', 'mood', 5, 'screen', '灯笼一整排一起晃'), A('擦桌面', 'stamina', 2, 'click', '玻璃映得更清楚了')] }
      ]
    },
    books: {
      name: '博参书舍', en: 'BOCAN BOOKS', w: 26, h: 17, accent: '#5fb39a',
      amb: '六排旧书架把光切成一条条，窗下两条长凳，纸页味很重，翻书声比说话声多。',
      clerk: ['可以拆了塑封翻，别折角。', '落华城地方志在第三排。', '梯子自己挪。'],
      spots: [
        { label: '书架', title: '六排旧书', text: '书脊高矮不齐，颜色都褪成灰蓝与土黄，第三排夹着几册线装的地方志。',
          acts: [A('找地方志', 'knowledge', 5, 'screen', '翻到一张久稻河旧图'), A('数排', 'knowledge', 2, 'click', '六排，每排两层'), A('把书脊推齐', 'stamina', 3, 'bag', '一整排看着顺了')] },
        { label: '长凳', title: '窗下两条长凳', text: '凳面被坐得发亮，中间小几上摊着一本翻到一半的书，书页用一枚铜书签压着。',
          acts: [A('接着读两段', 'knowledge', 4, 'screen', '读到一段桥的修造记'), A('坐一会儿', 'stamina', 4, 'bag', '屋里很静'), A('挪凳子', 'stamina', 2, 'click', '让出半扇窗的光')] },
        { label: '铜书签', title: '一枚压页的铜签', text: '巴掌长的铜片，刻着一支兰草，边缘磨得圆，背面有个小小的「博」字。',
          acts: [A('看背面', 'knowledge', 3, 'screen', '是书舍自己刻的'), A('掂一掂', 'mood', 3, 'bag', '比看着压手'), A('夹回原页', 'stamina', 2, 'bag', '页角没折')] }
      ]
    },
    academy: {
      name: '华城书房', en: 'HUACHENG ACADEMY', w: 30, h: 20, accent: '#8a3b2f',
      amb: '红砖高墙里的一进院：书楼、戏台、竹径与茶案，纸窗把天光滤成很淡的一层。',
      clerk: ['戏曲演出在西侧小台。', '院内可以自己走，别踩竹笋。', '茶案上的水随便添。'],
      spots: [
        { label: '书楼', title: '两层藏书楼', text: '一层格子门半开，二层栏杆后是密密的书架，檐下挂着「渊迂文化遗产」的小匾。',
          acts: [A('读匾下小字', 'knowledge', 5, 'screen', '记下修葺年份'), A('数栏杆柱', 'knowledge', 2, 'click', '十一根'), A('推半扇门', 'stamina', 3, 'bag', '门轴很沉，只开了一线')] },
        { label: '戏台', title: '院里的小戏台', text: '红绸后幕、朱柱、黛瓦小檐，台前摆着七条长凳，台上空着，只留一支立式话筒架。',
          acts: [A('看后台一角', 'mood', 4, 'screen', '挂着两件未收的戏衣'), A('认瓦当', 'knowledge', 4, 'screen', '瓦当是莲纹'), A('摆正长凳', 'stamina', 3, 'bag', '七条排成两列')] },
        { label: '竹径', title: '院东的一小片竹', text: '青石板小径穿过竹丛，石缝里有苔，尽头是一方小池，水面浮着两片落叶。',
          acts: [A('走一小段', 'stamina', 4, 'bag', '石面微凉'), A('看竹节', 'knowledge', 3, 'screen', '新竹的节上还带白粉'), A('听风过竹', 'mood', 5, 'screen', '一整片一起响了一遍')] }
      ]
    },
    inn: {
      name: '洛华客栈', en: 'LUOHUA INN', w: 30, h: 20, accent: '#b62026',
      amb: '两层朱楼的堂屋：账台、八仙桌、通二层的木梯，一整排宫灯把梁架照得发暖。',
      clerk: ['二楼雅间还空着两间。', '灯笼天黑才点，这会儿是常亮的。', '行李可以寄在账台。'],
      spots: [
        { label: '账台', title: '挂着钥匙的账台', text: '账台后一整面钥匙板，木牌上写着房号，最下面几格空着；台上摊着登记簿与一盏小灯。',
          acts: [A('看钥匙板', 'knowledge', 4, 'screen', '房号按天干排'), A('翻登记簿', 'knowledge', 3, 'screen', '昨日住客来自三座不同的城'), A('把木牌摆正', 'stamina', 2, 'bag', '一排牌子齐了')] },
        { label: '八仙桌', title: '四张八仙桌', text: '桌面各有细密的木纹，配着长凳，中间那张摆了一壶茶和四只没动过的杯。',
          acts: [A('坐一会儿', 'stamina', 5, 'bag', '腿终于歇过来'), A('听大堂闲话', 'mood', 4, 'screen', '有人说夜里河灯最好看'), A('添一盏茶', 'stamina', 3, 'click', '壶还温着')] },
        { label: '木梯', title: '通向雅间的楼梯', text: '十六级木梯折上半层，扶手尽头挂着一串小宫灯，二楼栏杆外能望见落华灯市的一角。',
          acts: [A('数台阶', 'knowledge', 3, 'click', '十六级，中间有个平台'), A('看灯串', 'mood', 5, 'screen', '五盏小灯一起晃'), A('上到平台', 'stamina', 3, 'bag', '望见了灯市的牌坊')] }
      ]
    }
  };

  /* 摊位 → 店内 key，及出店后落在落华城的哪一站 */
  const BOOTH_MAP = {
    '华湖鱼获': 'fish', '华城文创': 'craft', '落华汤铺': 'soup', '糖画摊': 'painting',
    '面人摊': 'dough', '荷灯摊': 'lantern', '迂龙大排档': 'dang', '陶氏华门小笼': 'bun',
    '落华城特色糖葫芦': 'haw', '落华城汤圆': 'tangyuan', '落花米酿': 'wine'
  };
  const SOON_MAP = {
    '🍵 木语茶室 · 两层茶楼（店内下一轮开放）': 'tea',
    '☕ M-Coffee 麦芬咖啡（店内下一轮开放）': 'coffee',
    '📖 博参书舍 · 可坐下阅读（店内下一轮开放）': 'books',
    '🏮 洛华客栈（店内下一轮开放）': 'inn'
  };
  const EXIT_POS = {
    fish: [22, 9], craft: [30, 9], soup: [38, 9], painting: [46, 9], dough: [54, 9],
    lantern: [62, 9], dang: [59, 20], bun: [30, 17], haw: [38, 17], tangyuan: [45, 17],
    wine: [35, 56], tea: [24, 47], coffee: [24, 37], books: [24, 59], inn: [87, 16],
    academy: [50, 40]
  };
  const KEY_BY_ID = id => id.slice(3);



  /* ==================================================================
     迂龙大排档落华城分号：重檐 / 盘龙柱 / 明档 / 圆桌区专属构件
     与迂龙路本店同一套老字号规格，不套小吃摊的炭炉小件
     ================================================================== */
  function dangPillar(x, y, h, flip, t) {         /* 盘龙红柱（店内版） */
    const w = 14, G = C.gold, G2 = '#d9a026';
    R(x + 2, y + 3, w, h, 'rgba(20,4,4,.35)');
    R(x, y, w, h, '#e0554a');
    for (let j = 0; j < h; j += 3) R(x, y + j, w, 3, 'rgba(124,17,22,' + (j / h * .68).toFixed(2) + ')');
    R(x + 1, y, 2, h, '#ff8a72'); R(x + w - 3, y, 2, h, '#5c0d12');
    R(x - 3, y + h - 7, w + 6, 7, C.stone); R(x - 3, y + h - 7, w + 6, 2, C.stoneLite);
    R(x - 3, y, w + 6, 6, '#b08a2e'); R(x - 3, y, w + 6, 2, G2);
    const segs = 54;
    for (let i = 0; i < segs; i++) {
      const k = i / segs, yy = y + 8 + k * (h - 16);
      const xx = x + w / 2 + SIN(k * Math.PI * 4 + (flip ? 1.2 : 0)) * (w * .36);
      R(xx - 1.6, yy, 3.2, 2, i % 5 === 0 ? G2 : (i % 2 ? G : '#d29a22'));
      if (i % 4 === 0) R(xx + (i % 8 ? 2 : -4), yy + 1, 2, 1, '#a8761a');
    }
    const hx = x + w / 2 + (flip ? -3 : 3), hy = y + 10;
    R(hx - 3, hy - 3, 7, 5, G); R(hx - 4, hy - 6, 2, 3, '#d29a22'); R(hx + 3, hy - 6, 2, 3, '#d29a22');
    CIRC(hx - 1, hy - 1, .9, '#3a1a05'); CIRC(hx + 2, hy - 1, .9, '#3a1a05');
    L(hx - 4, hy + 1, hx - 8, hy - 1, G2, 1); L(hx + 5, hy + 1, hx + 9, hy + 3, G2, 1);
    for (let q = 0; q < 3; q++) {
      const yy = y + 24 + q * (h - 44) / 2;
      R(x - 3 + (q % 2 ? w + 1 : 0), yy, 4, 1, G);
    }
  }
  function dangBigPlaque(x, y, w, t) {             /* 黑底金字重檐匾 */
    R(x - 4, y - 4, w + 8, 30, '#3a220c'); FR(x - 4, y - 4, w + 8, 30, C.gold, 2);
    R(x, y, w, 22, '#171008');
    TXT('迂 龙 大 排 档', x + w / 2, y + 2, 12, C.goldLite, 'center', true);
    TXT('YULONG GRAND RESTAURANT', x + w / 2, y + 15, 5, '#c9a650', 'center');
    /* 匾上小重檐 */
    R(x - 8, y - 10, w + 16, 6, '#8a5a12'); R(x - 8, y - 10, w + 16, 2, C.gold);
    for (let i = 0; i < w + 16; i += 6) CIRC(x - 8 + i + 2, y - 6, 1.2, '#d8a52f');
    R(x - 10, y - 13, w + 20, 3, '#6d4210');
    CIRC(x + w / 2, y - 15, 2.4, C.gold);
    R(x, y + 26, w, 2, 'rgba(255,220,150,' + (.05 + SIN(t * 1.6) * .025).toFixed(3) + ')');
  }
  function dangLantern(x, y, t, word) {           /* 大红灯笼（店内版） */
    const r = 6;
    CIRC(x, y, r * 2.6, 'rgba(255,190,80,.10)');
    R(x - 1, y - r - 8, 2, 8, '#8a6a20');
    CIRC(x, y, r + 2, '#a11a1e'); CIRC(x, y, r, '#d8322e');
    CIRC(x - r * .3, y - r * .2, r * .45, 'rgba(255,190,140,.35)');
    R(x - r - 1, y - 2, r * 2 + 2, 1, C.gold); R(x - r - 1, y + 1, r * 2 + 2, 1, C.gold);
    TXT(word || '宴', x, y - 4, 7, '#d9a026', 'center', true);
    R(x - 1, y + r, 2, 5, C.gold);
    for (let k = 0; k < 3; k++) L(x - 2 + k * 2, y + r + 4, x - 2 + k * 2 + SIN(t * 3 + k) * 1.5, y + r + 9, '#e8a83a', 1);
  }
  function dangLion(x, y, flip) {                 /* 石狮 */
    R(x - 7, y + 8, 14, 8, C.stone); R(x - 8, y + 6, 16, 3, C.stoneLite);
    CIRC(x, y + 2, 6.5, C.stone); CIRC(x, y + 2, 5, C.stoneLite);
    CIRC(x - 2.4, y, 1.2, C.stoneDark); CIRC(x + 2.4, y, 1.2, C.stoneDark);
    CIRC(x, y + 4, 2.2, '#c9c2ad');
    for (let k = 0; k < 4; k++) CIRC(x - 4 + k * 2.6, y - 4 + (k % 2) * 1.4, 2, C.stone);
    R(x - (flip ? 2 : 6), y + 6, 5, 8, C.stoneLite);
  }
  function dangTable(x, y, t, idx) {              /* 红布圆桌 + 转盘 + 凳 */
    CIRC(x, y, 19, '#8f1d22'); CIRC(x, y, 17, '#b62026');
    CIRC(x, y, 11, '#a51e22'); CIRC(x, y, 9.4, '#d8c9a8');
    CIRC(x, y, 8.6, '#efe4cb');
    for (let k = 0; k < 8; k++) { const a1 = k * Math.PI / 4; CIRC(x + Math.cos(a1) * 16, y + Math.sin(a1) * 16, 1.2, 'rgba(255,220,150,.30)'); }
    /* 转盘上的菜 */
    bowl(x - 4, y - 2, 3.4, '#e8c9a0', t);
    CIRC(x + 4, y + 2, 3, '#d9a05a');
    R(x + 1, y - 6, 5, 2, C.paper);
    /* 四周塑料凳 */
    for (let k = 0; k < 4; k++) {
      const a1 = k * Math.PI / 2 + .4;
      const sx = x + Math.cos(a1) * 22, sy = y + Math.sin(a1) * 20;
      R(sx - 3, sy - 2, 6, 4, k % 2 ? '#4b8fb5' : '#d99b1f');
    }
    if (idx % 3 === 0) lantern(x, y - 26, 3.6, t + idx, C.lantern);
  }


  /* ==================================================================
     地面陈设：把俯视地板「填满」，每家不同的一套，不是随机撒碎件
     坐标是相对房间宽高的比例，避开细看点、顾客与出口
     ================================================================== */
  function rug(x, y, w, h, col, time) {                 /* 编织席 / 地毯 */
    R(x, y, w, h, col);
    FR(x + 1, y + 1, w - 2, h - 2, 'rgba(138,59,47,.42)', 1);
    FR(x + 4, y + 4, w - 8, h - 8, 'rgba(217,180,91,.34)', 1);
    for (let i = 0; i < w - 8; i += 5)
      L(x + 5 + i, y + 5, x + 5 + i, y + h - 5, 'rgba(255,255,255,.055)', 1);
    for (let j = 0; j < h - 8; j += 5)
      L(x + 5, y + 5 + j, x + w - 5, y + 5 + j, 'rgba(80,50,40,.10)', 1);
    for (let k = 0; k < 5; k++) CIRC(x + w * (.2 + k * .15), y + h / 2, 2.4, 'rgba(217,180,91,.30)');
    R(x + 2, y + h - 2, w - 4, 2, 'rgba(255,255,255,.10)');
  }
  function crate(x, y, col, time) {                      /* 木箱：十字加固 */
    R(x, y, 26, 20, col || '#a5713f');
    FR(x + 1, y + 1, 24, 18, 'rgba(93,42,34,.55)', 1);
    L(x + 2, y + 2, x + 24, y + 18, 'rgba(93,42,34,.30)', 1);
    L(x + 24, y + 2, x + 2, y + 18, 'rgba(93,42,34,.30)', 1);
    R(x + 2, y + 2, 22, 2, 'rgba(255,255,255,.20)');
    R(x, y + 17, 26, 2, 'rgba(60,40,28,.32)');
  }
  function basket(x, y, time) {                          /* 竹筐：编织纹 */
    CIRC(x + 9, y + 10, 9, '#c2a26c'); CIRC(x + 9, y + 10, 7, '#d6bd8c');
    for (let k = 0; k < 5; k++) L(x + 3 + k * 3, y + 4, x + 3 + k * 3, y + 16, 'rgba(140,105,60,.34)', 1);
    for (let k = 0; k < 4; k++) L(x + 3, y + 5 + k * 3.4, x + 15, y + 5 + k * 3.4, 'rgba(140,105,60,.30)', 1);
    CIRC(x + 9, y + 8, 5, '#8a6b4a');
    R(x + 5, y + 1, 8, 2, C.gold);
  }
  function bucket(x, y, time) {                          /* 木桶 + 铁箍 + 水光 */
    R(x, y, 14, 18, '#8a6b4a');
    CIRC(x + 7, y + 2, 7, '#a5764e'); CIRC(x + 7, y + 2, 5.4, 'rgba(43,86,89,.78)');
    for (let k = 0; k < 3; k++) L(x + 1, y + 5 + k * 5, x + 13, y + 5 + k * 5, 'rgba(70,55,40,.38)', 1);
    R(x, y + 5, 14, 2, '#5d6673'); R(x, y + 14, 14, 2, '#5d6673');
    L(x + 3, y + 1, x + 11, y + 3, 'rgba(160,215,205,.28)', 1);
  }
  function stool(x, y, col, time) {                      /* 矮凳 / 方凳 */
    R(x - 9, y - 5, 18, 10, col || '#a5713f');
    R(x - 9, y - 5, 18, 2, 'rgba(255,255,255,.24)');
    FR(x - 8, y - 4, 16, 8, 'rgba(93,42,34,.38)', 1);
    R(x - 8, y + 5, 3, 6, '#6f482f'); R(x + 5, y + 5, 3, 6, '#6f482f');
  }
  function smallTable(x, y, time, cloth) {               /* 小方桌 + 桌上物 */
    R(x - 16, y - 9, 32, 18, '#a5713f');
    FR(x - 15, y - 8, 30, 16, 'rgba(93,42,34,.45)', 1);
    R(x - 16, y - 9, 32, 2, 'rgba(255,255,255,.26)');
    if (cloth) { R(x - 12, y - 6, 24, 12, cloth); R(x - 12, y - 6, 24, 1, 'rgba(255,255,255,.34)'); }
    bowl(x - 5, y - 1, 3.4, '#f2e4c4', time);
    CIRC(x + 6, y, 3, '#b9873f');
    R(x - 9, y + 9, 3, 7, '#6f482f'); R(x + 6, y + 9, 3, 7, '#6f482f');
  }
  function lowShelf(x, y, w, time) {                     /* 矮货架：两层 + 杂物 */
    R(x, y, w, 22, C.wood4);
    for (let r = 0; r < 2; r++) {
      R(x + 1, y + r * 11, w - 2, 2, C.wood3);
      for (let i = 0; i < Math.floor((w - 6) / 8); i++) {
        const px = x + 4 + i * 8;
        R(px, y + r * 11 - 7, 6, 7, ['#c2a26c', '#8a6b4a', '#e8ddc2', '#4b8fb5'][(i + r) % 4]);
        R(px, y + r * 11 - 7, 6, 1, 'rgba(255,255,255,.26)');
      }
    }
    R(x - 2, y - 2, w + 4, 3, C.wood3);
  }
  function potPlant(x, y, time, plum) {                  /* 盆栽：梅枝 / 竹 */
    R(x - 8, y + 6, 16, 12, '#8a6b4a'); R(x - 9, y + 4, 18, 3, '#a5713f');
    CIRC(x, y + 4, 7, '#5b4a3a');
    if (plum) {
      L(x, y + 4, x - 3, y - 14, '#5d2a22', 2); L(x - 2, y - 6, x + 7, y - 12, '#5d2a22', 1);
      for (let k = 0; k < 5; k++) CIRC(x - 5 + (k * 7) % 13, y - 14 + (k * 5) % 9, 2.2, '#d4678f');
    } else {
      for (let k = -1; k <= 1; k++) { L(x + k * 2, y + 4, x + k * 5 + SIN(time + k) * 1.5, y - 16 - Math.abs(k) * 3, '#3f6b4a', 2);
        for (let j = 0; j < 3; j++) L(x + k * 4, y - 4 - j * 4, x + k * 4 + 5, y - 7 - j * 4, '#4c7a4a', 1); }
    }
  }
  function stoneStool(x, y) {                            /* 石鼓凳 */
    CIRC(x, y, 9, C.stone); CIRC(x, y, 7, C.stoneLite);
    FR(x - 5, y - 5, 10, 10, 'rgba(111,108,96,.42)', 1);
    CIRC(x, y, 2.4, 'rgba(111,108,96,.40)');
  }
  function lampStand(x, y, time) {                       /* 落地宫灯 */
    R(x - 2, y + 2, 4, 18, C.wood2); R(x - 8, y + 18, 16, 3, C.wood2);
    R(x - 7, y - 14, 14, 16, '#8f1d22'); FR(x - 6, y - 13, 12, 14, C.gold, 1);
    R(x - 4, y - 11, 8, 11, 'rgba(255,220,150,.24)');
    CIRC(x, y - 6, 12, 'rgba(255,200,110,' + (.04 + SIN(time * 2) * .015).toFixed(3) + ')');
    R(x - 9, y - 17, 18, 3, C.gold);
  }
  function floorFan(x, y, time) {                        /* 落地折扇 / 立屏 */
    R(x - 12, y - 2, 24, 16, C.paper); FR(x - 11, y - 1, 22, 14, C.wood2, 1);
    for (let k = 0; k < 6; k++) L(x, y + 12, x - 10 + k * 4, y, 'rgba(140,110,70,.34)', 1);
    L(x - 10, y + 6, x + 10, y + 6, 'rgba(90,110,100,.28)', 1);
    R(x - 13, y + 14, 26, 3, C.wood2);
  }

  const FURNISH = {
    fish:  { rug: ['#6b7e86', .30, .62, .40, .22], items: [
      ['basket',.20,.70],['basket',.26,.76],['bucket',.72,.68],['crate',.62,.78],
      ['stool',.46,.72],['lowShelf',.10,.86,64],['stone',.80,.84],['pot',.88,.62],
      ['table',.40,.84],['lamp',.14,.62]] },
    craft: { rug: ['#7a6a9c', .28, .60, .44, .24], items: [
      ['lowShelf',.08,.86,72],['lowShelf',.66,.86,72],['table',.40,.78],['stool',.33,.84],
      ['stool',.49,.84],['crate',.20,.70],['basket',.76,.70],['pot',.12,.62],
      ['fan',.60,.66],['lamp',.90,.68]] },
    soup:  { rug: ['#8a6b4a', .27, .62, .46, .20], items: [
      ['table',.34,.76],['table',.66,.76],['stool',.26,.80],['stool',.42,.84],
      ['stool',.58,.84],['stool',.74,.80],['bucket',.12,.70],['lowShelf',.10,.88,60],
      ['pot',.88,.66],['lamp',.86,.82]] },
    painting: { rug: ['#b87f8f', .28, .62, .44, .22], items: [
      ['table',.42,.78],['stool',.30,.82],['basket',.68,.72],['crate',.76,.82],
      ['pot',.12,.66],['fan',.18,.88],['lamp',.88,.66],['lowShelf',.62,.88,56]] },
    dough: { rug: ['#7a8fa8', .28, .62, .44, .22], items: [
      ['table',.40,.78],['stool',.30,.84],['stool',.52,.84],['lowShelf',.08,.86,60],
      ['basket',.70,.72],['crate',.78,.82],['pot',.12,.64],['lamp',.88,.68]] },
    lantern: { rug: ['#9a6b86', .28, .62, .44, .22], items: [
      ['basket',.20,.70],['basket',.28,.78],['lowShelf',.64,.86,64],['table',.44,.78],
      ['stool',.36,.86],['crate',.78,.72],['pot',.12,.66],['lamp',.88,.66],['fan',.58,.64]] },
    dang:  { rug: ['#7a6a4a', .30, .58, .40, .20], items: [
      ['lamp',.12,.62],['lamp',.88,.62],['crate',.10,.84],['basket',.90,.84],
      ['pot',.08,.56],['pot',.92,.56],['stone',.20,.86],['stone',.80,.86]] },
    bun:   { rug: ['#a5713f', .28, .62, .44, .22], items: [
      ['table',.36,.78],['stool',.26,.84],['stool',.48,.84],['crate',.68,.72],
      ['basket',.76,.80],['bucket',.12,.72],['lowShelf',.10,.88,66],['pot',.88,.64],
      ['fan',.62,.64],['lamp',.90,.82]] },
    haw:   { rug: ['#6f8b6a', .28, .62, .44, .22], items: [
      ['table',.40,.78],['stool',.30,.84],['basket',.70,.72],['crate',.78,.82],
      ['pot',.12,.66],['lamp',.88,.66],['lowShelf',.60,.88,56],['stone',.20,.70]] },
    tangyuan: { rug: ['#5b8fa0', .28, .62, .44, .22], items: [
      ['table',.40,.78],['stool',.30,.84],['stool',.52,.84],['lowShelf',.08,.86,60],
      ['bucket',.74,.72],['crate',.82,.82],['pot',.12,.64],['lamp',.88,.68]] },
    wine:  { rug: ['#6a5aa0', .28, .60, .44, .22], items: [
      ['crate',.18,.72],['crate',.26,.80],['table',.46,.78],['stool',.38,.86],
      ['stool',.56,.86],['basket',.74,.72],['lowShelf',.66,.88,64],['pot',.10,.62],
      ['fan',.86,.64],['lamp',.90,.82]] },
    tea:   { rug: ['#5d7a5a', .26, .60, .48, .24], items: [
      ['table',.38,.76],['table',.66,.76],['stool',.28,.82],['stool',.48,.84],
      ['stool',.58,.84],['stool',.76,.82],['pot',.10,.64],['pot',.90,.64],
      ['fan',.14,.86],['lamp',.88,.84]] },
    coffee:{ rug: ['#8a6b4a', .28, .62, .44, .22], items: [
      ['table',.36,.76],['table',.66,.76],['stool',.26,.82],['stool',.46,.84],
      ['stool',.58,.84],['stool',.76,.82],['lowShelf',.08,.86,60],['pot',.90,.64],
      ['lamp',.12,.64]] },
    books: { rug: ['#6a7a8a', .26, .60, .48, .24], items: [
      ['lowShelf',.08,.86,70],['lowShelf',.62,.86,70],['table',.44,.76],
      ['stool',.34,.84],['stool',.54,.84],['crate',.18,.70],['fan',.84,.64],
      ['lamp',.12,.64],['pot',.90,.82]] },
    academy: { rug: ['#8a6b4a', .28, .58, .44, .22], items: [
      ['table',.36,.74],['table',.64,.74],['stool',.26,.80],['stool',.46,.82],
      ['stool',.56,.82],['stool',.76,.80],['pot',.10,.60],['pot',.90,.60],
      ['stone',.18,.86],['stone',.82,.86],['fan',.50,.64],['lamp',.12,.82],['lamp',.88,.82]] },
    inn:   { rug: ['#8f1d22', .26, .58, .48, .24], items: [
      ['table',.30,.70],['table',.50,.70],['table',.70,.70],['stool',.24,.78],
      ['stool',.40,.78],['stool',.60,.78],['stool',.76,.78],['crate',.12,.84],
      ['basket',.88,.84],['pot',.10,.60],['pot',.90,.60],['lamp',.14,.72],['lamp',.86,.72]] }
  };

  function furnish(g, k, time) {
    const f = FURNISH[k]; if (!f) return;
    const { x, y, w, h } = g;
    if (f.rug) {
      const [col, rx, ry, rw, rh] = f.rug;
      rug(x + w * rx, y + h * ry, w * rw, h * rh, col, time);
    }
    f.items.forEach((it, i) => {
      const px = x + w * it[1], py = y + h * it[2];
      switch (it[0]) {
        case 'basket': basket(px, py, time); break;
        case 'bucket': bucket(px, py, time); break;
        case 'crate': crate(px, py, null, time); break;
        case 'stool': stool(px, py, null, time); break;
        case 'table': smallTable(px, py, time, i % 3 === 0 ? '#b62026' : null); break;
        case 'lowShelf': lowShelf(px, py, it[3], time); break;
        case 'pot': potPlant(px, py, time, i % 2 === 0); break;
        case 'stone': stoneStool(px, py); break;
        case 'lamp': lampStand(px, py, time); break;
        case 'fan': floorFan(px, py, time); break;
      }
    });
  }


  /* ==================================================================
     ① 房间硬装（每家不同的进深与开间，但同一套老店语言）
     ================================================================== */
  function room(g, k, time) {
    const { x, y, w, h, kit } = g;
    const ac = kit.accent;
    /* 地面由 tile 层画 lhiFloor；这里压一层室内地毯与光影 */
    R(x + 12, y + h - 46, w - 24, 36, 'rgba(90,60,45,.10)');
    for (let i = 0; i < w - 24; i += 9)
      L(x + 12 + i, y + h - 46, x + 12 + i, y + h - 10, 'rgba(255,255,255,.045)', 1);
    /* 上墙：青砖墙裙 + 粉墙 + 踢脚 */
    R(x, y, w, 28, '#c9c1ac');
    R(x, y + 12, w, 16, C.wall);
    for (let j = x; j < x + w; j += 14) L(j, y + 12, j, y + 28, 'rgba(120,110,90,.14)', 1);
    R(x, y + 8, w, 3, C.wood4); R(x, y + 27, w, 2, C.wood4);
    /* 朱漆梁架：只在上半段做短柱与斗拱，不再用通高柱把屋子切成栅栏 */
    beam(x, y + 30, w, time);
    for (let i = 20; i < w - 16; i += 62) {
      R(x + i, y + 37, 4, 26, C.wood2);
      R(x + i + 1, y + 37, 1, 26, 'rgba(255,220,180,.14)');
      R(x + i - 3, y + 44, 10, 4, C.wood3);
      CIRC(x + i + 2, y + 63, 1.6, C.gold);
    }
    /* 侧墙墙裙与挂轴：左右各一段木格 + 两幅小挂轴 */
    [-1, 1].forEach(sgn => {
      const wx = sgn < 0 ? x + 2 : x + w - 20;
      R(wx, y + 40, 18, 34, C.wall2);
      for (let q = 0; q < 4; q++) L(wx + 2 + q * 4, y + 42, wx + 2 + q * 4, y + 72, 'rgba(120,95,60,.20)', 1);
      R(wx, y + 40, 18, 2, C.wood4); R(wx, y + 72, 18, 2, C.wood4);
    });
    /* 木格窗（上墙开两扇，中间的留匾） */
    lattice(x + 12, y + 2, Math.min(48, w / 5), 22, time);
    lattice(x + w - 12 - Math.min(48, w / 5), y + 2, Math.min(48, w / 5), 22, time);
    /* 金边匾 */
    if (k !== 'dang') {
      const pw = Math.min(120, Math.max(72, kit.name.length * 12 + 24));
      plaque(x + w / 2 - pw / 2, y + 3, pw, kit.name.length > 7 ? kit.name.slice(0, 6) : kit.name, kit.en, time);
    }
    /* 宫灯一排 */
    const n = Math.max(3, Math.round(w / 68));
    for (let i = 0; i < n; i++) lantern(x + 24 + i * (w - 48) / Math.max(1, n - 1), y + 50, 4, time, i * .9);
    /* 后墙条案与博古架（每店都有一处「压墙」的家具，但内容由 KIT 覆盖） */
    R(x + 8, y + h - 74, w - 16, 5, C.wood3);
    R(x + 8, y + h - 74, w - 16, 1, 'rgba(255,255,255,.24)');
    /* 地面陈设：每家一套，铺在俯视地板的中下部 */
    furnish(g, k, time);
    /* 墙角石灯 / 水缸 / 花盆 */
    R(x + 5, y + h - 40, 12, 20, C.stone); R(x + 4, y + h - 42, 14, 3, C.stoneLite);
    R(x + w - 17, y + h - 36, 12, 16, '#6f8b86');
    CIRC(x + w - 11, y + h - 36, 6, 'rgba(43,86,89,.70)');
    for (let k2 = 0; k2 < 3; k2++) CIRC(x + w - 16 + k2 * 5, y + h - 39 + SIN(time + k2) * .6, 2.2, '#e9a6be');
    /* 门帘（进来的那一侧） */
    R(x + w / 2 - 18, y + h - 30, 36, 30, 'rgba(20,14,12,.20)');
    R(x + w / 2 - 16, y + h - 30, 8, 28, C.red2);
    R(x + w / 2 + 8, y + h - 30, 8, 28, C.red2);
    R(x + w / 2 - 16, y + h - 30, 32, 2, C.gold);
  }

  /* ==================================================================
     ② 每家专属陈设（KIT.paint）
     ================================================================== */
  const PAINT = {
    fish(g, t) {
      const { x, y, w, kit } = g;
      /* 冰台 */
      R(x + 26, y + 78, 86, 34, '#6f482f'); R(x + 28, y + 80, 82, 30, '#7fa9bb');
      for (let i = 0; i < 44; i++) R(x + 30 + (i * 13) % 78, y + 82 + (i * 7) % 26, 2, 1, 'rgba(255,255,255,.55)');
      for (let i = 0; i < 4; i++) {
        const fx = x + 34 + i * 19, fy = y + 88 + (i % 2) * 5;
        CIRC(fx + 6, fy + 4, 5, '#b9cdd2'); R(fx - 3, fy + 4, 4, 1, '#8fa9b0');
        CIRC(fx + 9, fy + 3, 1, C.ink); R(fx + 1, fy + 1, 9, 1, 'rgba(255,255,255,.55)');
      }
      /* 风干架 */
      L(x + w - 116, y + 60, x + w - 20, y + 60, C.wood3);
      for (let i = 0; i < 5; i++) {
        const fx = x + w - 110 + i * 20, sw = SIN(t * 1.1 + i) * 1.4;
        L(fx + sw, y + 60, fx + sw, y + 66, '#c9b487');
        R(fx - 4 + sw, y + 66, 9, 6, '#9fb2a8'); R(fx - 5 + sw, y + 67, 2, 4, '#7e968d');
        CIRC(fx + 1 + sw, y + 68, 1, C.ink);
      }
      /* 账台 */
      R(x + 24, y + g.h - 92, 62, 20, C.wood3);
      R(x + 26, y + g.h - 90, 58, 6, C.paper);
      for (let k = 0; k < 5; k++) L(x + 30, y + g.h - 88 + k, x + 78 - k * 4, y + g.h - 88 + k, 'rgba(90,70,50,.30)', 1);
      steam(x + 32, y + 82, 70, t, 0, .3, 0);
    },
    craft(g, t) {
      const { x, y, w } = g;
      /* 麻绳明信片墙 */
      for (let r = 0; r < 3; r++) {
        L(x + 18, y + 66 + r * 30, x + w - 18, y + 66 + r * 30, '#c9b487');
        for (let i = 0; i < 6; i++) {
          const px = x + 24 + i * ((w - 56) / 6), py = y + 68 + r * 30;
          R(px, py, 20, 15, '#f2e7cc'); FR(px, py, 20, 15, 'rgba(120,95,60,.45)', 1);
          R(px + 1, py + 1, 18, 6, ['#8fb8c8', '#d4678f', '#d9b45b', '#4c7a4a', '#7a6a9c', '#c8443a'][(i + r) % 6]);
          L(px + 2, py + 9, px + 18, py + 9, 'rgba(90,70,50,.32)', 1);
          L(px + 2, py + 12, px + 13, py + 12, 'rgba(90,70,50,.24)', 1);
          R(px + 8, py - 2, 3, 2, C.wood3);
        }
      }
      /* 印章台 */
      R(x + w - 92, y + g.h - 92, 68, 20, C.wood3);
      for (let i = 0; i < 6; i++) {
        const px = x + w - 88 + i * 11;
        R(px, y + g.h - 100, 5, 9, i % 2 ? C.wood4 : '#a5713f');
        R(px - 1, y + g.h - 102, 7, 2, C.gold);
      }
      CIRC(x + w - 34, y + g.h - 85, 6, '#b5342c');
      /* 拓印台 */
      R(x + 22, y + g.h - 88, 50, 16, C.stone);
      R(x + 25, y + g.h - 85, 44, 11, '#d8d2c0');
      for (let k = 0; k < 4; k++) L(x + 28 + k * 10, y + g.h - 83, x + 28 + k * 10, y + g.h - 76, 'rgba(60,55,48,.36)', 1);
    },
    soup(g, t) {
      const { x, y, w } = g;
      /* 小灶 + 双砂锅 */
      R(x + 30, y + 92, 92, 30, '#5b4535');
      for (let i = 0; i < 2; i++) {
        const px = x + 40 + i * 46;
        CIRC(px + 12, y + 92, 13, '#8a5b3c'); CIRC(px + 12, y + 92, 11, '#a5764e');
        R(px, y + 90, 24, 3, '#6f482f'); R(px + 8, y + 77, 8, 3, '#c6a26e');
        CIRC(px + 12, y + 90, 6, '#d9a05a');
        for (let k = 0; k < 5; k++) R(px + 4 + k * 4, y + 106, 3, 2, k % 2 ? '#e2564d' : '#f2a03c');
      }
      steam(x + 42, y + 80, 84, t, 6, .34, .2);
      /* 九格药屉 */
      R(x + w - 92, y + 66, 70, 54, C.wood3);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const px = x + w - 89 + c * 23, py = y + 69 + r * 17;
        R(px, py, 20, 14, C.wood4); FR(px + 1, py + 1, 18, 12, C.gold, 1);
        R(px + 7, py + 10, 6, 2, C.paper); CIRC(px + 10, py + 6, 1.4, C.gold);
      }
      /* 长凳矮桌 */
      R(x + 28, y + g.h - 72, 70, 6, C.wood3);
      R(x + 26, y + g.h - 60, 74, 4, C.wood3);
      for (let i = 0; i < 2; i++) bowl(x + 44 + i * 30, y + g.h - 78, 5, '#e8c9a0', t);
    },
    painting(g, t) {
      const { x, y, w } = g;
      /* 青石板糖画台 */
      R(x + 24, y + 78, 96, 42, '#5b6660');
      R(x + 24, y + 78, 96, 2, 'rgba(255,255,255,.28)');
      for (let k = 0; k < 24; k++) R(x + 28 + (k * 17) % 88, y + 83 + (k * 11) % 32, 2, 1, 'rgba(255,255,255,.10)');
      const ph = (t * .2) % 1, span = 62;
      for (let k = 0; k <= Math.floor(ph * 38); k++) {
        const q = k / 38, qx = x + 44 + q * span, qy = y + 98 + SIN(q * 9) * 8;
        R(qx, qy, 2, 2, '#e8b757');
        if (k % 6 === 0) R(qx, qy - 1, 1, 1, '#fff0c0');
      }
      const px2 = x + 44 + ph * span, py2 = y + 98 + SIN(ph * 9) * 8;
      L(px2 + 2, py2 - 5, px2 + 9, py2 - 11, '#c9a26a'); CIRC(px2 + 1, py2, 2.4, '#d9a05a');
      /* 熬糖铜锅 */
      CIRC(x + 26, y + 104, 9, '#b9873f'); CIRC(x + 26, y + 104, 7, '#d9a05a');
      for (let k = 0; k < 6; k++) CIRC(x + 22 + (k * 3) % 9, y + 101 + (k * 5) % 6, .9, 'rgba(255,245,200,.65)');
      /* 转盘 */
      const tx = x + w - 44, ty = y + 92;
      CIRC(tx, ty, 19, C.paper); CIRC(tx, ty, 17, '#e9ddc0');
      for (let k = 0; k < 6; k++) {
        const a1 = k * Math.PI / 3 + t * .12;
        L(tx, ty, tx + Math.cos(a1) * 17, ty + Math.sin(a1) * 17, 'rgba(140,110,70,.40)', 1);
        CIRC(tx + Math.cos(a1 + .5) * 12, ty + Math.sin(a1 + .5) * 12, 2.4,
          ['#c8443a', '#4b8fb5', '#d9b45b', '#4c7a4a', '#d4678f', '#7a6a9c'][k]);
      }
      CIRC(tx, ty, 2.2, '#b5342c');
      /* 成品草靶 */
      R(x + w - 74, y + g.h - 92, 34, 20, '#b09a68');
      for (let i = 0; i < 6; i++) {
        const bx = x + w - 70 + i * 5, by = y + g.h - 96 + (i % 3) * 2;
        L(bx, by + 18, bx, by - 4, '#d8c9a8');
        for (let k = 0; k < 4; k++) { CIRC(bx, by + 14 - k * 4, 2.6, '#c8443a'); CIRC(bx - .8, by + 13 - k * 4, .8, 'rgba(255,235,200,.85)'); }
      }
    },
    dough(g, t) {
      const { x, y, w } = g;
      /* 六色面盒 */
      R(x + 22, y + 80, 72, 24, C.wood3);
      const cols = ['#e2564d', '#d99b1f', '#4caf7d', '#4b8fb5', '#7a6a9c', '#f2dc9e'];
      for (let i = 0; i < 6; i++) {
        const px = x + 24 + i * 12;
        R(px, y + 82, 10, 20, C.wood4);
        CIRC(px + 5, y + 92, 4, cols[i]); CIRC(px + 3.6, y + 90.6, 1.2, 'rgba(255,255,255,.45)');
      }
      R(x + 22, y + 78, 72, 3, '#d8d2c0');
      /* 竹签架面人 */
      R(x + w - 96, y + 76, 76, 6, C.wood3);
      for (let i = 0; i < 5; i++) {
        const px = x + w - 90 + i * 15, py = y + 58;
        R(px + 3, py + 8, 1, 18, '#d8c9a8');
        CIRC(px + 3.5, py + 6, 3.4, '#f0dcbc');
        R(px, py + 9, 7, 9, cols[(i + 2) % 6]);
        R(px + 1, py + 3, 5, 3, i % 2 ? C.ink : '#b5342c');
        CIRC(px + 2.6, py + 5.6, .8, C.ink); CIRC(px + 4.6, py + 5.6, .8, C.ink);
      }
      /* 案板 */
      R(x + 30, y + g.h - 88, 66, 18, '#d8c9a8');
      CIRC(x + 52, y + g.h - 80, 7, '#f4ead2');
      L(x + 42, y + g.h - 86, x + 74, y + g.h - 86, C.wood3);
      for (let i = 0; i < 5; i++) CIRC(x + 68 + (i % 3) * 6, y + g.h - 82 + Math.floor(i / 3) * 6, 2.6, '#f4ead2');
      /* 捏面的手 */
      const pinch = (SIN(t * 2.2) + 1) / 2;
      L(x + 92, y + g.h - 78, x + 98 - pinch * 2, y + g.h - 84, '#e8c9a8');
      L(x + 104, y + g.h - 78, x + 99 + pinch * 2, y + g.h - 84, '#e8c9a8');
      CIRC(x + 98.5, y + g.h - 85, 2, '#e2564d');
    },
    lantern(g, t) {
      const { x, y, w } = g;
      /* 竹架四层 */
      for (let r = 0; r < 4; r++) {
        const ry = y + 62 + r * 22;
        R(x + 20, ry + 14, w - 40, 3, C.wood3);
        for (let i = 0; i < 5; i++) {
          const px = x + 30 + i * ((w - 70) / 5), py = ry + 6;
          for (let k = 0; k < 5; k++) {
            const a1 = k * Math.PI * 2 / 5;
            CIRC(px + Math.cos(a1) * 4, py + Math.sin(a1) * 3, 2.8, k % 2 ? '#f2b6cd' : '#f7d9e4');
          }
          CIRC(px, py, 1.8, '#ffdc8c');
        }
      }
      R(x + 20, y + 58, 3, 88, C.wood3); R(x + w - 23, y + 58, 3, 88, C.wood3);
      /* 浅水盆 */
      R(x + 26, y + g.h - 82, 62, 26, '#6f8b86');
      R(x + 28, y + g.h - 79, 58, 20, C.water);
      for (let k = 0; k < 5; k++) R(x + 30 + SIN(t * 1.8 + k) * 4, y + g.h - 76 + k * 3, 52, 1, 'rgba(160,215,205,.20)');
      for (let i = 0; i < 2; i++) {
        const px = x + 42 + i * 24;
        for (let k = 0; k < 5; k++) { const a1 = k * Math.PI * 2 / 5; CIRC(px + Math.cos(a1) * 5, y + g.h - 70 + Math.sin(a1) * 4, 3.4, '#f2b6cd'); }
        CIRC(px, y + g.h - 70, 2, '#ffdc8c');
        for (let k = 1; k <= 8; k += 3) R(px - 5, y + g.h - 68 + k, 10, 1, 'rgba(255,220,140,.20)');
      }
      /* 愿条竹筒 + 糊纸台 */
      R(x + w - 52, y + g.h - 78, 14, 22, '#a5713f');
      for (let k = 0; k < 5; k++) L(x + w - 49 + k * 2.4, y + g.h - 78, x + w - 50 + k * 2, y + g.h - 86, C.paper, 1);
      R(x + w - 34, y + g.h - 74, 24, 12, '#e9ddc0');
      for (let k = 0; k < 3; k++) CIRC(x + w - 29 + k * 7, y + g.h - 70, 2.4, '#e9a6be');
    },
    dang(g, t) {
      const { x, y, w, h } = g;
      /* 黑底金字重檐匾压在梁下，与迂龙路本店同一块招牌 */
      dangBigPlaque(x + w / 2 - 78, y + 34, 156, t);
      /* 八盏大红灯笼一路挂进后堂 */
      for (let i = 0; i < 8; i++)
        dangLantern(x + 26 + i * (w - 52) / 7, y + 74 + (i % 2) * 4, t + i * .5, i % 2 ? '福' : '宴');
      /* 两根盘龙红柱 + 石狮 */
      dangPillar(x + 26, y + 88, h - 132, false, t);
      dangPillar(x + w - 40, y + 88, h - 132, true, t);
      dangLion(x + 26, y + h - 44); dangLion(x + w - 26, y + h - 44, true);
      /* 明档后厨：玻璃罩 / 三口锅 / 三黄鸡 / 颠勺火苗 / 蒸汽 */
      const kx = x + 58, ky = y + 96, kw = 168, kh = 62;
      R(kx - 4, ky - 4, kw + 8, kh + 8, '#5d2a22');
      R(kx, ky, kw, kh, '#8a6b4a');
      R(kx + 3, ky + 3, kw - 6, kh - 6, 'rgba(160,205,205,.26)');
      FR(kx + 3, ky + 3, kw - 6, kh - 6, 'rgba(255,255,255,.22)', 1);
      L(kx + 5, ky + 5, kx + kw - 8, ky + kh - 6, 'rgba(255,255,255,.20)', 2);
      for (let i = 0; i < 3; i++) {
        const px = kx + 14 + i * 54;
        /* 灶眼与锅 */
        CIRC(px + 12, ky + 44, 13, '#3b3129'); CIRC(px + 12, ky + 44, 11, '#6f482f');
        CIRC(px + 12, ky + 44, 9, '#a5764e'); CIRC(px + 12, ky + 44, 6.6, '#d9a05a');
        CIRC(px + 9, ky + 42, 2, 'rgba(255,245,200,.55)');
        /* 火苗 */
        for (let k = 0; k < 4; k++) {
          const fl = Math.floor(t * 4 + k + i) % 3;
          R(px + 7 + k * 3, ky + 52 + (2 - fl), 3, fl === 1 ? 5 : 3,
            fl === 0 ? '#e2564d' : (fl === 1 ? '#f2a03c' : '#8a3b2f'));
        }
        /* 挂着的三黄鸡 */
        R(px + 10, ky + 6, 2, 14, '#c9b487');
        CIRC(px + 11, ky + 24, 7, '#e8b757'); CIRC(px + 11, ky + 24, 5.4, '#f2cd7e');
        CIRC(px + 9, ky + 22, 1.6, 'rgba(255,255,255,.45)');
        R(px + 5, ky + 29, 4, 2, '#d99b1f'); R(px + 13, ky + 29, 4, 2, '#d99b1f');
      }
      /* 掌勺的 */
      person(kx + kw - 12, ky + 30, '#8a3b2f', t, C.paper);
      L(kx + kw - 6, ky + 34, kx + kw + 2, ky + 26, '#c9a26a');
      steam(kx + 14, ky - 6, kw - 28, t, 7, .30, .3);
      /* 圆桌区：三排十二张，灯笼底下铺开 */
      const rows = 3, cols = 4;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const px = x + 82 + c * ((w - 164) / (cols - 1));
        const py = y + h - 108 + r * 34;
        dangTable(px, py, t, r * cols + c);
      }
      /* 金字横幅：今日爆款 */
      const bw = 170, bx = x + w / 2 - bw / 2, by = y + h - 34;
      R(bx - 3, by - 3, bw + 6, 20, '#8f1d22'); FR(bx - 3, by - 3, bw + 6, 20, C.gold, 1);
      TXT('今日爆款 迂龙三黄鸡 32元一份 客栈里边请', x + w / 2, by + 2, 7, C.goldLite, 'center', true);
      /* 后堂门帘与楼上雅座指示 */
      R(x + w / 2 - 22, y + h - 24, 44, 20, 'rgba(20,14,12,.22)');
      R(x + w / 2 - 20, y + h - 24, 9, 20, '#b62026');
      R(x + w / 2 + 11, y + h - 24, 9, 20, '#b62026');
      R(x + w / 2 - 20, y + h - 24, 40, 2, C.gold);
    },
    bun(g, t) {
      const { x, y, w } = g;
      /* 三层蒸笼塔 */
      const tx = x + 40, tw = 52;
      for (let tier = 0; tier < 3; tier++) {
        const ty = y + 108 - tier * 14;
        R(tx, ty, tw, 13, '#c2a26c'); R(tx, ty, tw, 2, '#e6cf9e');
        for (let k = 0; k < tw; k += 5) L(tx + k, ty + 2, tx + k, ty + 13, 'rgba(110,80,40,.30)');
        R(tx - 3, ty, 3, 13, '#8a6b4a'); R(tx + tw, ty, 3, 13, '#8a6b4a');
        FR(tx + 2, ty + 3, tw - 4, 8, 'rgba(110,80,40,.24)', 1);
      }
      R(tx + tw + 4, y + 74, 13, 5, '#c2a26c');
      for (let i = 0; i < 4; i++) {
        const px = tx + 7 + i * 12;
        CIRC(px, y + 78, 4.4, '#f4ead2'); CIRC(px, y + 77, 1.8, '#e6d4b0');
        for (let k = 0; k < 5; k++) L(px, y + 77, px + Math.cos(k * 1.3) * 4, y + 78 + Math.sin(k * 1.3) * 3, 'rgba(160,130,90,.36)');
      }
      steam(tx + 8, y + 72, tw - 12, t, 6, .36, .5);
      /* 擀面案 */
      R(x + w - 112, y + 92, 88, 22, '#d8c9a8');
      for (let k = 0; k < 12; k++) R(x + w - 108 + (k * 13) % 80, y + 94 + (k * 7) % 18, 2, 1, 'rgba(255,255,255,.45)');
      L(x + w - 104, y + 90, x + w - 38, y + 90, C.wood3);
      for (let i = 0; i < 6; i++) CIRC(x + w - 96 + i * 12, y + 103, 3.6, '#f4ead2');
      /* 老字号匾 */
      R(x + 26, y + 62, 76, 14, C.wood2); FR(x + 27, y + 63, 74, 12, C.gold, 1);
      TXT('陶氏华门', x + 64, y + 65, 8, C.goldLite, 'center', true);
      R(x + 28, y + 78, 30, 8, C.paper); TXT('老字號', x + 43, y + 79, 5, '#7a4b2c', 'center');
    },
    haw(g, t) {
      const { x, y, w } = g;
      /* 熬糖铜锅 */
      CIRC(x + 34, y + 96, 16, '#b9873f'); CIRC(x + 34, y + 96, 13, '#d9a05a');
      for (let k = 0; k < 10; k++) CIRC(x + 27 + (k * 5) % 14, y + 91 + (k * 7) % 10, 1.2, 'rgba(255,245,200,.70)');
      R(x + 18, y + 80, 32, 3, C.gold);
      L(x + 48, y + 94, x + 64, y + 86, '#c9a26a'); CIRC(x + 48, y + 94, 3, '#d9a05a');
      /* 草靶 */
      R(x + w / 2 - 12, y + 82, 24, 30, '#b09a68');
      for (let k = 0; k < 16; k++) L(x + w / 2 - 12, y + 83 + k * 1.8, x + w / 2 + 12, y + 82 + k * 1.8, 'rgba(90,70,40,.26)');
      for (let i = 0; i < 6; i++) {
        const bx = x + w / 2 - 9 + i * 3.6 + (i - 2.5) * 2, by = y + 62 + (i % 3) * 3;
        L(bx, by + 22, bx + (i - 2.5) * 1.4, by - 4, '#d8c9a8');
        for (let k = 0; k < 4; k++) {
          const mx = bx + (i - 2.5) * k * .34, my = by + 18 - k * 5;
          CIRC(mx, my, 4, '#c8443a'); CIRC(mx, my, 3.2, '#d9564a');
          CIRC(mx - 1.2, my - 1.4, 1.2, 'rgba(255,235,200,.85)');
        }
      }
      R(x + 54 + SIN(t * 1.7) * 30, y + 68, 10, 1, 'rgba(255,240,195,.45)');
      /* 试糖石板 */
      R(x + w - 58, y + 100, 40, 14, '#5b6660');
      for (let i = 0; i < 3; i++) CIRC(x + w - 50 + i * 14, y + 107, 4, i === 2 ? '#e8b757' : '#c98f42');
    },
    tangyuan(g, t) {
      const { x, y, w } = g;
      /* 铜锅 */
      const px0 = x + 34, pw = 62;
      R(px0, y + 88, pw, 26, '#b9873f'); R(px0 + 2, y + 90, pw - 4, 22, '#d9bb84');
      R(px0 - 3, y + 88, 3, 26, C.gold); R(px0 + pw, y + 88, 3, 26, C.gold);
      for (let i = 0; i < 6; i++) {
        const bx = px0 + 8 + i * 9, by = y + 98 + SIN(t * 1.6 + i * 1.3) * 2.4;
        CIRC(bx, by, 4.2, '#f7efd8'); CIRC(bx - 1.2, by - 1.2, 1.3, 'rgba(255,255,255,.85)');
        L(bx - 4, by + 2, bx + 4, by + 2, 'rgba(160,130,80,.28)');
      }
      steam(px0 + 6, y + 86, pw - 12, t, 5, .30, .8);
      /* 粉案 */
      R(x + w - 108, y + 84, 86, 24, '#d8c9a8');
      for (let k = 0; k < 16; k++) R(x + w - 104 + (k * 11) % 78, y + 86 + (k * 7) % 20, 2, 1, 'rgba(255,255,255,.55)');
      CIRC(x + w - 84, y + 94, 9, '#f4ead2');
      for (let i = 0; i < 6; i++) CIRC(x + w - 62 + (i % 3) * 9, y + 92 + Math.floor(i / 3) * 9, 3.6, '#f4ead2');
      L(x + w - 100, y + 80, x + w - 32, y + 80, C.wood3);
      /* 青花碗柜 */
      R(x + 26, y + g.h - 92, 54, 34, C.wood3);
      for (let r = 0; r < 3; r++) {
        R(x + 28, y + g.h - 88 + r * 11, 50, 2, C.wood4);
        for (let i = 0; i < 4; i++) bowl(x + 34 + i * 12, y + g.h - 90 + r * 11, 3.4, '#f7efd8', t);
      }
      /* 团圆牌 */
      R(x + w / 2 - 11, y + 62, 22, 14, '#c2a26c'); FR(x + w / 2 - 10, y + 63, 20, 12, C.wood2, 1);
      TXT('团圆', x + w / 2, y + 65, 6, C.wood2, 'center', true);
    },
    wine(g, t) {
      const { x, y, w } = g;
      /* 三层陶坛架 */
      for (let r = 0; r < 3; r++) {
        const ry = y + 96 - r * 26;
        R(x + 20, ry + 20, w - 40, 4, C.wood3);
        for (let i = 0; i < 4; i++) jar(x + 26 + i * ((w - 62) / 4), ry - 2, 18, 22,
          r === 0 ? '#8a6b4a' : (r === 1 ? '#9a7850' : '#a07c56'),
          ['霜降', '惊蛰', '落花', '清明'][i], t);
      }
      R(x + 20, y + 62, 3, 90, C.wood2); R(x + w - 23, y + 62, 3, 90, C.wood2);
      /* 试饮台 */
      R(x + 28, y + g.h - 76, 46, 14, C.wood3);
      L(x + 36, y + g.h - 76, x + 48, y + g.h - 86, '#c2a26c'); CIRC(x + 36, y + g.h - 76, 3, '#b9873f');
      for (let i = 0; i < 2; i++) { CIRC(x + 58 + i * 12, y + g.h - 72, 4.4, '#e8ddc2'); CIRC(x + 58 + i * 12, y + g.h - 72, 2.6, i ? '#f2dc9e' : '#e8ddc2'); }
      /* 酒旗 */
      R(x + w - 40, y + g.h - 96, 4, 52, C.wood3);
      R(x + w - 36, y + g.h - 94, 22, 34, '#6a5aa0');
      FR(x + w - 35, y + g.h - 93, 20, 32, 'rgba(255,255,255,.20)', 1);
      TXT('釀', x + w - 25, y + g.h - 88, 11, C.goldLite, 'center', true);
      for (let k = 0; k < 4; k++) CIRC(x + w - 43 + k * 2, y + g.h - 98, 1.6, '#d4678f');
      /* 落花 */
      for (let k = 0; k < 5; k++) {
        const ph = (t * .26 + k * .21) % 1;
        R(x + 24 + k * (w - 48) / 4 + SIN(ph * 5 + k) * 6, y + 52 + ph * (g.h - 80), 2, 1, 'rgba(212,103,143,.55)');
      }
    },
    tea(g, t) {
      const { x, y, w } = g;
      /* 竹影窗（右侧整面） */
      lattice(x + w - 92, y + 54, 76, 58, t, '#cdd8bb');
      for (let i = 0; i < 7; i++) {
        const px = x + w - 86 + i * 11, sway = SIN(t * .9 + i) * 1.4;
        L(px, y + 108, px + sway, y + 58, 'rgba(63,107,74,.45)', 2);
        for (let k = 0; k < 3; k++) L(px + sway * .6, y + 70 + k * 14, px + 7 + sway, y + 65 + k * 14, 'rgba(63,107,74,.34)', 1);
      }
      /* 投在地上的碎竹影 */
      for (let i = 0; i < 12; i++) L(x + w - 100 + i * 9, y + g.h - 46, x + w - 94 + i * 9 + SIN(t + i) * 2, y + g.h - 20, 'rgba(63,107,74,.10)', 1);
      /* 长条茶案 */
      R(x + 24, y + 96, 104, 20, C.wood3); R(x + 24, y + 96, 104, 2, 'rgba(255,255,255,.24)');
      CIRC(x + 44, y + 96, 9, '#8a6b4a'); R(x + 50, y + 90, 8, 3, '#6f482f');
      CIRC(x + 62, y + 98, 6, '#c2a26c');
      for (let i = 0; i < 6; i++) CIRC(x + 78 + (i % 3) * 13, y + 98 + Math.floor(i / 3) * 9, 4.2, '#e8ddc2');
      steam(x + 40, y + 88, 14, t, 3, .24, .3);
      /* 炭炉 */
      R(x + 30, y + g.h - 76, 20, 16, '#5b4535');
      for (let k = 0; k < 4; k++) R(x + 33 + k * 4, y + g.h - 64, 3, 3, k % 2 ? '#e2564d' : '#f2a03c');
      /* 木梯 */
      for (let i = 0; i < 9; i++) R(x + w - 30 + i * 2.4, y + g.h - 30 - i * 6, 16, 3, i % 2 ? C.wood3 : C.wood4);
      L(x + w - 32, y + g.h - 34, x + w - 10, y + g.h - 84, C.wood2, 2);
    },
    coffee(g, t) {
      const { x, y, w } = g;
      /* 现代玻璃柜台混进老屋 */
      R(x + 24, y + 92, 96, 30, '#2f3a44');
      R(x + 26, y + 94, 92, 16, '#6fa8b8');
      L(x + 28, y + 108, x + 116, y + 96, 'rgba(255,255,255,.24)', 2);
      for (let i = 0; i < 4; i++) {
        const px = x + 32 + i * 22;
        CIRC(px, y + 102, 5, ['#e0b878', '#d9a05a', '#c98f6b', '#f2dc9e'][i]);
        R(px - 5, y + 105, 10, 2, C.paper);
      }
      for (let i = 0; i < 5; i++) { R(x + 100 + i * 3, y + 96, 3, 9, '#f2e7cc'); L(x + 101 + i * 3, y + 99, x + 101 + i * 3, y + 103, '#4b8fb5', 1); }
      /* 磨豆机 */
      R(x + w - 84, y + 74, 22, 34, '#b9873f');
      CIRC(x + w - 73, y + 76, 11, '#d9bb84'); CIRC(x + w - 73, y + 76, 8, '#8a6b4a');
      R(x + w - 80, y + 98, 14, 10, '#a5713f');
      for (let k = 0; k < 5; k++) CIRC(x + w - 77 + (k * 3) % 8, y + 73 + (k * 5) % 6, 1.4, '#6f482f');
      /* 靠窗座与城门倒影 */
      CIRC(x + w - 44, y + g.h - 66, 15, '#c9b487');
      R(x + w - 52, y + g.h - 60, 3, 12, C.wood3); R(x + w - 36, y + g.h - 60, 3, 12, C.wood3);
      bowl(x + w - 44, y + g.h - 68, 3.6, '#e0b878', t);
      lattice(x + 18, y + 56, 52, 30, t);
      R(x + 22, y + 78, 44, 6, C.red2);
      for (let k = 0; k < 5; k++) CIRC(x + 26 + k * 9, y + 80, 2.2, C.lantern);
    },
    books(g, t) {
      const { x, y, w } = g;
      /* 六排书架 */
      for (let i = 0; i < 6; i++) {
        const px = x + 16 + i * ((w - 32) / 6);
        R(px, y + 60, 20, 62, C.wood4);
        for (let r = 0; r < 3; r++) {
          R(px + 1, y + 76 + r * 19, 18, 2, C.wood3);
          for (let k = 0; k < 6; k++) {
            const bh = 9 + ((i * 3 + r * 5 + k) % 4) * 2;
            R(px + 2 + k * 3, y + 76 + r * 19 - bh, 2.4, bh,
              ['#7a6a9c', '#4b8fb5', '#c05b86', '#d9b45b', '#4c7a4a', '#8a6b4a'][(i + r + k) % 6]);
          }
        }
      }
      /* 窗下长凳与小几 */
      lattice(x + w - 74, y + 56, 56, 30, t);
      R(x + 22, y + g.h - 66, 74, 6, C.wood3);
      R(x + w - 96, y + g.h - 66, 74, 6, C.wood3);
      R(x + w / 2 - 18, y + g.h - 62, 36, 4, C.wood3);
      R(x + w / 2 - 14, y + g.h - 66, 28, 5, C.paper);
      L(x + w / 2 - 12, y + g.h - 64, x + w / 2 + 12, y + g.h - 64, 'rgba(90,70,50,.30)', 1);
      R(x + w / 2 + 9, y + g.h - 70, 2, 9, C.gold);
      /* 梯子 */
      L(x + 12, y + g.h - 30, x + 24, y + 62, C.wood3, 2);
      L(x + 22, y + g.h - 30, x + 34, y + 62, C.wood3, 2);
      for (let k = 0; k < 7; k++) L(x + 13 + k * 1.5, y + g.h - 34 - k * 12, x + 25 + k * 1.5, y + g.h - 34 - k * 12, C.wood3, 1);
    },
    academy(g, t) {
      const { x, y, w } = g;
      /* 两层书楼 */
      R(x + 18, y + 54, 96, 76, '#bdae97');
      for (let k = 0; k < 9; k++) L(x + 18, y + 58 + k * 8, x + 114, y + 58 + k * 8, 'rgba(120,70,55,.16)', 1);
      R(x + 20, y + 66, 92, 26, C.wood2);
      for (let i = 0; i < 9; i++) { R(x + 22 + i * 10, y + 68, 8, 22, '#a5713f');
        for (let k = 0; k < 4; k++) L(x + 22 + i * 10, y + 72 + k * 4, x + 30 + i * 10, y + 72 + k * 4, 'rgba(90,70,50,.26)', 1); }
      R(x + 18, y + 94, 96, 4, C.wood3);
      for (let i = 0; i < 11; i++) R(x + 20 + i * 9, y + 98, 2, 10, C.wood3);
      R(x + 18, y + 108, 96, 3, C.gold);
      R(x + 42, y + 116, 48, 14, '#8a3b2f'); FR(x + 43, y + 117, 46, 12, C.gold, 1);
      TXT('渊迂文化遗产', x + 66, y + 119, 6, C.goldLite, 'center', true);
      /* 小戏台 */
      const sx = x + w - 132, sy = y + 72;
      R(sx, sy + 34, 116, 12, C.wood3); R(sx + 4, sy + 30, 108, 5, C.wood4);
      R(sx + 8, sy, 100, 30, '#8f1d22'); FR(sx + 10, sy + 2, 96, 26, C.gold, 1);
      R(sx + 4, sy - 8, 108, 8, '#3f4f52');
      for (let k = 0; k < 26; k++) L(sx + 6 + k * 4, sy - 6, sx + 6 + k * 4, sy, 'rgba(0,0,0,.18)', 1);
      R(sx + 6, sy - 12, 4, 42, C.wood); R(sx + 106, sy - 12, 4, 42, C.wood);
      for (let k = 0; k < 5; k++) lantern(sx + 16 + k * 22, sy - 4, 3, t, k);
      R(sx + 50, sy + 22, 2, 12, C.gold); CIRC(sx + 51, sy + 21, 2, C.ink);
      for (let i = 0; i < 7; i++) R(sx + 8 + (i % 4) * 28, sy + 50 + Math.floor(i / 4) * 10, 20, 4, C.wood3);
      /* 竹径与小池 */
      R(x + 18, y + g.h - 42, 110, 26, '#cfc9b4');
      for (let k = 0; k < 8; k++) L(x + 20 + k * 14, y + g.h - 42, x + 20 + k * 14, y + g.h - 16, 'rgba(120,110,90,.26)', 1);
      for (let i = 0; i < 9; i++) {
        const px = x + 24 + i * 12, sway = SIN(t * .9 + i) * 1.2;
        L(px, y + g.h - 16, px + sway, y + g.h - 86, 'rgba(63,107,74,.55)', 2);
        for (let k = 0; k < 3; k++) L(px + sway, y + g.h - 32 - k * 18, px + 6 + sway, y + g.h - 28 - k * 18, 'rgba(63,107,74,.40)', 1);
      }
      R(x + w - 78, y + g.h - 42, 58, 22, '#6f8b86'); R(x + w - 76, y + g.h - 40, 54, 18, C.water);
      for (let k = 0; k < 4; k++) R(x + w - 74 + SIN(t + k) * 4, y + g.h - 36 + k * 4, 44, 1, 'rgba(160,215,205,.20)');
      for (let k = 0; k < 2; k++) CIRC(x + w - 62 + k * 24, y + g.h - 32, 2.4, '#d9a05a');
    },
    inn(g, t) {
      const { x, y, w } = g;
      /* 账台与钥匙板 */
      R(x + 20, y + 74, 108, 26, C.wood3); R(x + 20, y + 74, 108, 3, 'rgba(255,255,255,.26)');
      R(x + 24, y + 50, 100, 22, C.wood2); FR(x + 25, y + 51, 98, 20, C.gold, 1);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
        const px = x + 27 + c * 12, py = y + 53 + r * 10;
        R(px, py, 9, 7, (r + c) % 5 === 0 ? '#5d2a22' : '#c2a26c');
        R(px + 1, py + 1, 7, 2, 'rgba(255,240,200,.35)');
        CIRC(px + 4.5, py + 6, 1, C.gold);
      }
      R(x + 34, y + 78, 30, 15, C.paper);
      for (let k = 0; k < 4; k++) L(x + 36, y + 81 + k * 3, x + 62 - k * 4, y + 81 + k * 3, 'rgba(90,70,50,.32)', 1);
      CIRC(x + 78, y + 86, 4, '#ffd98a');
      /* 四张八仙桌 */
      const seats = [[x + 44, y + 126], [x + 130, y + 126], [x + 44, y + g.h - 58], [x + 130, y + g.h - 58]];
      seats.forEach((s, i) => {
        R(s[0] - 18, s[1] - 10, 36, 20, C.wood3);
        R(s[0] - 18, s[1] - 10, 36, 2, 'rgba(255,255,255,.22)');
        for (let k = 0; k < 5; k++) L(s[0] - 16 + k * 8, s[1] - 8, s[0] - 16 + k * 8, s[1] + 8, 'rgba(90,60,40,.16)', 1);
        R(s[0] - 20, s[1] + 10, 40, 3, C.wood4);
        if (i === 0) { CIRC(s[0], s[1] - 2, 5, '#8a6b4a'); for (let k = 0; k < 4; k++) CIRC(s[0] - 10 + k * 7, s[1] + (k % 2) * 6, 3, '#e8ddc2'); }
      });
      /* 折上二层的木梯 */
      for (let i = 0; i < 12; i++) R(x + w - 54 + i * 2.6, y + g.h - 34 - i * 7, 22, 3, i % 2 ? C.wood3 : C.wood4);
      L(x + w - 58, y + g.h - 36, x + w - 28, y + 60, C.wood2, 2);
      for (let k = 0; k < 5; k++) lantern(x + w - 32 - k * 2, y + 72 + k * 16, 2.6, t, k * .7);
    }
  };

  /* ==================================================================
     ③ 动态层：浮尘 / 灯影 / 顾客 / 细看点标记
     ================================================================== */
  function motion(g, k, t) {
    const { x, y, w, h, kit } = g;
    /* 浮尘：跟着宫灯的光锥慢慢升 */
    for (let i = 0; i < 16; i++) {
      const ph = (t * .12 + i * .137) % 1;
      const px = x + 20 + (i * 61) % (w - 40), py = y + h - 20 - ph * (h - 70);
      CIRC(px + SIN(t * .8 + i) * 3, py, 1, 'rgba(255,228,170,' + ((1 - ph) * .20).toFixed(2) + ')');
    }
    /* 光锥 */
    for (let i = 0; i < 3; i++) {
      const px = x + 40 + i * (w - 80) / 2;
      R(px - 8, y + 54, 16, h - 74, 'rgba(255,220,150,.022)');
      R(px - 3, y + 54, 6, h - 74, 'rgba(255,220,150,.022)');
    }
    /* 店员 */
    person(x + w / 2 - 26, y + h - 96, kit.accent, t, C.wood2);
  }
  function customer(p, t) {
    const x = p.x * T, y = p.y * T;
    person(x, y, p.color, t + p.bob, p.hair);
    if (p.bag) { R(x + 5, y + 8, 5, 5, '#c2a26c'); L(x + 5, y + 8, x + 7, y + 5, '#8a6b4a'); }
  }
  function lookMark(p, t) {
    const x = p.x * T, y = p.y * T;
    const kit = KITS[p.key], nm = kit && kit.spots[p.idx] ? kit.spots[p.idx].label : '细看';
    const pulse = .5 + SIN(t * 2.4 + p.idx) * .5;
    CIRC(x, y, 13 + pulse * 4, 'rgba(217,180,91,' + (.05 + pulse * .06).toFixed(2) + ')');
    /* 几何放大镜，不用小字号汉字（像素字体下会糊成方块） */
    CIRC(x, y - 2, 5.4, 'rgba(93,42,34,.86)');
    CIRC(x, y - 2, 4.2, 'rgba(242,220,158,.90)');
    CIRC(x - 1.4, y - 3.4, 1.4, 'rgba(255,255,255,.85)');
    L(x + 3.6, y + 1.6, x + 7.4, y + 5.4, C.gold, 2);
    /* 头顶小牌写清细看什么 */
    const tw = Math.max(30, nm.length * 9 + 10);
    R(x - tw / 2, y - 23, tw, 12, 'rgba(93,42,34,.92)');
    FR(x - tw / 2 + 1, y - 22, tw - 2, 10, C.gold, 1);
    TXT(nm, x, y - 21, 7.5, C.goldLite, 'center', true);
    R(x - 9, y + 8, 18, 1, 'rgba(217,180,91,.55)');
  }


  /* 三个细看点绑定到本店三处实景（比例坐标），牌就贴在实物边上，
     不再随机落在空地上导致「写着账台、指的却是地毯」。 */
  const MARKS = {
    fish:     [[.18,.40],[.82,.30],[.14,.70]],
    craft:    [[.44,.38],[.82,.72],[.24,.76]],
    soup:     [[.34,.44],[.82,.38],[.30,.76]],
    painting: [[.38,.46],[.84,.46],[.44,.76]],
    dough:    [[.28,.44],[.82,.40],[.40,.78]],
    lantern:  [[.42,.38],[.32,.76],[.86,.74]],
    dang:     [[.13,.52],[.46,.36],[.60,.76]],
    bun:      [[.24,.42],[.82,.46],[.16,.68]],
    haw:      [[.18,.46],[.62,.46],[.44,.78]],
    tangyuan: [[.32,.46],[.82,.48],[.24,.78]],
    wine:     [[.44,.42],[.28,.74],[.86,.68]],
    tea:      [[.34,.46],[.84,.36],[.24,.78]],
    coffee:   [[.34,.48],[.80,.38],[.76,.76]],
    books:    [[.40,.38],[.34,.78],[.50,.76]],
    academy:  [[.36,.40],[.76,.42],[.30,.76]],
    inn:      [[.30,.40],[.46,.74],[.82,.42]]
  };
  function markTiles(k, kit) {
    const m = MARKS[k] || [[.2,.4],[.8,.4],[.5,.75]];
    return m.map(q => [Math.max(2, Math.min(kit.w - 3, Math.round(kit.w * q[0]))),
                       Math.max(4, Math.min(kit.h - 3, Math.round(kit.h * q[1])))]);
  }


  /* ==================================================================
     prop 分发
     ================================================================== */
  function prop(ctx, p, t) {
    ctx0 = ctx;
    const time = t.time || 0;
    const k = p.key, kit = KITS[k];
    if (!kit) return;
    const x = p.x * T, y = p.y * T, w = p.w * T, h = p.h * T;
    const g = { x, y, w, h, kit };
    switch (p.kind) {
      case 'lhiRoom': room(g, k, time); break;
      case 'lhiKit': if (PAINT[k]) PAINT[k](g, time); break;
      case 'lhiMotion': motion(g, k, time); break;
      case 'lhiCustomer': customer(p, time); break;
      case 'lhiLook': lookMark(p, time); break;
    }
  }

  /* ==================================================================
     build：与 world.js 的场景对象完全兼容
     ================================================================== */
  function grid(w, h, v) { const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill(v)); return g; }
  function build(id) {
    const k = KEY_BY_ID(id), kit = KITS[k];
    if (!kit) return null;
    const s = {
      id, w: kit.w, h: kit.h, ground: grid(kit.w, kit.h, 'lhiFloor'), solid: grid(kit.w, kit.h, 0),
      buildings: [], billboards: [], screens: [], decos: [], props: [], points: [], npcs: [], pickups: [],
      spawn: { x: (kit.w / 2) * T, y: (kit.h - 3) * T },
      label: kit.name + ' · 店内', indoor: true, zoom: 1.5,
      shop: { id, name: kit.name, type: 'lhi', key: k },
      floorColor: '#a49e8c', lhiKey: k
    };
    /* 四周墙 */
    for (let y2 = 0; y2 < kit.h; y2++) { s.solid[y2][0] = 1; s.solid[y2][kit.w - 1] = 1; }
    for (let x2 = 0; x2 < kit.w; x2++) { s.solid[0][x2] = 1; s.solid[kit.h - 1][x2] = 1; }
    /* 绘制层 */
    [{ kind: 'lhiRoom' }, { kind: 'lhiKit' }, { kind: 'lhiMotion' }].forEach(q =>
      s.props.push(Object.assign({ key: k, x: 0, y: 0, w: kit.w, h: kit.h }, q)));
    /* 细看点：3 个，按网格分散，避开家具大体块 */
    const chosen = markTiles(k, kit);
    chosen.forEach((c, i) => {
      s.props.push({ kind: 'lhiLook', key: k, x: c[0], y: c[1], idx: i });
      s.points.push({ id: 'lhiLook_' + k + '_' + i, type: 'lhiLook', key: k, idx: i,
        x: c[0] * T + 8, y: c[1] * T + 16, label: '细看 · ' + kit.spots[i].label });
    });
    /* 顾客 2~3 位 */
    const cols = ['#4b5680', '#7a6a9c', '#4b8fb5', '#c05b86'];
    const spots = [[8, kit.h - 4], [kit.w - 9, kit.h - 5], [Math.floor(kit.w / 2) + 5, 7]];
    spots.forEach((c0, i) => {
      /* 顾客不要站在细看标记上：在附近找一个不冲突的格 */
      const cand = [c0, [c0[0] + 3, c0[1]], [c0[0] - 3, c0[1]], [c0[0], c0[1] - 2],
        [c0[0] + 4, c0[1] - 2], [c0[0] - 4, c0[1] - 2], [c0[0] + 2, c0[1] + 1]];
      let c = null;
      for (const q of cand) {
        if (q[0] < 2 || q[0] > kit.w - 3 || q[1] < 3 || q[1] > kit.h - 2) continue;
        if (chosen.some(z => Math.abs(z[0] - q[0]) + Math.abs(z[1] - q[1]) < 3)) continue;
        c = q; break;
      }
      if (!c) return;
      s.props.push({ kind: 'lhiCustomer', key: k, x: c[0], y: c[1],
        color: cols[i % 4], hair: '#3b3b5e', bag: i % 2 === 0, bob: i * 1.3 });
    });
    /* 出口 */
    s.points.push({ id: 'lhiExit', type: 'lhiExit', key: k,
      x: (kit.w / 2) * T, y: (kit.h - 1) * T - 4, label: '离开 ' + kit.name + ' · 回落华城街上' });
    s.spawn = { x: (kit.w / 2) * T, y: (kit.h - 3) * T };
    return s;
  }

  /* ==================================================================
     沉浸式：欢迎演出 / 细看页 / 见闻图鉴
     ================================================================== */
  function ensure() {
    const d = PC.State.d();
    if (!d.lhi || typeof d.lhi !== 'object') d.lhi = { visit: {}, seen: {}, acts: 0 };
    const q = d.lhi;
    if (!q.visit) q.visit = {}; if (!q.seen) q.seen = {}; if (typeof q.acts !== 'number') q.acts = 0;
    return q;
  }
  const total = () => Object.keys(KITS).length * 3;
  const seenCount = () => Object.keys(ensure().seen).length;

  let welTimer = null;
  function onEnter(id) {
    const k = KEY_BY_ID(id), kit = KITS[k]; if (!kit) return;
    const q = ensure(); q.visit[k] = (q.visit[k] || 0) + 1;
    if (PC.State.save) PC.State.save();
    if (PC.State.logMsg) PC.State.logMsg('推门进了落华城的 ' + kit.name + '：' + kit.amb);
    let el = $('lhiWelcome');
    if (!el) {
      el = document.createElement('div'); el.id = 'lhiWelcome';
      el.innerHTML = '<div class="lhi-w-icon">入</div><div class="lhi-w-body"><b></b><small></small><em></em></div><span class="lhi-w-tip">按 A 细看</span>';
      const app = $('app') || document.body; app.appendChild(el);
    }
    el.querySelector('b').textContent = kit.name + ' · ' + kit.en;
    el.querySelector('small').textContent = kit.amb;
    el.querySelector('em').textContent = '店员：「' + kit.clerk[(q.visit[k] - 1) % kit.clerk.length] + '」';
    el.classList.remove('in', 'out'); void el.offsetWidth; el.classList.add('in');
    clearTimeout(welTimer);
    welTimer = setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); }, 4600);
    if (PC.Audio) PC.Audio.sfx('doorBell');
  }

  function look(pt) {
    const k = pt.key || KEY_BY_ID(PC.Main && PC.Main.scene ? PC.Main.scene.id : ''), kit = KITS[k];
    if (!kit) return;
    const wel = $('lhiWelcome'); if (wel) { clearTimeout(welTimer); wel.classList.remove('in'); wel.classList.add('out'); }
    const q = ensure(), key = k + ':' + pt.idx;
    const isNew = !q.seen[key]; q.seen[key] = true;
    if (PC.State.save) PC.State.save();
    if (PC.Audio) PC.Audio.sfx('bag');
    renderLook(k, pt.idx, isNew);
  }

  /* 像素拍立得：按店与细看点画出不同的「店内一角」 */
  function paintShot(cv, k, idx) {
    if (!cv) return;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx0 = ctx;
    const kit = KITS[k], ac = kit.accent;
    R(0, 0, 192, 108, '#e9dfc6');
    /* 墙面与木格 */
    R(0, 0, 192, 62, C.wall); R(0, 60, 192, 3, C.wood4);
    lattice(10, 8, 44, 40, 1);
    beam(0, 50, 192, 1);
    lantern(168, 24, 7, 1, idx);
    /* 按 idx 换主景 */
    const g = { x: 0, y: 0, w: 192, h: 108, kit };
    if (idx === 0) {
      R(64, 62, 116, 6, C.wood3);
      for (let i = 0; i < 7; i++) {
        const bh = 12 + (i % 3) * 5;
        R(68 + i * 16, 62 - bh, 12, bh, ['#8a6b4a', '#c2a26c', ac, '#d9b45b', '#4b8fb5'][i % 5]);
        R(69 + i * 16, 62 - bh + 2, 10, 2, 'rgba(255,255,255,.28)');
      }
      steam(72, 48, 100, 1, 4, .34, idx);
    } else if (idx === 1) {
      R(62, 72, 120, 8, C.wood3);
      R(66, 40, 112, 32, '#e9dfc6'); FR(66, 40, 112, 32, 'rgba(120,95,60,.42)', 1);
      for (let i = 0; i < 4; i++) {
        const px = 70 + i * 27;
        R(px, 44, 23, 24, i % 2 ? '#f2e8d0' : '#e9dfc6');
        FR(px + 1, 45, 21, 22, 'rgba(120,95,60,.30)', 1);
        L(px + 3, 60, px + 20, 56 - i * 2, 'rgba(90,110,100,.34)', 1);
        CIRC(px + 11, 50, 2.4, ac);
      }
    } else {
      R(56, 70, 130, 6, C.wood3);
      R(60, 74, 4, 22, C.wood4); R(178, 74, 4, 22, C.wood4);
      for (let i = 0; i < 5; i++) {
        const px = 74 + i * 22;
        CIRC(px, 62, 7, i % 2 ? ac : '#c2a26c');
        CIRC(px - 2, 60, 2, 'rgba(255,255,255,.42)');
        R(px - 6, 68, 12, 2, 'rgba(60,45,30,.28)');
      }
      R(70, 44, 56, 12, '#f7efd8'); FR(70, 44, 56, 12, C.gold, 1);
      TXT(kit.name.slice(0, 5), 98, 46, 7, '#7a4b2c', 'center', true);
    }
    /* 人物剪影与地面 */
    R(0, 96, 192, 12, 'rgba(90,60,45,.18)');
    person(160, 72, '#4b5680', 1, C.ink);
    /* 白边与角标 */
    ctx.fillStyle = '#f4f1e4'; ctx.fillRect(0, 0, 192, 7); ctx.fillRect(0, 98, 192, 10);
    ctx.fillStyle = '#8a6b4a'; ctx.textBaseline = 'top';
    ctx.font = 'bold 7px "Courier New","WenQuanYi Micro Hei",monospace';
    ctx.fillText(kit.name.slice(0, 8) + ' · 店内', 6, 99);
  }

  function renderLook(k, idx, isNew, msg) {
    const kit = KITS[k], def = kit.spots[idx], q = ensure();
    let h = '<div class="si-look"><div class="si-shot"><canvas id="lhiShot" width="192" height="108"></canvas>' +
      '<span class="si-shot-cap">' + U.escape(kit.name) + ' · 店内一角</span></div>';
    h += '<div class="si-head"><span class="si-kicker">落华城店内细看 · ' + (idx + 1) + '/3</span>' +
      '<b>' + U.escape(def.title) + '</b></div>';
    h += '<div class="si-amb">' + U.escape(kit.amb) + '</div>';
    h += '<p class="si-text">' + U.escape(def.text) + '</p>';
    h += '<div class="si-clerk">店员：「' + U.escape(kit.clerk[(q.visit[k] || 1) % kit.clerk.length]) + '」</div>';
    if (isNew) h += '<div class="si-new">✦ 新的落华城内景见闻已收进图鉴</div>';
    if (msg) h += '<div class="si-msg">' + U.escape(msg) + '</div>';
    h += '<div class="section-t">在这里可以做点什么</div><div class="si-acts">';
    def.acts.forEach((a, i) => {
      h += '<button class="mini si-act" data-lhiact="' + i + '" data-lhikey="' + k + '" data-lhiidx="' + idx + '">' +
        U.escape(a.l) + ' <small>' + U.escape(a.k === 'mood' ? '心情' : a.k === 'stamina' ? '体力' :
          a.k === 'knowledge' ? '学识' : '体魄') + ' +' + a.v + '</small></button>';
    });
    h += '</div><div class="ph-ops"><button class="mini" data-lhibook="1">落华城内景图鉴 · ' + seenCount() + '/' + total() + '</button>' +
      '<button class="mini" data-lhiclose="1">逛完了 · 回店里</button></div></div>';
    PC.UI.openPanel('落华城 · ' + def.label, h,
      '<span>' + U.escape(kit.name) + '</span><span>按 A 细看 · 见闻 ' + seenCount() + '/' + total() + '</span>');
    paintShot($('lhiShot'), k, idx);
  }

  function doAct(btn) {
    const k = btn.dataset.lhikey, idx = +btn.dataset.lhiidx, ai = +btn.dataset.lhiact;
    const kit = KITS[k]; if (!kit) return;
    const a = kit.spots[idx].acts[ai]; if (!a) return;
    const q = ensure(); q.acts++;
    if (PC.State.change) PC.State.change(a.k, a.v);
    if (PC.State.save) PC.State.save();
    if (PC.State.logMsg) PC.State.logMsg('在落华城 ' + kit.name + ' ' + a.l + '：' + a.m);
    try { PC.Audio.sfx(a.s); } catch (e) { }
    renderLook(k, idx, false, a.m);
    if (PC.UI.toast) PC.UI.toast(a.m);
    if (PC.UI.updateHUD) PC.UI.updateHUD();
  }

  function openBook() {
    const q = ensure();
    let h = '<div class="si-book"><div class="si-book-head">落华城推门进去过的店，都会在这里留下一行。' +
      '<b>' + seenCount() + ' / ' + total() + '</b> 处内景见闻，做过 ' + q.acts + ' 件小事。</div>';
    Object.keys(KITS).forEach(k => {
      const kit = KITS[k];
      h += '<div class="si-book-shop"><b>' + U.escape(kit.name) + '</b><span>来过 ' + (q.visit[k] || 0) + ' 次</span></div><div class="si-book-grid">';
      kit.spots.forEach((sp, i) => {
        const got = !!q.seen[k + ':' + i];
        h += '<span class="si-book-i' + (got ? ' got' : '') + '">' + (got ? '✦ ' : '· ') +
          U.escape(got ? sp.title : sp.label + '（未细看）') + '</span>';
      });
      h += '</div>';
    });
    h += '<div class="ph-ops"><button class="mini" data-lhiclose="1">合上图鉴</button></div></div>';
    PC.UI.openPanel('落华城内景图鉴', h, '<span>' + seenCount() + '/' + total() + ' 处</span><span>做过 ' + q.acts + ' 件小事</span>');
  }


  /* 迂龙大排档落华城分号：与迂龙路本店同一张菜单，四道菜可单点到手 */
  const DANG_MENU = [
    { n: '迂龙三黄鸡', en: 'TODAY SPECIAL', price: 32, eff: { mood: 14, stamina: 32 },
      note: '今日爆款 · 招牌菜，今天刚出的' },
    { n: '大排档炒面', en: 'WOK NOODLE', price: 16, eff: { mood: 8, stamina: 22 },
      note: '锅气很足，坐在塑料凳上吃' },
    { n: '烤串一把', en: 'SKEWERS', price: 16, eff: { mood: 5, stamina: 8 },
      note: '炭炉上翻两回，辣子自己加' },
    { n: '扎啤一杯', en: 'DRAFT BEER', price: 8, eff: { mood: 6, stamina: 4 },
      note: '刚接好，杯壁还挂着水珠' }
  ];
  function orderDish(i) {
    const d = DANG_MENU[i]; if (!d) return;
    const st = PC.State.d(), iid = ['lhChicken', 'lhWokNoodle', 'lhSkewers', 'lhDraftBeer'][i];
    if (st.money < d.price) {
      const m = $('lhMsg'); if (m) m.textContent = '零钱不够，跑堂的笑着摆了摆手。';
      if (PC.Audio) PC.Audio.sfx('error'); return;
    }
    PC.State.change('money', -d.price);
    PC.State.addItem(iid, 1);
    st.stats.bought = (st.stats.bought || 0) + 1;
    PC.State.logMsg('在落华城 迂龙大排档 点了 ' + d.n + ' 带走，已放进背包。');
    if (PC.Play && PC.Play.mark) { PC.Play.mark('bought'); PC.Play.mark('item', iid); }
    if (PC.State.save) PC.State.save();
    if (PC.UI.updateHUD) PC.UI.updateHUD();
    if (PC.UI.toast) PC.UI.toast('打包 ' + d.n + ' · 已放进背包（B / I 打开吃）');
    if (PC.Audio) PC.Audio.sfx('coin');
    const m = $('lhMsg');
    if (m) m.textContent = '✓ ' + d.n + ' 打包带走，已放进背包' +
      (st.bag[iid] > 1 ? '（现有 ' + st.bag[iid] + ' 份）' : '') + '；按 B / I 打开背包趁热吃。';
  }

  function boothMenu(pt) {
    const name = pt.booth || pt.label, k = BOOTH_MAP[name];
    const b = PC.LuohuaCity && PC.LuohuaCity.BOOTHS ? PC.LuohuaCity.BOOTHS[name] : null;
    if (!k || !b) { if (PC.LuohuaCity) PC.LuohuaCity.buy(pt); return; }
    const q = ensure(), kit = KITS[k];
    /* 迂龙大排档：老字号点单排面，四道菜 + 入席，不做小摊的一件外售 */
    if (k === 'dang') { dangMenu(kit, q); return; }
    function dangMenu(kit, q) {
      let h = '<div class="lh-booth"><div class="lh-booth-hero"><span class="lh-en">◈ YULONG GRAND RESTAURANT · 始创 1997 · 落华城分号</span>' +
        '<b>迂龙大排档</b><small>金龙红柱、重檐金字匾，八盏大红灯笼一路挂进后堂。今日爆款：迂龙三黄鸡 32 元一份，客栈里边请。</small></div>';
      h += '<div class="lh-note">和迂龙路本店同一张菜单，点一道带走会放进背包，按 B / I 打开吃。也可以推门进去入席 —— ' +
        '店里有盘龙红柱、明档后厨与灯笼底下的圆桌区，三个细看点按 A 打开。来过 ' +
        (q.visit.dang || 0) + ' 次，见闻已收 ' + kit.spots.filter((s, i) => q.seen['dang:' + i]).length + '/3。</div>';
      h += '<div class="section-t">今日菜单 · 跑堂的候着</div><div class="lh-booth-card">';
      DANG_MENU.forEach((d, i) => {
        const did = ['lhChicken', 'lhWokNoodle', 'lhSkewers', 'lhDraftBeer'][i];
        h += '<div class="lh-dish"><canvas class="shop-art lh-dish-art" data-art="' + did + '" title="' + U.escape(d.n) + '"></canvas>' +
          '<span><b>' + U.escape(d.n) + '</b><small>' + U.escape(d.en) + ' · ' + U.escape(d.note) + '</small></span>' +
          '<button class="mini" data-lhiorder="' + i + '">点一份带走 · ¥' + d.price + '</button></div>';
      });
      h += '</div><div class="ph-ops"><button class="mini lhi-enter" data-lhienter="dang">推门进去入席</button>' +
        '<button class="mini" data-lhclose="1">逛完了</button></div>';
      h += '<div class="lh-msg" id="lhMsg"></div></div>';
      PC.UI.openPanel('🥢 迂龙大排档 · 落华城分号', h,
        '<span>金龙红柱 · 重檐金字匾</span><span>中华老字号 · 店内已开放</span>');
    }
    let h = '<div class="lh-booth"><div class="lh-booth-hero"><span class="lh-en">◈ ' + U.escape(kit.en) + ' · 落华城店内</span>' +
      '<b>' + U.escape(kit.name) + '</b><small>' + U.escape(kit.amb) + '</small></div>';
    h += '<div class="lh-note">店里可以慢慢逛：三个「细看」点按 A 打开，' +
      '能看像素拍立得、听店员说话、做点小事；来过 ' + (q.visit[k] || 0) + ' 次，' +
      '见闻已收 ' + kit.spots.filter((s, i) => q.seen[k + ':' + i]).length + '/3。' +
      '不想进去，也可以在窗口直接买一份带走。</div>';
    const iid = PC.LuohuaCity && PC.LuohuaCity.itemOf ? PC.LuohuaCity.itemOf(name) : null;
    if (iid) h += '<div class="lh-booth-card"><span class="lh-tag">窗口带走</span>' +
      '<canvas class="shop-art lh-booth-art" data-art="' + iid + '" title="' + U.escape(b.item) + '"></canvas>' +
      '<b>' + U.escape(b.item) + '</b><div class="lh-price">¥ ' + b.price + '</div></div>';
    h += '<div class="ph-ops"><button class="mini lhi-enter" data-lhienter="' + k + '">推门进去逛逛</button>' +
      '<button class="mini" data-lhibuy="' + U.escape(name) + '">窗口买一份 · ¥' + b.price + '</button>' +
      (iid ? '<button class="mini" data-lheat="' + iid + '">吃掉背包里的</button>' : '') +
      '<button class="mini" data-lhclose="1">算了</button></div>';
    h += '<div class="lh-msg" id="lhMsg"></div></div>';
    PC.UI.openPanel('🏮 ' + kit.name, h,
      '<span>落华城 · ' + U.escape(kit.en) + '</span><span>店内已开放</span>');
  }

  function enter(k) {
    if (!KITS[k]) return;
    if (PC.UI.closePanel) PC.UI.closePanel();
    if (PC.Main && PC.Main.setScene) PC.Main.setScene('lh:' + k);
  }
  function exit(k) {
    const p = EXIT_POS[k] || [21, 32];
    if (PC.Main && PC.Main.goDistrict) {
      PC.Main.goDistrict('luohua', { x: p[0] * T, y: p[1] * T });
      if (PC.UI.toast) PC.UI.toast('推门出来 · 回到落华城的街上');
      if (PC.State && PC.State.save) PC.State.save();
    }
  }

  /* 文档级委托：面板重绘也不会失效 */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.lhiact !== undefined) { doAct(b); return; }
    if (b.dataset.lhibook) { openBook(); return; }
    if (b.dataset.lhiclose) { PC.UI.closePanel(); return; }
    if (b.dataset.lhienter) { enter(b.dataset.lhienter); return; }
    if (b.dataset.lhibuy) {
      const name = b.dataset.lhibuy, k = BOOTH_MAP[name];
      if (PC.LuohuaCity && PC.LuohuaCity.doBuy) PC.LuohuaCity.doBuy(name);
      return;
    }
    if (b.dataset.lhiorder !== undefined) { orderDish(+b.dataset.lhiorder); return; }
    if (b.dataset.lhisoon) { enter(b.dataset.lhisoon); return; }
  });

  PC.LuohuaIndoor = { prop, build, onEnter, look, openBook, boothMenu, enter, exit, ensure,
    seenCount, total, KITS, BOOTH_MAP, SOON_MAP, EXIT_POS, paintShot, PAINT, getCtx: () => ctx0 };
})();
