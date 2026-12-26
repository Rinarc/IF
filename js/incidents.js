/* ================================================================
   incidents.js —— 全街区逸闻 / 紧急 / 声望事件（v3.18.44 · 3.23）
   · 每个大街区都有三块告示：🗞 逸闻板 / 🚨 急事告示 / ⭐ 声望榜
   · 走近按 A 打开多选项事件；按天轮换，紧急事件有游戏内时限
   · 完成进「逸闻录」，活动中的事件自动进全局任务列表
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State, T = PC.CFG.TILE;
  const api = {
    change: (k, v) => St.change(k, v),
    addItem: (id, n) => St.addItem(id, n || 1),
    eff: e => St.applyEff(e || {}),
    log: t => St.logMsg(t),
    sfx: n => { try { PC.Audio.sfx(n); } catch (e) {} },
    chance: p => U.chance(p),
    d: () => St.d(),
    money: () => St.d().money,
    fame: () => (PC.Fame ? PC.Fame.level() : 1)
  };
  const opt = (label, run) => ({ label, run });
  const K = { anecdote: '🗞 逸闻', urgent: '🚨 紧急', fame: '⭐ 声望' };

  /* ---------------- 事件库 ----------------
     scene 用数组，同一条逸闻会出现在多个街区；cond 可筛声望等级。 */
  const EV = [
    /* ---- 逸闻：轻量、给线索与心情 ---- */
    { id: 'an_lantern', kind: 'anecdote', title: '长廊第七盏', scene: ['street', 'luohua'],
      text: '有人在路灯杆上贴了张纸条：「红灯长廊第七盏，比别的亮半拍。」底下已经有三种笔迹回过话了。',
      options: [
        opt('数一遍灯笼（学识 +4 · 心情 +3）', () => { api.change('knowledge', 4); api.change('mood', 3); return '第七盏确实亮半拍，第八盏底下有人写「因为换了新灯泡」。学识 +4，心情 +3'; }),
        opt('添一笔回话（声望 +1）', () => { api.change('fame', 1); api.change('mood', 4); return '你写「我数过，是真的」。第二天底下多了两个「+1」。声望 +1，心情 +4'; }),
        opt('拍下来收好', () => { api.addItem('postcard'); return '纸条和三种笔迹都在照片里。明信片 +1'; }) ] },
    { id: 'an_billboard', kind: 'anecdote', title: '被改过一个字的标语', scene: ['yulong', 'street'],
      text: '「道路千万条，安全第一条」——不知谁把最后那个「一」描成了金色，太阳一照整面墙都在晃。',
      options: [
        opt('查查是谁描的（学识 +3）', () => { api.change('knowledge', 3); api.addItem('pen'); return '协管说是个戴帽子的中学生，临走落了支钢笔。学识 +3，钢笔 +1'; }),
        opt('顺着标语走一段', () => { api.change('stamina', -4); api.change('mood', 6); return '走到 921 路站牌，回头看那面墙，还是它在亮。心情 +6，体力 -4'; }) ] },
    { id: 'an_tram', kind: 'anecdote', title: '末班电车的时间', scene: ['yulong', 'underground', 'metro'],
      text: '站牌上「下一班车 3·13·20min」被人用铅笔补了一行小字：「末班之后还有一趟，不载客。」',
      options: [
        opt('等到末班之后（心情 +7 · 体力 -5）', () => { api.change('mood', 7); api.change('stamina', -5); return '真有一趟空车慢慢开过去，车灯把站台照了三秒。心情 +7'; }),
        opt('记进本子（学识 +3）', () => { api.change('knowledge', 3); api.addItem('newsPaper'); return '顺手买了份晚报夹着这页。学识 +3，报纸 +1'; }) ] },
    { id: 'an_platform', kind: 'anecdote', title: '闸机旁的便签', scene: ['metro'],
      text: '闸机旁贴着一张便签：「去落华城坐 S2，别在 S1 站台等。」边角被摸得起了毛。',
      options: [
        opt('把翘起的角按平（声望 +1 · 心情 +3）', () => { api.change('fame', 1); api.change('mood', 3); return '后来又有两个人停下看了一眼。声望 +1，心情 +3'; }),
        opt('核对一遍线路图（学识 +4）', () => { api.change('knowledge', 4); api.addItem('metroTicket'); return 'S1 回迂龙路，S2 才往落华城。学识 +4，地铁票 +1'; }) ] },
    { id: 'an_pond', kind: 'anecdote', title: '水池里的旧钥匙', scene: ['park', 'campus'],
      text: '石栏缝里卡着一枚锈钥匙，红绳都褪成白的了。旁边有人用石子摆了个箭头。',
      options: [
        opt('捞出来交到门房（声望 +3 · ¥10）', () => { api.change('fame', 3); api.change('money', 10); api.sfx('coin'); api.log('把水池里的旧钥匙交到门房'); return '门房说这是早年车棚的，找了两年。声望 +3，¥+10'; }),
        opt('照着箭头找找', () => { const ok = api.chance(.5); api.change('mood', ok ? 8 : 4); if (ok) api.addItem('keyring'); return ok ? '箭头尽头是棵老树，树洞里挂着同款钥匙扣。心情 +8，钥匙扣 +1' : '箭头指到花坛就没了，石子倒是摆得挺整齐。心情 +4'; }) ] },
    { id: 'an_tide', kind: 'anecdote', title: '退潮后才露出来的字', scene: ['beach'],
      text: '退潮线外露出一截水泥板，上面刻着「1987 · 测」四个字，海鸟在上头站了一排。',
      options: [
        opt('蹲着抄下来（学识 +5）', () => { api.change('knowledge', 5); api.addItem('postcard'); return '抄完潮水就回来了。学识 +5，明信片 +1'; }),
        opt('等海鸟飞走', () => { api.change('mood', 8); api.change('stamina', -3); return '它们一起往东，影子从那四个字上扫过去。心情 +8'; }) ] },
    { id: 'an_library', kind: 'anecdote', title: '图书室夹着的一张纸', scene: ['campus', 'luohua'],
      text: '旧书里滑出半张借书卡，最后一行的日期是十几年前，章盖歪了，借书人一栏空着。',
      options: [
        opt('补上自己的名字（声望 +2）', () => { api.change('fame', 2); api.change('knowledge', 3); return '管理员笑了：「这本总算有人借了。」声望 +2，学识 +3'; }),
        opt('夹回原处', () => { api.change('mood', 6); return '把卡片对折好塞回第 112 页，像什么也没发生过。心情 +6'; }) ] },
    { id: 'an_noodle', kind: 'anecdote', title: '地下街的第三口锅', scene: ['underground', 'yulong'],
      text: '摊主说第三口锅只在下雨天开：「汤底要慢，赶不得。」今天没下雨，锅却已经刷干净摆出来了。',
      options: [
        opt('问为什么（学识 +3 · 心情 +4）', () => { api.change('knowledge', 3); api.change('mood', 4); return '「晚上有老客要来，提前烧着。」学识 +3，心情 +4'; }),
        opt('帮忙刷锅（¥12 · 体力 -4）', () => { api.change('money', 12); api.change('stamina', -4); api.sfx('coin'); return '刷到第三遍他才说可以了。¥+12，体力 -4'; }) ] },
    { id: 'an_stoneboat', kind: 'anecdote', title: '石舫上少了一枚钉', scene: ['luohua'],
      text: '湖心石舫的望柱边有个小孔，船家说原本钉着一枚铜钉，「去石舫」的票根从前就压在那儿。',
      options: [
        opt('找枚铜钉补上（声望 +2 · ¥-5）', () => { if (api.money() < 5) return '兜里不够五块。'; api.change('money', -5); api.change('fame', 2); api.log('替石舫补了一枚铜钉'); return '补完严丝合缝，像本来就该在那儿。声望 +2，¥-5'; }),
        opt('把票根压在孔边', () => { api.change('mood', 6); api.addItem('postcard'); return '风没吹走。心情 +6，明信片 +1'; }) ] },
    { id: 'an_stage', kind: 'anecdote', title: '破音响的第三档', scene: ['livehouse', 'luohua'],
      text: '角落那台破音响只有第三档不啸叫，阿弦在旋钮上贴了张胶布，写着「别动」。',
      options: [
        opt('记下这个位置（学识 +3）', () => { api.change('knowledge', 3); return '胶布边缘还写着一行小字：「第一档给昨天，第三档给今天」。学识 +3'; }),
        opt('试一档再调回来（心情 +6）', () => { api.change('mood', 6); return '只响了一声就赶紧拧回去，台上没人抬头。心情 +6'; }) ] },

    /* ---- 紧急：有游戏内时限，奖励高，过期作废 ---- */
    { id: 'ur_medicine', kind: 'urgent', title: '药房要人搭把手', scene: ['street', 'park'],
      text: '店员举着一箱货站在门口：「这会儿人手全在里头，谁能帮我搬到后巷？就一趟。」',
      options: [
        opt('立刻搬（¥30 · 声望 +5 · 体力 -8）', () => { api.change('money', 30); api.change('fame', 5); api.change('stamina', -8); api.sfx('coin'); api.log('紧急事件：帮药房搬了一箱货'); return '来回不到三分钟，店员塞给你一张钞票说别推。¥+30，声望 +5，体力 -8'; }),
        opt('帮着喊个人来（声望 +2）', () => { api.change('fame', 2); return '喊来两个路人，箱子很快没了影。声望 +2'; }),
        opt('赶时间，先走', () => '店员已经自己扛起来了。什么也没发生。') ] },
    { id: 'ur_tram', kind: 'urgent', title: '站台广播找失主', scene: ['yulong', 'metro'],
      text: '广播第三遍：「有人捡到一只装图纸的纸筒，请失主到站台窗口。」协管正举着它四下看。',
      options: [
        opt('去认领并送回法院（¥28 · 声望 +6）', () => { api.change('money', 28); api.change('fame', 6); api.sfx('coin'); api.log('紧急事件：把图纸纸筒送回法院'); return '窗口核对了橡皮筋印，招标办的人松了一大口气。¥+28，声望 +6'; }),
        opt('帮忙广播找人（声望 +3）', () => { api.change('fame', 3); api.addItem('newsPaper'); return '失主一路小跑过来，顺手把报纸塞给你。声望 +3，报纸 +1'; }) ] },
    { id: 'ur_stove', kind: 'urgent', title: '后厨的火太旺了', scene: ['underground', 'yulong'],
      text: '大排档后厨有人探出头：「第三口锅顾不上，谁帮着看两分钟？别让它沸出来。」',
      options: [
        opt('守着锅（¥22 · 心情 +6 · 体力 -5）', () => { api.change('money', 22); api.change('mood', 6); api.change('stamina', -5); api.sfx('coin'); return '两分钟里撇了三次沫，出锅时师傅尝了一口点头。¥+22，心情 +6'; }),
        opt('帮忙传菜（声望 +3）', () => { api.change('fame', 3); api.change('stamina', -4); return '端到第七桌，客人说今天上得比平常快。声望 +3'; }) ] },
    { id: 'ur_kite', kind: 'urgent', title: '风筝挂在灯塔边', scene: ['beach', 'campus'],
      text: '孩子仰着头快哭了：风筝线缠在灯塔栏杆上，风一阵比一阵大。',
      options: [
        opt('爬上去解开（声望 +4 · 体力 -7）', () => { api.change('fame', 4); api.change('stamina', -7); api.addItem('postcard'); api.log('紧急事件：取下了挂在灯塔的风筝'); return '解开那一刻风正好停了。孩子塞给你一张自己画的明信片。声望 +4，明信片 +1'; }),
        opt('找根长杆来（学识 +3）', () => { api.change('knowledge', 3); api.change('mood', 4); return '杆子够长但角度刁，试到第四回才挑下来。学识 +3，心情 +4'; }) ] },
    { id: 'ur_light', kind: 'urgent', title: '长廊灯笼歪了', scene: ['luohua', 'street'],
      text: '风把红灯长廊一盏灯笼吹歪，绳结正在松。底下正好是过路的人。',
      options: [
        opt('扶正并重新系绳（声望 +5 · 体力 -6）', () => { api.change('fame', 5); api.change('stamina', -6); api.log('紧急事件：系好了长廊歪掉的灯笼'); return '系了个双结，比原来还牢。声望 +5，体力 -6'; }),
        opt('先疏散底下的人（声望 +3 · 心情 +5）', () => { api.change('fame', 3); api.change('mood', 5); return '大家让开一圈，灯笼最后被店家拿长钩取下。声望 +3，心情 +5'; }) ] },
    { id: 'ur_boat', kind: 'urgent', title: '画舫的缆绳松了', scene: ['luohua'],
      text: '栈桥端点有人喊：「缆绳松了！船要往湖心漂！」船家正从候船亭往这边跑。',
      options: [
        opt('拽住缆绳（¥26 · 声望 +6 · 体力 -9）', () => { api.change('money', 26); api.change('fame', 6); api.change('stamina', -9); api.sfx('coin'); api.log('紧急事件：拽住了松脱的画舫缆绳'); return '手心勒了一道红印，船稳稳靠回石阶。船家把今天的船钱塞给你。¥+26，声望 +6'; }),
        opt('跑去叫人（声望 +3）', () => { api.change('fame', 3); api.change('mood', 4); return '码头卸货的三个一起过来，缆绳重新绕了两圈。声望 +3，心情 +4'; }) ] },
    { id: 'ur_mic', kind: 'urgent', title: '麦架快倒了', scene: ['livehouse', 'underground'],
      text: '调音那会儿有人碰了麦架，底座正在往外滑，台上还有人在试音。',
      options: [
        opt('一个箭步扶住（声望 +4 · ¥14）', () => { api.change('fame', 4); api.change('money', 14); api.sfx('coin'); api.log('紧急事件：扶住了快倒的麦架'); return '试音的人连头都没抬，只说了句「谢了」。声望 +4，¥+14'; }),
        opt('先关掉啸叫那档（学识 +3 · 声望 +2）', () => { api.change('knowledge', 3); api.change('fame', 2); return '还是第三档最稳。学识 +3，声望 +2'; }) ] },
    { id: 'ur_score', kind: 'urgent', title: '决赛记分牌卡住了', scene: ['campus', 'park'],
      text: '技术台有人招手：「记分牌翻到一半不动了，比赛还有两分钟开！」',
      options: [
        opt('爬上去手动翻（¥20 · 声望 +4）', () => { api.change('money', 20); api.change('fame', 4); api.sfx('coin'); return '翻完最后一位，哨声正好响。¥+20，声望 +4'; }),
        opt('去借块备用牌（学识 +3）', () => { api.change('knowledge', 3); api.addItem('stationery'); return '总务那间有块旧的，擦干净还能用。学识 +3，文具 +1'; }) ] },

    /* ---- 声望事件：按等级开放，给声望经验与厚一点的回报 ---- */
    { id: 'fm_board', kind: 'fame', title: '街区光荣榜换榜',
      scene: ['street', 'yulong', 'underground', 'park', 'beach', 'campus', 'luohua', 'livehouse', 'metro'],
      text: '光荣榜要换新一期，居委会的人拿着粉笔犹豫：「这回写谁好呢？」',
      options: [
        opt('帮着誊整面榜（声望 +8 · ¥18）', () => { api.change('fame', 8); api.change('money', 18); api.change('knowledge', 3); api.sfx('coin'); api.log('声望事件：誊写了街区光荣榜'); return '写到最后一行，他把你名字也添了上去。声望 +8，¥+18，学识 +3'; }),
        opt('推荐一位街坊（声望 +5）', () => { api.change('fame', 5); api.change('mood', 5); return '推了每天清早扫台阶的那位。声望 +5，心情 +5'; }) ] },
    { id: 'fm_notice', kind: 'fame', title: '替告示栏换张纸',
      scene: ['underground', 'livehouse', 'beach', 'metro', 'campus'],
      text: '告示栏的纸被雨打卷了，压条还在，就是没人来换：「要写清楚今天哪几件事。」',
      options: [
        opt('重新誊一张（声望 +4 · 学识 +3）', () => { api.change('fame', 4); api.change('knowledge', 3); api.addItem('pen'); api.log('声望事件：替告示栏换了新纸'); return '写完用压条压平，边角还描了道蓝线。声望 +4，学识 +3，钢笔 +1'; }),
        opt('只把旧纸压平（声望 +2 · 心情 +3）', () => { api.change('fame', 2); api.change('mood', 3); return '「这样也能看。」声望 +2，心情 +3'; }) ] },
    { id: 'fm_guide', kind: 'fame', title: '给新来的人讲讲路', scene: ['street', 'luohua', 'yulong'],
      text: '有人拿着手绘地图站在路口打转：「S1 和 S2 到底哪趟去落华城？」',
      cond: d => api.fame() >= 3,
      options: [
        opt('把三条线讲清楚（声望 +9 · 学识 +4）', () => { api.change('fame', 9); api.change('knowledge', 4); api.log('声望事件：给新来的人讲清了地铁路线'); return '他边听边在地图上画箭头，最后说了句「记住了」。声望 +9，学识 +4'; }),
        opt('直接带他到站口（声望 +6 · 体力 -6）', () => { api.change('fame', 6); api.change('stamina', -6); api.addItem('metroTicket'); return '一路讲到闸机口，他塞给你一张没用过的单程票。声望 +6，地铁票 +1'; }) ] },
    { id: 'fm_donate', kind: 'fame', title: '旧书摊缺个看摊的', scene: ['campus', 'park'],
      text: '学生会的旧书摊要办一整天，中午这半小时没人接手，摊上还摆着募捐箱。',
      cond: d => api.fame() >= 4,
      options: [
        opt('看半小时摊（声望 +12 · ¥15）', () => { api.change('fame', 12); api.change('money', 15); api.sfx('coin'); api.log('声望事件：替旧书摊看了半小时'); return '卖出去七本，募捐箱也满了小半。声望 +12，¥+15'; }),
        opt('把书按楼层分好（声望 +8 · 学识 +5）', () => { api.change('fame', 8); api.change('knowledge', 5); return '分完发现一年级那摞里混着一本教师用书。声望 +8，学识 +5'; }) ] },
    { id: 'fm_lantern', kind: 'fame', title: '灯市要人点第一盏', scene: ['luohua', 'beach'],
      text: '灯市的人递来一根长竿：「今天第一盏，想请位熟面孔的来点。」',
      cond: d => api.fame() >= 5,
      options: [
        opt('点第一盏（声望 +14 · 心情 +10）', () => { api.change('fame', 14); api.change('mood', 10); api.addItem('postcard'); api.log('声望事件：点了街区灯市第一盏灯'); return '一盏亮起来，整条长廊跟着一盏盏亮过去。声望 +14，心情 +10，明信片 +1'; }),
        opt('把竿子让给边上的人（声望 +9）', () => { api.change('fame', 9); api.change('mood', 6); return '第一盏由个孩子点了，灯市的人还是记了你的名。声望 +9，心情 +6'; }) ] },
    { id: 'fm_recital', kind: 'fame', title: '临时加一场露天演出', scene: ['livehouse', 'underground'],
      text: '阿弦从后台探出头：「今晚多出二十分钟，谁帮我跟街坊说一声？」',
      cond: d => api.fame() >= 6,
      options: [
        opt('挨家传话（声望 +15 · ¥20）', () => { api.change('fame', 15); api.change('money', 20); api.change('stamina', -7); api.sfx('coin'); return '二十分钟后台阶上坐满了人。声望 +15，¥+20，体力 -7'; }),
        opt('帮着调一次音（声望 +10 · 学识 +5）', () => { api.change('fame', 10); api.change('knowledge', 5); return '还是那台破音响的第三档。声望 +10，学识 +5'; }) ] },
    { id: 'fm_harbor', kind: 'fame', title: '云津港要立一块新碑', scene: ['luohua'],
      text: '港务的人摊开一张纸：「新碑写进港第一天的日子，想请位常在港里走动的人落笔。」',
      cond: d => api.fame() >= 7,
      options: [
        opt('写下日子（声望 +18 · 学识 +6）', () => { api.change('fame', 18); api.change('knowledge', 6); api.log('声望事件：为云津港新碑落笔'); return '碑立在牌坊东侧，抬头能看见万舶楼的金瓦。声望 +18，学识 +6'; }),
        opt('先替碑选个位置（声望 +12 · ¥16）', () => { api.change('fame', 12); api.change('money', 16); api.sfx('coin'); return '选在能同时看见帆和灯的地方。声望 +12，¥+16'; }) ] }
  ];
  const BY = {}; EV.forEach(e => { BY[e.id] = e; });

  /* ---------------- 告示牌落点（街区各地） ---------------- */
  const SPOTS = [
    { scene: 'street', anecdote: [20, 34], urgent: [44, 34], fame: [60, 34] },
    { scene: 'yulong', anecdote: [20, 30], urgent: [60, 30], fame: [86, 45] },
    { scene: 'underground', anecdote: [12, 14], urgent: [26, 14], fame: [20, 12] },
    { scene: 'park', anecdote: [30, 30], urgent: [50, 30], fame: [46, 40] },
    { scene: 'beach', anecdote: [40, 20], urgent: [58, 24], fame: [70, 30] },
    { scene: 'campus', anecdote: [20, 20], urgent: [40, 20], fame: [30, 26] },
    { scene: 'luohua', anecdote: [100, 44], urgent: [120, 65], fame: [30, 84] },
    { scene: 'luohua', anecdote: [126, 15], urgent: [104, 55], fame: [114, 20] },
    { scene: 'livehouse', anecdote: [12, 12], urgent: [22, 12], fame: [18, 8] },
    { scene: 'metro', anecdote: [20, 16], urgent: [32, 16], fame: [26, 10] }
  ];
  const SPOT_FIX = {};
  const LABEL = {
    anecdote: '🗞 逸闻板 · 街坊传闻与小事',
    urgent: '🚨 急事告示 · 有时限',
    fame: '⭐ 声望榜 · 熟面孔的差事'
  };

  /* ---------------- 存档字段 ---------------- */
  function ensure(d) {
    d = d || St.d();
    if (!d.incidents || typeof d.incidents !== 'object') d.incidents = { seen: {}, count: 0, byKind: { anecdote: 0, urgent: 0, fame: 0 }, urgentAt: -999, day: 0 };
    const q = d.incidents;
    if (!q.seen || typeof q.seen !== 'object') q.seen = {};
    if (!q.byKind || typeof q.byKind !== 'object') q.byKind = { anecdote: 0, urgent: 0, fame: 0 };
    ['anecdote', 'urgent', 'fame'].forEach(k => { if (typeof q.byKind[k] !== 'number') q.byKind[k] = 0; });
    if (typeof q.count !== 'number') q.count = 0;
    if (typeof q.urgentAt !== 'number') q.urgentAt = -999;
    return q;
  }

  /* 当天某场景某类该出哪条：按「天 + 场景 + 类型」确定，刷新不跳题 */
  function pickFor(scene, kind, d, idx) {
    const q = ensure(d), pool = EV.filter(e => e.kind === kind &&
      e.scene.indexOf(scene) >= 0 && (!e.cond || e.cond(d)));
    if (!pool.length) return null;
    const seed = d.day * 131 + scene.length * 17 + ['anecdote', 'urgent', 'fame'].indexOf(kind) * 29;
    /* 紧急事件：过期一轮后换下一批，让街区里总有急事 */
    const shift = kind === 'urgent' ? Math.floor(q.urgentAt / 180) : 0;
    const e = pool[(seed + shift + d.day + (idx || 0)) % pool.length];
    if (q.seen[e.id + ':' + d.day]) return null;
    return e;
  }

  /* 紧急事件游戏内时限（分钟）；到点就换一批 */
  function deadline(d) {
    const q = ensure(d);
    return q.urgentAt + 180;
  }
  function isExpired(d) {
    return d.minute >= deadline(d);
  }

  /* 活动事件列表（任务列表 / 告示牌都读它） */
  function active(d) {
    d = d || St.d(); ensure(d);
    const out = [];
    const idxBy = {};
    SPOTS.forEach(s => { ['anecdote', 'urgent', 'fame'].forEach(k => {
      if (!s[k]) return;
      const key = s.scene + '|' + k, idx = idxBy[key] || 0; idxBy[key] = idx + 1;
      const e = pickFor(s.scene, k, d, idx);
      if (!e) return;
      const key2 = key + '@' + idx;
      out.push({ id: key2, ev: e, kind: k, scene: s.scene, spot: SPOT_FIX[key2] || s[k],
        until: k === 'urgent' ? deadline(d) : 0,
        expired: k === 'urgent' && isExpired(d) });
    }); });
    return out;
  }

  /* 交互点注入：幂等，落在可走格、避开已有点与墙 */
  function decorate(id, s) {
    const rows = SPOTS.filter(q => q.scene === id);
    if (!rows.length || !s) return;
    const d = St.d(); ensure(d);
    /* 只看非告示点：自己注入过的点不该把自己挤到别处 */
    const occupied = (s.points || []).filter(p => p.type !== 'incident')
      .map(p => [Math.floor(p.x / T), Math.floor(p.y / T)]);
    const free = (x, y) => x > 0 && y > 0 && x < s.w - 1 && y < s.h - 1 &&
      (!s.solid[y] || !s.solid[y][x]) && !occupied.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 2);
    const idxBy = {};
    rows.forEach(row => ['anecdote', 'urgent', 'fame'].forEach(k => {
      if (!row[k]) return;
      const dk = id + '|' + k, di = idxBy[dk] || 0; idxBy[dk] = di + 1;
      let [tx, ty] = row[k];
      if (!free(tx, ty)) {
        let found = null;
        for (let r = 1; r <= 4 && !found; r++)
          for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r && !found; dx++)
            if (free(tx + dx, ty + dy)) found = [tx + dx, ty + dy];
        if (!found) return;
        [tx, ty] = found;
      }
      SPOT_FIX[dk + '@' + di] = [tx, ty];
      const p = { id: 'incident_' + id + '_' + k + '_' + di,
        type: 'incident', kind: k, scene: id, spot: [tx, ty],
        x: (tx + .5) * T, y: (ty + .5) * T, label: LABEL[k] };
      /* 幂等：已注入就只更新坐标，不重复 push */
      const old = s.points.find(q => q.id === p.id);
      if (old) { old.x = p.x; old.y = p.y; old.label = p.label;
        old.spot = p.spot; old.kind = k; old.scene = id; }
      else s.points.push(p);
      occupied.push([tx, ty]);
    }));
  }

  /* 打开事件对话框 */
  function handle(pt) {
    const d = St.d(), sid = pt.scene || (PC.Main && PC.Main.scene && PC.Main.scene.id);
    const a = active(d).find(q => q.scene === sid && q.kind === pt.kind &&
      pt.spot && q.spot[0] === pt.spot[0] && q.spot[1] === pt.spot[1]) ||
      active(d).find(q => q.scene === sid && q.kind === pt.kind);
    if (!a) { try { PC.UI.toast('这块告示今天空着，明天再来'); } catch (e) {} return false; }
    if (a.expired) { rollUrgent(d); try { PC.UI.toast('🚨 这桩急事已经过去了，告示刚换了新的一张'); } catch (e) {} return false; }
    const e = a.ev;
    try { PC.Audio.sfx('event'); } catch (err) {}
    PC.UI.showDialog({
      title: K[e.kind] + '事件 · ' + e.title,
      text: e.text + (e.kind === 'urgent' ? '\n\n⏳ 这桩急事有时限，过期告示会换新。' : ''),
      options: e.options.map(o => ({
        label: o.label,
        onPick: () => {
          let res = '';
          try { res = o.run() || ''; } catch (err) { res = '……好像什么也没发生。'; }
          const q = ensure(d);
          q.seen[e.id + ':' + d.day] = 1;
          q.count++; q.byKind[e.kind]++;
          const ks = Object.keys(q.seen);
          if (ks.length > 160) delete q.seen[ks[0]];
          if (PC.Fame) PC.Fame.check(d);
          if (PC.Play) { PC.Play.mark('events'); PC.Play.mark('event', 'incident:' + e.id); }
          St.logMsg(K[e.kind] + '「' + e.title + '」：' + o.label);
          St.save();
          if (PC.QuestHub) { PC.QuestHub.unlock('incident:' + a.id, true); PC.QuestHub.render(); }
          try { PC.Audio.sfx('ok'); } catch (err) {}
          return res;
        }
      }))
    });
    return true;
  }

  /* 紧急事件过期：换一批并记日志 */
  function rollUrgent(d) {
    const q = ensure(d);
    q.urgentAt = d.minute;
    St.logMsg('🚨 急事告示换了一批新告示');
    St.save();
    if (PC.QuestHub) PC.QuestHub.render();
  }
  function update() {
    const d = St.d(); ensure(d);
    if (d.minute >= deadline(d)) rollUrgent(d);
  }

  /* 任务列表用的条目 */
  function taskEntries() {
    return active().filter(a => !a.expired).map(a => ({
      id: 'incident:' + a.id, cat: 'incident', kind: a.kind,
      icon: K[a.kind].split(' ')[0], title: a.ev.title,
      goal: K[a.kind] + ' · ' + sceneName(a.scene),
      where: sceneName(a.scene), eta: a.kind === 'urgent'
        ? '⏳ 还剩 ' + Math.max(0, Math.round(deadline() - St.d().minute)) + ' 分钟'
        : a.kind === 'fame' ? '声望 Lv.' + api.fame() : '今日可办',
      hint: a.ev.text.slice(0, 46) + '…',
      scene: a.scene, spot: a.spot
    }));
  }
  const SCENE_NAME = { street: '曙光路', yulong: '迂龙路', underground: '地下小吃街', park: '林景园',
    beach: '海滩', campus: '汾阳中学', luohua: '落华城', livehouse: '地下 Livehouse', metro: '地铁站' };
  function sceneName(id) { return SCENE_NAME[id] || id; }
  function stats() {
    const d = St.d(), q = ensure(d);
    return { count: q.count, byKind: Object.assign({}, q.byKind), events: EV.length,
      spots: SPOTS.length, scenes: [...new Set(SPOTS.map(s => s.scene))].length,
      active: active(d).filter(a => !a.expired).length };
  }

  PC.Incidents = {
    list: EV, byId: id => BY[id], spots: SPOTS, K, SCENE_NAME,
    ensure, pickFor, active, decorate, handle, update, rollUrgent, deadline, isExpired,
    taskEntries, stats, sceneName
  };
})();
