/* jobs.js —— 无限極人生 · 多元赚钱系统
   渠道：店铺兼职 / 场景零工 / 委托板 / 拾荒回收 / 街头摆摊 / 银行利息 / 旺铺分红 / 成就奖金

   v3.3.0 经济重平衡：打工是主要收入，街机小游戏只算零花钱。
   所有岗位的工钱倍率、小游戏封顶、挑战/图鉴/扭蛋奖励统一从 PC.ECONOMY 读，
   调一个数就能整条街一起改，不再到处散落魔法数字。
*/
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U;

  /* ---------------- 经济总表 ----------------
     ratePerMinute：一个普通岗位每分钟大约挣 ¥1.5，商店价签用它换算「≈ 几分钟工」，
     把物价和收入挂上钩，玩家一眼能看出贵不贵。 */
  const E = PC.ECONOMY = {
    jobMultiplier: 2.2,        // 岗位基础工钱 ×2.2（原稿 26~82 → 57~180）
    minJobPay: 28,             // 任何岗位保底 ¥28，一定高于街机小游戏封顶
    miniGameCap: 22,           // 街机小游戏单次封顶（原来能到 ¥180）
    miniGameDiv: 14,           // 分数换钱除数（原来 /2）
    challengeMul: .38,         // 每日挑战奖金 ×0.38
    collectionMul: .15,        // 图鉴奖金 ×0.15（一次性，别盖过打工）
    levelGift: 12,             // 每级升级礼金（原来 40）
    bondGifts: [0, 8, 16, 28, 44, 70],
    gachaCash: { small: 16, rare: 55, ultra: 160 },
    ratePerMinute: 1.5,
    dailyWorkLimit: 2,          // 一天最多打两份工（含提前收工 / 再打一班）
    workMinutes(price) { return Math.max(1, Math.ceil(price / this.ratePerMinute)); }
  };

  const J = (id, title, desc, pay, sta, min, quiz, extra) =>
    ({ id, title, desc, pay, stamina: sta, minutes: min, quiz, extra: extra || {} });
  const Q = (q, opts, ok) => ({ q, opts, ok });

  /* ---------------- 店铺专属兼职（文案全部取自手绘设计稿） ---------------- */
  PC.JOBS = {
    mloffe: [
      J('barista', '咖啡师 · 一小时轮班', '「蓝草今天折后 12，别记错价。」', [30, 44], -7, 45,
        Q('客人要「春季特优的蓝草咖啡，7 折」，折后该收多少？', ['¥12', '¥9', '¥15'], 0), { mood: 4 }),
      J('deliver', '外送 · 蓝草咖啡到施工围挡', '顺着「↓120m」的箭头走，别走反。', [24, 36], -9, 40,
        Q('设计稿上那个蓝笔画的「↓120m」指向哪家店？', ['M-Coffee 麦妃咖啡', '沁银行', '渊迂市汾阳中学'], 0), { fitness: 2 })
    ],
    mart: [
      J('stock', '齐阵 · 夜班理货', '伞在最下面那层，别放错。', [26, 38], -6, 40,
        Q('齐阵便利店的招牌上写着哪两个字？', ['齐阵', '旺铺', '食趣'], 0), { knowledge: 1 }),
      J('register', '齐阵 · 收银替班', '24H 灯箱亮着，门铃一响抬一下头。', [32, 46], -5, 45,
        Q('设计稿上这家店标的是？', ['SALE · 24H', '9AM–3AM', '7 折'], 0), { mood: 2 })
    ],
    jishe: [
      J('film', '贴膜学徒', '「贴膜吗？今天 5%。」', [38, 54], -6, 50,
        Q('柜台里那台样机打了几折？', ['30%OFF', '7 折', '-60% OFF'], 0), { knowledge: 2 }),
      J('demo', '15 PRO 演示员', '把检测牌摆正，别让顾客摸走样机。', [34, 48], -5, 45,
        Q('公告板「检测 15 PRO」旁边手写的数字是？', ['5%', '50%', '500%'], 0), { mood: 3 })
    ],
    familygo: [
      J('fold', '冰原新款 · 叠衣', '一整面墙的冰原系列，模特没有头。', [28, 40], -6, 40,
        Q('会员在这家店享几折？', ['7 折', '8 折', '5 折'], 0), { fitness: 1 }),
      J('vip', '会员卡推广', '「办会员卡吗？全场 7 折。」', [36, 52], -8, 45,
        Q('冰原新款 ON SALE 打几折？', ['8 折', '7 折', '6 折'], 0), { fame: 2, mood: 2 })
    ],
    snack2: [
      J('promo', 'FREE SALE 举牌', '广播循环播放，牌子别举反。', [22, 34], -7, 35,
        Q('新品标的是？', ['-60% OFF', '-6% OFF', '买一送一'], 0), { mood: 3 }),
      J('pack', '神秘新品分装', '包装上只写了 SNACK²，别偷看。', [30, 44], -8, 45,
        Q('「会员特优」旁边那句英文是？', ['VIP GET!', 'BUY NOW!', 'PASS ALL EXAM!'], 0), { knowledge: 1 })
    ],
    hardware: [
      J('dumbbell', '哑铃归位', '按重量从矮到高排好。', [28, 42], -10, 40,
        Q('这家店招牌上写的是？', ['硬件 / 运动', '游泳健身', '24H 自助'], 0), { fitness: 5 }),
      J('coachAssist', '陪练半小时', '「先试举，再谈价。」', [40, 58], -12, 50,
        Q('店里最重的东西通常是？', ['哑铃', '咖啡杯', '明信片'], 0), { fitness: 6, stamina: -3 })
    ],
    book: [
      J('shelf', '消遣书屋 · 整理书架', '纸页味很重，角落有张没人坐的椅子。', [22, 34], -5, 40,
        Q('店员说地图册在哪一排？', ['蓝格子那排', '最下面那层', '收银台后面'], 0), { knowledge: 3 }),
      J('read', '替人看店 · 顺便读完一本', '椅子空着，正好。', [26, 38], -4, 55,
        Q('这家店的设计稿店名是？', ['消遣书学', '麦芬文具', '环球旅行'], 0), { knowledge: 4, mood: 3 })
    ],
    travel: [
      J('flyer', '春季旅行推荐 · 发单', '墙上贴满褪色的海边照片。', [24, 36], -7, 40,
        Q('旅行社门口海报上是什么季节？', ['春季', '冬季', '雨季'], 0), { mood: 2 }),
      J('plan', '抄路线手册', '一元环旅行，到春游行推荐。', [34, 48], -5, 50,
        Q('这家店在设计稿左栏第几行？', ['第三行 · 环球旅行', '第一行', '最后一行'], 0), { knowledge: 4 })
    ],
    estate: [
      J('copy', '抄户型图', '三张纸并排，价格一个比一个镇定。', [32, 46], -5, 45,
        Q('设计稿上「普通二室一厅」标价多少？', ['290万', '330万', '470万'], 0), { knowledge: 3 }),
      J('guide', '带看 · 林景园方向', '「看看不收钱。」', [46, 66], -11, 60,
        Q('在林景园那套标多少？', ['470万', '290万', '50万'], 0), { fame: 2, fitness: 2 })
    ],
    gym: [
      J('front', '游泳健身 · 前台', '月卡 50，年卡 550，别念反。', [30, 44], -6, 45,
        Q('设计稿上「月卡」多少钱？', ['50 元/月', '550 元/月', '5 元/月'], 0), { fitness: 2 }),
      J('lifeguard', '池边看场', '「资深教练 一次包会 学得失信」。', [42, 60], -10, 55,
        Q('年卡是多少钱？', ['550 元/年', '50 元/年', '290 元/年'], 0), { fitness: 5, mood: 2 })
    ],
    lock: [
      J('keys', '24H 自助 · 配钥匙', '机器比人会配。', [34, 48], -6, 45,
        Q('灯箱上写的是？', ['24H HOUR SELF', '9AM–3AM', 'ON SALE'], 0), { knowledge: 2 }),
      J('night', '半夜开锁值班', '曙光路这会儿很安静。', [48, 68], -9, 60,
        Q('这家店在设计稿右栏第几行？', ['第一行 · 曙光锁匠', '第三行', '最后一行'], 0), { mood: 4 })
    ],
    myworld: [
      J('grade', '批模拟卷', '「模拟卷五本装，稳。」', [30, 44], -6, 50,
        Q('整面墙的荧光标语写的是？', ['考试过！PASS ALL EXAM!', 'BUY NOW!', 'INFINITY LIVES'], 0), { knowledge: 5 }),
      J('notes', '誊写备考笔记', 'MY WORLD，写完据说能过。', [28, 42], -5, 45,
        Q('这家店英文招牌是？', ['MY WORLD', 'MY LIFE', 'MY COFFEE'], 0), { knowledge: 4 })
    ],
    bbq: [
      J('skewer', '蒸汽烤肉 · 穿串', '排烟机很吵，香味盖过一切。', [36, 52], -9, 50,
        Q('招牌上的营业时间是？', ['9AM–3AM', '24H', '9AM–5PM'], 0), { mood: 4 }),
      J('nightshift', '凌晨班 · 收摊', '营业到凌晨三点，折扣只给没回家的人。', [58, 82], -13, 75,
        Q('凌晨的折扣给谁？', ['还没回家的人', '早起的人', '店员自己'], 0), { mood: 6, stamina: -4 })
    ],
    arcade: [
      J('token', '无限起程 · 代币台', '「一枚币，一条命，或者很多条。」', [26, 40], -4, 35,
        Q('屏幕上停着哪行字？', ['INFINITY LIVES', 'PASS ALL EXAM!', 'ON SALE!'], 0), { mood: 4 }),
      J('challenge', '街机擂主 · 守榜', '命很多，随便花。', [40, 70], -8, 45,
        Q('设计稿把这个电玩厅叫？', ['无限起程', '像素电玩', '环球旅行'], 0), { mood: 5, fame: 2 })
    ],
    pixelgame: [
      J('preorder', '预购登记', '海报上写着「现在预购！BUY NOW!」。', [32, 46], -5, 45,
        Q('哪款游戏写着「现在预购」？', ['使命召唤 CALL OF DUTY', '刺客信条', '无限起程'], 0), { knowledge: 2 }),
      J('poster', '贴 UBISOFT 海报', '双一赠一 / -20% / -30%，别贴歪。', [28, 42], -6, 40,
        Q('刺客信条海报上写的折扣是？', ['-20%', '-60% OFF', '7 折'], 0), { mood: 3 })
    ],
    rent: [
      J('clean', '空铺清扫', '卷帘门半拉着，里面空得能听见回声。', [20, 30], -8, 40,
        Q('招租告示上的联系电话是？', ['12347769', '0577-00286', '92'], 0), { fitness: 2 }),
      J('agent', '帮中介贴招租', '「旺气铺 招租」，字被描了三遍。', [26, 38], -7, 40,
        Q('左栏那张旺铺招租写的电话是？', ['0577-00286', '12347769', '100m'], 0), { knowledge: 2 })
    ],
    vending: [
      J('refill', '自助售卖机 · 补货', '机器上贴着「请勿踢」。', [22, 32], -5, 30,
        Q('贴纸上用蓝笔圈起来的是？', ['请勿踢', '欢迎光临', '9°C'], 0), { fitness: 1 })
    ],
    /* 非店铺场景 */
    metro: [
      J('guide', '站台引导员', '「ENTRANCE ①② 在这边，92 路往前。」', [30, 44], -6, 45,
        Q('设计稿上站名是？', ['〈曙光路站〉SHUGUANG LU ST', '汾阳中学站', '林景园站'], 0), { fame: 2 }),
      J('cleanM', '地下通道清扫', '灯箱亮着 INFINITY LIVES。', [24, 36], -7, 40,
        Q('地下街那台机器上写着？', ['Auto Tied Vending', 'PASS ALL EXAM', 'ON SALE'], 0), { fitness: 2 })
    ],
    campus: [
      J('duty', '值日 · 擦黑板', '新校门修好了，值日表倒是照常。', [22, 34], -6, 40,
        Q('这所学校的全名是？', ['渊迂市汾阳中学', '曙光路中学', '林景园中学'], 0), { knowledge: 2 }),
      J('notes2', '代抄课堂笔记', '「PASS ALL EXAM!」隔壁班都在传。', [30, 46], -5, 50,
        Q('设计稿路牌写「汾阳中学」多少米？', ['50m', '100m', '120m'], 0), { knowledge: 5 }),
      J('trackJob', '操场 · 陪跑计时', '绕一圈刚好一公里。', [34, 50], -11, 45,
        Q('操场中间那块是什么颜色？', ['绿地', '水池', '沙坑'], 0), { fitness: 5, stamina: -3 })
    ],
    park: [
      J('walkdog', '林景园 · 代遛狗', '「狗比我会认路。」', [26, 40], -8, 40,
        Q('公园水池中间设计稿没画出来的是？', ['一条栈道', '一座桥', '一艘船'], 0), { fitness: 3, mood: 3 }),
      J('bottle', '绕园捡瓶', '一圈刚好一公里，顺手的事。', [18, 30], -7, 35,
        Q('林景园英文标注是？', ['Neighbourhood', 'INFINITY LIVES', 'ENTRANCE'], 0), { fitness: 2 })
    ],
    street: [
      J('flyer', '街口派传单', '「拿一张吧，不买也没关系。」', [16, 26], -6, 30,
        Q('9°C 晴天那块广告牌上写的是？', ['☀ 9°C SUNNY', 'ON SALE!', '30%OFF'], 0), { fame: 1 }),
      J('busker', '街头卖艺 · 弹一段', '琴盒里躺着几枚硬币。', [20, 44], -8, 40,
        Q('地铁施工围挡上写着？', ['请通行 ↑', '请勿踢', 'BUY NOW!'], 0), { mood: 6, fame: 2 }),
      J('surveyJob', '街区问卷回访', '「你最想保留哪家店」。', [24, 36], -5, 40,
        Q('沁银行路牌标多少米？', ['100m', '50m', '120m'], 0), { knowledge: 3 })
    ]
  };

  /* ---------------- 委托板：接单 → 走到交付点 → 收钱 ---------------- */
  /* ---------------- 第二张设计稿 · 迂龙路岗位 ---------------- */
  Object.assign(PC.JOBS, {
    y_snackstreet: [
      J('yGrill', '地下街 · 看烤炉', '下沉入口下面十几家摊子，别把别家的串拿错了。', [26, 38], -8, 40,
        Q('稿子左上角那排斜线是什么？', ['地下小吃街的下沉楼梯', '高架桥', '河'], 0), { mood: 3 }),
      J('ySteam', '蒸笼值守', '白气把招牌熏得发黄。', [22, 32], -6, 35,
        Q('这条街叫什么？', ['小吃一条街', '曙光路', '景迂路'], 0), { fitness: 1 })
    ],
    y_netbar: [
      J('yNet', '星晨网吧 · 开机引导', '「开机按左边那个键，别按电源。」', [28, 42], -5, 45,
        Q('门口贴的年龄限制是？', ['未满18禁止上网', '未满16', '不限'], 0), { knowledge: 3 }),
      J('yVip', 'VIP 80% 推广', '那张被框起来的卡。', [30, 44], -6, 40,
        Q('稿子上 VIP 旁边写的是？', ['80%', '8折', '600FF'], 0), { mood: 2 })
    ],
    y_wardrobe: [
      J('yFold', '华服整理', '衣架上一排礼服，箭头指向楼上。', [30, 44], -6, 45,
        Q('稿子上那个指向楼上的英文是？', ['UPSTAIRS HONOR!', 'PAY NOW!', 'SAFE LINE'], 0), { mood: 3 }),
      J('yFit', '试衣间引导', '「楼上还有一排，慢慢看。」', [24, 36], -5, 40,
        Q('这家店英文名是？', ['HONER WARDROBE', 'HONER SALE', 'ACMA'], 0), { fame: 1 })
    ],
    y_paynow: [
      J('yToken', '游趣 · 游戏币清点', '投币口亮着，屏幕停在标题画面。', [24, 36], -5, 35,
        Q('这家店招牌上写着？', ['PAY NOW!', 'BUY LATER', 'FREE SALE'], 0), { mood: 2 })
    ],
    y_court: [
      J('yReg', '立案窗口 · 整理表格', '「材料带齐了吗？表格在左边。」', [34, 48], -5, 45,
        Q('稿子上「立案」旁边的英文是？', ['Register', 'Judgement', 'Arrival'], 0), { knowledge: 4 }),
      J('yJudge', '判决查询 · 打印', '为人民服务。', [30, 44], -4, 40,
        Q('台阶上写着哪五个字？', ['为人民服务', '道路千万条', 'PASS ALL EXAM'], 0), { knowledge: 3, fame: 1 })
    ],
    y_metrooffice: [
      J('yLease', '地铁旺铺 · 带看', '「总部在落华城，网站也行。」', [38, 54], -8, 50,
        Q('稿子上那行网址开头是？', ['letsgomlq', 'infinitylives', 'acma'], 0), { fame: 2 }),
      J('yCopy', '招租单抄写', '玻璃门里只有一张桌子和一台饮水机。', [22, 32], -4, 35,
        Q('这间铺子叫什么？', ['地铁旺铺', '小吃一条街', '保安亭'], 0), { knowledge: 2 })
    ],
    y_dapaidang: [
      J('yChicken', '三黄鸡 · 帮厨', '「三黄鸡 32，今天刚出的。」', [36, 52], -10, 50,
        Q('今日爆款标价多少？', ['32元/份', '2元', '600FF'], 0), { fitness: 3, mood: 3 }),
      J('yTable', '大排档 · 收桌', '塑料凳、圆桌，收得快就有小费。', [26, 38], -8, 40,
        Q('招牌上写的是「客栈____」？', ['里边请', '欢迎光临', '打烊了'], 0), { mood: 2 })
    ],
    y_telecom: [
      J('ySim', '星降电信 · 办卡', '办手机号 / 换卡 / 网络办理。', [32, 46], -5, 45,
        Q('这家店在稿子上标的是几「L」？', ['1L', '2L', '5G'], 0), { knowledge: 3 }),
      J('ySwap', '更换电话卡', '旧卡当场剪掉。', [24, 36], -4, 35,
        Q('店名是？', ['星降电信', '极设数码', '沁银行'], 0), { mood: 2 })
    ],
    y_airport: [
      J('yRoute', 'ACMA · 抄轨交图', '迂龙南路 / 迂龙路 / 龙川路 / 迂龙北。', [30, 44], -5, 45,
        Q('稿子上航站楼写的是？', ['T1 / T2', 'A1 / A2', '1号线'], 0), { knowledge: 5 }),
      J('yBoard', '列车进站引导', '「去机场坐这趟，别上反方向。」', [28, 40], -6, 40,
        Q('机场联络线英文缩写是？', ['ACMA', 'SI', 'YLoong'], 0), { fame: 2 })
    ],
    y_sline: [
      J('yS1', 'S1 线 · 举方向牌', '迂龙路方向列车。', [26, 38], -6, 40,
        Q('S1 线往哪个方向？', ['迂龙路', '落华城', '曙光路'], 0), { mood: 2 }),
      J('yS2', 'S2 线 · 站台巡视', '落华城方向，别坐反。', [26, 38], -6, 40,
        Q('S2 线往哪个方向？', ['落华城', '迂龙路', '林景园'], 0), { knowledge: 2 })
    ],
    y_hiring: [
      J('yHire', 'We are hiring! 举牌', '「今天就能上工，日结。」', [24, 36], -8, 35,
        Q('稿子上那句英文是？', ['We are hiring!', 'PAY NOW!', 'SAFE LINE'], 0), { fame: 2, mood: 2 })
    ],
    y_police: [
      J('yAsk', '保安亭 · 指路', '「问路先敲门。」', [22, 34], -4, 35,
        Q('亭子窗上贴的是？', ['为人民服务', 'POLICE 保安亭', '票价2元'], 0), { fame: 2 })
    ],
    estate: [
      J('esClean', '小区 · 中轴保洁', '从南门一路扫到喷水池，落叶别扫进水里。', [28, 42], -8, 40,
        Q('小区大门是哪一种样式？', ['西洋风罗马柱 + 三角山花', '中式牌坊', '玻璃旋转门'], 0), { fame: 2 }),
      J('esParcel', '代收快递', '1/3/5 栋的信箱旁堆了一小车包裹，按楼栋分好。', [30, 46], -7, 45,
        Q('主角的家在几栋几零几？', ['3 栋 502', '1 栋 1801', '5 栋 1102'], 0), { knowledge: 2, fame: 1 }),
      J('esGarden', '别墅区 · 园艺帮工', 'B 座那圈蔷薇要修，C 座的喷泉得捞叶子。', [38, 56], -11, 55,
        Q('小区里一共有几座别墅？', ['A / B / C 三座', '两座', '五座'], 0), { fitness: 3, mood: 2 }),
      J('esCoach', '健身区 · 临时教练', '教新来的住户用漫步机，别让人倒挂在单杠上。', [36, 52], -12, 50,
        Q('健身区告示牌上写的是？', ['免费使用，请勿霸占单杠', '月卡 50 元', '仅限业主'], 0), { fitness: 5, fame: 2 })
    ],
    yuanyu: [
      J('yyDuty', '渊迂中学 · 值日', '顺着地上那支大空心箭头走进来的校门，扫地归你。', [26, 38], -7, 40,
        Q('地上大箭头指向哪所学校？', ['渊迂市渊迂中学', '渊迂市汾阳中学', '曙光路小学'], 0), { knowledge: 2, fame: 1 }),
      J('yyNotes', '代抄笔记', '「市交巡体中心往南中」，这句也抄进笔记本里。', [24, 36], -5, 45,
        Q('校门口小字括号里写的是？', ['市交巡体中心往南中', '汾阳中学 50m', 'PASS ALL EXAM'], 0), { knowledge: 4 }),
      J('yyRun', '操场 · 陪跑计时', '红色跑道绕一圈，计时表在手。', [30, 44], -10, 45,
        Q('这所学校的英文是？', ['YUANYU HIGH SCHOOL', 'FENYANG M.S.', 'SHUGUANG LU ST'], 0), { fitness: 5, mood: 2 })
    ],
    yulong: [
      J('yFlyer', '921 路 · 站台发单', '曙光路 ⇆ 景迂路，站在 SAFE LINE 后面。', [24, 36], -7, 40,
        Q('站牌上那句英文是？', ['SAFE LINE', 'PAY NOW', 'ENTRANCE'], 0), { mood: 2 }),
      J('yWarm', '降温提醒 · 发保暖贴', '「天气降温，记得保暖添衣。」', [22, 34], -6, 35,
        Q('稿子上迂龙路标的是多少度？', ['17°C', '9°C', '0°C'], 0), { fame: 2, mood: 2 }),
      J('yTram', '有轨电车 · 站台引导', '下一站 落华城 LUOHUA。', [28, 42], -7, 45,
        Q('有轨电车是几号线？', ['1号线', '2号线', 'S2线'], 0), { knowledge: 2 }),
      J('yUnder', '地下通道 · 维持秩序', '别在斜线那儿逆行。', [20, 30], -6, 30,
        Q('稿子左上角写的是？', ['迂龙地下通道', '立体过街通道', '地铁施工'], 0), { fitness: 2 })
    ]
  });

  /* 3.11 委托重做：每单都写明「送到哪儿」+ 四段小剧情（接单 / 路上 / 交付 / 放弃）
     scene + target 决定交付点，place / hint 是给玩家看的明文目的地，
     story 由 JobSystem.openGigStory / tryNearDelivery / deliver / dropGig 分别取用。 */
  PC.GIGS = [
    { id: 'g1', title: '送蓝草咖啡到施工围挡', desc: 'M-Coffee 麦妃咖啡的外送，别洒了。',
      pay: 34, sta: -6, target: 'construction', scene: 'street', from: '麦妃咖啡',
      place: '地铁施工围挡 · 请通行 ↑', hint: '曙光路 · 中心街往东，蓝色围挡上写着「请通行」',
      story: {
        intro: '柜台后的人把纸杯推过来：「蓝草，少冰，围挡那边有位师傅等了半小时。」\n杯壁已经凝了水珠，你把它稳稳搁进袋子。',
        onway: '围挡上的「请通行 ↑」被风吹得哗啦响。杯盖压得很紧，咖啡还温着。',
        end: '师傅接过杯子先闻了一下：「真是蓝草。」\n他从工装口袋里数出零钱，顺手把一块松了的挡板扶正。',
        quit: '你把杯子放回柜台，说这趟不去了。店员点点头，把写着「少冰」的那张单子撕下来。'
      } },
    { id: 'g2', title: '给汾阳中学送模拟卷', desc: '麦芬文具五本装，交给值日生就行。',
      pay: 38, sta: -8, target: 'schoolSign', scene: 'street', from: '麦芬文具',
      place: '汾阳中学 · 新校门指路牌', hint: '曙光路 · 中心街东侧，校门钟楼下那块指路牌',
      story: {
        intro: '麦芬文具的老板数了五本：「值日生姓周，放学才在校门口。」\n最上面那本的角上，有人画了个很小的箭头。',
        onway: '校门口的钟刚过四点，纸页在袋子里轻轻响。',
        end: '值日生把卷子抱进怀里：「正好晚自习用。」\n他回赠一支削好的铅笔，说不用找零了。',
        quit: '五本卷子重新码回货架。老板说没关系，明天放学还有人值日。'
      } },
    { id: 'g3', title: '把户型图送到沁银行', desc: '户连房产的三张纸，别折角。',
      pay: 30, sta: -5, target: 'bankSign', scene: 'street', from: '户连房产',
      place: '沁银行 · 门口路牌', hint: '曙光路 · 银行门前那块写着米数的路牌',
      story: {
        intro: '户连房产的人把三张纸夹进硬纸板：「柜台要原件，复印件他们不收。」\n边角已经用透明胶贴过一道。',
        onway: '银行的玻璃门一开一合，硬纸板始终平着。',
        end: '柜员对着灯照了照纸角：「这次没折。」她在回执上多盖了一个章，说算加急。',
        quit: '你把硬纸板放回桌上。中介摊手：「那我下午自己跑一趟。」'
      } },
    { id: 'g4', title: '去林景园贴旅行海报', desc: '春季旅行推荐，贴公园门口。',
      pay: 36, sta: -9, target: 'parkIn', scene: 'street', from: '环球旅行',
      place: '林景园 · 西洋风大门', hint: '曙光路 · 一路往东南，罗马柱与三角山花那座门',
      story: {
        intro: '环球旅行的店员卷好海报：「贴正门左边，别遮住柱头。」\n背面已经刷了浆糊，用报纸隔着。',
        onway: '大门的罗马柱越来越近，卷筒在腋下有点发热。',
        end: '海报刚抹平，两个拍照的人顺手让开了位置。门房探出头：「今年还是春天那版啊。」',
        quit: '海报又卷回柜台。店员把刷子洗干净：「等下一个晴天吧。」'
      } },
    { id: 'g5', title: '帮齐阵补货到自助售卖机', desc: '一箱苏打，机器在路口。',
      pay: 28, sta: -6, target: 'vending', scene: 'street', from: '齐阵',
      place: '路口 · 自助售卖机', hint: '曙光路 · 东侧路口，会亮灯的那台机器',
      story: {
        intro: '齐阵的理货员把箱子递过来：「青柠味放第三排，别的别动。」\n箱底垫了一层旧报纸防晃。',
        onway: '机器的灯一闪一闪，箱里的瓶子碰出细碎的响。',
        end: '最后一瓶卡进去，屏幕跳出「补货完成」。理货员隔着街朝你比了个 OK。',
        quit: '箱子推回货架下面。理货员说：「那台机器今晚就先空着第三排。」'
      } },
    { id: 'g6', title: '92 路站牌拍照', desc: '「曙光路 → 过街 → 曙光路」。',
      pay: 24, sta: -4, target: 'bus', scene: 'street', from: '街区早报',
      place: '92 路 · 站牌', hint: '曙光路 · 东段站牌，长矩形那块写着四个菱形站名',
      story: {
        intro: '街区早报的编辑递来一张便签：「拍站牌全貌，四个菱形都要在框里。」\n便签背面写着「别拍到人」。',
        onway: '刚好没车进站，站牌上四行字清清楚楚。',
        end: '编辑翻了翻照片：「菱形一个没少。」他把便签翻过来，在背面给你写了句谢谢。',
        quit: '便签夹回采访本。编辑说下一期再拍也行，站牌不会跑。'
      } },
    { id: 'g7', title: '给蒸汽烤肉送夜宵券', desc: '凌晨折扣只给还没回家的人。',
      pay: 42, sta: -7, target: 'crosswalk', scene: 'street', from: '蒸汽烤肉',
      place: '十字路口 · 斑马线', hint: '曙光路 · 西南侧斑马线，白箭头指着的那一带',
      story: {
        intro: '蒸汽烤肉的老板娘数出七张券：「只发给还没回家的人，别塞给遛狗的。」\n券角盖了枚小小的红章。',
        onway: '路口的白线被路灯照得发亮，还剩三张。',
        end: '最后一张给了蹲在台阶上等末班车的人。他看了看红章，把券折好收进口袋。',
        quit: '七张券压回收银台的玻璃板下。老板娘说：「那今晚就少几个人吃夜宵。」'
      } },
    { id: 'g8', title: '去地面屏抄今日导航', desc: '抄完顺便看一轮广告。',
      pay: 26, sta: -3, target: 'scNav', scene: 'street', from: '街区管理处',
      place: '地面 LED 屏 · 导航条', hint: '曙光路 · 街心那块会滚动的长屏',
      story: {
        intro: '管理处的人给了半页纸：「抄今天那几条导航，广告也算一行。」\n纸上印着「字迹清楚优先」。',
        onway: '长屏滚到第二遍，你才把最后一条等齐。',
        end: '窗口的人对了对屏幕：「一条不差。」他把半页纸钉上板，旁边已经钉了厚厚一叠。',
        quit: '半页纸留在窗口。那人说反正明天屏幕又要换一轮。'
      } },
    { id: 'g9', title: '给有轨电车送班次表', desc: '纸质版，司机还是认这张。',
      pay: 40, sta: -7, target: 'yTram', scene: 'yulong', from: '迂龙路站',
      place: '迂龙路 · 有轨电车 1 号线道口', hint: '坐 1 号线 / S1 到迂龙路，往东南找轨道与道口',
      story: {
        intro: '站务员把折好的班次表塞进信封：「屏上会滚，可司机还是认这张纸。」\n封口画了一道小小的轨道。',
        onway: '钢轨在太阳下反着光，道口栏杆一起一落。',
        end: '司机从车窗探出手接过信封：「刚想找。」电车叮当一声，慢慢滑过道口。',
        quit: '信封放回站务员的抽屉。他说下一班司机也会问一句纸的呢。'
      } },
    { id: 'g10', title: '把荷灯送到灯市牌坊', desc: '十二盏，别磕了纸边。',
      pay: 44, sta: -8, target: 'lhPaifang', scene: 'luohua', from: '荷灯摊',
      place: '落华城 · 落华灯市牌坊', hint: '坐 S2 到落华城，过久稻河往东，牌坊檐下挂着金铃',
      story: {
        intro: '荷灯摊的姑娘把十二盏叠进竹篮：「点到牌坊才算齐，磕了纸边就点不着。」\n最上面那盏写了字，又用袖口擦掉了。',
        onway: '金铃在檐下一齐响。竹篮里的纸边一点没折。',
        end: '管灯的人接过篮子，先数了一遍才合闸：「十二盏，不多不少。」\n第一盏亮起来时，河里正好也亮了一盏。',
        quit: '竹篮放回摊上。姑娘把最上面那盏摆正：「那就等下一阵风小些。」'
      } },
    { id: 'g11', title: '给「我在落华城等你」补金字', desc: '一小罐金漆，路牌掉了一角。',
      pay: 32, sta: -5, target: 'lhRoadSign2', scene: 'luohua', from: '华城文创',
      place: '落华城 · 我在落华城等你 路牌', hint: '坐 S2 到落华城，小吃街当中那块白底手写牌',
      story: {
        intro: '华城文创的店主拧开小罐：「牌角那笔「你」掉了金，照原来的手写描回去。」\n他连那支秃了的笔一起给了你。',
        onway: '背后一整排红灯笼晃着，牌面被风吹得干净。',
        end: '最后一笔收住，路过的游客停下来拍了一张。店主后来把那支秃笔摆进了橱窗。',
        quit: '金漆罐盖回去。店主说那块牌子缺一笔，也还有人认得出。'
      } },
    { id: 'g12', title: '给海滩小卖部送潮汐抄本', desc: '抄了一整年的潮位。',
      pay: 46, sta: -9, target: 'beachTideSign', scene: 'beach', from: '街区管理处',
      place: '海滩站 · 潮汐表 / 注意离岸流', hint: '迂龙路坐地面有轨电车 1 号线到海滩站，往东找潮汐表',
      story: {
        intro: '管理处的人抱出一本旧抄本：「每一页都是潮位，小卖部要贴在门口。」\n封皮被盐气浸得发软。',
        onway: '左边是海，右边是滩。风把抄本翻到七月那一页。',
        end: '小卖部的人把抄本压在窗台：「这下不用凭感觉猜了。」\n他递来一瓶凉的，说算在工钱里了。',
        quit: '抄本重新码回档案架。管理员在标签上添了一句「待送」。'
      } }
  ];


  /* ---------------- 可回收物（街上随机刷新） ---------------- */
  PC.RECYCLE = {
    can: { name: '空易拉罐', value: 3, color: '#c9c6b4' },
    bottle: { name: '空矿泉水瓶', value: 2, color: '#8fb8cf' },
    box: { name: '压扁的纸箱', value: 5, color: '#b99a6b' },
    poster: { name: '撕下的旧海报', value: 4, color: '#e8c86a' },
    cap: { name: '瓶盖', value: 1, color: '#e2564d' }
  };

  /* ---------------- 成就奖金 ---------------- */
  PC.ACHIEVEMENTS = [
    { id: 'a1', title: '第一桶金', desc: '累计赚到 ¥100', bonus: 30, cond: d => d.earnedTotal >= 100 },
    { id: 'a2', title: '街区熟客', desc: '累计赚到 ¥500', bonus: 80, cond: d => d.earnedTotal >= 500 },
    { id: 'a3', title: '曙光路富翁', desc: '累计赚到 ¥2000', bonus: 260, cond: d => d.earnedTotal >= 2000 },
    { id: 'a4', title: '走遍全街', desc: '进店 8 次', bonus: 60, cond: d => d.stats.shops >= 8 },
    { id: 'a5', title: '故事收集者', desc: '触发 10 次随机事件', bonus: 70, cond: d => d.stats.events >= 10 },
    { id: 'a6', title: '读书人', desc: '学识达到 30', bonus: 90, cond: d => d.knowledge >= 30 },
    { id: 'a7', title: '体魄强健', desc: '体魄达到 30', bonus: 90, cond: d => d.fitness >= 30 },
    { id: 'a8', title: '街区名人', desc: '声望达到 Lv.5', bonus: 120, cond: d => (PC.Fame ? PC.Fame.level(d) : d.fame) >= 5 },
    { id: 'a9', title: '收藏家', desc: '买过 12 件东西', bonus: 100, cond: d => d.stats.bought >= 12 },
    { id: 'a10', title: '业主', desc: '租下旺铺或买下二室一厅', bonus: 300, cond: d => d.flags.shopOwner || d.flags.home }
  ];

  /* ---------------- 系统 ---------------- */
  const WAYPOINT_CACHE = Object.create(null);
  const JS = PC.JobSystem = {
    ensure(d) {
      d.earnedToday = d.earnedToday || 0;
      d.earnedTotal = d.earnedTotal || 0;
      d.jobCount = d.jobCount || {};
      d.gigs = d.gigs || [];
      d.gigActive = d.gigActive || null;
      d.gigDone = d.gigDone || 0;
      d.gigQuit = d.gigQuit || 0;
      d.gigLog = d.gigLog || [];
      d.gigStage = d.gigStage || null;
      d.gigHinted = !!d.gigHinted;
      d.recycleBag = d.recycleBag || {};
      d.achClaimed = d.achClaimed || {};
      d.bank = d.bank || 0;
      d.jobLog = d.jobLog || [];
      /* 每日上工名额：按「上工那一刻的天」记账，跨天自动重置 */
      const stamp = 'D' + d.day;
      if (d.workStamp !== stamp) { d.workStamp = stamp; d.workCount = 0; }
    },
    /* ---------------- 每日两份工限制 ---------------- */
    workLeft(d) {
      this.ensure(d);
      return Math.max(0, E.dailyWorkLimit - (d.workCount || 0));
    },
    workBlock(d) {
      return this.workLeft(d) <= 0
        ? '今天两份工已经打满了（' + E.dailyWorkLimit + '/' + E.dailyWorkLimit + '），明天再来吧'
        : null;
    },
    /* 权威入口：所有上工（含结果页「再打一班」）都从这里占用一次名额 */
    beginWork(ctx, jobId) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const list = PC.JOBS[ctx] || [];
      const job = list.find(j => j.id === jobId);
      if (!job) return { ok: false, msg: '没有这个岗位' };
      const err = this.canWork(d, job.stamina);
      if (err) return { ok: false, msg: err };
      const block = this.workBlock(d);
      if (block) return { ok: false, msg: block };
      d.workCount = (d.workCount || 0) + 1;
      d.workStamp = 'D' + d.day;
      St.save();
      return { ok: true, left: this.workLeft(d) };
    },
    key(ctx, jobId) { return ctx + '/' + jobId; },
    timesToday(d, ctx, jobId) {
      const k = 'D' + d.day + '|' + this.key(ctx, jobId);
      return d.jobCount[k] || 0;
    },
    /* 体力门槛 */
    canWork(d, sta) {
      if (d.stamina < Math.abs(sta) + 4) return '体力不够了，先去吃点东西（B 背包 / 进店买）';
      return null;
    },
    /* 执行岗位：answerIdx 为小问答选项 */
    doJob(ctx, jobId, answerIdx) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const list = PC.JOBS[ctx] || [];
      const job = list.find(j => j.id === jobId);
      if (!job) return { ok: false, msg: '没有这个岗位' };
      const err = this.canWork(d, job.stamina);
      if (err) return { ok: false, msg: err };
      const times = this.timesToday(d, ctx, jobId);
      const right = answerIdx === job.quiz.ok;
      let pay = Math.round(U.randInt(job.pay[0], job.pay[1]) * E.jobMultiplier);
      if (right) pay = Math.round(pay * 1.25); else pay = Math.round(pay * .55);
      if (times >= 3) pay = Math.round(pay * .4); // 同一岗位每天做多了会累
      pay = Math.max(pay, times >= 3 ? Math.round(E.minJobPay * .4) : E.minJobPay);
      // 先推进时间（跨天结算会清零「今日收入」，必须排在记账之前）
      d.minute += job.minutes;
      if (d.minute >= 1440) St.newDay();
      // 再结算这一笔
      d.money += pay; d.earnedToday += pay; d.earnedTotal += pay;
      d.stamina = U.clamp(d.stamina + job.stamina, 0, 100);
      Object.keys(job.extra || {}).forEach(k => { if (k === 'stamina') d.stamina = U.clamp(d.stamina + job.extra[k], 0, 100); else St.change(k, job.extra[k]); });
      const k = 'D' + d.day + '|' + this.key(ctx, jobId);
      d.jobCount[k] = (d.jobCount[k] || 0) + 1;
      d.jobLog.unshift({ t: 'D' + d.day + ' ' + St.timeStr(), text: job.title + ' +' + U.money(pay) });
      if (d.jobLog.length > 40) d.jobLog.length = 40;
      St.logMsg('打工「' + job.title + '」赚了 ' + U.money(pay));
      St.save();
      PC.Audio.sfx(right ? 'job' : 'ok');
      return {
        ok: true, pay, right, times,
        msg: (right ? '答对了，老板多给了一点。' : '答错了，工钱打了折，但活干完了。') +
          '\n收入 ' + U.money(pay) + '　体力 ' + job.stamina + '　用时 ' + job.minutes + ' 分钟' +
          (times >= 3 ? '\n（今天这活干太多次了，工钱降到四成）' : '')
      };
    },
    /* ---------------- v3.3.0 打工小游戏结算 ----------------
       grade ∈ [0,1] 由岗位小游戏的表现分 / 目标分得出。
       工钱 = 基础 × 倍率 × (0.55 + 0.95×grade)，满分再给 15% 小费；
       体力、用时、同岗位每天做多的衰减、跨天结算全部沿用旧岗位规则。
       结算在结果页出现之前就写盘，刷新不会丢工钱。 */
    doJobMini(ctx, jobId, grade, detail) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const list = PC.JOBS[ctx] || [];
      const job = list.find(j => j.id === jobId);
      if (!job) return { ok: false, pay: 0, msg: '没有这个岗位' };
      const err = this.canWork(d, job.stamina);
      if (err) return { ok: false, pay: 0, msg: err };
      grade = Math.max(0, Math.min(1, Number(grade) || 0));
      const times = this.timesToday(d, ctx, jobId);
      const base = Math.round(U.randInt(job.pay[0], job.pay[1]) * E.jobMultiplier);
      let pay = Math.round(base * (0.55 + 0.95 * grade));
      const perfect = grade >= .95;
      if (perfect) pay = Math.round(pay * 1.15);
      if (times >= 3) pay = Math.round(pay * .4);
      const quit = detail && detail.reason === 'quit';
      if (quit) pay = Math.round(pay * .7);          // 提前收工按七成，避免秒退刷钱
      pay = Math.max(pay, quit ? 16 : (times >= 3 ? Math.round(E.minJobPay * .4) : E.minJobPay));
      // 先推进时间（跨天会清零「今日收入」），再记这一笔
      d.minute += job.minutes;
      if (d.minute >= 1440) St.newDay();
      d.money += pay; d.earnedToday += pay; d.earnedTotal += pay;
      d.stamina = U.clamp(d.stamina + job.stamina, 0, 100);
      Object.keys(job.extra || {}).forEach(k => {
        if (k === 'stamina') d.stamina = U.clamp(d.stamina + job.extra[k], 0, 100);
        else St.change(k, job.extra[k]);
      });
      if (perfect) St.change('fame', 1);
      const k = 'D' + d.day + '|' + this.key(ctx, jobId);
      d.jobCount[k] = (d.jobCount[k] || 0) + 1;
      d.jobLog.unshift({ t: 'D' + d.day + ' ' + St.timeStr(),
        text: job.title + ' +' + U.money(pay) + '（' + Math.round(grade * 100) + '%）' });
      if (d.jobLog.length > 40) d.jobLog.length = 40;
      St.logMsg('打工「' + job.title + '」表现 ' + Math.round(grade * 100) + '%，赚了 ' + U.money(pay));
      St.save();
      PC.Audio.sfx(perfect ? 'ach' : 'job');
      const det = detail || {};
      const line = [
        '表现 ' + Math.round(grade * 100) + '%' + (det.score != null ? '（' + det.score + '/' + det.target + ' 分）' : ''),
        perfect ? '老板多给了 15% 小费 · 声望 +1' : null,
        times >= 3 ? '同一岗位今天做多了，工钱四成' : null,
        (detail && detail.reason === 'quit') ? '提前收工按七成' : null
      ].filter(Boolean).join('　·　');
      return { ok: true, pay, grade, perfect,
        msg: line + '\n用时 ' + job.minutes + ' 分钟　体力 ' + job.stamina };
    },

    /* ---------------- 委托板：接单 → 走到交付点 → 收钱 ---------------- */
    /* 3.11：目的地明文、剧情四幕、交付点可导航、可放弃退回板子 */
    refreshGigs(d) {
      this.ensure(d);
      const pool = U.shuffle(PC.GIGS.slice());
      /* 手上那单不再重复刷到板上，免得出现「同单两份」 */
      const act = d.gigActive && d.gigActive.id;
      d.gigs = pool.filter(g => g.id !== act).slice(0, 3).map(g => Object.assign({}, g));
    },
    /* 明文目的地：从真实场景点里取坐标，点位改了也不用另维护一份表。
       点位坐标是静态的，缓存起来，免得跑马灯每 0.12s 重建整张街区。 */
    gigWaypoint(g) {
      g = g || (PC.State && PC.State.d().gigActive);
      if (!g) return null;
      const sc = g.scene || 'street';
      const key = sc + '/' + g.target;
      let hit = WAYPOINT_CACHE[key];
      if (!hit) {
        const scene = PC.World && PC.World.build ? PC.World.build(sc) : null;
        const pt = scene && (scene.points || []).find(q => q.id === g.target);
        hit = { x: pt ? pt.x : 0, y: pt ? pt.y : 0, ok: !!pt,
          label: pt ? pt.label : '', w: scene ? scene.w : 0, h: scene ? scene.h : 0 };
        WAYPOINT_CACHE[key] = hit;
      }
      return { scene: sc, target: g.target, place: g.place || hit.label || g.target,
        hint: g.hint || '', x: hit.x, y: hit.y, ok: hit.ok,
        label: hit.label, w: hit.w, h: hit.h };
    },
    gigStory(g, key) {
      const st = g && g.story;
      return (st && st[key]) || '';
    },
    sceneName(sc) {
      return ({ street: '曙光路', yulong: '迂龙路', luohua: '落华城', beach: '海滩站',
        metro: '地铁站', campus: '汾阳中学', park: '林景园' })[sc] || sc || '曙光路';
    },
    /* 委托手记：接单 / 路上 / 交付 / 放弃都留一行，赚钱 App 里能翻 */
    gigNote(d, text) {
      if (!text) return;
      d.gigLog = d.gigLog || [];
      d.gigLog.unshift({ t: 'D' + d.day + ' ' + PC.State.timeStr(), text: String(text).split('\n')[0] });
      if (d.gigLog.length > 12) d.gigLog.length = 12;
    },
    takeGig(id) {
      const St = PC.State, d = St.d(); this.ensure(d);
      if (d.gigActive) return { ok: false, msg: '手上还有一单没交：' + d.gigActive.title };
      const g = d.gigs.find(x => x.id === id) || PC.GIGS.find(x => x.id === id);
      if (!g) return { ok: false, msg: '这单已经被别人接走了' };
      d.gigActive = Object.assign({}, g);
      d.gigs = d.gigs.filter(x => x.id !== id);
      d.gigStage = 'taken'; d.gigHinted = false;
      St.logMsg('接了委托：' + g.title);
      this.gigNote(d, g.title + ' · ' + (g.place || ''));
      St.save();
      PC.Audio.sfx('ok');
      const wp = this.gigWaypoint(g);
      return { ok: true, story: this.gigStory(g, 'intro'),
        msg: '接单成功！' + g.desc + '\n【送到】' + wp.place + '（' + this.sceneName(wp.scene) + '）\n' +
          wp.hint + '\n报酬 ' + U.money(g.pay) + '　·　走到交付点按 A/E 交差' };
    },
    /* 3.11 放弃：不扣工钱，掉一点心情，这一单退回今日委托板 */
    dropGig() {
      const St = PC.State, d = St.d(); this.ensure(d);
      const g = d.gigActive;
      if (!g) return { ok: false, msg: '手上没有正在做的委托' };
      const quit = this.gigStory(g, 'quit');
      d.gigActive = null; d.gigStage = null; d.gigHinted = false;
      d.gigQuit = (d.gigQuit || 0) + 1;
      if (!d.gigs.some(q => q.id === g.id)) d.gigs.unshift(Object.assign({}, g));
      d.mood = U.clamp((d.mood || 0) - 2, 0, 100);
      St.logMsg('放弃委托「' + g.title + '」· 退回委托板');
      this.gigNote(d, '放弃 · ' + g.title);
      St.save(); PC.Audio.sfx('error');
      if (PC.UI) PC.UI.setTicker('');
      return { ok: true, story: quit,
        msg: '已放弃「' + g.title + '」\n不扣工钱，心情 -2；这一单退回今日委托板，今天还能再接。' };
    },
    /* 玩家已经站在交付点旁边：绕过「NPC 抢走 nearest」导致的按 A 无反应 */
    tryNearDelivery() {
      const St = PC.State, M = PC.Main;
      const d = St.d(), g = d.gigActive;
      if (!g || !M || !M.scene || !M.player) return null;
      const wp = this.gigWaypoint(g);
      if (!wp || !wp.ok || M.scene.id !== wp.scene) return null;
      const dist = U.dist(M.player.x, M.player.y, wp.x, wp.y);
      if (dist > ((PC.CFG && PC.CFG.INTERACT_R) || 30) + 14) return null;
      return this.deliver(g.target);
    },
    /* 靠近交付点时只提示一次「路上」那一幕 */
    onwayHint() {
      const St = PC.State, M = PC.Main, d = St.d(), g = d.gigActive;
      if (!g || !M || !M.scene || !M.player || d.gigHinted) return null;
      const wp = this.gigWaypoint(g);
      if (!wp || !wp.ok || M.scene.id !== wp.scene) return null;
      if (U.dist(M.player.x, M.player.y, wp.x, wp.y) > 150) return null;
      d.gigHinted = true; d.gigStage = 'onway';
      const line = this.gigStory(g, 'onway');
      this.gigNote(d, line);
      St.save();
      return line;
    },
    /* 交付：target 是街区交互点 id */
    deliver(pointId) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const g = d.gigActive;
      if (!g) return null;
      if (g.target !== pointId) return null;
      const lv = PC.Fame ? PC.Fame.level(d) : d.fame;
      const pay = g.pay + (lv >= 5 ? Math.round(g.pay * .2) : 0);
      d.money += pay; d.earnedToday += pay; d.earnedTotal += pay;
      d.stamina = U.clamp(d.stamina + g.sta, 0, 100);
      d.gigDone++; d.gigActive = null; d.gigStage = 'done'; d.gigHinted = false;
      const end = this.gigStory(g, 'end');
      St.logMsg('交付委托「' + g.title + '」 +' + U.money(pay));
      this.gigNote(d, '交差 · ' + g.title);
      St.save(); PC.Audio.sfx('coin');
      if (PC.UI) PC.UI.setTicker('');
      return (end ? end + '\n\n' : '') + '委托完成：' + g.title +
        '\n收到 ' + U.money(pay) + (lv >= 5 ? '（含声望等级加成）' : '') + '　体力 ' + g.sta;
    },

    /* ---------------- 小剧情对话框（赚钱 App / 委托板共用） ---------------- */
    openGigStory(id) {
      const g = (PC.State.d().gigs || []).find(x => x.id === id) || PC.GIGS.find(x => x.id === id);
      if (!g) { PC.UI.toast('这单已经被别人接走了'); return; }
      const wp = this.gigWaypoint(g), JS = this;
      PC.UI.showDialog({
        title: '📋 委托 · ' + g.title,
        text: '来自 ' + g.from + '　·　报酬 ' + U.money(g.pay) + '\n' +
          '【送到】' + wp.place + '（' + this.sceneName(wp.scene) + '）\n' + wp.hint + '\n\n' +
          (this.gigStory(g, 'intro') || g.desc) +
          '\n\n（走到交付点按 A/E 交差；途中可在赚钱 App 里放弃）',
        options: [
          { label: '接下这单 →', onPick: () => {
            const r = JS.takeGig(id);
            PC.Audio.sfx(r.ok ? 'ok' : 'error');
            return r.ok ? '📋 接单了 · ' + wp.place + '\n' + r.msg : r.msg;
          } },
          { label: '先看看别的单', onPick: () => null }
        ]
      });
    },
    openGigWhere() {
      const g = PC.State.d().gigActive;
      if (!g) { PC.UI.toast('手上没有正在做的委托'); return; }
      const wp = this.gigWaypoint(g);
      PC.UI.showDialog({
        title: '🗺 委托 · 送到哪儿',
        text: '【' + g.title + '】\n来自 ' + g.from + '　·　报酬 ' + U.money(g.pay) + '\n\n' +
          '交付点：' + wp.place + '\n所在街区：' + this.sceneName(wp.scene) +
          '　·　地图格 (' + Math.floor(wp.x / 16) + ', ' + Math.floor(wp.y / 16) + ')\n' +
          wp.hint + '\n\n' + (wp.label || '') +
          '\n小地图上有闪动的金点；走到跟前按 A/E 就能交差。',
        options: [
          { label: '带我到附近 →', onPick: () => {
            const M = PC.Main;
            if (M && M.goDistrict && wp.ok) {
              M.goDistrict(wp.scene, { x: wp.x - 12, y: wp.y + 8 });
              PC.UI.toast('📋 已到 ' + wp.place + ' 附近 · 按 A/E 交差');
            }
            return '__close';
          } },
          { label: '手上的单 · 看小剧场', onPick: () => {
            const st = this.gigStory(g, 'intro');
            return st ? '📖 ' + g.title + '\n\n' + st + '\n\n' + (this.gigStory(g, 'onway') || '') : g.desc;
          } },
          { label: '合上', onPick: () => null }
        ]
      });
    },
    openGigDrop() {
      const g = PC.State.d().gigActive, JS = this;
      if (!g) { PC.UI.toast('手上没有正在做的委托'); return; }
      PC.UI.showDialog({
        title: '📋 放弃这单？',
        text: '「' + g.title + '」\n\n' + (this.gigStory(g, 'quit') || '把东西还回去，这单就不算了。') +
          '\n\n放弃不扣工钱，心情 -2；这一单会退回今日委托板，今天还能再接。',
        options: [
          { label: '确认放弃', onPick: () => {
            const r = JS.dropGig();
            if (PC.Phone && PC.Phone.screen === 'earn' && PC.UI.panelOpen) PC.Phone.open('earn');
            return r.msg;
          } },
          { label: '再想想，继续送', onPick: () => null }
        ]
      });
    },
    openGigLog() {
      const d = PC.State.d(); this.ensure(d);
      const lines = (d.gigLog || []).slice(0, 8).map(q => q.t + '　' + q.text);
      PC.UI.showDialog({
        title: '📖 委托手记',
        text: lines.length ? lines.join('\n') : '还没接过委托。委托板每天刷 3 单，每单都有一小段故事。',
        options: [{ label: '合上手记', onPick: () => null }]
      });
    },

    /* 拾荒 */
    pickup(itemId) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const it = PC.RECYCLE[itemId]; if (!it) return { ok: false, msg: '这不是能回收的东西' };
      d.recycleBag[itemId] = (d.recycleBag[itemId] || 0) + 1;
      St.logMsg('捡到 ' + it.name);
      St.save(); PC.Audio.sfx('pickup');
      return { ok: true, msg: '捡到「' + it.name + '」×1，攒着去齐阵 / 回收箱换钱' };
    },
    recycleValue(d) {
      this.ensure(d);
      let n = 0, sum = 0;
      Object.keys(d.recycleBag).forEach(k => {
        const it = PC.RECYCLE[k]; if (!it) return;
        n += d.recycleBag[k]; sum += d.recycleBag[k] * it.value;
      });
      const lv2 = PC.Fame ? PC.Fame.level(d) : d.fame;
      return { n, sum: Math.round(sum * (1 + Math.min(lv2, 30) / 100)) };
    },
    recycleAll() {
      const St = PC.State, d = St.d(); this.ensure(d);
      const r = this.recycleValue(d);
      if (r.n <= 0) return { ok: false, msg: '回收袋是空的，街上多逛逛' };
      d.money += r.sum; d.earnedToday += r.sum; d.earnedTotal += r.sum;
      d.recycleBag = {};
      St.change('fame', 1);
      St.logMsg('卖掉 ' + r.n + ' 件可回收物，赚了 ' + U.money(r.sum));
      St.save(); PC.Audio.sfx('coin');
      return { ok: true, msg: '回收 ' + r.n + ' 件 → ' + U.money(r.sum) + '（声望越高价越好）' };
    },
    /* 街头摆摊：把背包里非凭证道具加价出手 */
    stallValue(d) {
      let sum = 0, n = 0;
      Object.keys(d.bag || {}).forEach(k => {
        const it = PC.ITEMS[k]; if (!it) return;
        if (it.tag === 'card' || it.tag === 'luxury') return;
        const q = d.bag[k];
        sum += Math.max(2, Math.round(it.price * .65)) * q; n += q;
      });
      return { n, sum };
    },
    stall() {
      const St = PC.State, d = St.d(); this.ensure(d);
      const v = this.stallValue(d);
      if (v.n <= 0) return { ok: false, msg: '背包里没有能摆出来卖的东西，先去店里买点' };
      // 只清掉可卖的，保留凭证/大额
      Object.keys(d.bag).forEach(k => {
        const it = PC.ITEMS[k]; if (!it) return;
        if (it.tag === 'card' || it.tag === 'luxury') return;
        delete d.bag[k];
      });
      d.minute += 40;
      if (d.minute >= 1440) St.newDay();
      d.money += v.sum; d.earnedToday += v.sum; d.earnedTotal += v.sum;
      d.stamina = U.clamp(d.stamina - 6, 0, 100);
      St.change('fame', 2);
      St.logMsg('街头摆摊卖掉 ' + v.n + ' 件，赚了 ' + U.money(v.sum));
      St.save(); PC.Audio.sfx('coin');
      return { ok: true, msg: '摆摊收工：卖出 ' + v.n + ' 件 → ' + U.money(v.sum) + '　声望 +2　体力 -6' };
    },
    /* 银行存款日息：每天由 systems.tick 调用 */
    dailyInterest(d) {
      this.ensure(d);
      if (!d.bank || d.bank <= 0) return 0;
      const v = Math.max(1, Math.floor(d.bank * .015));
      d.bank += v;
      d.earnedToday += v; d.earnedTotal += v;
      return v;
    },
    /* 成就 */
    claim(id) {
      const St = PC.State, d = St.d(); this.ensure(d);
      const a = PC.ACHIEVEMENTS.find(x => x.id === id);
      if (!a) return { ok: false, msg: '没有这个成就' };
      if (d.achClaimed[id]) return { ok: false, msg: '已经领过了' };
      if (!a.cond(d)) return { ok: false, msg: '还没达成：' + a.desc };
      d.achClaimed[id] = true;
      d.money += a.bonus; d.earnedToday += a.bonus; d.earnedTotal += a.bonus;
      St.logMsg('领取成就「' + a.title + '」奖金 ' + U.money(a.bonus));
      St.save(); PC.Audio.sfx('ach');
      return { ok: true, msg: '成就「' + a.title + '」达成！奖金 ' + U.money(a.bonus) };
    },
    readyAchievements(d) {
      this.ensure(d);
      return PC.ACHIEVEMENTS.filter(a => !d.achClaimed[a.id] && a.cond(d));
    }
  };
})();
