/* ================================================================
   avatar-data.js —— v3.18.0 · 主角形象系统「装扮目录」
   · 6 个穿戴槽位：上衣 / 下装 / 帽子 / 鞋子 / 腰带 / 配饰，共 56 件
   · 理发店：12 种发型 + 12 种发色
   · 每一项都带像素绘制用的颜色与形状标记，界面里能直接看到样式
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};

  const SLOTS = [
    { id: 'top',    name: '上衣', icon: '👕', hint: '外套 / T 恤 / 连衣裙' },
    { id: 'bottom', name: '下装', icon: '👖', hint: '长裤 / 短裙 / 工装' },
    { id: 'hat',    name: '帽子', icon: '🧢', hint: '鸭舌帽 / 毛线帽 / 发带' },
    { id: 'shoes',  name: '鞋子', icon: '👟', hint: '帆布鞋 / 短靴 / 长靴' },
    { id: 'belt',   name: '腰带', icon: '🎗', hint: '皮带 / 腰包 / 腰链' },
    { id: 'acc',    name: '配饰', icon: '🧣', hint: '围巾 / 墨镜 / 背包' }
  ];

  /* col 主色 / col2 辅色（领口、袖口、条纹、装饰）；
     kind 决定像素小人的画法分支；price 单位元。 */
  const I = (id, name, slot, price, col, col2, kind, note) =>
    ({ id, name, slot, price, col, col2: col2 || col, kind: kind || 'plain', note: note || '' });

  const ITEMS = [
    /* ---------------- 上衣 16 ---------------- */
    I('top_tee',        '纯白短袖 T',      'top', 12, '#f4f1e4', '#d8d4b0', 'tee',    '最普通的一件，什么都能搭'),
    I('top_work',       '曙光路工装夹克',  'top', 46, '#4caf7d', '#2f6f52', 'jacket', '男主角标志形象 · 胸前有枚黄徽章'),
    I('top_sakura',     '樱色短外套',      'top', 48, '#e89ab0', '#b9607f', 'jacket', '女主角标志形象 · 收腰短款'),
    I('top_school',     '藏青学院开衫',    'top', 38, '#3b3b8f', '#ffd25a', 'cardigan', '袖口两道金线'),
    I('top_stripe',     '蓝白海魂衫',      'top', 32, '#4b8fb5', '#f4f1e4', 'stripe',  '横条纹，海边那家常穿'),
    I('top_hoodie',     '连帽卫衣',        'top', 42, '#5b4fb3', '#3a327e', 'hoodie',  '帽子真的能戴起来'),
    I('top_denim',      '水洗牛仔外套',    'top', 52, '#4a6fa5', '#2c4670', 'jacket',  '磨白的水洗边'),
    I('top_leather',    '黑色皮夹克',      'top', 78, '#26263a', '#6b6b8c', 'jacket',  'Livehouse 里最不违和的一件'),
    I('top_knit',       '粗针织毛衣',      'top', 44, '#d99b1f', '#a8761a', 'knit',    '菱格纹，起球也暖和'),
    I('top_rain',       '透明雨衣',        'top', 36, '#a9d8d0', '#7fe0c8', 'rain',    '下雨天会反光'),
    I('top_shirt',      '白衬衫',          'top', 34, '#f4f1e4', '#c9c6b4', 'shirt',   '第一颗扣子永远不系'),
    I('top_suit',       '礼服西装',        'top', 88, '#2a2a5e', '#ffd25a', 'suit',    '2F 精选区，配领结'),
    I('top_qipao',      '改良旗袍上衣',    'top', 72, '#b62026', '#ffd25a', 'qipao',   '盘扣是金的'),
    I('top_tank',       '运动背心',        'top', 18, '#e2564d', '#f4f1e4', 'tank',    '四片球场最凉快'),
    I('top_coat',       '毛呢长大衣',      'top', 82, '#8a6a3e', '#5c4527', 'coat',    '下摆盖过膝盖'),
    I('top_vest',       '荧光安全马甲',    'top', 26, '#d8e34a', '#2a2a5e', 'vest',    '工地与志愿者都穿它'),

    /* ---------------- 下装 8 ---------------- */
    I('bottom_jeans',   '直筒牛仔裤',      'bottom', 34, '#3b5a8f', '#2c4670', 'pants',  '洗过三次，刚好'),
    I('bottom_khaki',   '卡其长裤',        'bottom', 30, '#c2a878', '#8a7448', 'pants',  '卷起一截裤脚'),
    I('bottom_pleat',   '樱色百褶裙',      'bottom', 42, '#e89ab0', '#b9607f', 'skirt',  '女主角标志形象'),
    I('bottom_shorts',  '工装短裤',        'bottom', 24, '#6b6b8c', '#3a3a5e', 'shorts', '两边都有口袋'),
    I('bottom_track',   '运动长裤',        'bottom', 32, '#2a2a5e', '#7fe0c8', 'track',  '侧边一道白条'),
    I('bottom_slack',   '西裤',            'bottom', 46, '#26263a', '#3a3a5e', 'pants',  '熨得笔挺'),
    I('bottom_check',   '格纹短裙',        'bottom', 44, '#8f4b6b', '#f4f1e4', 'skirt',  '学院风的格子'),
    I('bottom_overall', '连体工装裤',      'bottom', 58, '#4c7a6b', '#2f5245', 'overall','胸前有一条背带'),

    /* ---------------- 帽子 10 ---------------- */
    I('hat_cap',        '墨绿鸭舌帽',      'hat', 20, '#4caf7d', '#2f6f52', 'cap',     '帽檐压低一点'),
    I('hat_base',       '红棒球帽',        'hat', 22, '#b62026', '#f4f1e4', 'cap',     '背后有调节扣'),
    I('hat_bucket',     '米色渔夫帽',      'hat', 26, '#d8d4b0', '#a9a79a', 'bucket',  '遮阳一流'),
    I('hat_beanie',     '雾蓝毛线帽',      'hat', 24, '#7fa8c9', '#4b7396', 'beanie',  '冷天会起静电'),
    I('hat_beret',      '酒红贝雷帽',      'hat', 30, '#8f3a56', '#5c2438', 'beret',   '歪着戴更好看'),
    I('hat_straw',      '草编遮阳帽',      'hat', 28, '#e0c37a', '#a8761a', 'straw',   '海滩那边的爆款'),
    I('hat_top',        '黑色礼帽',        'hat', 56, '#26263a', '#ffd25a', 'tophat',  '帽围一圈金边'),
    I('hat_band',       '运动发带',        'hat', 14, '#e2564d', '#f4f1e4', 'band',    '打球时吸汗'),
    I('hat_scarf',      '印花头巾',        'hat', 18, '#d99b1f', '#b62026', 'bandana', '系在后脑勺'),
    I('hat_ears',       '猫耳发箍',        'hat', 34, '#3a3a5e', '#e89ab0', 'ears',    '虚拟歌手同款（大概）'),

    /* ---------------- 鞋子 8 ---------------- */
    I('shoes_canvas',   '白色帆布鞋',      'shoes', 26, '#f4f1e4', '#b62026', 'sneaker','鞋头有一道红边'),
    I('shoes_board',    '黑滑板鞋',        'shoes', 34, '#26263a', '#f4f1e4', 'sneaker','鞋底很厚'),
    I('shoes_short',    '棕色短靴',        'shoes', 48, '#8a5a3b', '#5c3a24', 'boot',   '秋冬最百搭'),
    I('shoes_long',     '樱色长靴',        'shoes', 62, '#e89ab0', '#b9607f', 'boot',   '女主角标志形象'),
    I('shoes_run',      '荧光跑鞋',        'shoes', 44, '#7fe0c8', '#2a2a5e', 'sneaker','夜里会反光'),
    I('shoes_leather',  '黑色皮鞋',        'shoes', 52, '#26263a', '#6b6b8c', 'dress',  '面试那天穿'),
    I('shoes_sandal',   '编织凉鞋',        'shoes', 18, '#c2a878', '#8a7448', 'sandal', '只在海滩穿不奇怪'),
    I('shoes_snow',     '雪地靴',          'shoes', 54, '#d8d4b0', '#8a6a3e', 'boot',   '迂龙路一年用不上几回'),

    /* ---------------- 腰带 6 ---------------- */
    I('belt_leather',   '黑皮带',          'belt', 16, '#26263a', '#ffd25a', 'leather','方扣是铜的'),
    I('belt_canvas',    '帆布编织腰带',    'belt', 14, '#c2a878', '#4caf7d', 'canvas', '随便打个结'),
    I('belt_chain',     '银色腰链',        'belt', 30, '#c9c6b4', '#8f92b5', 'chain',  '走起路来会响'),
    I('belt_bag',       '斜挎腰包',        'belt', 28, '#4b8fb5', '#2c5a78', 'bag',    '手机刚好塞得下'),
    I('belt_ribbon',    '丝带腰封',        'belt', 26, '#b62026', '#ffd25a', 'ribbon', '系一个歪蝴蝶结'),
    I('belt_tool',      '工具腰带',        'belt', 36, '#8a6a3e', '#5c4527', 'tool',   '挂得下三把螺丝刀'),

    /* ---------------- 配饰 8 ---------------- */
    I('acc_scarf',      '雾蓝长围巾',      'acc', 22, '#7fa8c9', '#4b7396', 'scarf',  '绕两圈还剩一截'),
    I('acc_glasses',    '黑框墨镜',        'acc', 28, '#26263a', '#7fe0c8', 'glasses','戴上就没人认得出'),
    I('acc_necklace',   '金色项链',        'acc', 40, '#ffd25a', '#a8761a', 'necklace','小小的圆牌'),
    I('acc_backpack',   '藏青双肩包',      'acc', 46, '#3b3b8f', '#f4f1e4', 'backpack','装得下一整个街区'),
    I('acc_handbag',    '樱色手提包',      'acc', 44, '#e89ab0', '#b9607f', 'handbag','只装得下手机和钥匙'),
    I('acc_watch',      '复古手表',        'acc', 38, '#c9a97e', '#26263a', 'watch',  '表盘是方的'),
    I('acc_earring',    '珍珠耳环',        'acc', 34, '#f4f1e4', '#c9c6b4', 'earring','一对，别弄丢'),
    I('acc_pin',        '小仓鼠胸针',      'acc', 24, '#ffd25a', '#e2564d', 'pin',    'Virtualland 门口买的')
  ];

  /* ---------------- 理发店：发型 12 ---------------- */
  const HAIRS = [
    { id: 'hair_spiky',   name: '短碎发',      price: 16, kind: 'spiky',   note: '男主角标志形象 · 不用打理' },
    { id: 'hair_buzz',    name: '利落寸头',    price: 14, kind: 'buzz',    note: '夏天最省事' },
    { id: 'hair_middle',  name: '中分',        price: 20, kind: 'middle',  note: '两边各一撮' },
    { id: 'hair_slick',   name: '背头',        price: 26, kind: 'slick',   note: '发蜡要抹够' },
    { id: 'hair_curly',   name: '蓬松卷发',    price: 30, kind: 'curly',   note: '雨天会更大一圈' },
    { id: 'hair_long',    name: '及肩长直发',  price: 28, kind: 'long',    note: '女主角标志形象' },
    { id: 'hair_twin',    name: '双马尾',      price: 32, kind: 'twin',    note: '左右各一束' },
    { id: 'hair_bun',     name: '丸子头',      price: 24, kind: 'bun',     note: '头顶一个小揪' },
    { id: 'hair_bob',     name: '齐刘海波波头', price: 34, kind: 'bob',    note: '发尾齐齐一刀' },
    { id: 'hair_braid',   name: '侧麻花辫',    price: 36, kind: 'braid',   note: '编了二十分钟' },
    { id: 'hair_afro',    name: '爆炸头',      price: 42, kind: 'afro',    note: '进门要侧着身' },
    { id: 'hair_mohawk',  name: '莫西干',      price: 48, kind: 'mohawk',  note: 'Livehouse 后场限定' }
  ];

  /* ---------------- 理发店：发色 12 ---------------- */
  const COLORS = [
    { id: 'hc_black',  name: '墨黑',   price: 12, col: '#3a2c3e', note: '最原本的颜色' },
    { id: 'hc_brown',  name: '深棕',   price: 16, col: '#5b3a2a', note: '太阳底下才看得出' },
    { id: 'hc_chest',  name: '栗色',   price: 18, col: '#8a5a3b', note: '暖一点的棕' },
    { id: 'hc_linen',  name: '亚麻金', price: 30, col: '#d8c37a', note: '需要漂一遍' },
    { id: 'hc_tea',    name: '蜜茶棕', price: 26, col: '#a8764a', note: '店里点得最多' },
    { id: 'hc_blue',   name: '雾蓝',   price: 34, col: '#6a8fc0', note: '像迂龙路傍晚的天' },
    { id: 'hc_pink',   name: '樱粉',   price: 36, col: '#e89ab0', note: '霍尔德比橱窗同色' },
    { id: 'hc_purple', name: '葡萄紫', price: 34, col: '#8a5ba8', note: '夜里会偏蓝' },
    { id: 'hc_silver', name: '银灰',   price: 38, col: '#b6b6c4', note: '很挑衣服' },
    { id: 'hc_white',  name: '雪白',   price: 42, col: '#eceae0', note: '染完要好好护发' },
    { id: 'hc_red',    name: '火焰红', price: 40, col: '#c0392b', note: '阿弦同款（大概）' },
    { id: 'hc_mint',   name: '薄荷绿', price: 38, col: '#7fc8a9', note: '虚拟歌手会喜欢' }
  ];

  /* 男女各一套标志形象（第一次进游戏选完性别就穿上） */
  const DEFAULTS = {
    m: { top: 'top_work',    bottom: 'bottom_jeans',  hat: '', shoes: 'shoes_board',  belt: 'belt_leather', acc: '', hair: 'hair_spiky', hairColor: 'hc_black' },
    f: { top: 'top_sakura',  bottom: 'bottom_pleat',  hat: '', shoes: 'shoes_long',   belt: '',             acc: '', hair: 'hair_long',  hairColor: 'hc_chest' }
  };

  const byId = {}; ITEMS.forEach(it => { byId[it.id] = it; });
  const hairById = {}; HAIRS.forEach(h => { hairById[h.id] = h; });
  const colorById = {}; COLORS.forEach(c => { colorById[c.id] = c; });

  PC.AvatarData = {
    SLOTS, ITEMS, HAIRS, COLORS, DEFAULTS, byId, hairById, colorById,
    slotName(id) { const s = SLOTS.find(q => q.id === id); return s ? s.name : id; },
    item(id) { return byId[id] || null; },
    hair(id) { return hairById[id] || null; },
    color(id) { return colorById[id] || null; },
    inSlot(slot) { return ITEMS.filter(it => it.slot === slot); },
    count() { return { items: ITEMS.length, hairs: HAIRS.length, colors: COLORS.length, total: ITEMS.length + HAIRS.length + COLORS.length }; }
  };
})();
