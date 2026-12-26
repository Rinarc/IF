/* ================================================================
   npc-events.js —— 落华城街坊对话小事件（v3.18.44 · 3.23）
   · 给落华城 NPC 加「🗞 街坊闲话」多选项对话交互事件
   · 每人每天一次，完成后进「闲话簿」；今日进度进全局任务列表
   · 不改旧的好感 / 送礼 / 问路 / 传单四个选项，只在有事件时追加
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const api = {
    change: (k, v) => St.change(k, v),
    addItem: (id, n) => St.addItem(id, n || 1),
    eff: e => St.applyEff(e || {}),
    log: t => St.logMsg(t),
    sfx: n => { try { PC.Audio.sfx(n); } catch (e) {} },
    chance: p => U.chance(p),
    rand: (a, b) => U.randInt(a, b),
    d: () => St.d(),
    money: () => St.d().money
  };
  const opt = (label, run) => ({ label, run });

  /* 每人一条专属小事件；scene:'luohua' 只作归类，落华城店内也能聊 */
  const EV = [
    { name: '船家', t: '桨架下的纸票',
      text: '船家把竹篙横在膝上，桨架下压着一叠被水汽泡软的纸票：「今天数了三回，总差一张。」',
      options: [
        opt('帮着数一遍（学识 +3）', () => { api.change('knowledge', 3); api.change('mood', 3); return '数到第四回才对上。船家说差的其实是他自己昨天买糖用掉的那张。学识 +3，心情 +3'; }),
        opt('添一张新票（¥2 · 声望 +2）', () => { if (api.money() < 2) return '摸遍口袋，差两块。'; api.change('money', -2); api.change('fame', 2); api.sfx('coin'); api.log('给船家补了一张摆渡纸票'); return '他把新票压在最下面，说这一张留着不卖。声望 +2，¥-2'; }),
        opt('问今天第几趟', () => { api.change('mood', 4); return '「莲花灯点起来那一趟，撑得最慢。」你也跟着慢下来站了一会儿。心情 +4'; }) ] },
    { name: '码头卸货的', t: '竹筐上的粉笔字',
      text: '卸货的把最后一只竹筐墩在石台上，筐沿一行粉笔字被蹭掉半截：「绸 · 三」「茶 · 一」。',
      options: [
        opt('帮忙搭把手（体力 -6 · ¥12）', () => { api.change('stamina', -6); api.change('money', 12); api.change('fame', 1); api.sfx('coin'); return '三只筐挪进棚下，工钱塞在你手里。¥+12，声望 +1，体力 -6'; }),
        opt('把粉笔字补全（学识 +2）', () => { api.change('knowledge', 2); api.addItem('pen'); return '补完发现最下面还有一行「舶 · 二」。学识 +2，顺手收了支钢笔'; }),
        opt('蹲着看会儿船', () => { api.change('mood', 5); return '没说话，看三桅帆转了个角度。心情 +5'; }) ] },
    { name: '万舶楼的商贾', t: '一柜台的货单',
      text: '商贾把货单摊了半柜台：「南洋来的绸、北边来的茶，账都记得清，就是没人替我跑一趟。」',
      options: [
        opt('接下跑腿（¥24 · 声望 +3）', () => { api.change('money', 24); api.change('fame', 3); api.change('stamina', -5); api.sfx('coin'); api.log('替万舶楼的商贾送了一趟货单'); return '从港楼跑到牌坊再回来，鞋底沾了水。¥+24，声望 +3，体力 -5'; }),
        opt('替他对一遍账（学识 +4）', () => { api.change('knowledge', 4); api.change('mood', 2); return '第三行少算了半匹绸，他「嗬」了一声，把算盘往你那边推了推。学识 +4'; }),
        opt('只问问行情', () => { api.change('knowledge', 2); return '「看帆就知道，今天进港的比出港的多。」学识 +2'; }) ] },
    { name: '买盲盒的姑娘', t: '第六枚印',
      text: '姑娘把明信片翻过来给你看：六枚印里空着最后一格，「落英造物」的柜台前她排了两回。',
      options: [
        opt('陪她再排一回（心情 +8）', () => { api.change('mood', 8); api.change('stamina', -3); return '这回印泥刚换过，红得发亮。她把空着的那格按得特别久。心情 +8'; }),
        opt('送她一张明信片', () => { api.addItem('postcard'); api.change('fame', 1); return '「那你也要盖一枚。」她把印台推过来。明信片 +1，声望 +1'; }),
        opt('猜盒里是什么', () => { const ok = api.chance(.5); api.change('mood', ok ? 7 : 3); return ok ? '猜中了，是那只抱着荷灯的小船。心情 +7' : '拆开是枚莲蓬。她说这个也很好。心情 +3'; }) ] },
    { name: '提灯的游客乙', t: '两盏灯芯',
      text: '游客手里两盏灯，一盏亮一盏灭：「买的时候说好一起亮到桥头的。」',
      options: [
        opt('把灭的那盏点起来（心情 +6）', () => { api.change('mood', 6); api.change('stamina', -2); return '借了檐下宫灯的火，两盏一起亮到桥洞。心情 +6'; }),
        opt('换着提一段', () => { api.change('mood', 4); api.change('stamina', -3); return '灯柄还温着。她说这样也算一起提过。心情 +4，体力 -3'; }),
        opt('指路去莲台', () => { api.change('knowledge', 2); return '「顺着石阶往下，乐舞场在最南边。」学识 +2'; }) ] },
    { name: '扛相机的学生', t: '最后一张底片',
      text: '学生举着相机比划了半天：「湖、塔、大舶能拍进一张，可我怕按早了。」',
      options: [
        opt('替他喊一声「现在」', () => { const ok = api.chance(.6); api.change('mood', ok ? 8 : 4); if (ok) api.addItem('postcard'); return ok ? '帆正好转过来，他把你拍进去了，还洗了一张给你。心情 +8，明信片 +1' : '快门早了半秒，他说这张糊得也挺好看。心情 +4'; }),
        opt('等船过去再说', () => { api.change('mood', 5); api.change('stamina', -2); return '两个人都没说话，等三桅帆慢慢挪出取景框。心情 +5'; }),
        opt('聊聊机位', () => { api.change('knowledge', 3); return '「第二格窗那排灯，正好落在湖面上。」学识 +3'; }) ] },
    { name: '登塔的游客', t: '旋梯第几折',
      text: '游客扶着石栏喘气：「塔门到回廊、回廊到塔顶，我数着折上来的，数到一半忘了。」',
      options: [
        opt('陪他数完（学识 +3 · 体力 -4）', () => { api.change('knowledge', 3); api.change('stamina', -4); return '折是没数清，倒把每层檐角的灯笼数清了。学识 +3，体力 -4'; }),
        opt('把水壶递过去', () => { api.addItem('water'); api.change('fame', 1); return '他喝了一口，回赠你一瓶没开封的。矿泉水 +1，声望 +1'; }),
        opt('劝他慢慢上', () => { api.change('mood', 5); return '「那就在回廊坐会儿。」两个人一起看了会儿云。心情 +5'; }) ] },
    { name: '回廊的茶客', t: '一壶没续的水',
      text: '茶客把壶盖斜着搁：「回廊这位置好，就是水凉得比山下快。」',
      options: [
        opt('替他跑一趟续水（¥9 · 声望 +2）', () => { api.change('money', 9); api.change('fame', 2); api.change('stamina', -4); api.sfx('coin'); return '回来时他给你留了半杯温的。¥+9，声望 +2，体力 -4'; }),
        opt('坐下来听风', () => { api.change('mood', 7); api.change('stamina', 3); return '风从湖面过来，穿过整条回廊。心情 +7，体力 +3'; }),
        opt('问问塔顶怎么走', () => { api.change('knowledge', 2); return '「顺着旋梯，别在折角处回头。」学识 +2'; }) ] },
    { name: '看舞蹈的人', t: '空着的那张凳',
      text: '莲台边上摆着一排小凳，最边上一张空着：「每回都留给来得最晚的人。」',
      options: [
        opt('坐下来看一段（心情 +8）', () => { api.change('mood', 8); api.change('stamina', -2); return '飞天乐舞的绸带从头顶掠过去。心情 +8'; }),
        opt('帮着摆凳（¥6 · 声望 +2）', () => { api.change('money', 6); api.change('fame', 2); api.sfx('coin'); return '摆完发现多出一张，又搬回原处。¥+6，声望 +2'; }),
        opt('问开场时辰', () => { api.change('knowledge', 2); return '「灯亮到第三盏就起乐。」学识 +2'; }) ] },
    { name: '卖糕点的伙计', t: '华酥斋的最后一盒',
      text: '伙计把柜台上最后一盒往里推了推：「留给每天都来的那位，可今天他还没来。」',
      options: [
        opt('买下这盒（¥14 · 糕点 +1）', () => { if (api.money() < 14) return '钱不够，伙计说先记着也行。'; api.change('money', -14); api.addItem('cake'); api.change('mood', 5); api.sfx('coin'); return '刚拎起来，那位客人就拐进巷口了，伙计笑了一下。蛋糕 +1，心情 +5'; }),
        opt('陪着等一会儿', () => { api.change('mood', 6); return '等到了。伙计把盒子递出去，没提等这回事。心情 +6'; }),
        opt('打听新口味', () => { api.change('knowledge', 2); return '「桂花的要等下一炉，梨汤的今天没了。」学识 +2'; }) ] },
    { name: '逛新街的姐妹', t: '两条巷子选哪条',
      text: '姐妹俩在横街口分了主意：一个要去文创，一个要去看客栈的临湖窗。',
      options: [
        opt('各陪走一段（体力 -5 · 心情 +7）', () => { api.change('stamina', -5); api.change('mood', 7); return '最后三个人一起站在临湖窗前，谁也没提刚才的分歧。心情 +7，体力 -5'; }),
        opt('指一条都能到的路', () => { api.change('knowledge', 3); api.change('fame', 1); return '「原来绕回来是同一条街。」学识 +3，声望 +1'; }),
        opt('看她们自己商量', () => { api.change('mood', 4); return '商量了没半分钟就一起往东走了。心情 +4'; }) ] },
    { name: '扛相机的老伯', t: '同一个机位',
      text: '老伯把三张照片摊在石栏上：「同一个机位，隔了三年，桥还是那座桥。」',
      options: [
        opt('帮他挑一张（学识 +3 · 心情 +4）', () => { api.change('knowledge', 3); api.change('mood', 4); return '挑了有荷灯的那张，灯影正好压在桥洞上。学识 +3，心情 +4'; }),
        opt('听他讲从前', () => { api.change('knowledge', 4); api.change('mood', 3); return '「那会儿河边还没有栏杆，放灯都蹲着放。」学识 +4，心情 +3'; }),
        opt('替他拍一张合影', () => { api.change('mood', 6); api.addItem('postcard'); return '他站在桥与照片中间，说这回够了。心情 +6，明信片 +1'; }) ] },
    { name: '放河灯的人', t: '桥洞底下的那盏',
      text: '他把灯托在掌心没松手：「放到桥洞底下才松，早了会撞回岸。」',
      options: [
        opt('一起蹲到桥洞边（心情 +7）', () => { api.change('mood', 7); api.change('stamina', -2); return '灯打了个转，稳稳往洞里去。心情 +7'; }),
        opt('替他挡一下风', () => { api.change('fame', 1); api.change('mood', 4); return '风从侧面来，你站过去，火苗没歪。声望 +1，心情 +4'; }),
        opt('问灯上写什么', () => { api.change('knowledge', 2); return '「不写，写了就沉。」学识 +2'; }) ] },
    { name: '客栈小二', t: '靠窗那间',
      text: '小二拿着登记簿叹气：「楼上靠窗那间，客人总订到最晚，今天倒空着。」',
      options: [
        opt('帮他核一遍簿子（学识 +3 · ¥8）', () => { api.change('knowledge', 3); api.change('money', 8); api.sfx('coin'); return '发现两行写重了。他把零钱推过来当谢礼。学识 +3，¥+8'; }),
        opt('上窗边看一眼', () => { api.change('mood', 7); return '远处码头栈桥的灯，正好落在第二格窗上。心情 +7'; }),
        opt('问夜里要不要叫早', () => { api.change('mood', 4); return '「夜里不用叫早，没人早起。」心情 +4'; }) ] },
    { name: '看戏的老人', t: '同一张凳子',
      text: '老人拍了拍身边那张凳：「我每回都坐这儿，班子换过三回，凳子没换。」',
      options: [
        opt('坐下来听一折（心情 +8）', () => { api.change('mood', 8); api.change('stamina', -2); return '开嗓前那一下静场，比唱段还长。心情 +8'; }),
        opt('问班子的事', () => { api.change('knowledge', 4); return '「天黑才开嗓，白天都在后台吊嗓子。」学识 +4'; }),
        opt('替他占着位子', () => { api.change('fame', 1); api.change('mood', 3); return '他去买梨汤，回来时凳子还空着。声望 +1，心情 +3'; }) ] },
    { name: '提荷灯的姑娘', t: '早了看不清',
      text: '姑娘把灯拢在袖子里：「灯要等天黑再放，早了看不清。」',
      options: [
        opt('陪她等到擦黑（心情 +7 · 体力 -3）', () => { api.change('mood', 7); api.change('stamina', -3); return '第一盏亮起来时，水面刚好静下来。心情 +7，体力 -3'; }),
        opt('讲讲桥洞那边', () => { api.change('knowledge', 2); api.change('mood', 3); return '「那我就放到桥洞底下才松手。」学识 +2，心情 +3'; }),
        opt('帮她挑一盏', () => { api.change('mood', 5); return '挑了花瓣最厚的那盏，压得住风。心情 +5'; }) ] },
    { name: '南岸写生的', t: '没干的那一块',
      text: '写生的人把画板转过来：柳岸、石阶、远处的塔都在，只有水面留了一块没上色。',
      options: [
        opt('等它干（心情 +6 · 体力 -2）', () => { api.change('mood', 6); api.change('stamina', -2); return '风把那一块吹干了，颜色正好是傍晚的水。心情 +6'; }),
        opt('建议留白', () => { api.change('knowledge', 3); api.change('mood', 3); return '他真就留白了，说这样看的人自己会补。学识 +3，心情 +3'; }),
        opt('帮他压住画角', () => { api.change('fame', 1); api.change('mood', 3); return '「多谢，这风专挑没干的地方吹。」声望 +1，心情 +3'; }) ] },
    { name: '南岸提灯的', t: '柳岸第三棵',
      text: '提灯的人停下来数柳树：「第三棵底下最亮，可我每回都数到第四棵才想起来。」',
      options: [
        opt('一起数一遍（学识 +2 · 心情 +5）', () => { api.change('knowledge', 2); api.change('mood', 5); return '这回数对了，灯影果然落在第三棵底下。学识 +2，心情 +5'; }),
        opt('把灯举高些', () => { api.change('mood', 6); api.change('stamina', -2); return '整排柳枝都亮了一截。心情 +6'; }),
        opt('顺着柳岸走', () => { api.change('mood', 5); api.change('stamina', -3); return '走到石阶尽头，灯还没灭。心情 +5'; }) ] },
    { name: '扛相机的学生', t2: true, t: '云津港的帆',
      text: '学生又跑回岸边：「刚才那艘三桅的，帆上是不是有云纹？」',
      options: [
        opt('一起凑近看（学识 +3）', () => { api.change('knowledge', 3); api.addItem('postcard'); return '泥金云纹边上还压着一圈联珠。学识 +3，明信片 +1'; }),
        opt('等帆再转过来', () => { api.change('mood', 6); return '风慢，等得也慢，但真转过来了。心情 +6'; }) ] },
    { name: '提灯的游客', t: '长廊走到第几盏',
      text: '游客仰头数红灯长廊的灯笼：「走到第几盏算走完？我上次数到一半被人流带走了。」',
      options: [
        opt('一起数到底（心情 +7 · 体力 -4）', () => { api.change('mood', 7); api.change('stamina', -4); return '数到最后一盏，两个人同时停了脚。心情 +7，体力 -4'; }),
        opt('拍一张留着数', () => { api.addItem('postcard'); api.change('mood', 4); return '照片角落里刚好漏进半盏灯。明信片 +1，心情 +4'; }) ] }
  ];

  /* 通用小事件：其它 NPC 也能有对话交互，不至于干巴巴一句台词 */
  const GENERIC = {
    t: '街坊闲话',
    text: '对方往街两头看了一眼，压低声音：「今天这条街上有桩小事，你要不要听听？」',
    options: [
      opt('搬个凳子听（心情 +6 · 学识 +2）', () => { api.change('mood', 6); api.change('knowledge', 2); return '讲完也没什么大事，就是有人把荷灯放早了半个时辰。心情 +6，学识 +2'; }),
      opt('顺手帮个小忙（¥8 · 声望 +1）', () => { api.change('money', 8); api.change('fame', 1); api.change('stamina', -3); api.sfx('coin'); return '搬了两只竹筐，回来时闲话已经讲完了。¥+8，声望 +1'; }),
      opt('改天再聊', () => { api.change('mood', 2); return '「那明天这时候，我还在这儿。」心情 +2'; })
    ]
  };

  const BY = {};
  EV.forEach((e, i) => { (BY[e.name] = BY[e.name] || []).push(Object.assign({ id: 'ne' + i }, e)); });

  function ensure(d) {
    d = d || St.d();
    if (!d.npcEvents || typeof d.npcEvents !== 'object') d.npcEvents = { seen: {}, count: 0, day: 0, today: 0 };
    const q = d.npcEvents;
    if (!q.seen || typeof q.seen !== 'object') q.seen = {};
    if (q.day !== d.day) { q.day = d.day; q.today = 0; }
    return q;
  }

  /* 返回该 NPC 今天可聊的事件；没有专属就用通用事件 */
  function forNPC(name, sceneId) {
    const d = St.d(), q = ensure(d);
    const list = BY[name];
    let pick = null;
    if (list && list.length) {
      const avail = list.filter(e => !q.seen[e.id + ':' + d.day]);
      if (avail.length) pick = avail[(d.day + name.length) % avail.length];
    }
    if (!pick && !q.seen['g:' + name + ':' + d.day]) pick = Object.assign({ id: 'g:' + name, generic: true }, GENERIC);
    return pick;
  }

  /* 打开事件对话（二级对话框，选完给结果，不占用页面） */
  function handle(name, sceneId) {
    const e = forNPC(name, sceneId);
    if (!e) { try { PC.UI.toast('……今天已经聊过了，明天再来'); } catch (err) {} return false; }
    PC.Audio.sfx('event');
    PC.UI.showDialog({
      title: '🗞 街坊闲话 · ' + e.t,
      text: name + '：' + e.text,
      options: e.options.map(o => ({
        label: o.label,
        onPick: () => {
          let res = '';
          try { res = o.run() || ''; } catch (err) { res = '……好像什么也没发生。'; }
          const d = St.d(), q = ensure(d);
          q.seen[e.id + ':' + d.day] = 1;
          q.count++; q.today++;
          const ks = Object.keys(q.seen);
          if (ks.length > 160) delete q.seen[ks[0]];
          St.logMsg('街坊闲话「' + e.t + '」· ' + name + '：' + o.label);
          if (PC.Fame) PC.Fame.check(d);
          if (PC.Play) { PC.Play.mark('events'); PC.Play.mark('event', 'npc:' + e.id); }
          St.save();
          if (PC.QuestHub) { PC.QuestHub.unlock('chat', true); PC.QuestHub.render(); }
          try { PC.Audio.sfx('ok'); } catch (err) {}
          return res;
        }
      }))
    });
    return true;
  }

  function stats() {
    const d = St.d(), q = ensure(d);
    return { today: q.today, count: q.count, goal: 3, names: Object.keys(BY).length, events: EV.length };
  }

  PC.NPCEvents = { list: EV, byName: BY, generic: GENERIC, ensure, forNPC, handle, stats };
})();
