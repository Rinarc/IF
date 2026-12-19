/* ==================================================================
   shop-interior.js —— 3.2 大版本 · 全店铺沉浸式内装
   · 目标：通用 interior() 里那 17 家店不再「一堵墙 + 一个柜台 + 两盏灯」，
     每家都有地面 / 天花板 / 墙面 / 陈列 / 专属家具 / 动态氛围 / 顾客 / 逛点。
   · 三层绘制：siEnv（通用硬装）→ siKit（按店型的专属软装）→ siMotion（动态层），
     全部世界坐标逐像素画，跟着同一台 t.time 动，室内不画天气粒子。
   · 沉浸式体验：进店欢迎演出（门铃 / 店员台词 / 氛围字幕 / 来访记录），
     每店 3 个「细看」点，点开是带像素插画的细看页：氛围文字 + 3 个可做动作
     （试吃 / 试听 / 翻一翻 / 摸一摸 / 试举 / 拍一张…），动作会改状态、写日志、
     记进「店内见闻」收集册；日志会照旧喂给極刻，与世界共呼吸。
   · 存档 d.si = {visit,seen,acts}，在主存档里，导出导入自动带走。
   API：PC.ShopInterior.prop / decorate / onEnter / look / openBook / ensure
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const D = PC.Draw, U = PC.U, T = PC.CFG.TILE;
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2;

  /* ---------------- 每类店的氛围与文案 ---------------- */
  const THEMES = {
    tech: { n: '极设数码', amb: '冷白灯打在玻璃柜台上，样机屏保一格一格地换。',
      clerk: ['贴膜吗？今天 5%。', '这台是样机，别按太用力。', '配件在右边那面墙。'],
      motion: 'screen', accent: '#7fe0c8', line: '#d8f4f0' },
    cafe: { n: 'M-Coffee', amb: '暖气混着烘焙味，磨豆机每隔一会儿响一阵。',
      clerk: ['蓝草今天折后 12。', '靠窗那张桌子刚空出来。', '蛋糕只剩最后一块。'],
      motion: 'steam', accent: '#e0b878', line: '#ffe9c4' },
    clothes: { n: 'FAMILY GO', amb: '一整面墙的冰原系列，衣架被拨得哗啦响。',
      clerk: ['办会员卡吗？全场 7 折。', '新款在最里面那排。', '镜子那边光好一点。'],
      motion: 'dust', accent: '#ff9a8e', line: '#ffd9d4' },
    snack: { n: '食趣 SNACK²', amb: '广播循环播放「FREE SALE」，油炸区的热气往上飘。',
      clerk: ['新品不介绍，买了才知道。', '关东煮刚换汤。', '会员特优在第三排。'],
      motion: 'steam', accent: '#ffd25a', line: '#fff0c4' },
    sport: { n: '硬件运动', amb: '哑铃按重量从矮到高排好，橡胶地垫有股新味道。',
      clerk: ['先试举，再谈价。', '护腕在收银台边上。', '重的那头别一个人搬。'],
      motion: 'dust', accent: '#8ee0a8', line: '#d9f5e4' },
    mart: { n: '齐阵', amb: '门铃一响，店员抬头看了半秒；冷柜嗡嗡地响。',
      clerk: ['伞在最下面那层。', '24 小时，夜里也亮着。', '袋子要收费了哦。'],
      motion: 'screen', accent: '#c3bfff', line: '#e3e9f7' },
    book: { n: '消遣书屋', amb: '纸页味很重，角落那张椅子总是空着。',
      clerk: ['地图册在蓝格子那排。', '可以拆了塑封翻，别折角。', '梯子自己挪。'],
      motion: 'dust', accent: '#c3a7e8', line: '#eadcff' },
    travel: { n: '环球旅行', amb: '墙上贴满褪色的海边照片，航班屏慢慢翻页。',
      clerk: ['春季路线，今天还能报名。', '明信片可以自己挑。', '那张海报是十年前的。'],
      motion: 'screen', accent: '#8fd0ff', line: '#d9ecff' },
    estate: { n: '户连房产', amb: '三张户型图并排贴着，价格一个比一个镇定。',
      clerk: ['看看不收钱。', '沙盘是 1:100 的。', '290 万那套朝南。'],
      motion: 'dust', accent: '#e0c39b', line: '#ffe9c4' },
    gym: { n: '游泳健身', amb: '前台飘着消毒水味，更深处的泳池在泛光。',
      clerk: ['年卡最划算，真的。', '毛巾在前台换。', '池子刚换过水。'],
      motion: 'water', accent: '#7fe0d8', line: '#d6fff4' },
    lock: { n: '曙光锁匠', amb: '自助配钥匙机嗡嗡响，偶尔崩出一点小火花。',
      clerk: ['机器比我会配。', '钥匙坯别拿错盒。', '半夜也开门。'],
      motion: 'spark', accent: '#ffd25a', line: '#fff0c4' },
    study: { n: '麦芬文具', amb: '整面墙的荧光标语，试卷堆得比台灯还高。',
      clerk: ['模拟卷五本装，稳。', '笔可以试写，纸在旁边。', '考试过！'],
      motion: 'dust', accent: '#ff9ec9', line: '#ffdde9' },
    bbq: { n: '蒸汽烤肉', amb: '排烟机很吵，但香味盖过一切。',
      clerk: ['凌晨来，有折扣。', '五花要翻面。', '扎啤刚接好。'],
      motion: 'flame', accent: '#ffb46a', line: '#ffe3c9' },
    arcade: { n: '无限起程', amb: '一排屏幕全亮着，代币在盘子里叮当响。',
      clerk: ['一枚币，一条命，或者很多条。', '最里面那台摇杆刚换。', '排行榜今天又刷了。'],
      motion: 'neon', accent: '#a9b6ff', line: '#e3e9f7' },
    game: { n: '像素电玩', amb: '预购立牌立在最显眼的地方，试玩电视一直没关。',
      clerk: ['两款都预购，送海报。', '手柄可以拿起来试。', '赠品海报筒在角落。'],
      motion: 'neon', accent: '#c3bfff', line: '#eadcff' },
    rent: { n: '旺铺招租', amb: '卷帘门半拉着，里面空得能听见回声。',
      clerk: ['租下来，这条街就有一格是你的。', '电话写在门上。', '灰有点大，小心脚下。'],
      motion: 'dust', accent: '#d8cda8', line: '#f0e8cc' },
    vending: { n: '自助售卖机', amb: '压缩机在低声工作，按钮灯一排一排地亮。',
      clerk: ['请勿踢。', '出货口在下面。', '刚补过货。'],
      motion: 'screen', accent: '#7fe0c8', line: '#d8f4f0' },
    wardrobe: { n: '霍尔德比', amb: '两层玻璃幕墙透进天光，衣架与叠衣台排成一区一区。',
      clerk: ['当季在那排。', '试衣间在里侧。', '二楼有扶梯。'],
      motion: 'dust', accent: '#c3bfff', line: '#eadcff' },
    record: { n: 'Virtualland', amb: '木地板与一整墙 CD，老式唱片机在柜台后面慢慢转。',
      clerk: ['实体专辑刚到。', 'Demo 架是非卖品。', '那台机器会跑调。'],
      motion: 'dust', accent: '#d99b1f', line: '#fff0c4' },
    salon: { n: '转角理发店', amb: '转灯柱在门口转，镜台前一排吹风机，地上落着几缕碎发。',
      clerk: ['想剪什么样？', '色卡在镜台边。', '剪过的款式以后免费改。'],
      motion: 'dust', accent: '#4fb8a8', line: '#d9f7ee' },
    /* ===== 迂龙路 · 第二张设计稿那批店的店内氛围 ===== */
    snackstreet: { n: '小吃一条街', amb: '十几家摊子连成一排，蒸笼的白气把招牌熏得发黄。',
      clerk: ['先吃后付，别跑就行。', '炒面要等三分钟。', '蒸笼刚上汽，小心烫。'],
      motion: 'steam', accent: '#ffd25a', line: '#fff0c4' },
    netbar: { n: '星晨网吧', amb: '一排屏幕全亮着，键盘声连成一片，门口贴着「未满 18 禁止上网」。',
      clerk: ['开机按左边那个键，别按电源。', 'VIP 区在里排。', '饮料别放主机上。'],
      motion: 'neon', accent: '#7fe0c8', line: '#d8f4f0' },
    ticket: { n: 'S1 / S2 站台', amb: '两块到站屏并排，左边迂龙路方向、右边落华城方向，中间夹着广告招租。',
      clerk: ['看清方向再上车。', '下一班还有两分钟。', '票价两块，闸机在前头。'],
      motion: 'screen', accent: '#4fb8a8', line: '#d8f4f0' },
    court: { n: '渊迂市高级人民法院', amb: '台阶很高，门厅里挂着「为人民服务」，说话都不自觉放轻了。',
      clerk: ['材料带齐了吗？表格在左边。', '立案在 1 号窗，查询在 2 号。', '叫号屏刚跳了一号。'],
      motion: 'dust', accent: '#c9b89c', line: '#f0e8cc' },
    dapaidang: { n: '迂龙大排档', amb: '金龙红柱、重檐金字匾，大红灯笼底下后厨的火一直没停。',
      clerk: ['三黄鸡 32，今天刚出的。', '里边请，楼上还有座。', '灯笼底下那桌刚空。'],
      motion: 'flame', accent: '#ffb46a', line: '#ffe3c9' },
    telecom: { n: '星降电信', amb: '墙上贴满号码段，柜台上摆着一排 SIM 卡托，只展示不受理业务。',
      clerk: ['办卡还是换卡？都在这排。', '号段表在墙上。', '仅展示，今天不办业务。'],
      motion: 'screen', accent: '#4fb8a8', line: '#d9f7ee' },
    police: { n: 'POLICE 保安亭', amb: '小亭子只容得下一张桌子和一把椅子，窗上贴着「为人民服务」。',
      clerk: ['问路先敲门。', '地图册在桌上，自己翻。', '这条街夜里也亮着灯。'],
      motion: 'dust', accent: '#7fa8e8', line: '#d9ecff' }
  };

  /* ---------------- 每类店的 3 个「细看」点 ---------------- */
  /* a = 动作 {l:文案, k:效果键, v:数值, m:回执, s:音效} */
  const A = (l, k, v, m, s) => ({ l, k, v, m, s: s || 'click' });
  const SPOTS = {
    tech: [
      { label: '样机展示台', title: '玻璃柜里的 15 PRO', text: '四台样机一字排开，屏保都是同一片蓝色渐变。柜台上贴着「检测 15 PRO · 5%」，旁边一支防窥膜样品被摸得发亮。', art: 'screen',
        acts: [A('拿起样机划两下', 'knowledge', 2, '屏幕顺滑得不像样机。'), A('对着防窥膜侧看', 'mood', 3, '侧面果然一片黑。'), A('问问贴膜折扣', 'mood', 2, '「今天 5%。」')] },
      { label: '配件墙', title: '一整墙的壳与线', text: '手机壳按色系挂了六列，数据线一圈圈绕好，最下面那层摆着耳机盒。价签是手写的小卡片。', art: 'shelf',
        acts: [A('翻一翻壳的色卡', 'mood', 3, '有个颜色很像今天的天。'), A('把线绕回去', 'knowledge', 1, '绕线原来是这个手法。'), A('试戴耳机', 'mood', 4, '通勤降噪，街声一下子远了。')] },
      { label: '维修小台', title: '台灯下的螺丝盒', text: '一盏台灯、一只放大镜、分格的螺丝盒，台面上还留着上一台机器的一点点灰。', art: 'desk',
        acts: [A('看师傅换屏', 'knowledge', 3, '看完觉得自己也能拆。'), A('数一数螺丝', 'mood', 2, '一共七颗，摆得整整齐齐。'), A('把台灯调亮', 'mood', 2, '暖了一小圈。')] }
    ],
    cafe: [
      { label: '吧台咖啡机', title: '正在出液的咖啡机', text: '双头机冒着白汽，把手扣得咔哒一声，下面接着两只温过的杯。磨豆机每隔一会儿响一阵。', art: 'steam',
        acts: [A('闻一下刚磨的豆', 'mood', 4, '焦香一直往鼻子里钻。'), A('听出液的声音', 'stamina', 3, '莫名清醒了一点。'), A('问蓝草的产地', 'knowledge', 2, '「春季特优，就那一片。」')] },
      { label: '靠窗小圆桌', title: '两盏吊灯下的空位', text: '桌面有一圈杯痕，椅子朝窗，玻璃上凝着一点雾。外面是曙光路的车流。', art: 'table',
        acts: [A('坐一会儿', 'stamina', 5, '坐了十分钟，什么也没干。'), A('在杯痕上画圈', 'mood', 3, '画到第三圈自己笑了。'), A('看窗外发呆', 'mood', 3, '有轨电车刚好开过去。')] },
      { label: '甜品冷柜', title: '最后一块春季蛋糕', text: '冷柜里三层玻璃，只剩一块蛋糕插着小牌「限定，售完即止」。灯带把奶油照得很白。', art: 'case',
        acts: [A('隔着玻璃看', 'mood', 3, '看久了有点想买。'), A('读黑板菜单', 'knowledge', 2, '字写得比印刷的好看。'), A('数数价签', 'mood', 2, '7 折那张被贴歪了。')] }
    ],
    clothes: [
      { label: '冰原系列挂衣杆', title: '一整排新款外套', text: '衣架从细到粗排开，袖口都朝同一个方向。最外面那件挂着 8 折的吊牌。', art: 'rack',
        acts: [A('拨一遍衣架', 'mood', 3, '哗啦哗啦，很解压。'), A('摸摸面料', 'knowledge', 2, '比看上去厚。'), A('翻吊牌', 'mood', 2, '会员价写在背面。')] },
      { label: '中央叠衣台', title: '金字塔一样的叠衣台', text: '卫衣按色阶叠成小塔，顶上立着「今日推荐」，旁边的购物袋折得方方正正。', art: 'shelf',
        acts: [A('把最上层理平', 'mood', 3, '店员远远点了下头。'), A('对一下色卡', 'knowledge', 2, '原来这色叫冰原灰。'), A('拿个购物袋', 'mood', 2, '先拿着，逛完再说。')] },
      { label: '试衣镜前', title: '无头模特与全身镜', text: '模特没有头，穿着这一季主打；镜子里映出整间店，还有一点点天花板的灯。', art: 'mirror',
        acts: [A('在镜前站一站', 'mood', 3, '灯把脸色照得挺好。'), A('给模特正正领子', 'mood', 2, '它没意见。'), A('看镜里的货架', 'knowledge', 1, '原来这店这么满。')] }
    ],
    snack: [
      { label: '新品盲盒堆', title: '包装上只写 SNACK²', text: '一堆神秘新品堆成小山，广播正在念「FREE SALE」，价签上写着 -60% OFF。', art: 'pile',
        acts: [A('掂一掂盲盒', 'mood', 3, '轻重真的不一样。'), A('听循环广播', 'mood', 2, '第三遍已经开始跟读了。'), A('猜里面是什么', 'knowledge', 2, '猜错也算长见识。')] },
      { label: '关东煮保温柜', title: '刚换汤的关东煮', text: '玻璃后面一格一格冒着热气，竹签插得整整齐齐，边上摆着纸碗和辣酱。', art: 'steam',
        acts: [A('凑近闻一下', 'stamina', 3, '肚子很诚实地叫了。'), A('看汤面上的汽', 'mood', 3, '汽往上飘成一缕。'), A('数竹签', 'mood', 2, '十二根，一根不多。')] },
      { label: '薯片墙', title: '按口味排的整面墙', text: '从原味到奇怪的限定口味一列列排上去，会员特优的小旗插在第二排。', art: 'shelf',
        acts: [A('找最奇怪的口味', 'mood', 3, '找到了，居然是烤红薯味。'), A('把歪的袋子摆正', 'mood', 2, '顺手的事。'), A('读成分表', 'knowledge', 2, '字小得要凑很近。')] }
    ],
    sport: [
      { label: '哑铃排', title: '从矮到高的一排哑铃', text: '橡胶地垫上，哑铃按重量排过去，最重的那头单独垫了一块板。', art: 'rack',
        acts: [A('试举最轻的', 'fitness', 2, '轻得有点不好意思。'), A('数一下配重片', 'knowledge', 2, '一共九对。'), A('摸摸地垫', 'mood', 2, '还有新橡胶的味道。')] },
      { label: '护腕与配件柜', title: '90 年代配色的护腕', text: '玻璃柜里一排护腕、护膝、运动水壶，配色都很 90 年代。', art: 'case',
        acts: [A('试戴一只护腕', 'mood', 3, '手腕一下子有戏了。'), A('看看水壶', 'mood', 2, '容量写得很大。'), A('问教练价', 'knowledge', 1, '「先试举，再谈价。」')] },
      { label: '试举区', title: '地垫上的一小块空地', text: '墙上有张手写的动作图，地上留着几道鞋印，镜子正对着这一块。', art: 'mirror',
        acts: [A('跟着图做一组', 'fitness', 3, '做完肩有点热。'), A('看镜里的姿势', 'knowledge', 2, '原来手肘歪了。'), A('擦掉鞋印', 'mood', 2, '顺手擦干净了。')] }
    ],
    mart: [
      { label: '冷藏柜', title: '嗡嗡响的冷柜', text: '玻璃门里三排饮料，灯管把罐身照得发亮，门边凝着一圈薄雾。', art: 'case',
        acts: [A('拉开又关上', 'mood', 2, '冷气扑了一下脸。'), A('数饮料口味', 'knowledge', 2, '十一种，比价签多一种。'), A('看门上的雾', 'mood', 3, '用手指画了个小圈。')] },
      { label: '促销堆头', title: 'SALE 堆成的小山', text: '齐阵的紫色价签插在最上面，堆头被翻得有点乱，旁边的购物篮叠成一摞。', art: 'pile',
        acts: [A('翻翻最底下那层', 'mood', 3, '居然还有旧包装。'), A('拿一个购物篮', 'mood', 2, '拎着逛比较像样。'), A('读价签', 'knowledge', 1, '24H 三个字最显眼。')] },
      { label: '收银传送带', title: '刚停下的传送带', text: '带上留着一条小票，扫码枪还亮着红点，边上一盒伞、一叠街区早报。', art: 'desk',
        acts: [A('看小票', 'knowledge', 2, '上一单买了三样东西。'), A('按一下扫码枪', 'mood', 2, '嘀了一声，什么也没扫到。'), A('翻街区早报', 'knowledge', 3, '上面全是招租广告。')] }
    ],
    book: [
      { label: '蓝格子书架', title: '纸页味最重的那排', text: '书脊按高矮挤在一起，蓝格子那排摆着地图册，梯子靠在旁边。', art: 'shelf',
        acts: [A('抽一本地图册', 'knowledge', 4, '曙光路的旧名写在第二页。'), A('把书脊理齐', 'mood', 3, '理完很舒服。'), A('爬两级梯子', 'mood', 2, '从上面看整间店不一样。')] },
      { label: '阅读角', title: '没人坐的那张椅子', text: '角落一盏台灯、一张旧椅、一小筐书签，灯罩上落了点灰。', art: 'table',
        acts: [A('坐下来翻几页', 'stamina', 5, '一坐下就不想走了。'), A('挑一枚书签', 'mood', 3, '挑了张素色的。'), A('把台灯调暗', 'mood', 3, '整角都软下来。')] },
      { label: '新书台', title: '刚拆塑封的一摞', text: '台上摊着新书、一支蓝墨钢笔和一本翻开的签名册，塑封纸团在纸篓里。', art: 'desk',
        acts: [A('试写一笔', 'knowledge', 3, '墨水出得很顺。'), A('翻签名册', 'mood', 3, '有人画了只猫。'), A('拆一张塑封', 'mood', 2, '撕的声音很脆。')] }
    ],
    travel: [
      { label: '褪色海报墙', title: '十年前的海边', text: '照片一张压一张，海的颜色褪成淡蓝，角上贴着「春季旅行推荐」。', art: 'wall',
        acts: [A('看最旧那张', 'mood', 4, '灯塔还在，人不在了。'), A('数数去过几个', 'knowledge', 2, '认出来三个地名。'), A('把卷角压平', 'mood', 2, '压平了又慢慢卷回去。')] },
      { label: '地球仪与行李箱', title: '柜台边的一角', text: '地球仪停在某一经度，两只旧行李箱叠着，箱贴撕了一半。', art: 'desk',
        acts: [A('转一下地球仪', 'knowledge', 3, '停在很远的一块蓝上。'), A('读箱贴', 'mood', 3, '有个机场已经改名了。'), A('扣上箱扣', 'mood', 2, '咔哒一声，像要出发。')] },
      { label: '航班屏', title: '慢慢翻页的目的地', text: '屏幕上几行目的地轮流亮，下面压着一叠报名表和一筒明信片。', art: 'screen',
        acts: [A('等下一屏', 'mood', 3, '等到了一个没听过的名字。'), A('翻报名表', 'knowledge', 2, '春季路线只剩两格。'), A('挑张明信片', 'mood', 3, '挑了张有海的那张。')] }
    ],
    estate: [
      { label: '户型图灯箱', title: '三张并排的户型图', text: '290 / 330 / 470 万依次亮着，线条细得像工程图，价格一个比一个镇定。', art: 'wall',
        acts: [A('数几个阳台', 'knowledge', 3, '最贵那套有两个。'), A('比一比朝向', 'knowledge', 2, '290 万那套朝南。'), A('看价格发呆', 'mood', 2, '镇定的是价格，不是我。')] },
      { label: '沙盘', title: '1:100 的林景园', text: '玻璃罩里小楼、喷泉和栈道都在，几棵小树歪了一棵。', art: 'case',
        acts: [A('找自己那栋', 'knowledge', 3, '找到了，还在五层。'), A('扶正小树', 'mood', 3, '顺手扶好了。'), A('沿栈道走一遍', 'mood', 2, '用手指走的。')] },
      { label: '洽谈圆桌', title: '摊着合同的圆桌', text: '两把椅子、一台计算器、一卷合同，桌角有杯没动过的水。', art: 'table',
        acts: [A('按两下计算器', 'mood', 2, '算出来一个很大的数。'), A('翻合同第一页', 'knowledge', 2, '字密得看不清。'), A('坐一会儿', 'stamina', 4, '中介说看看不收钱。')] }
    ],
    gym: [
      { label: '前台价目牌', title: '月卡 50 / 年卡 550', text: '价目牌旁贴着「资深教练 一次包会 学得失信」，下面一摞毛巾叠得很齐。', art: 'desk',
        acts: [A('算算年卡', 'knowledge', 2, '算完确实划算。'), A('拿条毛巾', 'mood', 2, '带着像要练很久。'), A('读那句标语', 'mood', 3, '读第三遍才觉得好笑。')] },
      { label: '更衣柜排', title: '一排蓝绿色小柜', text: '柜门编号从 01 到 12，长凳上放着一只没锁的柜锁，镜子映着整排柜子。', art: 'rack',
        acts: [A('试试空柜门', 'mood', 2, '03 号开着。'), A('看镜里的自己', 'mood', 3, '灯比店里的白。'), A('坐长凳歇会儿', 'stamina', 4, '坐了五分钟。')] },
      { label: '泳池边', title: '泛着光的池面', text: '水线一格一格晃，救生圈挂在栏杆上，空气里有消毒水味。', art: 'water',
        acts: [A('蹲下看水波', 'mood', 4, '光在池底来回走。'), A('摸一下水温', 'stamina', 2, '比想象中暖。'), A('数泳道线', 'knowledge', 2, '四条，空的。')] }
    ],
    lock: [
      { label: '钥匙墙', title: '几十把钥匙坯', text: '木板上挂满不同齿形的钥匙坯，下面一排小盒按编号排好。', art: 'wall',
        acts: [A('数齿形', 'knowledge', 3, '至少七种。'), A('找最像自家那把', 'mood', 3, '越看越像。'), A('把歪的挂正', 'mood', 2, '木板叮了一声。')] },
      { label: '自助配钥匙机', title: '嗡嗡响的机器', text: '夹具夹着一把坯，刀头一点点走，偶尔崩出一星小火花。', art: 'spark',
        acts: [A('看它走完一刀', 'knowledge', 3, '原来齿是这么铣的。'), A('听机器的声', 'mood', 2, '很规律，像节拍器。'), A('退一步躲火花', 'mood', 2, '其实一点都不烫。')] },
      { label: '锁芯展示柜', title: '剖开的锁芯', text: '几只锁芯被剖成两半，弹子排得清清楚楚；旁边是 24H 的小灯箱。', art: 'case',
        acts: [A('数弹子', 'knowledge', 3, '五颗，一颗不差。'), A('转一下样品', 'mood', 2, '咔的一声很脆。'), A('读 24H 灯箱', 'mood', 2, '半夜也能配。')] }
    ],
    study: [
      { label: '文具墙', title: '荧光标语下的一整墙', text: '笔、本、尺按格子插满，上面横着「考试过！PASS ALL EXAM!」。', art: 'shelf',
        acts: [A('试写一支笔', 'knowledge', 3, '出墨很稳。'), A('对齐本子边', 'mood', 3, '对齐了才舒服。'), A('念一遍标语', 'mood', 2, '念得挺大声。')] },
      { label: '试卷堆', title: '比台灯还高的模拟卷', text: '五本装摞成两摞，最上面那本被翻卷了角，红笔搁在旁边。', art: 'pile',
        acts: [A('翻两页看看', 'knowledge', 4, '第一题就不太会。'), A('把卷角压平', 'mood', 2, '压不太回去。'), A('拿支红笔', 'mood', 2, '拿着像要批卷。')] },
      { label: '课桌角', title: '一张小课桌', text: '桌上答题卡、铅笔机、一张皱巴巴的奖状，凳子矮得有点可爱。', art: 'desk',
        acts: [A('削一支铅笔', 'knowledge', 2, '削得很尖。'), A('看奖状', 'mood', 3, '名字被磨掉了一半。'), A('坐一下小凳', 'mood', 3, '膝盖顶到桌板了。')] }
    ],
    bbq: [
      { label: '烤炉', title: '排烟机下的火苗', text: '铁网上一排串子滋滋响，油烟被罩子抽走，烤师翻面的手很快。', art: 'flame',
        acts: [A('凑近看火苗', 'mood', 4, '脸被烤得发烫。'), A('闻一下', 'stamina', 3, '香味盖过一切。'), A('数串子', 'mood', 2, '十八串，刚翻过面。')] },
      { label: '圆桌区', title: '三张小圆桌', text: '桌上调料瓶排成一列，凳子随意歪着，夜灯把桌面照成暖橘色。', art: 'table',
        acts: [A('坐下歇会儿', 'stamina', 5, '排烟机声听着听着习惯了。'), A('把瓶子摆齐', 'mood', 3, '辣椒粉放中间。'), A('看夜灯', 'mood', 3, '营业到凌晨三点。')] },
      { label: '啤酒桶边', title: '刚接好的扎啤', text: '桶边挂着「9AM–3AM」，几只空杯倒扣着，凌晨折扣券压在杯底。', art: 'case',
        acts: [A('看酒桶压力表', 'knowledge', 2, '指针稳稳的。'), A('翻折扣券', 'mood', 2, '凌晨来才用得上。'), A('把杯子摆正', 'mood', 2, '一排扣得整整齐齐。')] }
    ],
    arcade: [
      { label: '机台排', title: '全部停在标题画面', text: '四台机台屏保轮流闪，摇杆与按键被磨得发亮，地毯上是像素格。', art: 'screen',
        acts: [A('看一轮屏保', 'mood', 4, '第三台的高分纪录没被破过。'), A('空按两下摇杆', 'mood', 3, '手感很紧。'), A('数机台', 'knowledge', 2, '四台，全亮着。')] },
      { label: '代币台', title: '叮当响的盘子', text: '代币按摞码好，边上贴着「一枚币，一条命，或者很多条」。', art: 'desk',
        acts: [A('拨一摞代币', 'mood', 3, '叮当一声很脆。'), A('读那句贴纸', 'mood', 3, '读第二遍才笑出来。'), A('数找零', 'knowledge', 1, '刚好够再来一局。')] },
      { label: '排行榜屏', title: '今天的赛季 S1', text: '屏上滚动着几个缩写和分数，最后一行刚被刷新，霓虹字映在屏幕上。', art: 'wall',
        acts: [A('等名字滚一圈', 'mood', 3, '榜首还是那三个字母。'), A('找自己的缩写', 'mood', 2, '还没上榜。'), A('拍一张屏', 'mood', 3, '存进了相册似的记忆里。')] }
    ],
    game: [
      { label: '预购立牌', title: '现在预购！BUY NOW!', text: '立牌比人还高一点，两款大作并排，角上贴着「双一赠一 / -20%」。', art: 'wall',
        acts: [A('读一遍小字', 'knowledge', 2, '赠品是海报。'), A('对着立牌比划', 'mood', 3, '比自己高半头。'), A('数折扣贴纸', 'mood', 2, '三张，贴得有点歪。')] },
      { label: '试玩电视', title: '一直没关的那台电视', text: '屏幕停在主菜单，手柄线绕了两圈，前一个人留下的进度还没退。', art: 'screen',
        acts: [A('拿起手柄', 'mood', 3, '握感很实在。'), A('看菜单停在哪', 'knowledge', 2, '停在选人画面。'), A('按一下开始', 'mood', 3, '没投币，画面没动。')] },
      { label: '光碟与手柄架', title: '一格一格的光碟盒', text: '盒子按色脊排好，旁边一层挂着不同配色的手柄，赠品海报筒靠在角落。', art: 'shelf',
        acts: [A('抽一盒看看背面', 'knowledge', 3, '发行年份比想象得早。'), A('把手柄挂回去', 'mood', 2, '挂钩咔了一下。'), A('瞄一眼海报筒', 'mood', 3, '里面卷着两张。')] }
    ],
    rent: [
      { label: '半拉的卷帘门', title: '空得能听见回声', text: '光从卷帘门缝里切进来，地上一条长长的亮带，灰尘在里面慢慢浮。', art: 'wall',
        acts: [A('喊一声', 'mood', 3, '回声比预想得久。'), A('看那条光带', 'mood', 3, '灰尘在里面转。'), A('敲敲卷帘门', 'mood', 2, '哐的一声。')] },
      { label: '纸箱堆', title: '留下的几只旧箱', text: '箱子上有褪色的搬运标签，其中一只没封口，里面是旧价签。', art: 'pile',
        acts: [A('翻旧价签', 'knowledge', 2, '是好几年前的价格。'), A('把箱子推齐', 'mood', 2, '地面蹭出一道印。'), A('读搬运标签', 'mood', 2, '写着「易碎」，但里面是纸。')] },
      { label: '招租电话牌', title: '12347769', text: '手写的号码贴在门边，下面压着一张户型草图，扫帚靠在墙角。', art: 'desk',
        acts: [A('念一遍号码', 'knowledge', 2, '念完就记住了。'), A('看户型草图', 'knowledge', 3, '一格铺子，画得很认真。'), A('拿一下扫帚', 'mood', 2, '灰比扫帚先动。')] }
    ],
    vending: [
      { label: '饮料窗', title: '一排排亮着的罐子', text: '三排饮料被灯管照得发亮，罐身凝着薄薄一层冷气，价签插在每层下面。', art: 'case',
        acts: [A('数罐子', 'knowledge', 2, '每排八罐，少了一罐。'), A('看冷气', 'mood', 3, '玻璃上有一层雾。'), A('挑一个口味', 'mood', 3, '挑了最蓝的那罐。')] },
      { label: '按钮与出货口', title: '一排按钮灯', text: '按钮灯一盏盏亮着，出货口的挡板歪了一点，下面贴着「请勿踢」。', art: 'screen',
        acts: [A('按亮一盏灯', 'mood', 3, '没投币，灯还是亮了。'), A('看出货口挡板', 'knowledge', 2, '挡板确实歪了。'), A('读「请勿踢」', 'mood', 3, '手写的，字挺凶。')] },
      { label: '补货箱', title: '机器背后的纸箱', text: '箱子里还躺着几罐没上架的，旁边是补货员的清单和一支配货笔。', art: 'pile',
        acts: [A('翻补货清单', 'knowledge', 3, '苏打写得比可乐多。'), A('把罐子码齐', 'mood', 3, '码成一小摞。'), A('拿起配货笔', 'mood', 2, '没油了，划不出线。')] }
    ],
    wardrobe: [
      { label: '一楼色卡货架', title: '按色系码好的一整排', text: 'T 恤、卫衣、工装裤按色阶叠成小塔，每排顶着分区吊牌，价签插在侧面。', art: 'shelf',
        acts: [A('拨一遍衣架', 'mood', 3, '哗啦一声，很整齐。'), A('对一下色卡', 'knowledge', 2, '原来这色叫雾蓝。'), A('翻吊牌', 'mood', 2, '会员价写在背面。')] },
      { label: '中庭全身镜', title: '能照到两层的镜子', text: '镜面擦得很亮，映出扶梯、礼服展柜和天花板的灯，边上有三间试衣间的帘子。', art: 'mirror',
        acts: [A('在镜前站一站', 'mood', 3, '灯把脸色照得挺好。'), A('看看扶梯', 'knowledge', 2, '扶梯真的能上二楼。'), A('正正衣领', 'mood', 2, '顺手的事。')] },
      { label: '收银台', title: 'POS 与吐出的小票', text: '扫码枪、会员牌、一米线和叠好的购物袋，针式打印机刚吐出一张小票。', art: 'desk',
        acts: [A('看小票', 'knowledge', 2, '上一单买了三件。'), A('拿个购物袋', 'mood', 2, '先拿着逛。'), A('按一下扫码枪', 'mood', 2, '嘀了一声。')] }
    ],
    record: [
      { label: 'CD 墙', title: '编号 217 的那一格', text: '一整墙实体碟按编号排好，木格子上留着翻找的痕迹，最上层贴着豆沙包先生海报。', art: 'shelf',
        acts: [A('抽一盒看背面', 'knowledge', 3, '曲目排得很认真。'), A('把格子理齐', 'mood', 3, '理完很舒服。'), A('数编号', 'knowledge', 2, '一直排到 217。')] },
      { label: '老式唱片机', title: '会跑调的那台', text: '转盘慢慢转，唱针落在纹路上，旁边压着一张写着「非卖品 · 沙沙底噪」的 Demo。', art: 'table',
        acts: [A('听一会儿底噪', 'mood', 4, '沙沙的，反而好听。'), A('看唱针走', 'knowledge', 2, '一圈一圈往里。'), A('问林老板', 'mood', 3, '「唱了二十年。」')] },
      { label: '开售柜台', title: '隔离带与开售铃', text: '柜台上摆着实体专辑、海报和 VIP 卡，门外 1/2/3 的地贴还留着。', art: 'desk',
        acts: [A('翻翻海报', 'mood', 3, '仓鼠立牌画得很认真。'), A('看 VIP 卡', 'knowledge', 2, '卡面是手写的编号。'), A('摇一下开售铃', 'mood', 2, '叮的一声，没人回头。')] }
    ],
    salon: [
      { label: '镜台', title: '一整排亮着的镜子', text: '三面镜子、三把椅子，吹风机线绕好挂着，台面上按色排着发色卡。', art: 'mirror',
        acts: [A('坐上理发椅', 'mood', 3, '椅子还能转。'), A('翻发色卡', 'knowledge', 2, '十二种，名字都很好听。'), A('看镜里的店', 'mood', 3, '转灯柱在镜里转。')] },
      { label: '转灯柱', title: '门口那根红蓝白', text: '柱子在玻璃门外一圈圈转，光扫过地砖，右下角还留着一小块原来的手写字。', art: 'screen',
        acts: [A('看它转一圈', 'mood', 3, '看着看着有点困。'), A('找那块手写字', 'knowledge', 2, '是旧涂鸦留下的。'), A('数颜色', 'mood', 2, '红蓝白，三色。')] },
      { label: '洗头区', title: '躺椅与温水声', text: '两张躺椅、一排瓶子，地上落着几缕碎发，水里有一点薄荷味。', art: 'water',
        acts: [A('试一下水温', 'stamina', 3, '刚刚好。'), A('闻闻瓶子', 'mood', 3, '薄荷味很清。'), A('把碎发扫开', 'mood', 2, '顺手的事。')] }
    ],
    /* ===== 迂龙路 · 第二张设计稿那批店的 3 个细看点 ===== */
    snackstreet: [
      { label: '蒸笼摊', title: '白气把招牌熏黄的那摊', text: '三层竹蒸笼摞着，盖子一掀白气扑上来，摊位木牌上写着先吃后付，价签被油浸得发亮。', art: 'steam',
        acts: [A('凑近看揭盖', 'mood', 4, '白气扑了一脸。'), A('数蒸笼层数', 'knowledge', 2, '三层，最上层刚熟。'), A('闻一下', 'stamina', 3, '肚子很诚实地叫了。')] },
      { label: '烤串炉', title: '炭火上翻面的串子', text: '长条炉上一排串子，摊主翻面的手很快，铁网边搁着辣椒粉和一把竹签。', art: 'flame',
        acts: [A('看火苗窜一下', 'mood', 3, '炭星子往上飘。'), A('数串子', 'knowledge', 2, '十八串，刚翻过面。'), A('闻孜然味', 'stamina', 3, '香得走不动。')] },
      { label: '炒面锅', title: '颠得哐哐响的大锅', text: '铁锅在灶上颠，面条划出一道弧，旁边码着一次性碗和几瓶调料。', art: 'desk',
        acts: [A('看颠勺', 'knowledge', 3, '手腕这么一抖就行。'), A('等三分钟', 'mood', 3, '等到了刚出锅那份。'), A('拿个碗', 'mood', 2, '先拿着，逛完再装。')] }
    ],
    netbar: [
      { label: '连排机位', title: '六台全亮着的屏幕', text: '两排机位，键盘声连成一片，椅背都搭着外套，屏幕里各停在不同画面。', art: 'screen',
        acts: [A('看一轮屏保', 'mood', 4, '第三台还停在标题画面。'), A('空敲两下键盘', 'mood', 3, '手感很脆。'), A('数机位', 'knowledge', 2, '六台，空了一台。')] },
      { label: '前台与 18 LIMITED', title: '门口那张红色告示', text: '前台压着 VIP 卡和开机牌，墙上「未满 18 禁止上网」贴得很正，里面却没人查。', art: 'desk',
        acts: [A('读一遍告示', 'knowledge', 2, '字比招牌还大。'), A('翻 VIP 卡', 'mood', 3, '卡面写着 80%。'), A('按一下开机键', 'mood', 2, '网管抬头看了半秒。')] },
      { label: '饮料自助机', title: '机位尽头的小机器', text: 'LED 灯带一直亮到这头，自助机里几罐能量饮料，旁边是空杯回收桶。', art: 'case',
        acts: [A('看灯带走线', 'knowledge', 2, '原来绕了整间屋。'), A('挑一罐', 'mood', 3, '挑了最蓝的那罐。'), A('按亮按钮灯', 'mood', 2, '没投币，灯还是亮了。')] }
    ],
    ticket: [
      { label: '双到站屏', title: '迂龙路 / 落华城 并排', text: '左边 S1 迂龙路方向、右边 S2 落华城方向，中间夹着一块「广告招租」。', art: 'screen',
        acts: [A('等下一屏', 'mood', 3, '跳出一个没听过的站名。'), A('认方向', 'knowledge', 3, '落华城在右边那块。'), A('读招租小字', 'mood', 2, '电话被摸花了。')] },
      { label: '自动售票机', title: '票价 2 元的那台', text: '两台售票机，屏幕上是线路图，出票口歪了一点，硬币槽边贴着手写说明。', art: 'desk',
        acts: [A('点一下线路图', 'knowledge', 3, '原来有七个站。'), A('看出票口', 'mood', 2, '挡板确实歪了。'), A('读手写说明', 'mood', 2, '字挺凶，心挺好。')] },
      { label: '闸机与路线图', title: '进站那一排闸机', text: '三台闸机绿灯亮着，旁边一整面轨交图，地上画着候车黄线。', art: 'wall',
        acts: [A('数闸机', 'knowledge', 2, '三台，中间那台空着。'), A('沿图找下一站', 'knowledge', 3, '找到了落华城。'), A('踩一下黄线', 'mood', 2, '下意识退了半步。')] }
    ],
    court: [
      { label: '门厅标语', title: '「为人民服务」', text: '高台阶尽头是门厅，正中挂着那五个字，两侧摆着叫号椅和饮水机。', art: 'wall',
        acts: [A('抬头看一遍', 'knowledge', 3, '看完把声音放轻了。'), A('数等候椅', 'mood', 2, '十二把，空了九把。'), A('坐一会儿', 'stamina', 4, '坐了五分钟，没人叫号。')] },
      { label: '立案窗口', title: '1 号窗 · 表格在左边', text: '玻璃窗口下压着一叠表格、一支笔和印泥，叫号屏刚跳过一号。', art: 'desk',
        acts: [A('翻两张表格', 'knowledge', 3, '栏目比想象得多。'), A('看叫号屏', 'mood', 2, '又跳了一号。'), A('按一下印泥', 'mood', 2, '没敢真按下去。')] },
      { label: '判决查询窗', title: '2 号窗 · 卷宗架', text: '窗后一整排卷宗按年份码好，台面上摊着登记簿，笔筒里三支笔。', art: 'shelf',
        acts: [A('数年份', 'knowledge', 3, '一直排到今年。'), A('翻登记簿', 'knowledge', 2, '字写得一笔不草。'), A('把笔摆齐', 'mood', 3, '三支，齐了。')] }
    ],
    dapaidang: [
      { label: '盘龙红柱', title: '两根金龙红柱', text: '重檐金字匾底下两根盘龙红柱，石狮蹲在门边，大红灯笼一串挂到里头。', art: 'wall',
        acts: [A('数灯笼', 'knowledge', 2, '八盏，一路挂进去。'), A('看盘龙纹', 'knowledge', 3, '鳞是一片片刻的。'), A('摸摸石狮', 'mood', 3, '被摸得发亮。')] },
      { label: '明档后厨', title: '火一直没停的灶台', text: '玻璃后面三口锅，三黄鸡挂在明档，师傅颠勺的火苗窜得老高。', art: 'flame',
        acts: [A('看一轮颠勺', 'mood', 4, '火苗跟着锅走。'), A('闻一下', 'stamina', 3, '香味盖过一切。'), A('读今日爆款', 'knowledge', 2, '32 元，今天刚出的。')] },
      { label: '圆桌区', title: '灯笼底下的圆桌', text: '十几张圆桌铺着红布，转盘中间压着菜单，凳子随意歪着。', art: 'table',
        acts: [A('坐下歇会儿', 'stamina', 5, '灯笼在头顶晃。'), A('转一下转盘', 'mood', 3, '转得很顺。'), A('翻菜单', 'knowledge', 2, '菜名一个比一个气派。')] }
    ],
    telecom: [
      { label: '号段墙', title: '贴满号码段的整面墙', text: '一列列号码段按号头排好，几张被反复摸过卷了角，旁边贴着「仅展示不受理业务」。', art: 'wall',
        acts: [A('找一个顺子号', 'knowledge', 3, '真找到一个。'), A('数号段', 'knowledge', 2, '十一段，最下面那张最新。'), A('把卷角压平', 'mood', 2, '压平了又慢慢卷回去。')] },
      { label: 'SIM 卡托排', title: '柜台上一排卡托', text: '玻璃柜台里一排卡托，每张卡旁写着套餐，取卡针用细绳拴在台面上。', art: 'case',
        acts: [A('数卡托', 'knowledge', 2, '九张，少了一张。'), A('看取卡针', 'mood', 2, '拴得挺认真。'), A('读套餐小字', 'knowledge', 3, '流量写得比字大。')] },
      { label: '展示灯箱', title: '「DISPLAY ONLY」', text: '灯箱亮着，下面一行小字写着办理手机号 / 更换电话卡 / 网络办理，全是展示。', art: 'screen',
        acts: [A('等灯箱翻一页', 'mood', 3, '翻到了宽带那页。'), A('读那行小字', 'knowledge', 2, '三个业务都写着「仅展示」。'), A('拍一张', 'mood', 3, '存进了相册似的记忆里。')] }
    ],
    police: [
      { label: '亭内小桌', title: '只容得下的一张桌子', text: '桌上摊着街区地图册、登记簿和一只搪瓷缸，笔筒里插着两支笔。', art: 'desk',
        acts: [A('翻街区地图', 'knowledge', 4, '曙光路到迂龙路画得很细。'), A('看登记簿', 'mood', 2, '今天只写了一行。'), A('端一下搪瓷缸', 'mood', 3, '还是温的。')] },
      { label: '窗上标语', title: '「为人民服务」', text: '小窗擦得很亮，红字贴在玻璃内侧，窗台上一盆小绿植。', art: 'wall',
        acts: [A('读一遍', 'mood', 3, '读完有点安心。'), A('看窗外的街', 'mood', 3, '有轨电车刚好开过去。'), A('给绿植转个面', 'mood', 2, '向阳那面更绿。')] },
      { label: '门口岗灯', title: '夜里也亮着的那盏', text: '亭子外一盏小岗灯、一块问路牌，墙角靠着一把备用伞。', art: 'screen',
        acts: [A('看岗灯亮着', 'mood', 3, '白天也没关。'), A('读问路牌', 'knowledge', 3, '落华城的方向都标了。'), A('拎一下备用伞', 'mood', 2, '伞柄磨得很光。')] }
    ]
  };

  /* ---------------- 存档 ---------------- */
  function ensure() {
    const d = PC.State && PC.State.d && PC.State.d();
    if (!d) return { visit: {}, seen: {}, acts: 0 };
    if (!d.si || typeof d.si !== 'object') d.si = { visit: {}, seen: {}, acts: 0 };
    const q = d.si;
    if (!q.visit || typeof q.visit !== 'object') q.visit = {};
    if (!q.seen || typeof q.seen !== 'object') q.seen = {};
    if (typeof q.acts !== 'number') q.acts = 0;
    return q;
  }
  function totalSpots() {
    /* 按「店」算，不按「店型」算：同一类有两家店就有两套见闻 */
    const shops = (PC.SHOPS || []).filter(x => THEMES[x.type]);
    return shops.reduce((n, sh) => n + (SPOTS[sh.type] || []).length, 0);
  }
  function seenCount() { return Object.keys(ensure().seen).length; }

  /* ---------------- 通用硬装层 ---------------- */
  function env(ctx, p, t) {
    const th = THEMES[p.type] || THEMES.mart;
    const time = t.time || 0;
    const X = p.x * T, Y = p.y * T, W = p.w * T, H = p.h * T;
    const ink = '#1b1c3a';
    /* 地面：拼花 / 格线 / 导视虚线 / 磨损 */
    D.rect(ctx, X, Y + 2 * T, W, H - 3 * T, 'rgba(20,20,50,.055)');
    for (let gx = 1; gx < p.w; gx += 2)
      D.rect(ctx, X + gx * T, Y + 3 * T, 1, H - 4 * T, 'rgba(255,255,255,.06)');
    for (let gy = 3; gy < p.h - 1; gy += 2)
      D.rect(ctx, X + T, Y + gy * T, W - 2 * T, 1, 'rgba(255,255,255,.05)');
    /* 入口地毯与排队地贴 */
    D.rect(ctx, X + 13 * T, Y + 16 * T, 4 * T, T, 'rgba(30,30,70,.30)');
    D.rect(ctx, X + 13 * T + 3, Y + 16 * T + 3, 4 * T - 6, T - 6, th.accent);
    for (let i = 0; i < 3; i++) D.rect(ctx, X + (10 + i * 4) * T, Y + 15 * T, 2 * T, 2, 'rgba(255,210,90,.35)');
    /* 天花灯槽（墙上沿下）+ 四道柔光锥 */
    D.rect(ctx, X + T, Y + 2 * T, W - 2 * T, 3, 'rgba(255,255,255,.42)');
    for (let i = 0; i < 4; i++) {
      const lx = X + (5 + i * 6.5) * T;
      const flick = .055 + Math.sin(time * 1.7 + i * 2.1) * .012;
      D.rect(ctx, lx - 10, Y + 2 * T, 20, 3, th.line);
      for (let k = 1; k <= 5; k++)
        D.rect(ctx, lx - 10 - k * 5, Y + 2 * T + k * 7, 20 + k * 10, 7,
          'rgba(255,255,255,' + (flick / k).toFixed(3) + ')');
    }
    /* 墙面：壁纸竖纹、护墙线、挂钟、监控、消防喷淋、插座、开关、门牌 */
    D.rect(ctx, X, Y + T, W, 2, th.accent);
    for (let i = 2; i < p.w - 1; i += 3) D.rect(ctx, X + i * T, Y + 4, 1, T - 6, 'rgba(255,255,255,.055)');
    D.rect(ctx, X + 2 * T, Y + 2 * T, W - 4 * T, 2, 'rgba(0,0,0,.20)');
    /* 挂钟 */
    D.circle(ctx, X + 3 * T, Y + T + 1, 6, '#f4f1e4'); D.circle(ctx, X + 3 * T, Y + T + 1, 4, ink);
    const ang = time * .18;
    D.line(ctx, X + 3 * T, Y + T + 1, X + 3 * T + Math.sin(ang) * 3, Y + T + 1 - Math.cos(ang) * 3, '#ffd25a', 1);
    /* 监控球机 */
    D.rect(ctx, X + 26 * T, Y + 5, 10, 3, '#4b4b78'); D.circle(ctx, X + 26 * T + 5, Y + 10, 4, '#2c2c58');
    D.circle(ctx, X + 26 * T + 6, Y + 10, 1.5, th.accent);
    /* 消防喷淋与烟感 */
    for (let i = 0; i < 3; i++) {
      const lx = X + (7 + i * 8) * T;
      D.rect(ctx, lx, Y + 2 * T + 3, 3, 4, '#c9c6b4'); D.circle(ctx, lx + 1, Y + 2 * T + 9, 2, '#e2564d');
    }
    /* 插座 / 开关 / 门牌 */
    D.rect(ctx, X + 2 * T, Y + 14 * T, 6, 8, '#e6e2d4'); D.rect(ctx, X + 2 * T + 2, Y + 14 * T + 3, 2, 2, ink);
    D.rect(ctx, X + 27 * T, Y + 14 * T, 5, 9, '#e6e2d4'); D.rect(ctx, X + 27 * T + 1, Y + 14 * T + 2, 3, 3, th.accent);
    D.box(ctx, X + 13 * T, Y + 3, 4 * T, 12, '#26265a', th.accent);
    D.text(ctx, th.n.slice(0, 12), X + 15 * T, Y + 5, 7, '#fff', 'center', true);
    /* 墙角：绿植 / 垃圾桶 / 灭火器 / 购物篮摞 */
    D.rect(ctx, X + 2 * T + 2, Y + 13 * T, 10, 12, '#8a6b4a');
    for (let i = 0; i < 5; i++) D.circle(ctx, X + 2 * T + 3 + (i % 2) * 6, Y + 13 * T - 4 - i * 2, 4, i % 2 ? '#4caf7d' : '#3d8f66');
    D.rect(ctx, X + 27 * T, Y + 13 * T, 9, 11, '#4b4b78'); D.rect(ctx, X + 27 * T - 1, Y + 13 * T - 2, 11, 3, '#7d7db0');
    D.rect(ctx, X + 28 * T, Y + 11 * T, 5, 13, '#e2564d'); D.rect(ctx, X + 28 * T + 1, Y + 10 * T + 12, 3, 3, '#33335a');
    for (let i = 0; i < 3; i++) D.frame(ctx, X + (23 + i * .3) * T, Y + (14 - i * .4) * T, 11, 7, 'rgba(255,255,255,.35)', 1);
    /* 棚顶吊旗（几片小三角，缓慢晃） */
    for (let i = 0; i < 5; i++) {
      const bx = X + (4 + i * 5.2) * T, by = Y + 2 * T + 6 + Math.sin(time * 1.2 + i) * 1.2;
      D.rect(ctx, bx, by, 10, 9, i % 2 ? th.accent : 'rgba(255,255,255,.55)');
      D.rect(ctx, bx + 2, by + 2, 6, 2, 'rgba(27,28,58,.35)');
    }
  }

  /* ---------------- 专属软装层 ---------------- */
  function r(ctx, x, y, w, h, c) { D.rect(ctx, x * T, y * T, w * T, h * T, c); }
  function f(ctx, x, y, w, h, c) { D.frame(ctx, x * T, y * T, w * T, h * T, c, 2); }
  function kit(ctx, p, t) {
    const ty = p.type, time = t.time || 0, th = THEMES[ty] || THEMES.mart;
    const ac = th.accent, ink = '#1b1c3a', paper = '#f4f1e4';
    const sway = Math.sin(time * 1.4) * .5;
    switch (ty) {
      case 'tech': {
        for (let i = 0; i < 4; i++) {           // 四台亮屏样机
          const x = 17 + i * 2.3;
          r(ctx, x, 9, 1.4, .4, '#5b5b90'); r(ctx, x + .1, 7.4, 1.2, 1.7, ink);
          r(ctx, x + .2, 7.55, 1, 1.35, ['#4b8fd0', '#7fa8e8', '#3b6fb5', '#5b9fd8'][i]);
          r(ctx, x + .25, 7.6, .9, .25, 'rgba(255,255,255,' + (.18 + Math.sin(time * 2 + i) * .12).toFixed(2) + ')');
        }
        r(ctx, 16.5, 9.3, 10, .3, '#7d7db0'); r(ctx, 16.5, 9.6, 10, 1.2, '#c9cfe0');
        r(ctx, 4, 8, 6, 3, '#263a52'); f(ctx, 4, 8, 6, 3, ac);   // 防窥膜灯箱
        D.text(ctx, '5% OFF', 7 * T, 8.7 * T, 8, ac, 'center', true);
        for (let i = 0; i < 12; i++) r(ctx, 3 + (i % 6) * 1.5, 12 + Math.floor(i / 6) * 1.6, 1.1, 1.2,
          ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d'][i % 4]);
        r(ctx, 22, 12, 4, 2.2, '#3a3a68'); r(ctx, 22.3, 11.7, 3.4, .5, '#ffd25a');
        break;
      }
      case 'cafe': {
        r(ctx, 17, 6, 5, 2.4, '#5b4a3a'); r(ctx, 17.3, 6.3, 4.4, 1.1, '#3c3128'); // 咖啡机
        for (let i = 0; i < 2; i++) { r(ctx, 18 + i * 2, 7.4, .35, 1.4, '#c9c6b4'); r(ctx, 17.8 + i * 2, 8.6, .8, .7, paper); }
        r(ctx, 23, 6.5, 2, 2, '#7a6a55'); D.circle(ctx, 24 * T, 7.4 * T, 7, '#3c3128');
        r(ctx, 16, 10, 10, .5, '#8a5b3b'); r(ctx, 16, 10.5, 10, 2, '#5b4a3a');      // 吧台
        for (let i = 0; i < 6; i++) r(ctx, 16.5 + i * 1.5, 9.4, .8, 1, i % 2 ? paper : '#e0cfae');
        r(ctx, 4, 8, 6, 4, '#26332a'); f(ctx, 4, 8, 6, 4, ac);                     // 黑板菜单
        D.text(ctx, 'M-COFFEE', 7 * T, 8.5 * T, 8, '#f4e8c4', 'center', true);
        for (let i = 0; i < 4; i++) { r(ctx, 4.6, 9.4 + i * .6, 4.6 - i * .3, .12, 'rgba(244,232,196,.55)'); }
        r(ctx, 22, 11, 4, 3, '#c9e2e8'); f(ctx, 22, 11, 4, 3, paper);               // 甜品柜
        for (let i = 0; i < 3; i++) { D.circle(ctx, (22.7 + i * 1.2) * T, (12 + (i % 2) * .9) * T, 5, '#f0d2c0'); r(ctx, 22.3 + i * 1.2, 12.2 + (i % 2) * .9, .9, .3, '#e2564d'); }
        for (let i = 0; i < 3; i++) { D.circle(ctx, (5 + i * 5) * T, 14 * T, 9, '#7a5b3f'); D.circle(ctx, (5 + i * 5) * T, 14 * T, 6, '#a07a55');
          r(ctx, 4.6 + i * 5, 14.5, .8, 1.4, '#4b3b2c'); }
        break;
      }
      case 'clothes': {
        for (let row = 0; row < 3; row++) {    // 三排挂衣杆
          const y = 6 + row * 3;
          r(ctx, 4, y, 11, .2, '#b8b8c8');
          for (let i = 0; i < 9; i++) {
            const c = ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d', '#c3bfff', '#f0e8d0'][(i + row) % 6];
            r(ctx, 4.4 + i * 1.15, y + .2, .9, 1.6, c); r(ctx, 4.65 + i * 1.15, y + .2, .4, .3, '#ded9c8');
            r(ctx, 4.4 + i * 1.15, y + .2, .12, 1.6, 'rgba(255,255,255,.28)');
          }
        }
        r(ctx, 17, 9, 7, 2.2, '#c9bda5'); r(ctx, 17, 9, 7, .3, paper);             // 叠衣台
        for (let i = 0; i < 4; i++) r(ctx, 17.5 + i * 1.6, 8.3 - i * .1, 1.3, .7, ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d'][i]);
        r(ctx, 25, 7, 2, 5, '#8f92b5'); D.circle(ctx, 26 * T, 7 * T, 8, '#d8c4b0');  // 无头模特
        r(ctx, 25.2, 7.6, 1.6, 3.2, ac); r(ctx, 25.4, 10.8, .5, 1.5, '#3b3b5e'); r(ctx, 26, 10.8, .5, 1.5, '#3b3b5e');
        r(ctx, 20, 13, 4, 3, '#b8c8d0'); f(ctx, 20, 13, 4, 3, paper);              // 全身镜
        r(ctx, 20.4, 13.3, 3.2, 2.4, 'rgba(255,255,255,.28)');
        for (let i = 0; i < 8; i++) r(ctx, 4 + i * .8, 15, .6, .8, ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d'][i % 4]);
        break;
      }
      case 'snack': {
        for (let row = 0; row < 3; row++) for (let i = 0; i < 12; i++)              // 薯片墙
          r(ctx, 3 + (i % 6) * 1.5, 6 + Math.floor(i / 6) * 2 + row * .05, 1.1, 1.6,
            ['#d99b1f', '#e2564d', '#4caf7d', '#4b8fd0', '#c05b86', '#f0e8d0'][(i + row) % 6]);
        r(ctx, 17, 7, 7, 3, '#c9c6b4'); f(ctx, 17, 7, 7, 3, ac);                  // 关东煮柜
        r(ctx, 17.3, 7.4, 6.4, 2.2, '#8a6b4a');
        for (let i = 0; i < 6; i++) { D.circle(ctx, (18 + i) * T, 8.5 * T, 4, '#e0c090'); r(ctx, 18 + i - .05, 7.5, .12, 1, paper); }
        for (let i = 0; i < 7; i++) r(ctx, 20 + (i % 3) * 1.4, 12 + Math.floor(i / 3) * 1.2, 1.1, 1, '#d99b1f');
        r(ctx, 25, 12, 3, 3, '#e2564d'); D.text(ctx, '-60%', 26.5 * T, 13 * T, 8, paper, 'center', true);
        r(ctx, 4, 13, 4, 2, '#5b4a3a'); r(ctx, 4.3, 12.6, 3.4, .4, ac);            // 广播喇叭
        D.circle(ctx, 5 * T, 14 * T, 5, '#3b3b5e'); D.circle(ctx, 7 * T, 14 * T, 5, '#3b3b5e');
        break;
      }
      case 'sport': {
        for (let i = 0; i < 9; i++) {                                                // 哑铃排
          const x = 4 + i * 1.6;
          D.circle(ctx, x * T, 9 * T, 4 + i * .35, '#3b3b5e'); D.circle(ctx, (x + 1) * T, 9 * T, 4 + i * .35, '#3b3b5e');
          r(ctx, x, 8.8, 1, .4, '#8f92b5');
        }
        r(ctx, 3.5, 10, 16, 1.2, '#3a4a44'); r(ctx, 3.5, 10, 16, .2, '#5b6b60');
        r(ctx, 21, 7, 6, 4, '#c9e2e8'); f(ctx, 21, 7, 6, 4, ac);                  // 配件柜
        for (let i = 0; i < 6; i++) r(ctx, 21.5 + (i % 3) * 1.8, 7.6 + Math.floor(i / 3) * 1.5, 1.3, 1, ['#e2564d', '#4b8fd0', '#d99b1f'][i % 3]);
        r(ctx, 5, 13, 8, 3, '#3a4a44'); f(ctx, 5, 13, 8, 3, '#5b6b60', 1);        // 试举区
        r(ctx, 16, 12, 5, 3, '#b8c8d0'); f(ctx, 16, 12, 5, 3, paper);
        D.text(ctx, '先试举', 18.5 * T, 13.2 * T, 8, ink, 'center', true);
        break;
      }
      case 'mart': {
        for (let row = 0; row < 3; row++) {                                          // 三排货架
          const y = 6 + row * 3.4;
          r(ctx, 4, y, 7, 2.6, '#8f8ab5'); r(ctx, 4, y, 7, .25, paper);
          for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++)
            r(ctx, 4.3 + i * .72, y + .4 + s * .75, .55, .6,
              ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d', '#c05b86'][(i + s + row) % 5]);
        }
        r(ctx, 18, 6, 5, 5, '#c9e8f0'); f(ctx, 18, 6, 5, 5, ac);                   // 冷藏柜
        for (let s = 0; s < 3; s++) for (let i = 0; i < 5; i++)
          r(ctx, 18.5 + i * .9, 6.7 + s * 1.4, .6, 1.1, ['#4b8fd0', '#4caf7d', '#e2564d'][i % 3]);
        for (let i = 0; i < 8; i++) r(ctx, 24 + (i % 4) * 1.2, 7 + Math.floor(i / 4) * 1.2, 1, 1, '#c3bfff');
        r(ctx, 24, 10, 4, 4, '#5b4fb3'); D.text(ctx, 'SALE', 26 * T, 11 * T, 9, paper, 'center', true);
        r(ctx, 4, 15, 6, 1, '#c9c6b4'); r(ctx, 4.3, 14.6, 5.4, .4, '#d99b1f');      // 收银传送带
        for (let i = 0; i < 4; i++) r(ctx, 4.5 + i * 1.2, 14.2, .9, .5, paper);
        break;
      }
      case 'book': {
        for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {        // 书架
          const x = 3 + col * 5.2, y = 5 + row * 5;
          r(ctx, x, y, 4.6, 4, '#6b5540'); r(ctx, x, y, 4.6, .2, '#a07a55');
          for (let s = 0; s < 3; s++) {
            r(ctx, x, y + 1.3 + s * .9, 4.6, .12, '#3c2f24');
            for (let i = 0; i < 11; i++) r(ctx, x + .2 + i * .4, y + .45 + s * .9, .3, .85,
              ['#7a6a9c', '#4b8fb5', '#c05b86', '#4caf7d', '#d99b1f', '#f0e8d0'][(i + s + col) % 6]);
          }
        }
        r(ctx, 22, 10, 5, 1.4, '#8a6b4a'); r(ctx, 22.3, 9.4, 1.4, .7, '#e8d9b8'); // 阅读角
        D.circle(ctx, 24 * T, 9 * T, 5, '#ffd25a'); r(ctx, 23.8, 9, .4, 1.5, '#5b4a3a');
        r(ctx, 25, 11, 3, 2.4, '#a07a55'); r(ctx, 25, 11, 3, .3, paper);
        for (let i = 0; i < 6; i++) r(ctx, 3 + i * .7, 15.5, .5, 1, ['#c05b86', '#4b8fb5', '#d99b1f'][i % 3]);
        r(ctx, 13, 13, 3, 2, '#c9b89c'); r(ctx, 13.3, 12.6, 2.4, .4, paper);       // 新书台
        break;
      }
      case 'travel': {
        for (let i = 0; i < 6; i++) {                                                // 海报墙
          const x = 4 + (i % 3) * 5, y = 5 + Math.floor(i / 3) * 3.2;
          r(ctx, x, y, 4.4, 2.8, i % 2 ? '#7fb8d8' : '#8fd0e8'); f(ctx, x, y, 4.4, 2.8, paper);
          r(ctx, x + .2, y + 1.7, 4, 1.1, '#4b8fb5'); r(ctx, x + .2, y + 1.5, 4, .2, '#f0e8d0');
          D.circle(ctx, (x + 3.3) * T, (y + .8) * T, 4, '#ffe9c4');
        }
        D.circle(ctx, 21 * T, 7.5 * T, 11, '#4b8fb5'); D.circle(ctx, 21 * T, 7.5 * T, 9, '#7fb8d8'); // 地球仪
        r(ctx, 20.3, 6.8, 1.4, .5, '#4caf7d'); r(ctx, 21, 7.2, 1.3, .4, '#4caf7d'); r(ctx, 20.9, 8.4, .3, 1.4, '#8a6b4a');
        for (let i = 0; i < 3; i++) { r(ctx, 23 + i * 1.5, 11 + (i % 2) * .5, 1.3, 2, ['#8a6b4a', '#c05b86', '#4b8fb5'][i]); f(ctx, 23 + i * 1.5, 11 + (i % 2) * .5, 1.3, 2, paper, 1); }
        r(ctx, 4, 13, 6, 3, '#263a52'); f(ctx, 4, 13, 6, 3, ac);                     // 航班屏
        for (let i = 0; i < 4; i++) r(ctx, 4.5, 13.5 + i * .55, 4 - (i % 2) * .8, .18, i === Math.floor(time / 2) % 4 ? '#ffd25a' : 'rgba(255,255,255,.5)');
        break;
      }
      case 'estate': {
        for (let i = 0; i < 3; i++) {                                                // 户型图灯箱
          const x = 4 + i * 6;
          r(ctx, x, 5, 5.4, 4, '#fff8e8'); f(ctx, x, 5, 5.4, 4, ac);
          for (let k = 0; k < 4; k++) r(ctx, x + .5 + (k % 2) * 2.3, 5.7 + Math.floor(k / 2) * 1.5, 1.9, 1.2, 'rgba(107,74,51,.22)');
          D.text(ctx, ['290 万', '330 万', '470 万'][i], (x + 2.7) * T, 8.6 * T, 7, '#6b4a33', 'center', true);
        }
        r(ctx, 20, 10, 7, 5, '#c9e2e8'); f(ctx, 20, 10, 7, 5, paper);                // 沙盘
        for (let i = 0; i < 5; i++) { const x = 20.6 + i * 1.3; r(ctx, x, 11.4 - (i % 2) * .5, .9, 1.5, '#d8c4a4'); r(ctx, x, 11.2 - (i % 2) * .5, .9, .25, '#8a6b4a'); }
        r(ctx, 21, 13.4, 5, 1.2, '#7fb8d8'); r(ctx, 21.5, 13.7, 4, .6, 'rgba(255,255,255,.3)');
        D.circle(ctx, 10 * T, 13 * T, 14, '#8a6b4a'); D.circle(ctx, 10 * T, 13 * T, 12, '#a07a55'); // 洽谈圆桌
        r(ctx, 8.8, 12.6, 2.4, .5, paper); r(ctx, 9.2, 12.4, 1.4, .2, '#6b4a33');
        break;
      }
      case 'gym': {
        for (let i = 0; i < 8; i++) { r(ctx, 17 + (i % 4) * 1.9, 6 + Math.floor(i / 4) * 3, 1.6, 2.6, '#3d9a94');
          f(ctx, 17 + (i % 4) * 1.9, 6 + Math.floor(i / 4) * 3, 1.6, 2.6, paper, 1);
          r(ctx, 17.7 + (i % 4) * 1.9, 7.1 + Math.floor(i / 4) * 3, .3, .3, '#ffd25a'); }
        r(ctx, 16, 13, 11, 3, '#7fb8d8'); f(ctx, 16, 13, 11, 3, ac);                 // 泳池
        for (let i = 0; i < 7; i++) r(ctx, 16.4 + i * 1.5, 13.6 + Math.sin(time * 1.3 + i) * .18, 1.2, .14, 'rgba(255,255,255,.55)');
        D.circle(ctx, 25 * T, 12.6 * T, 5, '#e2564d'); D.circle(ctx, 25 * T, 12.6 * T, 2.5, '#c9e2e8');
        r(ctx, 4, 12, 5, 2, '#3d9a94'); D.text(ctx, '50 / 550', 6.5 * T, 12.7 * T, 8, paper, 'center', true);
        break;
      }
      case 'lock': {
        for (let i = 0; i < 18; i++) {                                                // 钥匙墙
          const x = 4 + (i % 9) * 1.6, y = 5.5 + Math.floor(i / 9) * 2.2;
          r(ctx, x, y, .25, 1.3, '#d8c9a8'); D.circle(ctx, x * T + 2, y * T + 2, 3, '#d8c9a8');
          for (let k = 0; k < 3; k++) r(ctx, x + .25, y + .5 + k * .3, .35, .12, '#8f92b5');
        }
        r(ctx, 20, 7, 6, 5, '#6b6f8c'); f(ctx, 20, 7, 6, 5, ac);                     // 配钥匙机
        r(ctx, 20.5, 8, 5, 2.4, '#3b3b5e'); r(ctx, 21.5, 8.6, 3, .4, '#c9c6b4');
        r(ctx, 22.8, 9, .3, 1.2, '#ffd25a'); D.circle(ctx, 23 * T, 10 * T, 3, '#8f92b5');
        r(ctx, 4, 12, 6, 3, '#c9e2e8'); f(ctx, 4, 12, 6, 3, paper);                  // 锁芯柜
        for (let i = 0; i < 4; i++) { D.circle(ctx, (5 + i * 1.4) * T, 13.3 * T, 5, '#8f92b5'); D.circle(ctx, (5 + i * 1.4) * T, 13.3 * T, 2, '#3b3b5e'); }
        break;
      }
      case 'study': {
        for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++)                // 文具墙
          r(ctx, 3.5 + i * 1.4, 6 + row * 2.6, .9, 1.8, ['#c05b86', '#4b8fb5', '#d99b1f', '#4caf7d', '#f0e8d0'][(i + row) % 5]);
        r(ctx, 3, 5.2, 24, .5, '#c05b86'); D.text(ctx, 'PASS ALL EXAM!', 15 * T, 5.25 * T, 8, '#fff', 'center', true);
        for (let i = 0; i < 10; i++) r(ctx, 18 + (i % 5) * 1.6, 10 + Math.floor(i / 5) * .8, 1.3, .7, paper); // 试卷堆
        r(ctx, 18, 11.6, 8, 2.4, '#8a3a63'); r(ctx, 18.3, 11.9, 7.4, 1.8, paper);
        r(ctx, 4, 12, 5, 3, '#c9b89c'); r(ctx, 4.3, 11.5, 4.4, .5, '#a07a55');        // 课桌
        r(ctx, 5, 13.2, 3, .2, '#c05b86'); D.circle(ctx, 8.4 * T, 13 * T, 3, '#4b8fb5');
        break;
      }
      case 'bbq': {
        r(ctx, 17, 5, 10, 1, '#4b4b78'); r(ctx, 18, 6, 8, .5, '#6b6f8c');             // 排烟罩
        r(ctx, 17, 7, 10, 3, '#3b3b5e'); f(ctx, 17, 7, 10, 3, ac);                    // 烤炉
        for (let i = 0; i < 9; i++) { r(ctx, 17.6 + i * 1.05, 8, .8, .35, '#d99b1f'); r(ctx, 17.9 + i * 1.05, 7.7, .2, 1.2, paper); }
        for (let i = 0; i < 3; i++) { D.circle(ctx, (5 + i * 6) * T, 13 * T, 12, '#7a5b3f'); D.circle(ctx, (5 + i * 6) * T, 13 * T, 9, '#a07a55');
          r(ctx, 4.6 + i * 6, 12.7, .8, .3, '#e2564d'); }
        r(ctx, 26, 11, 2, 4, '#8a6b4a'); f(ctx, 26, 11, 2, 4, paper, 1);              // 啤酒桶
        D.circle(ctx, 27 * T, 12 * T, 5, '#d99b1f');
        for (let i = 0; i < 5; i++) r(ctx, 11 + i * .8, 15.5, .6, 1, ['#e2564d', '#d99b1f', '#4caf7d'][i % 3]);
        break;
      }
      case 'arcade': {
        for (let i = 0; i < 4; i++) {                                                  // 机台
          const x = 14 + i * 3.4;
          r(ctx, x, 6, 2.8, 4.6, '#3b3b8f'); f(ctx, x, 6, 2.8, 4.6, '#a9b6ff', 1);
          r(ctx, x + .3, 6.5, 2.2, 2.2, '#0d0f28');
          const c = ['#e2564d', '#4fb8a8', '#d99b1f', '#c3bfff'][(i + Math.floor(time / 3)) % 4];
          r(ctx, x + .5, 6.8 + Math.sin(time * 2 + i) * .12, 1.8, 1.5, c);
          r(ctx, x + .5, 9.1, 2.2, .5, '#5b5b90'); D.circle(ctx, (x + 1) * T, 9.35 * T, 3, '#ffd25a');
          D.circle(ctx, (x + 1.9) * T, 9.35 * T, 2, '#e2564d');
        }
        r(ctx, 4, 11, 6, 3, '#5b4fb3'); r(ctx, 4.4, 11.4, 5.2, 1.6, '#2b2b52');       // 代币台
        for (let i = 0; i < 8; i++) D.circle(ctx, (5 + (i % 4) * 1.2) * T, (12 + Math.floor(i / 4) * .6) * T, 4, '#ffd25a');
        r(ctx, 22, 12, 6, 3, '#171738'); f(ctx, 22, 12, 6, 3, '#a9b6ff', 1);          // 排行榜
        for (let i = 0; i < 4; i++) r(ctx, 22.5, 12.5 + i * .6, 4.5 - i * .3, .18, i === 0 ? '#ffd25a' : 'rgba(255,255,255,.5)');
        break;
      }
      case 'game': {
        r(ctx, 4, 5, 20, 2, '#1c1c3e'); D.text(ctx, 'BUY NOW!', 14 * T, 5.5 * T, 12, '#c3bfff', 'center', true);
        r(ctx, 6, 8, 5, 5, '#e2564d'); f(ctx, 6, 8, 5, 5, paper);                     // 预购立牌
        D.text(ctx, '预购', 8.5 * T, 9.5 * T, 9, paper, 'center', true);
        r(ctx, 18, 8, 7, 4, '#0d0f28'); f(ctx, 18, 8, 7, 4, '#c3bfff', 1);            // 试玩电视
        r(ctx, 18.4, 8.4, 6.2, 3.2, ['#3b3b8f', '#4b8fd0', '#5b4fb3'][Math.floor(time / 2) % 3]);
        for (let i = 0; i < 4; i++) r(ctx, 19 + i * 1.4, 10.3, 1, .7, i === Math.floor(time) % 4 ? '#ffd25a' : '#8f92b5');
        for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++)                  // 光碟盒
          r(ctx, 4 + i * 1.1, 12 + row * 1.8, .9, 1.5, ['#4b8fd0', '#e2564d', '#4caf7d', '#d99b1f', '#c05b86'][(i + row) % 5]);
        r(ctx, 21, 13, 5, 2, '#3b3b8f'); for (let i = 0; i < 4; i++) D.circle(ctx, (22 + i * 1.1) * T, 14 * T, 4, '#8f92b5');
        break;
      }
      case 'rent': {
        for (let i = 0; i < 24; i++) r(ctx, 4, 2.6 + i * .22, 14, .12, i % 2 ? '#8f8a72' : '#a09880'); // 卷帘
        r(ctx, 4, 8, 14, .5, 'rgba(255,236,180,.6)'); r(ctx, 5, 8.5, 12, 4, 'rgba(255,236,180,.10)');
        for (let i = 0; i < 5; i++) { const x = 5 + (i % 3) * 3, y = 11 + Math.floor(i / 3) * 2;
          r(ctx, x, y, 2.4, 1.7, '#b9a482'); f(ctx, x, y, 2.4, 1.7, '#8a6b4a', 1); r(ctx, x + .3, y + .5, 1.8, .2, '#d8c9a8'); }
        r(ctx, 20, 6, 6, 4, '#f0e8cc'); f(ctx, 20, 6, 6, 4, '#a08a5b');               // 电话牌
        D.text(ctx, '12347769', 23 * T, 7.4 * T, 9, '#6b4a33', 'center', true);
        r(ctx, 20.5, 8.6, 5, 1, 'rgba(107,74,51,.20)');
        r(ctx, 12, 14, .4, 3, '#8a6b4a'); r(ctx, 11.4, 16.5, 1.6, .5, '#c9b89c');     // 扫帚
        break;
      }
      case 'vending': {
        r(ctx, 18, 5, 6, 9, '#3a5a68'); f(ctx, 18, 5, 6, 9, ac);                      // 售卖机
        r(ctx, 18.4, 5.5, 4.4, 6, '#c9e8f0');
        for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
          r(ctx, 18.7 + i * .85, 5.9 + row * 1.7, .6, 1.2, ['#4b8fd0', '#e2564d', '#4caf7d', '#d99b1f'][(i + row) % 4]);
          r(ctx, 18.7 + i * .85, 5.9 + row * 1.7, .6, .15, 'rgba(255,255,255,.6)');
        }
        for (let i = 0; i < 5; i++) D.circle(ctx, (18.9 + i * .85) * T, 11.9 * T, 2.5, i === Math.floor(time) % 5 ? '#ffd25a' : '#7fe0c8');
        r(ctx, 18.6, 12.6, 3.4, 1.1, '#1b1c3a'); r(ctx, 18.9, 12.9, 2.8, .2, 'rgba(255,255,255,.3)');
        r(ctx, 4, 11, 5, 3, '#c9c6b4'); f(ctx, 4, 11, 5, 3, paper); D.text(ctx, '请勿踢', 6.5 * T, 12 * T, 8, '#e2564d', 'center', true);
        break;
      }
      /* ===== 迂龙路店内的专属补笔：只加点缀，不盖 KITS 原有软装 ===== */
      case 'snackstreet': {
        for (let i = 0; i < 9; i++) {                       // 一排小灯笼与招幌
          const x = 2 + i * 3;
          D.rect(ctx, x * T, 2 * T + 6, 1, 6, 'rgba(80,50,30,.55)');
          D.circle(ctx, (x + .4) * T, 3 * T + 5, 4, i % 2 ? '#e2564d' : '#d99b1f');
          D.rect(ctx, (x - .1) * T, 3 * T + 9, .8 * T, 2, '#ffd25a');
        }
        for (let i = 0; i < 4; i++) {                       // 蒸笼顶上冒出的竹盖与竹签桶
          const x = 4 + i * 6;
          D.rect(ctx, x * T, 8 * T - 3, 22, 3, 'rgba(210,170,100,.6)');
          D.rect(ctx, (x + 5) * T, 15 * T, 6, 12, 'rgba(160,120,70,.6)');
          for (let k = 0; k < 4; k++) D.line(ctx, (x + 5) * T + 1 + k, 15 * T, (x + 5) * T + 3 + k, 15 * T - 9, '#d8c9a8', 1);
        }
        D.text(ctx, '先吃后付', 15 * T, 16 * T + 4, 8, '#8a5b3b', 'center', true);
        break;
      }
      case 'netbar': {
        for (let i = 0; i < 6; i++) {                       // 每台屏幕一层扫光
          const x = 3 + (i % 3) * 7, y = 6 + Math.floor(i / 3) * 5;
          D.rect(ctx, (x + .4) * T, (y + .5) * T + ((time * 12 + i * 7) % 22), 2.6 * T, 2,
            'rgba(127,224,200,' + (.10 + Math.sin(time * 2 + i) * .07).toFixed(2) + ')');
          D.rect(ctx, (x + .5) * T, (y + 2.1) * T, 2.4 * T, 2, 'rgba(127,224,200,.22)');
        }
        D.rect(ctx, 2 * T, 9 * T, 26 * T, 2, 'rgba(127,224,200,' + (.25 + Math.sin(time * 2.4) * .16).toFixed(2) + ')');
        for (let i = 0; i < 5; i++) D.rect(ctx, (23 + i * .5) * T, 4 * T + 2, 3, 6, i % 2 ? '#d99b1f' : '#e2564d');
        break;
      }
      case 'ticket': {
        for (let i = 0; i < 3; i++) {                       // 闸机绿灯与候车黄线
          const x = 8 + i * 5.5;
          D.circle(ctx, (x + 1) * T, 12 * T + 4, 3, i === Math.floor(time) % 3 ? '#7fe0c8' : '#4fb8a8');
          D.rect(ctx, x * T, 14 * T, 3 * T, 2, 'rgba(255,210,90,.55)');
        }
        for (let i = 0; i < 4; i++) D.rect(ctx, (12 + i * 2.2) * T, 6 * T, 1.6 * T, 3,
          i === Math.floor(time / 2) % 4 ? '#ffd25a' : 'rgba(255,255,255,.42)');
        D.text(ctx, '落华城 →', 24 * T, 10 * T, 7, '#4fb8a8', 'center', true);
        break;
      }
      case 'court': {
        D.circle(ctx, 15 * T, 3 * T + 8, 9, '#c9a97e'); D.circle(ctx, 15 * T, 3 * T + 8, 7, '#b62026'); // 门厅徽章
        D.rect(ctx, 14.6 * T, 3 * T + 7, 6, 4, '#ffd25a');
        for (let i = 0; i < 6; i++) D.rect(ctx, (22 + (i % 3) * 1.6) * T, (5 + Math.floor(i / 3) * .7) * T,
          1.2 * T, 4, 'rgba(107,74,51,.35)');                                                     // 卷宗色条
        for (let i = 0; i < 8; i++) D.rect(ctx, (3 + i * 3) * T, 15 * T, 2 * T, 3, 'rgba(143,146,181,.35)');
        D.rect(ctx, 6 * T, 6 * T, 5 * T, 2, 'rgba(255,210,90,' + (.25 + Math.sin(time * 2) * .15).toFixed(2) + ')');
        break;
      }
      case 'dapaidang': {
        for (let i = 0; i < 8; i++) {                       // 一串大红灯笼
          const x = 3 + i * 3.2;
          D.line(ctx, (x + .5) * T, 2 * T + 6, (x + .5) * T, 3 * T + 4, '#8a2a22', 1);
          D.circle(ctx, (x + .5) * T, 3 * T + 8, 5, '#b62026');
          D.rect(ctx, (x + .1) * T, 3 * T + 12, .8 * T, 3, '#ffd25a');
        }
        for (let i = 0; i < 3; i++) {                       // 红布圆桌
          const x = 5 + i * 7;
          D.circle(ctx, (x + 2) * T, 13 * T, 13, 'rgba(165,30,34,.55)');
          D.circle(ctx, (x + 2) * T, 13 * T, 8, 'rgba(240,220,180,.45)');
          D.rect(ctx, (x + 1.6) * T, 12.7 * T, .8 * T, 3, '#8a6b4a');
        }
        D.text(ctx, '今日爆款 32', 15 * T, 16 * T + 3, 8, '#b62026', 'center', true);
        break;
      }
      case 'telecom': {
        for (let i = 0; i < 11; i++)                       // 号码段飘条
          D.rect(ctx, (3 + (i % 4) * 6) * T, (5 + Math.floor(i / 4) * .8) * T,
            4.6 * T, 4, i === Math.floor(time) % 11 ? '#4fb8a8' : 'rgba(29,91,88,.32)');
        for (let i = 0; i < 9; i++)                        // SIM 卡托小格
          D.rect(ctx, (18 + (i % 5) * 1.6) * T, (10 + Math.floor(i / 5) * 1.4) * T, 1.1 * T, 9,
            ['#4fb8a8', '#d99b1f', '#e2564d'][i % 3]);
        D.rect(ctx, 4 * T, 13 * T, 8 * T, 2, 'rgba(127,224,200,' + (.20 + Math.sin(time * 2) * .12).toFixed(2) + ')');
        break;
      }
      case 'police': {
        D.circle(ctx, 6 * T, 3 * T + 6, 12, 'rgba(127,168,232,' + (.10 + Math.sin(time * 1.8) * .06).toFixed(2) + ')');
        D.rect(ctx, 4 * T, 6 * T, 5 * T, 1, '#3f6b8f');                  // 桌上地图册
        D.rect(ctx, 4.5 * T, 6.2 * T, 4 * T, 2, 'rgba(240,232,204,.65)');
        for (let i = 0; i < 3; i++) D.line(ctx, (5 + i) * T, 6.2 * T, (5.4 + i) * T, 6.7 * T, '#4b8fb5', 1);
        D.rect(ctx, 22 * T, 8 * T, 4 * T, 2, 'rgba(255,255,255,.5)');     // 登记簿
        D.circle(ctx, 26 * T, 12 * T, 4, '#4caf7d'); D.rect(ctx, 25.7 * T, 12 * T, .6 * T, 5, '#8a6b4a');
        break;
      }
    }
    /* 每店都有的小物：价签排、购物篮、地贴箭头、墙上小告示 */
    for (let i = 0; i < 4; i++) {
      const x = 11 + i * 3.4;
      r(ctx, x, 15.7, 1.5, .55, paper); r(ctx, x + .15, 15.85, 1.1, .12, ac);
    }
    D.rect(ctx, 28 * T, 15 * T, 8, 6, 'rgba(255,210,90,.55)');
    D.rect(ctx, 28 * T + 3, 15 * T + 2, 3, 2, 'rgba(27,28,58,.45)');
    /* 光尘（所有店都有一点，跟着灯慢慢浮） */
    for (let i = 0; i < 14; i++) {
      const dx = 3 + ((i * 37) % 24), dy = 3 + ((i * 53) % 12) + Math.sin(time * .6 + i) * .6;
      D.rect(ctx, dx * T + (i % 3) * 3, dy * T, 1, 1, 'rgba(255,255,255,' + (.18 + Math.sin(time * 1.1 + i) * .12).toFixed(2) + ')');
    }
  }

  /* ---------------- 动态氛围层 ---------------- */
  function motion(ctx, p, t) {
    const ty = p.type, th = THEMES[ty] || THEMES.mart, m = th.motion, time = t.time || 0;
    const ac = th.accent;
    if (m === 'steam') {
      for (let i = 0; i < 5; i++) {
        const bx = (ty === 'cafe' ? 18 : 18.5) * T + i * 9, ph = (time * .55 + i * .37) % 1;
        const yy = (ty === 'cafe' ? 7 : 7.4) * T - ph * 34, xx = bx + Math.sin(ph * 6 + i) * 5;
        D.rect(ctx, xx, yy, 3, 3, 'rgba(255,255,255,' + ((1 - ph) * .34).toFixed(2) + ')');
        D.rect(ctx, xx + 2, yy - 4, 2, 2, 'rgba(255,255,255,' + ((1 - ph) * .20).toFixed(2) + ')');
      }
    } else if (m === 'screen') {
      const yy = (ty === 'tech' ? 7.6 : ty === 'mart' ? 14 : ty === 'travel' ? 13.6 : 11.9) * T;
      for (let i = 0; i < 3; i++)
        D.rect(ctx, 17 * T + i * 14, yy - 6 + Math.sin(time * 3 + i) * 2, 11, 1, 'rgba(255,255,255,' + (.10 + Math.sin(time * 2 + i) * .08).toFixed(2) + ')');
      D.rect(ctx, 18 * T, yy + Math.sin(time * 4) * 3, 2, 2, ac);
    } else if (m === 'neon') {
      const a = .18 + Math.sin(time * 2.2) * .12;
      D.rect(ctx, 4 * T, 5 * T, 20 * T, 2, 'rgba(195,191,255,' + a.toFixed(2) + ')');
      D.rect(ctx, 4 * T, 5 * T + 2, 20 * T, 1, 'rgba(255,255,255,' + (a * .6).toFixed(2) + ')');
      for (let i = 0; i < 6; i++) D.rect(ctx, (5 + i * 3.4) * T, 15 * T, 6, 2, 'rgba(169,182,255,' + (.2 + Math.sin(time * 3 + i) * .15).toFixed(2) + ')');
    } else if (m === 'water') {
      for (let i = 0; i < 8; i++) {
        const x = 16.4 * T + i * 24, y = 13.5 * T + Math.sin(time * 1.6 + i * .8) * 3;
        D.rect(ctx, x, y, 16, 1, 'rgba(255,255,255,.28)');
        D.rect(ctx, x + 4, y + 3, 9, 1, 'rgba(255,255,255,.14)');
      }
    } else if (m === 'spark') {
      const ph = (time * 1.4) % 1;
      if (ph < .22) {
        const sx = 23 * T, sy = 10 * T;
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3 + time * 4;
          D.rect(ctx, sx + Math.cos(a) * (5 + i * 2), sy + Math.sin(a) * (5 + i * 2), 2, 2, '#ffd25a');
        }
      }
    } else if (m === 'flame') {
      for (let i = 0; i < 7; i++) {
        const x = 17.8 * T + i * 22, hh = 6 + Math.sin(time * 7 + i * 1.3) * 5;
        D.rect(ctx, x, 8.6 * T - hh, 4, hh, i % 2 ? 'rgba(255,180,106,.72)' : 'rgba(255,210,90,.55)');
        D.rect(ctx, x + 1, 8.6 * T - hh * .55, 2, hh * .5, 'rgba(255,255,255,.35)');
      }
    } else { /* dust：斜光柱里慢慢浮的灰 */
      const x0 = (ty === 'rent' ? 5 : 12) * T;
      for (let i = 0; i < 12; i++) {
        const px = x0 + ((i * 29 + time * 6) % (ty === 'rent' ? 190 : 130));
        const py = 5 * T + ((i * 47 + time * 9) % 120);
        D.rect(ctx, px, py, 1, 1, 'rgba(255,240,200,' + (.12 + Math.sin(time + i) * .10).toFixed(2) + ')');
      }
    }
  }

  /* ---------------- 专属精绘店的氛围增强层 ----------------
     这 5 家店自己那套室内已经画得很满，不叠硬装 / 软装盖住它，
     只在最上层加一层自适应尺寸的半透明光：灯槽柔光锥、光尘、吊旗、
     地贴反光，再按店型给一点小动画，跟着同一台时间钟动。 */
  function glow(ctx, p, t) {
    const W = p.w * T, H = p.h * T, time = t.time || 0;
    const th = THEMES[p.type] || THEMES.mart, ac = th.accent;
    const n = Math.max(4, Math.round(p.w / 7));
    for (let i = 0; i < n; i++) {
      const lx = (i + .5) * W / n;
      D.rect(ctx, lx - 9, 2 * T + 2, 18, 3, 'rgba(255,248,224,' + (.32 + Math.sin(time * 1.6 + i) * .07).toFixed(2) + ')');
      for (let k = 1; k <= 5; k++)
        D.rect(ctx, lx - 9 - k * 5, 2 * T + 5 + k * 7, 18 + k * 10, 7,
          'rgba(255,255,255,' + ((.045 / k) + Math.sin(time * 1.3 + i) * .006).toFixed(3) + ')');
    }
    /* 光尘：按面积铺，慢慢浮 */
    for (let i = 0; i < 26; i++) {
      const px = ((i * 71 + time * 5) % (W - 40)) + 20;
      const py = 3 * T + ((i * 47 + time * 8) % (H - 6 * T));
      D.rect(ctx, px, py, 1, 1, 'rgba(255,240,200,' + (.10 + Math.sin(time + i) * .09).toFixed(2) + ')');
    }
    /* 吊旗 */
    for (let i = 0; i < n; i++) {
      const bx = (i + .5) * W / n - 5, by = 2 * T + 8 + Math.sin(time * 1.2 + i) * 1.2;
      D.rect(ctx, bx, by, 10, 9, i % 2 ? 'rgba(255,255,255,.22)' : 'rgba(255,210,90,.28)');
      D.rect(ctx, bx + 2, by + 2, 6, 2, 'rgba(27,28,58,.20)');
    }
    /* 店型小动画：只加光，不改任何实体 */
    if (p.type === 'wardrobe') {                    // 扶梯灯带一格格往上走
      for (let i = 0; i < 7; i++)
        D.rect(ctx, (p.w - 8) * T + i * 4, (p.h - 5) * T - ((time * 9 + i * 4) % 28), 3, 5,
          'rgba(195,191,255,' + (.22 + Math.sin(time * 3 + i) * .16).toFixed(2) + ')');
    } else if (p.type === 'arcade') {               // 屏幕扫光 / 霓虹呼吸
      D.rect(ctx, 4 * T, 5 * T, (p.w - 8) * T, 2, 'rgba(195,191,255,' + (.14 + Math.sin(time * 2.2) * .10).toFixed(2) + ')');
      for (let i = 0; i < 5; i++)
        D.rect(ctx, (5 + i * 3) * T, 8 * T + ((time * 10 + i * 6) % 26), 10, 2,
          'rgba(127,224,200,' + (.10 + Math.sin(time * 2 + i) * .07).toFixed(2) + ')');
    } else if (p.type === 'record') {               // 唱片机转盘的一点反光
      const a = time * 1.3;
      D.rect(ctx, 5 * T + Math.cos(a) * 9, 11 * T + Math.sin(a) * 5, 3, 3, 'rgba(255,214,90,.45)');
    } else if (p.type === 'salon') {                // 转灯柱的光扫过地砖
      D.rect(ctx, 2 * T, (p.h - 4) * T, (p.w - 4) * T, 2,
        'rgba(226,86,77,' + (.10 + Math.sin(time * 2) * .07).toFixed(2) + ')');
    }
    /* 入口地贴反光 */
    D.rect(ctx, W / 2 - 2 * T, (p.h - 2) * T, 4 * T, 2, 'rgba(255,210,90,.30)');
  }

  /* ---------------- prop 分发 ---------------- */
  function prop(ctx, p, t) {
    if (p.kind === 'siEnv') return env(ctx, p, t);
    if (p.kind === 'siKit') return kit(ctx, p, t);
    if (p.kind === 'siMotion') return motion(ctx, p, t);
    if (p.kind === 'siGlow') return glow(ctx, p, t);
    if (p.kind === 'siCustomer') {
      const x = p.x * T, y = p.y * T + (p.bob ? Math.sin((t.time || 0) * 2 + p.bob) * 1.2 : 0);
      D.rect(ctx, x - 4, y + 14, 10, 3, 'rgba(10,10,30,.22)');
      D.rect(ctx, x - 3, y + 2, 8, 12, p.color);
      D.rect(ctx, x - 2, y - 6, 6, 7, '#e8c9a8');
      D.rect(ctx, x - 2, y - 7, 6, 2, p.hair || '#3b3b5e');
      D.rect(ctx, x - 4, y + 4, 2, 7, p.color); D.rect(ctx, x + 4, y + 4, 2, 7, p.color);
      D.rect(ctx, x - 1, y + 1, 1, 1, '#1b1c3a'); D.rect(ctx, x + 2, y + 1, 1, 1, '#1b1c3a');
      if (p.bag) { D.rect(ctx, x + 3, y + 8, 5, 6, '#c9b89c'); }
    }
  }

  /* ---------------- 给 interior() 注入细节 ---------------- */
  function decorate(s, shopId) {
    if (!s || s.id.indexOf('interior:') !== 0 || s.siDone) return s;
    s.siDone = true;
    const shop = PC.SHOP_BY_ID[shopId] || PC.SHOP_BY_ID.mart;
    const ty = shop.type;
    if (!THEMES[ty]) return s;
    /* 三层：硬装 → 软装 → 动态（顺序即绘制顺序） */
    s.props.push({ kind: 'siEnv', x: 0, y: 0, w: 30, h: 18, type: ty });
    s.props.push({ kind: 'siKit', x: 0, y: 0, w: 30, h: 18, type: ty });
    s.props.push({ kind: 'siMotion', x: 0, y: 0, w: 30, h: 18, type: ty });
    /* 顾客：避开已有家具与交互点 */
    const cand = [[11, 8], [24, 10], [9, 13], [20, 14], [26, 8], [6, 10]];
    const cols = ['#4b8fd0', '#c05b86', '#4caf7d', '#d99b1f', '#8f6bc0'];
    let nCust = 0;
    cand.forEach((c, i) => {
      if (nCust >= 4) return;
      const [cx, cy] = c;
      if (s.solid[cy] && s.solid[cy][cx]) return;
      if (s.points.some(q => Math.abs(q.x / T - cx) < 2 && Math.abs(q.y / T - cy) < 2)) return;
      nCust++;
      s.props.push({ kind: 'siCustomer', x: cx, y: cy, color: cols[i % cols.length],
        hair: ['#3b3b5e', '#6b4a33', '#26265a'][i % 3], bag: i % 2 === 0, bob: i + 1 });
    });
    /* 3 个细看点，落在空地、互不重叠 */
    const spots = SPOTS[ty] || [];
    const grid = [[7, 9], [14, 9], [22, 9], [7, 13], [14, 13], [22, 13], [11, 6], [20, 6]];
    let made = 0;
    grid.forEach((g, gi) => {
      if (made >= 3) return;
      const [cx, cy] = g;
      if (s.solid[cy] && s.solid[cy][cx]) return;
      if (s.points.some(q => Math.abs(q.x / T - cx) < 2.4 && Math.abs(q.y / T - cy) < 2.4)) return;
      const def = spots[made]; if (!def) return;
      s.points.push({ id: 'siLook_' + shopId + '_' + made, type: 'siLook', shop: shopId, idx: made,
        x: cx * T, y: cy * T + 8, label: '细看 · ' + def.label });
      made++;
    });
    s.siShop = shopId;
    return s;
  }

  /* 专属精绘的店内场景（霍尔德比 / 游趣 / Virtualland / 硬件运动 / 试衣间 …）
     不再走通用 interior()，但「细看点 / 顾客 / 见闻」照样要有，沉浸式体验不漏一家。
     只补交互与人物，不覆盖它们自己那套更精细的硬装与软装。 */
  function decorateAny(id, s) {
    if (!s || s.siDone || !s.shop || !s.indoor) return s;
    if (id.indexOf('shop:') !== 0 && id.indexOf('wardrobe:') !== 0 &&
        id !== 'livehouse' && id !== 'fitting') return s;
    const shopId = s.shop.id, ty = s.shop.type;
    if (!THEMES[ty]) return s;
    s.siDone = true;
    const cols = ['#4b8fd0', '#c05b86', '#4caf7d', '#d99b1f'];
    const spots = SPOTS[ty] || [];
    /* 先收一批可用空格，再按「彼此离得远」贪心挑，避免三个点挤在同一排 */
    const free = [];
    for (let gy = 3; gy < s.h - 2; gy += 2)
      for (let gx = 3; gx < s.w - 2; gx += 3) {
        if (!s.solid[gy] || s.solid[gy][gx]) continue;
        if (s.points.some(q => Math.abs(q.x / T - gx) < 2.2 && Math.abs(q.y / T - gy) < 2.2)) continue;
        free.push([gx, gy]);
      }
    /* 按行轮转排序，三个点尽量分布在不同区域，而不是挤在同一排 */
    const rows = {}; free.forEach(c => { (rows[c[1]] = rows[c[1]] || []).push(c); });
    const rk = Object.keys(rows).map(Number).sort((x, y) => x - y);
    const order = []; let ri = 0;
    while (order.length < free.length) {
      let any = false;
      rk.forEach(k => { if (rows[k][ri]) { order.push(rows[k][ri]); any = true; } });
      ri++; if (!any) break;
    }
    const chosen = [];
    order.forEach(c => {
      if (chosen.length >= 6) return;
      if (chosen.some(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) < 6)) return;
      chosen.push(c);
    });
    /* 前 3 个做细看点，其余做顾客 */
    let nl = 0;
    chosen.forEach((c, i) => {
      if (i < 3 && nl < 3) {
        s.points.push({ id: 'siLook_' + shopId + '_' + nl, type: 'siLook', shop: shopId, idx: nl,
          x: c[0] * T, y: c[1] * T + 8,
          label: '细看 · ' + (spots[nl] ? spots[nl].label : '店内一角') });
        nl++;
      } else if (i >= 3) {
        s.props.push({ kind: 'siCustomer', x: c[0], y: c[1], color: cols[i % cols.length],
          hair: '#3b3b5e', bag: i % 2 === 0, bob: i + 1 });
      }
    });
    /* 专属店里本来就有店员，顾客至少补到 2 位 */
    let nc = chosen.length - 3;
    for (let i = 0; i < free.length && nc < 2; i++) {
      const c = free[i];
      if (chosen.indexOf(c) >= 0) continue;
      if (chosen.some(q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) < 3)) continue;
      s.props.push({ kind: 'siCustomer', x: c[0], y: c[1], color: cols[nc % cols.length],
        hair: '#26265a', bag: false, bob: nc + 5 });
      nc++;
    }
    s.props.push({ kind: 'siGlow', x: 0, y: 0, w: s.w, h: s.h, type: ty });
    s.siShop = shopId;
    return s;
  }

  /* ---------------- 进店欢迎演出 ---------------- */
  let welcomeTimer = 0;
  function welcomeEl() {
    let el = $('siWelcome');
    if (!el) {
      el = document.createElement('div'); el.id = 'siWelcome'; el.className = 'hidden';
      const app = $('app') || document.body; app.appendChild(el);
    }
    return el;
  }
  function onEnter(shopId) {
    const shop = PC.SHOP_BY_ID[shopId], th = shop && THEMES[shop.type];
    if (!th) return;
    const q = ensure();
    q.visit[shopId] = (q.visit[shopId] || 0) + 1;
    const first = q.visit[shopId] === 1;
    if (PC.State && PC.State.save) PC.State.save();
    if (PC.State && PC.State.logMsg)
      PC.State.logMsg('走进 ' + shop.name + '，' + th.amb.replace(/[。，]$/, ''));
    const line = th.clerk[Math.floor(Math.random() * th.clerk.length)];
    const el = welcomeEl();
    el.innerHTML = '<span class="si-w-icon">店</span><span class="si-w-body">' +
      '<b>' + U.escape(shop.name) + (first ? ' · 初访' : ' · 第' + q.visit[shopId] + '次') + '</b>' +
      '<small>' + U.escape(th.amb) + '</small>' +
      '<em>「' + U.escape(line) + '」</em></span><span class="si-w-tip">按 A 细看店内</span>';
    el.classList.remove('hidden', 'out'); void el.offsetWidth; el.classList.add('in');
    try { PC.Audio.sfx('screen'); } catch (e) { }
    clearTimeout(welcomeTimer);
    welcomeTimer = setTimeout(() => {
      el.classList.remove('in'); el.classList.add('out');
      setTimeout(() => el.classList.add('hidden'), 400);
    }, 3600);
  }

  /* ---------------- 细看页（像素插画 + 可做动作） ---------------- */
  function paintVignette(cv, ty, idx) {
    if (!cv) return;
    cv.width = 192; cv.height = 108;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const th = THEMES[ty] || THEMES.mart, ac = th.accent;
    const S = 2;
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * S, y * S, w * S, h * S); };
    R(0, 0, 96, 54, '#26265a'); R(2, 2, 92, 50, ty === 'arcade' || ty === 'game' ? '#171738' : '#3b3b5e');
    for (let i = 0; i < 92; i += 4) R(2 + i, 3, .5, 46, 'rgba(255,255,255,.035)');
    R(2, 2, 92, 2, ac); R(2, 49, 92, 3, '#1b1c3a');
    /* 灯与光锥 */
    for (let i = 0; i < 3; i++) { const lx = 16 + i * 30;
      R(lx, 4, 8, 1, '#fff8e0');
      for (let k = 1; k <= 5; k++) R(lx - k * 3, 5 + k * 6, 8 + k * 6, 6, 'rgba(255,255,255,' + (.05 / k).toFixed(3) + ')');
    }
    /* 按 art 类型画「店内一角」 */
    const art = (SPOTS[ty] && SPOTS[ty][idx] && SPOTS[ty][idx].art) || 'shelf';
    if (art === 'shelf' || art === 'rack' || art === 'wall' || art === 'pile') {
      R(8, 12, 80, 3, '#8a6b4a'); R(8, 30, 80, 3, '#8a6b4a'); R(8, 44, 80, 2, '#5b4a3a');
      for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++) {
        const h = art === 'pile' ? 4 + (i % 3) * 2 : 10 + (i % 3) * 2;
        R(9 + i * 5, 27 - h + row * 16, 4, h,
          ['#e2564d', '#4b8fd0', '#d99b1f', '#4caf7d', '#c05b86', '#f0e8d0'][(i + row + idx) % 6]);
      }
    } else if (art === 'screen' || art === 'case') {
      for (let i = 0; i < 3; i++) {
        R(8 + i * 28, 12, 24, 28, '#0d0f28');
        R(9 + i * 28, 13, 22, 26, i === 1 ? ac : '#3b3b8f');
        R(9 + i * 28, 13, 22, 3, 'rgba(255,255,255,.35)');
        for (let k = 0; k < 4; k++) R(11 + i * 28, 20 + k * 4, 12 - k * 2, 1, 'rgba(255,255,255,.5)');
      }
      R(8, 42, 80, 3, '#8f92b5');
    } else if (art === 'table' || art === 'desk' || art === 'mirror' || art === 'steam' || art === 'flame' || art === 'spark' || art === 'water') {
      R(16, 32, 64, 4, '#8a6b4a'); R(20, 36, 4, 14, '#5b4a3a'); R(72, 36, 4, 14, '#5b4a3a');
      R(30, 24, 22, 8, '#c9bda5'); R(32, 26, 18, 3, ac);
      R(58, 26, 6, 6, '#e8d9b8'); R(59, 22, 4, 4, '#ffd25a');
      if (art === 'steam' || art === 'flame' || art === 'spark') for (let i = 0; i < 5; i++)
        R(33 + i * 4, 18 - (i % 3) * 4, 2, 3, 'rgba(255,255,255,.42)');
      if (art === 'water') for (let i = 0; i < 10; i++) R(10 + i * 8, 42 + (i % 2) * 3, 6, 1, 'rgba(255,255,255,.4)');
    }
    /* 人物剪影与地面 */
    R(4, 50, 88, 4, 'rgba(10,10,30,.30)');
    R(76, 30, 7, 20, '#2c2c58'); R(76, 24, 6, 7, '#e8c9a8'); R(76, 23, 6, 2, '#3b3b5e');
    /* 拍立得白边与角标 */
    ctx.fillStyle = '#f4f1e4'; ctx.fillRect(0, 0, 192, 8); ctx.fillRect(0, 100, 192, 8);
    ctx.fillStyle = '#8b87c0'; ctx.font = 'bold 9px "Courier New","WenQuanYi Micro Hei",monospace';
    ctx.fillText((THEMES[ty] || THEMES.mart).n.slice(0, 12) + ' · 店内', 6, 102);
  }

  function look(pt) {
    const shop = PC.SHOP_BY_ID[pt.shop], ty = shop && shop.type;
    if (!ty || !SPOTS[ty]) return;
    const def = SPOTS[ty][pt.idx] || SPOTS[ty][0];
    /* 面板一开，进店横幅立刻收起，别盖住细看页 */
    const wel = $('siWelcome'); if (wel) { clearTimeout(welcomeTimer); wel.classList.remove('in'); wel.classList.add('hidden'); }
    const th = THEMES[ty], q = ensure();
    const key = pt.shop + ':' + pt.idx;
    const isNew = !q.seen[key];
    q.seen[key] = true;
    if (PC.State && PC.State.save) PC.State.save();
    if (PC.Audio) PC.Audio.sfx('bag');
    renderLook(pt.shop, pt.idx, isNew);
  }

  function renderLook(shopId, idx, isNew, msg) {
    const shop = PC.SHOP_BY_ID[shopId], ty = shop.type, def = SPOTS[ty][idx], th = THEMES[ty];
    const q = ensure();
    let h = '<div class="si-look"><div class="si-shot"><canvas id="siShot" width="192" height="108"></canvas>' +
      '<span class="si-shot-cap">' + U.escape(shop.name) + ' · 店内一角</span></div>';
    h += '<div class="si-head"><span class="si-kicker">店内细看 · ' + (idx + 1) + '/3</span>' +
      '<b>' + U.escape(def.title) + '</b></div>';
    h += '<div class="si-amb">' + U.escape(th.amb) + '</div>';
    h += '<p class="si-text">' + U.escape(def.text) + '</p>';
    h += '<div class="si-clerk">店员：「' + U.escape(th.clerk[(q.visit[shopId] || 0) % th.clerk.length]) + '」</div>';
    if (isNew) h += '<div class="si-new">✦ 新的店内见闻已收进图鉴</div>';
    if (msg) h += '<div class="si-msg">' + U.escape(msg) + '</div>';
    h += '<div class="section-t">在这里可以做点什么</div><div class="si-acts">';
    def.acts.forEach((a, i) => {
      h += '<button class="mini si-act" data-siact="' + i + '" data-sishop="' + shopId + '" data-siidx="' + idx + '">' +
        U.escape(a.l) + ' <small>' + U.escape(a.k === 'mood' ? '心情' : a.k === 'stamina' ? '体力' :
          a.k === 'knowledge' ? '学识' : '体魄') + ' +' + a.v + '</small></button>';
    });
    h += '</div><div class="ph-ops"><button class="mini" data-sibook="1">店内见闻图鉴 · ' + seenCount() + '/' + totalSpots() + '</button>' +
      '<button class="mini" data-siclose="1">逛完了 · 回店里</button></div></div>';
    PC.UI.openPanel('店内 · ' + def.label, h, '<span>' + U.escape(shop.name) + '</span><span>按 A 细看 · 见闻 ' + seenCount() + '/' + totalSpots() + '</span>');
    paintVignette($('siShot'), ty, idx);
  }

  function doAct(btn) {
    const shopId = btn.dataset.sishop, idx = +btn.dataset.siidx, ai = +btn.dataset.siact;
    const shop = PC.SHOP_BY_ID[shopId], ty = shop && shop.type;
    if (!SPOTS[ty]) return;
    const a = SPOTS[ty][idx].acts[ai]; if (!a) return;
    const q = ensure(); q.acts++;
    if (PC.State && PC.State.change) PC.State.change(a.k, a.v);
    if (PC.State && PC.State.save) PC.State.save();
    if (PC.State && PC.State.logMsg) PC.State.logMsg('在 ' + shop.name + ' ' + a.l + '：' + a.m);
    try { PC.Audio.sfx(a.s); } catch (e) { }
    renderLook(shopId, idx, false, a.m);
    if (PC.UI && PC.UI.toast) PC.UI.toast(a.m);
    if (PC.UI && PC.UI.updateHUD) PC.UI.updateHUD();
  }

  function openBook() {
    const q = ensure();
    let h = '<div class="si-book"><div class="si-book-head">逛过的店会在这里留下一行。' +
      '<b>' + seenCount() + ' / ' + totalSpots() + '</b> 处店内见闻，做过 ' + q.acts + ' 件小事。</div>';
    Object.keys(SPOTS).forEach(ty => {
      const th = THEMES[ty];
      const shops = PC.SHOPS.filter(s => s.type === ty);
      shops.forEach(shop => {
        h += '<div class="si-book-shop"><b>' + U.escape(shop.name) + '</b>' +
          '<span>来过 ' + (q.visit[shop.id] || 0) + ' 次</span></div><div class="si-book-grid">';
        SPOTS[ty].forEach((sp, i) => {
          const got = !!q.seen[shop.id + ':' + i];
          h += '<span class="si-book-i' + (got ? ' got' : '') + '">' + (got ? '✦ ' : '· ') +
            U.escape(got ? sp.title : sp.label + '（未细看）') + '</span>';
        });
        h += '</div>';
      });
    });
    h += '<div class="ph-ops"><button class="mini" data-siclose="1">合上图鉴</button></div></div>';
    PC.UI.openPanel('店内见闻图鉴', h, '<span>' + seenCount() + '/' + totalSpots() + ' 处</span><span>做过 ' + q.acts + ' 件小事</span>');
  }

  /* 文档级委托：细看页 / 图鉴里的按钮，面板重绘也不会失效 */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.dataset.siact !== undefined) { doAct(b); return; }
    if (b.dataset.sibook) { openBook(); return; }
    if (b.dataset.siclose) { PC.UI.closePanel(); return; }
  });

  PC.ShopInterior = { prop, decorate, decorateAny, onEnter, look, openBook, ensure, THEMES, SPOTS,
    totalSpots, seenCount, paintVignette };
})();
