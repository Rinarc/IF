/* social.js —— 極刻 · 街区动态引擎
 *
 * 目标：玩家干什么、世界里发生了什么，極刻上就有人发什么。
 * 三路内容汇进同一条时间线：
 *   1) 事件流：systems.js 的 St.logMsg 被挂上钩子，每条游戏日志都会被
 *      街区里某个人「看到」并写成一条帖子（旁观 / 当事人 / 官方 / 吐槽视角）。
 *   2) 世界流：按游戏时间推进，读天气、温度、时段、地点、列车时刻、店铺、
 *      银行利率、声望、房价、音乐、回收价、玩家近况，组合出街区播报。
 *   3) 闲聊流：大素材池 × 多句式 × 随机修饰，组合空间极大，几乎不重复。
 * 所有帖子做近期文本去重（hash + 最近 200 条），生成时最多重掷 12 次。
 * 玩家自己也能发一条，NPC 会在若干游戏分钟后跟帖 / 点赞。
 */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;

  /* ---------------- 账号池：头像只用单字 / 双字，不用 emoji ---------------- */
  const ACCOUNTS = [
    { n: '曙光路观察员', a: '曙', c: '#4b8fb5', v: '本地资讯', k: 'official' },
    { n: '迂龙路观察员', a: '迂', c: '#2f6fd0', v: '本地资讯', k: 'official' },
    { n: '渊迂轨道交通', a: '轨', c: '#0b49ab', v: '官方', k: 'official' },
    { n: '渊迂气象台', a: '气', c: '#7fa8cc', v: '官方', k: 'official' },
    { n: '沁银行小窗口', a: '沁', c: '#4caf7d', v: '官方', k: 'official' },
    { n: '林景园物业', a: '园', c: '#8a6540', v: '官方', k: 'official' },
    { n: '汾阳中学广播站', a: '汾', c: '#c05b86', v: '校园认证', k: 'official' },
    { n: '渊迂中学值日生', a: '渊', c: '#5b4fb3', v: '校园认证', k: 'school' },
    { n: '蓝草咖啡中毒者', a: '蓝', c: '#4fb8a8', v: '' },
    { n: '齐阵夜班', a: '阵', c: '#d99b1f', v: '店员' },
    { n: 'M-Coffee 店员', a: '麦', c: '#e2564d', v: '店员' },
    { n: '消遣书屋店员', a: '书', c: '#7a6a9c', v: '店员' },
    { n: '大排档掌勺的', a: '档', c: '#e2564d', v: '店员' },
    { n: '霍尔德比店员', a: '霍', c: '#d99b1f', v: '店员' },
    { n: '星降电信营业员', a: '星', c: '#4b8fb5', v: '店员' },
    { n: '地面屏维修工', a: '屏', c: '#5b4fb3', v: '' },
    { n: '有轨电车司机', a: '车', c: '#0b49ab', v: '司机' },
    { n: '92 路司机', a: '九', c: '#4fb8a8', v: '司机' },
    { n: '举着牌子的骑手', a: '牌', c: '#ffb347', v: '' },
    { n: '顺路司机老李', a: '李', c: '#8fb8ff', v: '车主认证' },
    { n: '齐阵回收师傅', a: '收', c: '#4caf7d', v: '回收认证' },
    { n: '电玩厅常客', a: '玩', c: '#5b4fb3', v: '' },
    { n: '找房的第 37 天', a: '房', c: '#9a6b4f', v: '' },
    { n: '住在 3 栋 502', a: '住', c: '#c05b86', v: '' },
    { n: '刚买了 B 座', a: '墅', c: '#d99b1f', v: '业主' },
    { n: '遛狗的上班族', a: '狗', c: '#4caf7d', v: '' },
    { n: '赶车的上班族', a: '赶', c: '#e2564d', v: '' },
    { n: '刚下班', a: '班', c: '#8f92b5', v: '' },
    { n: '地下街摊主', a: '摊', c: '#ffb347', v: '店员' },
    { n: '沁公园喂锦鲤的', a: '鲤', c: '#4fb8a8', v: '' },
    { n: '海滩站值守', a: '滩', c: '#4b8fb5', v: '' },
    { n: '法院门口的法警', a: '法', c: '#3b3b8f', v: '' },
    { n: '等 921 路的人', a: '等', c: '#5b4fb3', v: '' },
    { n: '相机不离手', a: '拍', c: '#c05b86', v: '摄影' },
    { n: '半夜还在刷', a: '夜', c: '#5b5c76', v: '' },
    { n: '口袋只有二十块', a: '穷', c: '#8a6540', v: '' },
    { n: '刚搬来渊迂', a: '新', c: '#7fe0c8', v: '' },
    { n: '麦芬文具常客', a: '芬', c: '#ffb347', v: '' },
    { n: '收集旧海报的', a: '报', c: '#d99b1f', v: '' },
    { n: '泳池边晒太阳', a: '晒', c: '#e8c86a', v: '' },
    { n: '凌晨三点的关东煮', a: '煮', c: '#e2564d', v: '' }
  ];

  const PLACES = ['曙光路', '迂龙路', '林景园', '沁公园', '汾阳中学', '渊迂中学', '地下小吃街',
    '曙光路站', '迂龙路站', '海滩站', '站前广场', '中央水池', '街角游乐角', '健身区',
    '齐阵门口', 'M-Coffee 窗边', '消遣书屋', '霍尔德比二楼', '游趣门口', '法院台阶',
    '高架二层站台', '1 号线车厢', '有轨电车左站台', '92 路站牌下', '别墅区泳池', '天台排球场'];
  const SHOPS = ['齐阵', 'M-Coffee 蓝草咖啡', '麦妃咖啡', '消遣书屋', '麦芬文具', '沁银行',
    '户连房产', '齐阵 24H', '蒸汽烤肉', '迂龙大排档', '霍尔德比', 'PAY NOW 游趣',
    '星降电信', '地下小吃一条街', '拳皇吴铭玄电玩厅', 'INFINITY LIVES', '无限起程'];
  const ITEMS = ['饭团', '蓝草咖啡', '关东煮', '模拟卷五本装', '街区地图册', '旧海报',
    '单程票', '街区早报', '扭蛋', '三黄鸡', '牛奶', '明信片', '折叠伞', '游戏光碟'];
  const PEOPLE = ['穿校服的', '拎着公文包的', '牵着狗的', '戴耳机的', '举着牌子的', '拎菜篮的',
    '背着画板的', '推婴儿车的', '穿工装的', '拿相机的', '抱着纸箱的', '骑小电驴的'];
  const MOODS = ['有点困', '心情不错', '刚睡醒', '饿得不行', '不想上班', '挺闲的', '赶时间', '刚下班'];
  const TOPICS = ['曙光路日常', '渊迂轨交', '今天吃什么', '林景园', '随手拍', '打工日记',
    '天气播报', '街区见闻', '捡到东西', '买房记', '深夜食堂', '中学生活'];

  /* ---------------- 模板 ---------------- */
  const AMBIENT = [
    '{place}这边{person}刚过去，{mood}，走得不快。',
    '{shop}今天把{item}摆在最外面了，路过很难不看见。',
    '在{place}坐了{num}分钟，{weather}，{temp}°C，风不大。',
    '{time}的{place}，灯刚亮，人还不多。',
    '有人问{place}怎么走，我指了半天，结果自己也不太确定。',
    '{shop}门口贴了张新纸条，字写得很认真，内容是「{item} today」。',
    '刚在{place}听见有人说「{quote}」，没头没尾，但挺对。',
    '{weather}天在{place}走一圈，{temp}°C，比昨天{warmer}一点。',
    '{item}又涨价了？还是我记错了。{shop}的价签我看了三遍。',
    '从{place}走到{place2}，一共{num}步，别问为什么数这个。',
    '{person}在{shop}门口站了会儿，最后什么也没买。',
    '今天{place}的鸽子特别多，{num}只，可能更多。',
    '{shop}的{item}还剩最后{num}份，我先不说是哪份。',
    '在{place}捡到一张小票，上面只写了「{item}」和一句谢谢。',
    '{time}了，{place}还亮着灯。这条街睡得比人晚。',
    '有人把{item}落在{place}的长椅上了，我先替他看着。',
    '{weather}，{temp}°C。{shop}把门开着，里面飘出一点味道。',
    '第{num}次经过{place}，今天才发现墙上有行小字。',
    '{person}问我{shop}几点关，我说不知道，但灯还亮着。',
    '{place}到{place2}这段路，{weather}天走起来刚好。',
    '刚听见{place}那边一声{quote2}，然后就安静了。',
    '{item}的包装换了新的，{shop}的人说「还是原来的东西」。',
    '{time}，{place}人多了起来，{person}在排队。',
    '把{item}从{place}带到了{place2}，一路没洒。',
    '{shop}今天放的是{music}，路过跟着哼了两句。',
    '在{place}数了{num}辆经过的车，其中一辆是{line}。',
    '{weather}，{temp}°C，{place}的影子拉得很长。',
    '刚发现{shop}和{shop2}其实是同一条街的两头，走{num}分钟。',
    '{person}在{place}拍照，我顺手让了个位置。',
    '今天的{item}比昨天的好一点，也可能是我{mood}。',
    '天刚擦黑，{place}先亮了一盏，{person}把脚步放慢了。',
    '有人把音量调小了，说等灯全亮再听。'
  ];
  const QUOTES = ['慢慢来', '就等一小会儿', '别急，两分钟', '走这边', '明天再说', '还是老样子', '先下后上'];
  const QUOTES2 = ['车门关上的提示音', '卷帘门拉下来的声音', '一声自行车铃', '一串钥匙响', '广播里的站名', '桥头收录机换的那支前奏', '灯市合闸的一声轻响'];

  /* 世界播报：读真实状态填空 */
  const WORLD = [
    '{time} · {place}　{weather} {temp}°C。{day}的第{num}分钟，街上一切照常。',
    '【轨交】{line}方向列车{trainState}，{place}站台屏蔽门{doorState}。记得先下后上。',
    '【天气】{place}现在{weather}，{temp}°C，比{place2}那边{temp2}°C {warmer}。出门看一眼天。',
    '【银行】沁银行今日日息 1.5%，账上 {bank} 的人今天能多出 {interest}。',
    '【回收】街上回收价今天按声望 Lv.{fame} 结算，空易拉罐 ¥3、纸箱 ¥5，攒着能换一顿饭。',
    '【房价】{estate}。售楼处的沙盘灯又亮了一整天。',
    '【街区】{place}此刻{people}比较多，{shop}的灯还亮着。',
    '【配乐】{place}这会儿换了一支《{music}》，桥头有人把脚步放慢了。',
    '【灯市】更鼓一过，{place}那排灯笼就该合闸了。今晚风小，{person}没急着回去。',
    '【播报】{day} {time}，{place}没发生什么大事，这本身就挺好。',
    '【提示】{line} 单程票 ¥2，出站回收。别把票带回家当书签。'
  ];

  /* 事件 → 帖子视角。规则按顺序匹配，命中后用该组模板 */
  const EVENT_RULES = [
    { re: /买了|买下|购入|结账|吐出一张|放进背包/, kind: 'buy', who: 'bystander', t: [
      '刚在{shop}看见有人买了{item}，{mood}地拎走了。',
      '{place}那边收银机响了一下，{item}少了一份。',
      '有人把{item}从{shop}带出来了，包装还挺好看。' ] },
    { re: /卖掉|摆摊|回收|赚了|工钱|分红|日息|房租到账|奖金/, kind: 'money', who: 'bystander', t: [
      '刚有人在{place}数了数零钱，说是今天第{num}笔进账。',
      '{place}那边有人把东西出手了，{mood}，看起来挺满意。',
      '听见一句「今天够了」，然后{place}那边传来硬币声。' ] },
    { re: /搭乘|列车到站|进入 .*站|坐了一圈|地铁|有轨电车|机场联络线/, kind: 'rail', who: 'official', t: [
      '【轨交】{line}方向列车刚过{place}，{trainState}。站台广播照旧那句：先下后上。',
      '刚在{place}看见{line}进站，车门开了{num}秒，人和人错着身走。',
      '{time} 的{place}：一趟车刚走，站台上剩几个等下一班的。' ] },
    { re: /推门进了|进店|走进|逛|出门|回到|到了|又回到/, kind: 'move', who: 'bystander', t: [
      '刚在{shop}看见{person}推门进去，走得不急。',
      '有人在{shop}门口停了一下，看了看招牌才进去。',
      '{time}，{place}又多了一个人，是往{shop}那边去的。' ] },
    { re: /天气变了|下雨|放晴|晴|°C/, kind: 'weather', who: 'official', t: [
      '【天气】{place}刚变了天：{weather}，{temp}°C。{person}把外套{coat}了。',
      '{weather}，{temp}°C。{place}的光一下子不一样了。' ] },
    { re: /睡觉|醒来|新的一天|第 \d+ 天|刷新了/, kind: 'day', who: 'official', t: [
      '{day} 了。{place}的灯一盏盏亮起来，委托板和街上的瓶子都换过一批。',
      '新的一天，{place}照旧{weather}。有人已经出门了。' ] },
    { re: /打工|上工|兼职|接了委托|交付委托/, kind: 'work', who: 'bystander', t: [
      '{place}有人换上了工装，说是今天第{num}份工。',
      '刚看见{person}从{shop}出来，手里多了张工钱条。',
      '今天{place}的活儿挺碎，{person}一趟趟地跑。' ] },
    { re: /拍照|打卡|胶卷|扭蛋|抢金币|捞锦鲤|篮球|拳皇|事件/, kind: 'fun', who: 'bystander', t: [
      '有人在{place}举着手机比划了半天，最后按了一下。',
      '{place}那边刚才一阵笑，好像是{item}开了个好结果。',
      '{time} 的{place}：{person}玩了一会儿才走。' ] },
    { re: /回家|到家了|搬到|买下|挂出去出租|聚会|冰箱/, kind: 'home', who: 'bystander', t: [
      '{place}有人拎着东西往小区里走，应该是回家了。',
      '顺路车刚在{place}停了一下，下来一个人，跟司机说了声谢谢。',
      '林景园那边的灯亮了一盏，{time}。' ] },
    { re: /存了|取了|账户|ATM|余额/, kind: 'bank', who: 'official', t: [
      '【沁银行】{place}的 ATM 刚响了一声，有人办完走了。日息还是 1.5%。',
      '有人对着{place}的 ATM 站了会儿，最后按了确认。' ] },
    { re: /下单|外卖|送达|骑手|配送/, kind: 'delivery', who: 'bystander', t: [
      '{person}拎着袋子从{place}过去，估计是{shop}的单。',
      '刚才{place}有人接了个电话：「放门口就行，谢谢。」' ] }
  ];

  /* ---------------- 工具 ---------------- */
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function ensure(d) {
    if (!d.social) d.social = { posts: [], keys: [], seq: 1, lastGen: -999, lastEvent: '', lastEventAt: -999 };
    const s = d.social;
    if (!Array.isArray(s.posts)) s.posts = [];
    if (!Array.isArray(s.keys)) s.keys = [];
    /* v3.16.1：玩家自己发过的帖子单独存档，不随时间线裁剪，换设备导入也带得走 */
    if (!Array.isArray(s.mine)) s.mine = [];
    if (typeof s.seq !== 'number') s.seq = 1;
    return s;
  }
  function absMin(d) { return d.day * 1440 + d.minute; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function weather() { try { return St.weather().name; } catch (e) { return '晴'; } }
  function temp() { try { return St.tempAt(); } catch (e) { return 9; } }
  function place() {
    try { const l = PC.Main && PC.Main.scene ? PC.Main.scene.label : '曙光路'; return String(l).split(' / ')[0].slice(0, 12); }
    catch (e) { return '曙光路'; }
  }
  function musicName() {
    try { return PC.Music && PC.Music.nowPlaying ? PC.Music.nowPlaying().name : '街区自动配乐'; }
    catch (e) { return '街区自动配乐'; }
  }
  function vars(d) {
    const ph = (absMin(d) % 24) % 26;
    const trainState = ph < 9 ? '即将进站' : ph < 16 ? '正在停站' : ph < 23 ? '已经离站' : '还在候车';
    const doorState = ph >= 9 && ph < 16 ? '已打开' : '关着';
    const w = weather(), tp = temp();
    return {
      place: place(), place2: pick(PLACES), shop: pick(SHOPS), shop2: pick(SHOPS),
      item: pick(ITEMS), person: pick(PEOPLE), mood: pick(MOODS), weather: w, temp: tp,
      temp2: tp + (Math.random() < .5 ? -8 : 8), warmer: Math.random() < .5 ? '暖' : '凉',
      coat: Math.random() < .5 ? '裹紧' : '脱下来搭手上',
      time: St.timeStr(), day: 'D' + d.day, num: ri(2, 19), num2: ri(20, 90),
      quote: pick(QUOTES), quote2: pick(QUOTES2), music: musicName(),
      line: pick(['1 号线', 'S1 往迂龙路', 'S2 往落华城', 'ACW 机场联络线', '迂龙有轨电车 1 号线']),
      trainState, doorState, bank: U.money(d.bank || 0),
      interest: U.money(Math.max(1, Math.floor((d.bank || 0) * .015))),
      fame: PC.Fame ? PC.Fame.level(d) : Math.round(d.fame || 0),
      estate: (() => { try { return PC.Estate.summary(); } catch (e) { return '林景园在售房源照旧'; } })(),
      topic: pick(TOPICS)
    };
  }
  function fill(tpl, v) {
    return tpl.replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : ''));
  }
  function account(kind) {
    const pool = kind === 'official' ? ACCOUNTS.filter(a => a.k === 'official')
      : kind === 'school' ? ACCOUNTS.filter(a => a.k === 'school')
        : ACCOUNTS.filter(a => !a.k || a.k !== 'official');
    return pick(pool.length ? pool : ACCOUNTS);
  }

  /* ---------------- 生成一条帖子 ---------------- */
  function push(d, obj, force) {
    const s = ensure(d);
    const text = String(obj.text || '').trim();
    if (!text) return null;
    const key = hash(text);
    if (!force && s.keys.indexOf(key) >= 0) return null;      // 近期重复，丢掉
    const a = obj.ac || account(obj.kind);
    const post = {
      id: 's' + (s.seq++), ac: { n: a.n, a: a.a, c: a.c, v: a.v || '' },
      text, topic: obj.topic || pick(TOPICS), kind: obj.kind || 'ambient',
      day: d.day, minute: d.minute, t: 'D' + d.day + ' ' + St.timeStr(),
      likes: obj.likes !== undefined ? obj.likes : ri(0, 46),
      comments: obj.comments !== undefined ? obj.comments : ri(0, 12),
      reposts: obj.reposts !== undefined ? obj.reposts : ri(0, 9),
      mine: !!obj.mine, photo: obj.photo || '', source: obj.source || '極刻 · 街区'
    };
    s.posts.unshift(post);
    s.keys.push(key);
    if (s.keys.length > 220) s.keys.shift();
    if (s.posts.length > 180) s.posts.length = 180;
    return post;
  }

  /* 事件流：把一条游戏日志写成帖子 */
  function onEvent(text) {
    const d = St.d(), s = ensure(d), now = absMin(d);
    if (!text || text === s.lastEvent && now - s.lastEventAt < 6) return null;
    s.lastEvent = text; s.lastEventAt = now;
    const rule = EVENT_RULES.find(r => r.re.test(text));
    const v = vars(d);
    /* 从日志里抠出真实名词，让帖子跟玩家动作严丝合缝 */
    const shopHit = SHOPS.find(x => text.indexOf(x) >= 0);
    const itemHit = ITEMS.find(x => text.indexOf(x) >= 0);
    const placeHit = PLACES.find(x => text.indexOf(x) >= 0);
    const lineHit = ['1 号线', 'S1 往迂龙路', 'S2 往落华城', 'ACW 机场联络线', '迂龙有轨电车 1 号线']
      .find(x => text.indexOf(x) >= 0 || text.indexOf(x.slice(0, 2)) >= 0);
    const wx = text.match(/→\s*([^\s，,。]+)/);
    if (shopHit) v.shop = shopHit;
    if (itemHit) v.item = itemHit;
    if (placeHit) v.place = placeHit;
    if (lineHit) v.line = lineHit;
    if (wx) v.weather = wx[1];
    let tpl, kind;
    if (rule) { tpl = pick(rule.t); kind = rule.kind; }
    else {
      tpl = pick([
        '刚在{place}听见一句：「{event}」。{mood}，但记下来了。',
        '{time} · {place}：{event}',
        '{person}说刚才{place}那边{quote}，具体的没听清。',
        '{day} 的{place}，有人提了一句「{event}」，然后各走各的。'
      ]);
      kind = 'event';
      v.event = String(text).slice(0, 46);
    }
    let out = null;
    for (let i = 0; i < 8 && !out; i++) {
      out = push(d, { text: fill(tpl, v), kind, ac: account(kind === 'official' ? 'official' : null), topic: v.topic });
      if (!out) { v.num = ri(2, 19); v.person = pick(PEOPLE); v.place2 = pick(PLACES); v.item = pick(ITEMS); }
    }
    return out;
  }

  /* 世界流 / 闲聊流：按游戏时间推进 */
  function tick(d, t) {
    const s = ensure(d), now = absMin(d);
    if (now - s.lastGen < 9) return 0;
    s.lastGen = now;
    const n = Math.random() < .35 ? 2 : 1;
    let made = 0;
    for (let k = 0; k < n; k++) {
      const v = vars(d);
      const useWorld = Math.random() < .42;
      let out = null;
      for (let i = 0; i < 12 && !out; i++) {
        /* v3.18.13 四季：冬季雪景 / 好冷，夏季海滩，秋季落叶，春季花开 */
        const st = PC.Seasons && Math.random() < .62 ? PC.Seasons.postTemplate() : null;
        const tpl = st || (useWorld ? pick(WORLD) : pick(AMBIENT));
        out = push(d, {
          text: fill(tpl, v), kind: st ? 'season' : (useWorld ? 'world' : 'ambient'),
          ac: st ? account(null) : (useWorld ? account('official') : account(null)),
          topic: st && PC.Seasons ? PC.Seasons.topic() : v.topic
        });
        if (!out) { v.num = ri(2, 19); v.place2 = pick(PLACES); v.shop = pick(SHOPS); v.item = pick(ITEMS); v.person = pick(PEOPLE); }
      }
      if (out) made++;
    }
    /* NPC 回玩家帖 */
    const mine = s.posts.filter(q => q.mine && !q.replied).slice(0, 2);
    mine.forEach(q => {
      q.replied = true;
      const a = account(null), v = vars(d);
      push(d, {
        text: pick([
          '回 @我 ：刚在{place}也看见了，' + pick(QUOTES) + '。',
          '回 @我 ：{time}的{place}确实是这样，{weather}天更明显。',
          '回 @我 ：下次去{shop}顺路看看，谢谢提醒。',
          '回 @我 ：这条我存了，{day}再看一遍。'
        ]).replace(/\{(\w+)\}/g, (m, k) => v[k] !== undefined ? v[k] : ''),
        kind: 'reply', ac: a, topic: q.topic, source: '评论'
      });
      const m = s.mine.find(x => x.id === q.id);
      if (m) m.replied = true;
      bump(d, q.id, 'comments', 1);
      bump(d, q.id, 'likes', ri(1, 5));
    });
    St.save();
    return made;
  }

  /* 手动刷新：立刻生成 n 条，返回条数 */
  function refresh(d, n) {
    const s = ensure(d);
    s.lastGen = -999;
    let made = 0;
    for (let i = 0; i < (n || 3); i++) {
      const v = vars(d);
      let out = null;
      for (let j = 0; j < 12 && !out; j++) {
        const st = PC.Seasons && Math.random() < .62 ? PC.Seasons.postTemplate() : null;
        out = push(d, { text: fill(st || pick(Math.random() < .3 ? WORLD : AMBIENT), v),
          kind: st ? 'season' : (Math.random() < .3 ? 'world' : 'ambient'),
          ac: account(null), topic: st && PC.Seasons ? PC.Seasons.topic() : v.topic });
        if (!out) { v.num = ri(2, 19); v.place2 = pick(PLACES); v.person = pick(PEOPLE); v.shop = pick(SHOPS); }
      }
      if (out) made++;
    }
    St.save();
    return made;
  }

  /* 玩家发帖 */
  /* 赞 / 评 / 转 / 回帖：时间线里那份和「我发过的」那份一起更新 */
  function bump(d, id, field, delta) {
    const s = ensure(d);
    [s.posts, s.mine].forEach(list => {
      const q = list.find(x => x.id === id);
      if (q) q[field] = Math.max(0, (q[field] || 0) + delta);
    });
  }
  function myPosts(d) { return ensure(d).mine.slice(); }
  function deleteMine(d, id) {
    const s = ensure(d);
    s.mine = s.mine.filter(q => q.id !== id);
    s.posts = s.posts.filter(q => q.id !== id);
    St.save();
  }

  /* 玩家发帖：跳过去重（同一句话想再发一次也留着），单独存进永久档 */
  function post(d, text, opt) {
    opt = opt || {};
    const q = push(d, {
      text: String(text).trim().slice(0, 140), mine: true, kind: 'mine',
      topic: opt.topic || pick(TOPICS), photo: opt.photo || '',
      ac: { n: PC.Identity ? PC.Identity.label('我') : '我',
            a: PC.Identity ? PC.Identity.initial() : '我', c: '#ffd25a', v: '' },
      likes: 0, comments: 0, reposts: 0, source: '極刻 · ' + place()
    }, true);
    if (q) {
      const s = ensure(d);
      s.mine.unshift(Object.assign({}, q));
      if (s.mine.length > 400) s.mine.length = 400;
      St.save();
    }
    return q;
  }

  /* 热搜：按话题出现次数动态统计 */
  function topics(d) {
    const s = ensure(d), m = {};
    s.posts.slice(0, 60).forEach(q => { m[q.topic] = (m[q.topic] || 0) + 1; });
    return Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 6).map(k => ({ name: k, n: m[k] }));
  }
  function feed(d, filter, limit) {
    const s = ensure(d);
    let list = s.posts;
    if (filter === '关注') list = list.filter(q => q.kind === 'official' || q.kind === 'world' || q.kind === 'rail');
    else if (filter === '同城') list = list.filter(q => q.kind !== 'world');
    else if (filter && filter !== '推荐' && filter !== '热搜') list = list.filter(q => q.topic === filter);
    return list.slice(0, limit || 12);
  }
  function seed(d) {
    const s = ensure(d);
    if (s.posts.length >= 6) return;
    for (let i = 0; i < 10; i++) refresh(d, 1);
  }

  PC.Social = { ensure, onEvent, tick, refresh, post, bump, myPosts, deleteMine,
                 topics, feed, seed, ACCOUNTS, hash };
})();
