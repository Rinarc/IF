/* kof.js —— 🥊 拳皇吴铭玄 / KOF 'WMX · ONLINE  v5
   ------------------------------------------------------------------
   本轮按「当成网游做」重写：不再是街机机台，而是对战客户端。
   · 大厅：玩家卡 / 段位 / 赛季胜点 / 等级经验 / 每日任务
   · 页签：排位匹配（队列） / 约战房间 / 赛季天梯 / 角色养成
   · 战斗：后退 = 纯后退，格挡改独立键 E；破防条、防御反击、
     受身、空中追击、对手专属奥义、浮动伤害、连击评级
   · 结算：评级 SSS~D、胜点增减、任务进度、战点与经验
   · 操作层：手游式技能盘（CD 环 / MAX 充能环）、半透明摇杆、
     JUMP / DASH / GUARD 独立键
   ------------------------------------------------------------------ */
(function () {
  const PC = window.PC = window.PC || {};
  const $ = id => document.getElementById(id);
  const VW = 640, VH = 360, GY = 306;
  const KEY = 'pixel-city-kof-v1';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const FX = () => PC.KOFFX, SP = () => PC.KOFSprite;

  let wrap, cv, g, portrait, active = false, raf = 0, last = 0;
  let ui = { screen: 'menu', tab: 'match' }, G = null;
  let keys = {}, buf = [], hist = [], padsBound = false, queueT = null;
  const onDown = e => onKey(e, true), onUp = e => onKey(e, false);

  /* v3.18.4 · 拳皇专属 BGM 档位（js/music-slots.js 里 kof.menu / kof.battle）。
     不填就完全静默、不碰原有配乐；玩家自己在手机音乐 App 点了歌也不覆盖。 */
  let kofMusicOwned = false;
  function kofBgm(key) {
    const M = PC.Music;
    if (!M || !M.request || !M.enabled || !M.srcFor || !M.srcFor(key)) return;
    if (M.isManual && M.isManual() && !(M.manualKey && String(M.manualKey()).indexOf('kof.') === 0)) return;
    try { M.request(key); kofMusicOwned = true; } catch (e) { }
  }
  function kofBgmRelease() {
    const M = PC.Music;
    if (kofMusicOwned && M && M.release && M.manualKey && String(M.manualKey()).indexOf('kof.') === 0) {
      try { M.release(); } catch (e) { }
    }
    kofMusicOwned = false;
  }
  /* v3.18.7 · 开启对局：只列对手，点一行就开打（极简，不像网页） */
  function renderRivalPick() {
    const list = $('kfRpList'), box = $('kfRivalPick');
    if (!list || !box) return;
    const d = load();
    list.innerHTML = RIVALS.map((r, i) =>
      '<button class="kf-rp-row" data-rp="' + i + '">' +
      '<span class="no">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="nm">' + (d.beaten[r.id] ? '✓ ' : '') + r.name + '</span>' +
      '<span class="df" style="color:' + DIFFS[r.diff].col + '">' + DIFFS[r.diff].name + '</span></button>').join('');
    list.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => {
      closeRivalPick(); sfx('coin');
      startFight(RIVALS[+b.dataset.rp], 'challenge');
    });
  }
  function openRivalPick() {
    const box = $('kfRivalPick'); if (!box) return;
    renderRivalPick(); box.classList.remove('hidden'); sfx('click');
    if (PC.KOFLobby && PC.KOFLobby.burst) { try { PC.KOFLobby.burst(W2() * .5, H2() * .5, '#ff5a45', 30); } catch (e) {} }
  }
  function closeRivalPick() { const box = $('kfRivalPick'); if (box) box.classList.add('hidden'); }
  function W2() { const a = $('kfAmbient'); return a ? a.getBoundingClientRect().width : 640; }
  function H2() { const a = $('kfAmbient'); return a ? a.getBoundingClientRect().height : 360; }
  function rivalPickOpen() { const b = $('kfRivalPick'); return !!b && !b.classList.contains('hidden'); }

  /* 街机式选单：方向键换模式、Enter / A 确认、Esc 退出（只在菜单屏生效） */
  const onMenuKey = e => {
    if (!active || ui.screen !== 'menu') return;
    if (rivalPickOpen()) {
      if (e.key === 'Escape') { e.preventDefault(); closeRivalPick(); }
      return;
    }
    const i = Math.max(0, MODES.findIndex(m => m.id === ui.tab));
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 's') {
      e.preventDefault();
      const step = (e.key === 'ArrowDown' || e.key === 's') ? 1 : MODES.length - 1;
      ui.tab = MODES[(i + step) % MODES.length].id; sfx('click');
      if (PC.KOFLobby && PC.KOFLobby.setTab) PC.KOFLobby.setTab(ui.tab);
      renderMenu(); return;
    }
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'a') {
      const cta = document.querySelector('#kfPanel [data-cta]');
      if (cta) { e.preventDefault(); sfx('coin'); cta.click(); }
    }
  };

  /* ================= 存档 ================= */
  const DEF = {
    coins: 120, wins: 0, losses: 0, streak: 0, bestStreak: 0, maxCombo: 0,
    lp: 0, level: 1, exp: 0,
    stats: { atk: 0, def: 0, spd: 0, hp: 0 },
    equip: { jacket: 0, bag: 0, collar: 0, badge: 0, shoes: 0 },
    skills: { wave: 1, dragon: 0, tornado: 0, super: 1 },
    beaten: {}, story: {},
    quests: { date: '', prog: [0, 0, 0], claimed: [false, false, false] }
  };
  function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function load() {
    let d; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    d = Object.assign({}, DEF, d || {});
    d.stats = Object.assign({}, DEF.stats, d.stats || {});
    d.equip = Object.assign({}, DEF.equip, d.equip || {});
    d.skills = Object.assign({}, DEF.skills, d.skills || {});
    d.beaten = d.beaten || {};
    d.story = d.story || {};
    let q = d.quests || {};
    if (q.date !== today()) q = { date: today(), prog: [0, 0, 0], claimed: [false, false, false] };
    d.quests = { date: q.date, prog: (q.prog || [0, 0, 0]).slice(0, 3), claimed: (q.claimed || [false, false, false]).slice(0, 3) };
    return d;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d || load())); } catch (e) {} }

  /* ================= 段位 / 任务 ================= */
  const TIERS = [
    { name: '倔强青铜', short: '青铜', lp: 0,    col: '#c08a5a' },
    { name: '秩序白银', short: '白银', lp: 300,  col: '#cfd8e8' },
    { name: '荣耀黄金', short: '黄金', lp: 700,  col: '#ffd25a' },
    { name: '尊贵铂金', short: '铂金', lp: 1200, col: '#7fe0c8' },
    { name: '永恒钻石', short: '钻石', lp: 1800, col: '#8fd0ff' },
    { name: '汾阳王者', short: '王者', lp: 2600, col: '#ff9a8a' }
  ];
  function tierOf(lp) { let i = 0; for (let k = 0; k < TIERS.length; k++) if (lp >= TIERS[k].lp) i = k; return i; }
  function tierTag(i) { const t = TIERS[i]; return '<span class="kf-tier" style="color:' + t.col + '">◆ ' + t.name + '</span>'; }
  const QUESTS = [
    { icon: '排', name: '完成 2 场排位匹配', goal: 2, reward: 60, tip: '排位赛结算即计入' },
    { icon: '连', name: '打出一次 5 连击', goal: 5, reward: 50, tip: '取消链最容易达成' },
    { icon: '约', name: '赢下 1 场约战', goal: 1, reward: 80, tip: '约战房间首胜也算' }
  ];
  function questAdd(d, idx, val, absolute) {
    const q = d.quests;
    q.prog[idx] = absolute ? Math.max(q.prog[idx], val) : Math.min(QUESTS[idx].goal, q.prog[idx] + val);
  }
  function questClaim(i) {
    const d = load();
    if (d.quests.claimed[i] || d.quests.prog[i] < QUESTS[i].goal) return;
    d.quests.claimed[i] = true; d.coins += QUESTS[i].reward; save(d);
    sfx('coin'); toast('任务奖励 +' + QUESTS[i].reward + ' 竞技币'); renderMenu();
  }
  function addExp(d, n) { d.exp += n; d.level = 1 + Math.floor(d.exp / 300); }

  /* ================= 养成 ================= */
  const STATS = [
    { id: 'atk', icon: '拳', name: '武力', d: '每级 +9% 伤害' },
    { id: 'def', icon: '盾', name: '抗击', d: '每级 -3.5% 受伤' },
    { id: 'spd', icon: '速', name: '身法', d: '每级 +9 移动速度' },
    { id: 'hp', icon: '血', name: '体魄', d: '每级 +20 生命上限' }
  ];
  const EQUIPS = [
    { id: 'jacket', icon: '衣', name: '灰色棒球外套', d: '每层 +5% 伤害', max: 3 },
    { id: 'bag', icon: '包', name: '深蓝双肩包', d: '每层 +8% 攒气', max: 3 },
    { id: 'collar', icon: '领', name: '红黑条纹领', d: '每层 -3% 受伤', max: 3 },
    { id: 'badge', icon: '徽', name: '蓝金校徽', d: '每层 +9 生命', max: 3 },
    { id: 'shoes', icon: '鞋', name: '黑白球鞋', d: '每层 +10 速度', max: 3 }
  ];
  const SKILLS = [
    { id: 'wave', icon: '波', name: '螺旋气功波', cmd: '↓→ + A', cd: '12 气', d: '旋转查克拉球，远程牵制', max: 5, unlock: 0 },
    { id: 'dragon', icon: '炎', name: '火焰升龙拳', cmd: '→↓→ + B', cd: '对空', d: '火焰上勾，浮空起手', max: 5, unlock: 150 },
    { id: 'tornado', icon: '旋', name: '旋风腿', cmd: '↓← + C', cd: '三段', d: '风刃多段，破站立防御', max: 5, unlock: 190 },
    { id: 'super', icon: '极', name: '汾阳乱舞 · MAX', cmd: 'MAX 键', cd: '100 气', d: '奥义演出 + 全屏分身连击', max: 5, unlock: 0 }
  ];
  const costStat = lv => 70 + lv * 55, costEquip = lv => 90 + lv * 70, costSkill = lv => 110 + lv * 90;
  function power(d) {
    let p = 100;
    STATS.forEach(s => p += d.stats[s.id] * 11);
    EQUIPS.forEach(e => p += d.equip[e.id] * 13);
    SKILLS.forEach(s => p += d.skills[s.id] * 9);
    return Math.round(p);
  }
  function build(d) {
    return {
      maxhp: 240 + d.stats.hp * 20 + d.equip.badge * 9,
      dmg: 1 + d.stats.atk * .09 + d.equip.jacket * .05,
      red: Math.min(.45, d.stats.def * .035 + d.equip.collar * .03),
      speed: 132 + d.stats.spd * 9 + d.equip.shoes * 10,
      meter: 1 + d.equip.bag * .08
    };
  }

  /* ================= 剧情挑战 · 天梯霸主篇 ================= */
  const STORY = [
    { id: 's1', no: '01', title: '投币之前', rival: 0, cond: 'win', condText: '击败对手即可',
      reward: 80, tag: '第一战 / 无限起程',
      before: '无限起程新到了一台机器。小陆把抹布往肩上一搭：「先过我这关。」',
      after: '「行吧，你确实能打。」小陆把一枚币推过来，「最里面那台，别怪我没提醒。」' },
    { id: 's2', no: '02', title: '往左的那个人', rival: 1, cond: 'combo3', condText: '打出 3 连击并获胜',
      reward: 100, tag: '第二战 / 汾阳校队',
      before: '汾阳 4 号站在机器前：「老师让我往左，我连过人都往左。」',
      after: '「你这连招……不按套路。」他挠了挠头，「往里走吧，吹哨的那个更难缠。」' },
    { id: 's3', no: '03', title: '道口的哨声', rival: 2, cond: 'speed', condText: '剩余 30 秒以上获胜',
      reward: 120, tag: '第三战 / 迂龙路',
      before: '协管把哨子含在嘴里：「别越线啊，越线我可要吹了。」',
      after: '哨子没吹响。他放下哨子：「速战速决，行。吧台那位在等你。」' },
    { id: 's4', no: '04', title: '吧台后的稳', rival: 3, cond: 'hp', condText: '体力保持 50% 以上获胜',
      reward: 150, tag: '第四战 / M-Coffee',
      before: '拉花师擦干净杯子：「奶泡和拳头，都要稳。」',
      after: '「稳得住。」她把杯子推过来，「最里面那台……从九七年就没关过。」' },
    { id: 's5', no: '05', title: '九七年的服务器', rival: 5, cond: 'super', condText: '使出 MAX 奥义并获胜',
      reward: 300, tag: '最终战 / 榜首',
      before: '屏幕自己亮了。一行字浮出来：「这台服务器从九七年就没关过。」',
      after: '屏幕暗下去，又亮起一行小字：「KOF \'WMX —— 记录已写入。」称号：九七终结者。' }
  ];
  function storyCondText(ch) { return ch ? ch.condText : ''; }
  function storyUnlocked(d, i) { return i === 0 || !!d.story[STORY[i - 1].id]; }
  function storyCheck(G) {
    const c = G.story && G.story.cond;
    if (!c) return true;
    switch (c) {
      case 'win': return true;
      case 'combo3': return G.comboThis >= 3;
      case 'speed': return G.time >= 30;
      case 'hp': return G.p.hp / G.p.maxhp >= .5;
      case 'super': return !!G.usedSuper;
      default: return true;
    }
  }

  /* ================= 对手 / 难度 / 场地 ================= */
  const RIVALS = [
    { id: 'r1', name: '齐阵店员 · 小陆', tag: '曙光路 / 收银台后', color: '#4a8f7a', hair: '#2a2a3e', skin: '#e8c39a', diff: 0, bounty: 55,
      line: '我擦柜台擦了三年，手快得很。', special: { name: '收银台横扫', color: '#7fe0a8', kind: 'tornado' } },
    { id: 'r2', name: '汾阳 4 号', tag: '校队 / 往左切的那个', color: '#e9e0cc', hair: '#191922', skin: '#e8c39a', diff: 1, bounty: 80,
      line: '老师让我往左，我连过人都往左。', special: { name: '往左一次 · 变向突破', color: '#dfe8ff', kind: 'rush' } },
    { id: 'r3', name: '迂龙路协管', tag: '道口 / 吹哨的', color: '#f0b73a', hair: '#3a2a20', skin: '#d9a07a', diff: 1, bounty: 95,
      line: '别越线啊，越线我可要吹了。', special: { name: '越线哨音 · 封锁', color: '#ffd25a', kind: 'wave' } },
    { id: 'r4', name: '麦妃咖啡 · 拉花师', tag: 'M-Coffee / 吧台', color: '#8a5b3b', hair: '#4a3020', skin: '#f2c39a', diff: 2, bounty: 130,
      line: '奶泡和拳头，都要稳。', special: { name: '奶泡拉花 · 回旋', color: '#e8c9a0', kind: 'tornado' } },
    { id: 'r5', name: '秦磷', tag: '汾阳中学 / 体育组', color: '#c9a227', hair: '#191922', skin: '#8d5a3c', diff: 3, bounty: 190,
      line: '场上归学生，街机上可没这条规矩。', special: { name: '全场紧逼 · 哨响', color: '#ffcf6a', kind: 'rush' } },
    { id: 'r6', name: '??? · 天梯霸主', tag: '赛季 S1 / 榜首', color: '#7a2a4a', hair: '#101018', skin: '#c98b6a', diff: 4, bounty: 300,
      line: '这台服务器从九七年就没关过。', special: { name: '九七 · 无限连', color: '#ff7ad0', kind: 'dragon' } },
    /* v3.18.7 新增六位：街区各处的人，难度从强手铺到名人堂 */
    { id: 'r7', name: '电玩店 · 老板娘', tag: '像素电玩 / 柜台', color: '#c8343a', hair: '#2a1420', skin: '#f0c8a4', diff: 1, bounty: 105,
      line: '投币之前，先看看自己剩几枚。', special: { name: '零钱雨 · 连击', color: '#ffb36a', kind: 'rush' } },
    { id: 'r8', name: '夜班司机 · 老周', tag: '曙光路 / 末班车', color: '#2a4a6a', hair: '#202028', skin: '#d8a880', diff: 2, bounty: 140,
      line: '末班车不等人，出拳也一样。', special: { name: '末班车 · 冲撞', color: '#8fd8ff', kind: 'rush' } },
    { id: 'r9', name: '天台 · 风纪委员', tag: '汾阳中学 / 六楼', color: '#d8d2c0', hair: '#3a2430', skin: '#e8bc98', diff: 2, bounty: 155,
      line: '天台风大，站不稳的先下去。', special: { name: '风纪 · 回旋踢', color: '#dfe8ff', kind: 'tornado' } },
    { id: 'r10', name: '赤羽 · 假面客', tag: '地下擂台 / 红面具', color: '#8f1420', hair: '#101018', skin: '#c98b6a', diff: 3, bounty: 215,
      line: '戴上面具，就不用报名字了。', special: { name: '赤羽 · 烈焰', color: '#ff5a45', kind: 'dragon' } },
    { id: 'r11', name: '汾阳 · 老队长', tag: '校队 / 退役 4 号', color: '#c9a227', hair: '#191922', skin: '#c98b6a', diff: 3, bounty: 240,
      line: '4 号不是谁都能穿的。', special: { name: '队长 · 全场紧逼', color: '#ffcf6a', kind: 'wave' } },
    { id: 'r12', name: '九七 · 守机人', tag: '无限起程 / 最里面那台', color: '#3a0a14', hair: '#08080c', skin: '#b87a5e', diff: 4, bounty: 360,
      line: '这台机器，从九七年就没关过。', special: { name: '守机 · 无限连', color: '#ff3b30', kind: 'dragon' } }
  ];
  const DIFFS = [
    { name: '入门', en: 'ROOKIE', col: '#7fe0a8',
      react: 1.15, aggr: .16, block: .02, combo: .00, punish: .00, zoning: .00,
      antiAir: .00, tech: .00, whiff: .00, meter: .55, speed: 92, hp: .78, mul: .68,
      guardReg: .65, close: 1.0, open: .9,
      desc: '只会单点轻拳，反应很慢，几乎不格挡，从不攒气放招',
      perks: ['不会连段', '不会格挡', '不会用气', '血量 -22%'] },
    { name: '普通', en: 'NORMAL', col: '#c3bfff',
      react: .72, aggr: .38, block: .14, combo: .10, punish: .08, zoning: .08,
      antiAir: .10, tech: .08, whiff: .05, meter: .85, speed: 112, hp: .95, mul: .90,
      guardReg: .9, close: 1.0, open: .65,
      desc: '会偶尔格挡、偶尔接两下，远距离偶尔丢一发气功波',
      perks: ['偶尔格挡', '二段连', '偶尔气弹', '标准血量'] },
    { name: '强手', en: 'SKILLED', col: '#ffd25a',
      react: .46, aggr: .60, block: .30, combo: .34, punish: .32, zoning: .30,
      antiAir: .38, tech: .30, whiff: .22, meter: 1.15, speed: 132, hp: 1.08, mul: 1.06,
      guardReg: 1.15, close: 1.0, open: .42,
      desc: '会确反你的收招、跳起来就吃升龙、挡久了会被下段破防',
      perks: ['收招确反', '升龙对空', '下段破防', '三段连'] },
    { name: '高手', en: 'EXPERT', col: '#ff9a6a',
      react: .30, aggr: .78, block: .44, combo: .60, punish: .58, zoning: .52,
      antiAir: .65, tech: .55, whiff: .42, meter: 1.45, speed: 152, hp: 1.20, mul: 1.20,
      guardReg: 1.4, close: 1.0, open: .24,
      desc: '贴身压制不给你出手机会，攒气极快，满气立刻开奥义',
      perks: ['贴身压制', '高频确反', '快速攒气', '四段连 + 奥义'] },
    { name: '名人堂', en: 'LEGEND', col: '#ff6a7a',
      react: .19, aggr: .92, block: .58, combo: .82, punish: .82, zoning: .70,
      antiAir: .85, tech: .78, whiff: .68, meter: 1.8, speed: 172, hp: 1.34, mul: 1.36,
      guardReg: 1.8, close: 1.0, open: .12,
      desc: '读你的起手、躲你的重招、破你的防、落地就受身反打——几乎没有空档',
      perks: ['读起手闪避', '受身反打', '满气必开奥义', '五段连 + 破防'] }
  ];
  const RANK_NPC = [
    ['九七 · 冠军', 2860, 5], ['草薙 · 京', 2440, 5], ['天梯霸主', 2180, 4], ['八神 · 庵', 1960, 4],
    ['秦磷', 1720, 4], ['汾阳 4 号', 1480, 3], ['拉花师', 1210, 3], ['迂龙路协管', 980, 2],
    ['齐阵店员 · 小陆', 720, 2], ['不知火 · 舞', 540, 1]
  ];
  const STAGES = [
    { id: 'arcade', name: '无限起程 · 电竞馆', sky: '#171331', floor: '#2b2b52' },
    { id: 'roof', name: '汾阳中学 · 六楼天台', sky: '#3a5a86', floor: '#7a8a6a' },
    { id: 'night', name: '曙光路 · 夜', sky: '#101a3a', floor: '#2a2a48' },
    { id: 'tram', name: '迂龙路 · 电车站', sky: '#4a4a70', floor: '#6a6058' }
  ];

  /* ================= 招式 ================= */
  const MOVES = {
    lp: { name: '轻拳', pose: 'lp', startup: .055, active: .09, recover: .11, range: 72, dmg: 7, hit: .16, knock: 55,
      type: 'high', cancel: ['hp', 'lk', 'hk', 'wave', 'dragon', 'tornado', 'counter', 'super'], sfx: 'punch', btn: 'kfA' },
    hp: { name: '重拳', pose: 'hp', startup: .13, active: .11, recover: .23, range: 82, dmg: 14, hit: .32, knock: 105,
      type: 'high', cancel: ['lk', 'hk', 'wave', 'dragon', 'super'], sfx: 'heavy', btn: 'kB' },
    lk: { name: '轻脚', pose: 'lk', startup: .08, active: .09, recover: .15, range: 76, dmg: 8, hit: .20, knock: 60,
      type: 'low', cancel: ['hk', 'tornado', 'super'], sfx: 'kick', btn: 'kfC' },
    hk: { name: '重脚', pose: 'hk', startup: .16, active: .12, recover: .27, range: 92, dmg: 16, hit: .38, knock: 130,
      type: 'low', cancel: ['wave', 'super'], launch: 70, sfx: 'heavy', btn: 'kfD' },
    wave: { name: '螺旋气功波', pose: 'wave', startup: .20, active: .14, recover: .28, range: 0, dmg: 17, hit: .38, knock: 140,
      type: 'mid', cancel: ['super'], projectile: true, sfx: 'wave', btn: 'kfSP' },
    dragon: { name: '火焰升龙拳', pose: 'dragon', startup: .07, active: .24, recover: .33, range: 78, dmg: 21, hit: .46, knock: 120,
      type: 'mid', cancel: ['super'], launch: 130, rise: true, sfx: 'dragon', btn: 'kfSP' },
    tornado: { name: '旋风腿', pose: 'tornado', startup: .13, active: .30, recover: .26, range: 96, dmg: 22, hit: .50, knock: 105,
      type: 'low', cancel: ['super'], multi: 3, sfx: 'tornado', btn: 'kfSP' },
    counter: { name: '防御反击', pose: 'hp', startup: .05, active: .13, recover: .26, range: 100, dmg: 19, hit: .42, knock: 175,
      type: 'mid', cancel: ['wave', 'dragon', 'super'], launch: 80, invul: true, sfx: 'dragon', btn: 'kfGCR' },
    special: { name: '专属奥义', pose: 'super', startup: .18, active: .42, recover: .36, range: 240, dmg: 30, hit: .55, knock: 180,
      type: 'mid', multi: 3, sfx: 'super', btn: 'kfSP' },
    super: { name: '汾阳乱舞', pose: 'super', startup: .26, active: .78, recover: .40, range: 400, dmg: 54, hit: .9, knock: 190,
      type: 'mid', cancel: [], cinematic: true, sfx: 'super', btn: 'kfMAX' }
  };

  /* ================= 音效 ================= */
  function beep(f, d, type, v) { try { PC.Audio.beep(f, d, type || 'square', v || .028); } catch (e) {} }
  function sfx(n) {
    switch (n) {
      case 'punch': beep(180, .05, 'square', .03); beep(90, .04, 'triangle', .02); break;
      case 'kick': beep(150, .06, 'triangle', .03); break;
      case 'heavy': beep(120, .10, 'sawtooth', .04); beep(70, .09, 'square', .03); break;
      case 'wave': beep(330, .10, 'sine', .04); setTimeout(() => beep(520, .16, 'sine', .04), 90); break;
      case 'dragon': beep(220, .08); setTimeout(() => beep(440, .10), 70); setTimeout(() => beep(880, .18), 150); break;
      case 'tornado': beep(260, .07); setTimeout(() => beep(340, .07), 80); setTimeout(() => beep(420, .10), 160); break;
      case 'super': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .12, 'square', .045), i * 80)); break;
      case 'ko': [880, 660, 440, 220].forEach((f, i) => setTimeout(() => beep(f, .18, 'sawtooth', .045), i * 130)); break;
      case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, .13, 'square', .04), i * 110)); break;
      case 'block': beep(520, .04, 'triangle', .02); break;
      case 'break': beep(140, .18, 'sawtooth', .05); setTimeout(() => beep(90, .22, 'sawtooth', .04), 90); break;
      case 'dash': beep(240, .05, 'triangle', .02); break;
      case 'click': beep(660, .04, 'square', .025); break;
      case 'coin': beep(1320, .05); setTimeout(() => beep(1760, .09), 50); break;
    }
  }
  function toast(t) {
    const el = $('kfToast'); if (!el) return;
    el.textContent = t; el.style.opacity = '1'; clearTimeout(el._t);
    el._t = setTimeout(() => el.style.opacity = '0', 1600);
  }

  /* ================= 大厅：街机 MODE SELECT ================= */
  const MODES = [
    { id: 'match',     no: '01', name: '排位匹配', en: 'RANKED MATCH' },
    { id: 'challenge', no: '02', name: '约战房间', en: 'FREE BATTLE' },
    { id: 'story',     no: '03', name: '剧情挑战', en: 'STORY MODE' },
    { id: 'rank',      no: '04', name: '赛季天梯', en: 'LEADERBOARD' },
    { id: 'grow',      no: '05', name: '角色养成', en: 'CHARACTER' }
  ];
  function renderMenu() {
    const d = load(), ti = tierOf(d.lp), t = TIERS[ti], nxt = TIERS[Math.min(5, ti + 1)];
    const p = power(d), rate = (d.wins + d.losses) ? Math.round(d.wins / (d.wins + d.losses) * 100) : 0;
    const lo = t.lp, hi = nxt.lp > lo ? nxt.lp : lo + 1, prog = clamp((d.lp - lo) / (hi - lo) * 100, 0, 100);
    const M = MODES.find(m => m.id === ui.tab) || MODES[0];

    /* ① v3.18.5：五个立体菜单按钮排（旧类名 .kf-mode 保留兼容） */
    $('kfModes').innerHTML = MODES.map(m =>
      '<button class="kf-mode kf-mbtn' + (ui.tab === m.id ? ' on' : '') + '" data-tab="' + m.id + '">' +
      '<span class="no">' + m.no + '</span><span class="nm">' + m.name + '</span>' +
      '<small>' + m.en + '</small><span class="ar">▶</span></button>').join('');
    $('kfModes').querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      ui.tab = b.dataset.tab; sfx('click');
      if (PC.KOFLobby && PC.KOFLobby.setTab) {
        const r = b.getBoundingClientRect(), a = $('kfAmbient'), w = a && a.getBoundingClientRect();
        PC.KOFLobby.setTab(ui.tab, w ? r.left + r.width / 2 - w.left : undefined,
          w ? r.top + r.height / 2 - w.top : undefined);
      }
      renderMenu();
    });

    /* ② 右侧情报头 */
    $('kfModeNo').textContent = M.no;
    $('kfModeTitle').textContent = M.name;
    $('kfModeEn').textContent = M.en;

    /* ③ 底部机台状态条：所有数值压成一行 */
    $('kfLv').textContent = 'Lv.' + d.level;
    $('kfHudStats').innerHTML = [
      ['RANK', '<em>' + t.name + '</em>'], ['LP', d.lp], ['POWER', p],
      ['W/L', d.wins + 'W ' + d.losses + 'L'], ['WIN', rate + '%'],
      ['COIN', d.coins], ['STREAK', d.streak]
    ].map(x => '<span class="hs"><i>' + x[0] + '</i><b>' + x[1] + '</b></span>').join('');

    const box = $('kfPanel');

    if (ui.tab === 'match') {
      const diff = Math.min(4, Math.floor(d.streak / 2));
      box.innerHTML = '<h3>排位匹配 <span>按段位与连胜匹配对手 · 胜负影响赛季胜点</span></h3>' +
        '<p>系统按你的连胜数匹配同段位对手，越赢越难。竞技币只在本客户端使用，不影响街区物价。</p>' +
        '<div class="kf-diffbox"><div class="kf-diffhead" style="color:' + DIFFS[diff].col + '">' +
          DIFFS[diff].en + ' · ' + DIFFS[diff].name + '</div>' +
        '<div class="kf-diffdesc">' + DIFFS[diff].desc + '</div>' +
        '<div class="kf-perks">' + DIFFS[diff].perks.map(p =>
          '<span class="kf-perk">' + p + '</span>').join('') + '</div></div>' +
        '<div class="kf-row"><button class="kf-card" id="kfQuick"><div class="n">▶ 开始排位匹配</div>' +
        '<div class="d">进入队列 → 找到对手 → 60 秒一局 · K.O. 或时间到判血</div>' +
        '<div class="g">胜利 +' + (22 + Math.min(20, d.maxCombo * 2)) + ' 胜点　·　预计 +' + Math.round(60 + d.streak * 14) + ' 竞技币</div></button>' +
        '<button class="kf-card" id="kfTrain"><div class="n">◇ 训练场（不计战绩）</div>' +
        '<div class="d">最弱对手、不掉胜点，练习搓招 / 取消链 / 受身</div><div class="g">无奖励 · 随便打</div></button></div>' +
        '<div class="kf-foot"><b>KEYS</b>　A S D F 拳脚　/　E 格挡　/　Q 冲刺　/　G 必杀　/　H MAX　·　' +
        '<b>COMMAND</b>　↓→+A　→↓→+B　↓←+C</div>';
      $('kfQuick').setAttribute('data-cta', '1');
      $('kfQuick').onclick = startQueue;
      $('kfTrain').onclick = () => startFight(RIVALS[0], 'practice');
    } else if (ui.tab === 'challenge') {
      box.innerHTML = '<h3>约战房间 <span>挑一个街区对手，直接开房</span></h3>' +
        '<p>六位街区对手覆盖五档难度，点一下直接开打；首次击败有额外竞技币，输了不掉排位胜点。</p><div class="kf-row">' +
        RIVALS.map((r, i) => '<button class="kf-card" data-r="' + i + '"><div class="n">' +
          (d.beaten[r.id] ? '✓ ' : '▶ ') + r.name + '</div>' +
          '<div class="d">' + r.tag + '<br>「' + r.line + '」<br>奥义 <b style="color:' + r.special.color + '">' + r.special.name + '</b></div>' +
          '<div class="g">难度 <b style="color:' + DIFFS[r.diff].col + '">' + DIFFS[r.diff].name + '</b>　·　' +
          r.bounty + ' 竞技币' + (d.beaten[r.id] ? '' : '（首胜 +' + Math.round(r.bounty * .6) + '）') + '</div>' +
          '<div class="kf-perks" style="margin-top:7px">' + DIFFS[r.diff].perks.map(p =>
            '<span class="kf-perk">' + p + '</span>').join('') + '</div></button>').join('') + '</div>';
      box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => startFight(RIVALS[+b.dataset.r], 'challenge'));
    } else if (ui.tab === 'story') {
      const done = STORY.filter(ch => d.story[ch.id]).length;
      box.innerHTML = '<h3>剧情挑战 <span>天梯霸主篇 · ' + done + '/5 · 顺序解锁 · 不计排位胜点</span></h3>' +
        '<p>从无限起程那台新机器一路打到榜首。每章有独立通关条件，首通给竞技币与剧情，全部通关解锁称号「九七终结者」。</p>' +
        '<div class="kf-tierbar"><i style="width:' + (done / 5 * 100) + '%"></i><span>剧情进度 ' + done + ' / 5</span></div>' +
        '<div class="kf-row">' + STORY.map((ch, i) => {
          const ok = !!d.story[ch.id], un = storyUnlocked(d, i);
          const r = RIVALS[ch.rival];
          return '<button class="kf-card' + (un ? '' : ' locked') + (ok ? ' claim' : '') +
            '" data-s="' + i + '" style="flex:1 1 100%;min-width:0;display:flex;gap:12px;align-items:center">' +
            '<div style="flex:0 0 46px;text-align:center;font-size:22px;font-weight:900;color:' +
              (ok ? 'var(--na-gold)' : un ? 'var(--na-cyan)' : 'var(--na-dim)') + '">' + (ok ? '✓' : ch.no) + '</div>' +
            '<div style="flex:1;min-width:0"><div class="n">' + ch.title +
              ' <span style="font-size:9px;color:var(--na-dim);font-weight:normal">' + ch.tag + '</span></div>' +
            '<div class="d">对手 <b>' + r.name + '</b>　·　条件 <b style="color:' + (un ? 'var(--na-gold)' : 'var(--na-dim)') +
              '">' + ch.condText + '</b><br>' + (ok ? ch.after : un ? ch.before : '通关上一章后解锁') + '</div></div>' +
            '<div class="g" style="flex:0 0 auto;text-align:right">' + (ok ? '已通关' : un ? '挑战 →<br>+' + ch.reward + ' 币' : '未解锁') +
            '</div></button>';
        }).join('') + '</div>';
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
        const i = +b.dataset.s;
        if (!storyUnlocked(load(), i)) { sfx('block'); toast('先通关上一章'); return; }
        startFight(RIVALS[STORY[i].rival], 'story', i);
      });
    } else if (ui.tab === 'rank') {
      const all = RANK_NPC.map(r => [r[0], r[1], r[2], false]).concat([['吴铭玄（你）', d.lp, ti, true]]);
      all.sort((a, b) => b[1] - a[1]);
      box.innerHTML = '<h3>赛季天梯 <span>SEASON S1 · 每周日结算</span></h3>' +
        '<div class="kf-tierbar"><i style="width:' + prog + '%"></i><span>' + t.name + '　' + d.lp + ' LP　→　' +
        (ti >= 5 ? '王者' : nxt.name) + '</span></div>' +
        '<div class="kf-tmarks">' + TIERS.map(x => '<span>' + x.short + '</span>').join('') + '</div>' +
        '<table class="kf-rank"><tr><th>#</th><th>选手</th><th>段位</th><th style="text-align:right">胜点</th></tr>' +
        all.map((r, i) => '<tr class="' + (r[3] ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + r[0] + '</td>' +
          '<td><span class="tier" style="color:' + TIERS[r[2]].col + '">' + TIERS[r[2]].short + '</span></td>' +
          '<td class="r">' + r[1] + '</td></tr>').join('') + '</table>' +
        '<div class="kf-sec">▍每日任务（每日重置）</div>' +
        QUESTS.map((q, i) => { const pr = d.quests.prog[i], done = d.quests.claimed[i];
          return '<div class="kf-quest"><div class="qi">' + q.icon + '</div><div class="qt"><b>' + q.name + '</b>' +
            '<small>' + q.tip + '　·　奖励 ' + q.reward + ' 竞技币</small>' +
            '<div class="qb"><i style="width:' + Math.min(100, pr / q.goal * 100) + '%"></i></div></div>' +
            '<button data-q="' + i + '"' + (done || pr < q.goal ? ' disabled' : '') + '>' +
            (done ? '已领取' : pr >= q.goal ? '领取 +' + q.reward : pr + '/' + q.goal) + '</button></div>'; }).join('');
      box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => questClaim(+b.dataset.q));
    } else {
      const st = d.stats, eq = d.equip, sk = d.skills, b = build(d);
      box.innerHTML = '<h3>角色养成 <span>吴铭玄 · 战力 ' + p + '</span></h3>' +
        '<div class="kf-stat"><div class="kf-chip">生命 <b>' + b.maxhp + '</b></div>' +
        '<div class="kf-chip">伤害 <b>×' + b.dmg.toFixed(2) + '</b></div>' +
        '<div class="kf-chip">减伤 <b>' + Math.round(b.red * 100) + '%</b></div>' +
        '<div class="kf-chip">移速 <b>' + b.speed + '</b></div>' +
        '<div class="kf-chip">竞技币 <b>' + d.coins + '</b></div></div>' +
        '<div class="kf-sec">▍基础属性</div><div class="kf-grid">' +
        STATS.map(s => '<div class="kf-attr" data-up="s:' + s.id + '"><div class="an">' + s.icon + ' ' + s.name +
          '<em>Lv.' + st[s.id] + '/8</em></div><div class="ad">' + s.d + '</div>' +
          '<div class="ab"><i style="width:' + st[s.id] / 8 * 100 + '%"></i></div>' +
          '<div class="cost">' + (st[s.id] >= 8 ? '已满级' : '强化 ' + costStat(st[s.id]) + ' 竞技币') + '</div></div>').join('') + '</div>' +
        '<div class="kf-sec">▍装备（照片里那一身）</div><div class="kf-grid">' +
        EQUIPS.map(e => '<div class="kf-slot" data-up="e:' + e.id + '"><div class="si">' + e.icon + '</div>' +
          '<div class="sn"><b>' + e.name + '</b><small>' + e.d + '</small></div>' +
          '<div class="sl">+' + eq[e.id] + ' / ' + e.max + '<br>' + (eq[e.id] >= e.max ? '满层' : costEquip(eq[e.id]) + ' 币') + '</div></div>').join('') + '</div>' +
        '<div class="kf-sec">▍技能（搓招 / 奥义）</div><div class="kf-grid">' +
        SKILLS.map(s => { const lv = sk[s.id], off = lv === 0;
          return '<div class="kf-slot' + (off ? ' off' : '') + '" data-up="k:' + s.id + '"><div class="si">' + s.icon + '</div>' +
            '<div class="sn"><b>' + s.name + '</b><small>' + s.cmd + '　·　' + s.cd + '</small></div>' +
            '<div class="sl">Lv.' + lv + '/' + s.max + '<br>' + (lv >= s.max ? '满级' :
              (off ? '解锁 ' + s.unlock : costSkill(lv)) + ' 币') + '</div></div>'; }).join('') + '</div>' +
        '<div class="kf-foot">竞技币只从对战结算与每日任务获得；所有强化立即写入本机存档。</div>';
      box.querySelectorAll('[data-up]').forEach(el => el.onclick = () => upgrade(el.dataset.up.slice(2), el.dataset.up[0]));
    }
    /* 情报区每次切模式都回到顶部；街机式 Enter 确认落在第一个 CTA 上 */
    box.scrollTop = 0;
    const cands = Array.prototype.slice.call(box.querySelectorAll('.kf-card,[data-r],[data-s],[data-up],[data-q]'));
    const first = cands.find(el => !el.disabled) || cands[0];
    if (first && !box.querySelector('[data-cta]')) first.setAttribute('data-cta', '1');
    /* v3.18.5：把角色卡 / 养成条 / 难度画像 / 公告数值喂给大厅动态层 */
    if (PC.KOFLobby && PC.KOFLobby.update) { try { PC.KOFLobby.update(d); } catch (e) { } }
  }

  /* 旧「难度阶梯」条已移除：五档难度并入 02 约战房间的对手列表，主界面不再堆卡片 */
  function renderQuickBar() { /* 保留导出兼容，不再渲染 */ }
  function upgrade(id, kind) {
    const d = load(); let cost = 0;
    if (kind === 's') { if (d.stats[id] >= 8) return; cost = costStat(d.stats[id]); }
    if (kind === 'e') { const e = EQUIPS.find(x => x.id === id); if (d.equip[id] >= e.max) return; cost = costEquip(d.equip[id]); }
    if (kind === 'k') { const s = SKILLS.find(x => x.id === id); if (d.skills[id] >= s.max) return;
      cost = d.skills[id] === 0 ? s.unlock : costSkill(d.skills[id]); }
    if (d.coins < cost) { sfx('block'); toast('竞技币不够，还差 ' + (cost - d.coins)); return; }
    d.coins -= cost;
    if (kind === 's') d.stats[id]++; else if (kind === 'e') d.equip[id]++; else d.skills[id]++;
    save(d); sfx('coin'); toast('强化成功 · 战力 ' + power(d)); renderMenu();
  }
  function startQueue() {
    const d = load(), diff = Math.min(4, Math.floor(d.streak / 2));
    const rival = RIVALS[Math.min(5, diff + Math.floor(Math.random() * 2))];
    const box = $('kfPanel');
    box.innerHTML = '<h3>正在匹配 <span>SEASON S1 · RANKED QUEUE</span></h3>' +
      '<p>正在寻找段位相近的对手…　队列 #' + (1000 + Math.floor(Math.random() * 8999)) + '</p>' +
      '<div class="kf-tierbar" style="height:22px"><i id="kfQueueBar" style="width:0%"></i>' +
      '<span id="kfQueueTxt">0%</span></div>' +
      '<div class="kf-row"><button class="kf-card locked"><div class="n">搜索中…</div>' +
      '<div class="d">预计难度 ' + DIFFS[diff].name + '　·　匹配池 ' + (12 + diff * 7) + ' 人在线</div></button></div>' +
      '<div class="kf-foot">按 <b>Esc</b> 或刷新页签可取消匹配。</div>';
    let n = 0;
    clearInterval(queueT);
    queueT = setInterval(() => {
      n += 8;
      const bar = $('kfQueueBar'), txt = $('kfQueueTxt');
      if (!bar || !txt) { clearInterval(queueT); queueT = null; return; }
      bar.style.width = Math.min(100, n) + '%'; txt.textContent = Math.min(100, n) + '%';
      if (n >= 100) {
        clearInterval(queueT); queueT = null;
        $('kfPanel').innerHTML = '<h3>已找到对手</h3><p>' + rival.name + '　·　' + DIFFS[rival.diff].name +
          '　·　' + STAGES[d.wins % 4].name + '</p><div class="kf-foot">正在进入战场…</div>';
        setTimeout(() => { if (active) startFight(rival, 'match'); }, 620);
      }
    }, 90);
  }

  /* ================= 对局 ================= */
  function mkFighter(isAI, pal, b, diff, rival) {
    return {
      x: isAI ? 430 : 210, y: 0, vx: 0, vy: 0, facing: isAI ? -1 : 1,
      hp: b.maxhp, maxhp: b.maxhp, hpShown: b.maxhp,
      meter: isAI ? Math.round((diff.zoning || 0) * 34) : 0, guard: 100,
      pose: 'idle', t: 0, frame: 0, crouch: false, block: false, blockLow: false,
      attack: null, atkT: 0, atkFrame: 0, hitDone: false, cancelT: 0,
      hitstun: 0, invul: 0, flash: 0, combo: 0, comboT: 0,
      guardBreak: 0, canUkemi: false, air: false,
      isAI, pal, b, diff, rival, special: rival ? rival.special : null,
      aiT: .6, aiAct: 'wait', dash: 0, dashDir: 0,
      lastTap: { l: 0, r: 0 }, multi: 0, _step: -1, _superStep: -1
    };
  }
  function startFight(rival, mode, chapter) {
    clearInterval(queueT); queueT = null;
    const d = load(), b = build(d), diff = DIFFS[mode === 'practice' ? 0 : rival.diff];
    const i = RIVALS.indexOf(rival);
    const pal = SP().rivalPal(rival, i);
    pal.specialColor = rival.special.color;
    G = {
      mode, rival, diff, d, b,
      p: mkFighter(false, SP().WMX, b, diff, null),
      e: mkFighter(true, pal, {
        maxhp: Math.round(b.maxhp * diff.hp * (mode === 'practice' ? .82 : 1)),
        dmg: diff.mul, red: 0, speed: diff.speed, meter: diff.meter * 1.5
      }, diff, rival),
      time: 60, t: 0, intro: 2.0, over: false, result: null,
      shots: [], hitstop: 0, slowmo: 1, specialColor: rival.special.color,
      stage: STAGES[(d.wins + (mode === 'challenge' ? rival.diff : 0)) % STAGES.length],
      msg: '', msgT: 0, grade: 'D', dmgDealt: 0,
      chapter: chapter === undefined ? -1 : chapter, story: chapter === undefined ? null : STORY[chapter],
      usedSuper: false, comboThis: 0
    };
    FX().reset(); FX().init(g, VW, VH, GY);
    ui.screen = 'fight'; buf = []; hist = []; keys = {};
    $('kfMenu').classList.add('hidden'); $('kfResult').classList.add('hidden');
    $('kfFight').classList.remove('hidden');
    $('kfFightInfo').innerHTML = '<span>⚔ <b>' + (mode === 'match' ? '排位赛' : mode === 'story' ? '剧情 · ' + G.story.title :
      mode === 'challenge' ? '约战房间' : '训练场') +
      '</b> · ' + rival.name + ' · ' + diff.name + ' · ' + G.stage.name +
      (G.story ? '　|　通关条件：<b>' + G.story.condText + '</b>' : '') + '</span>' +
      '<span><b>E</b> 格挡　<b>Q</b> 冲刺　<b>G+E</b> 防反　<b>H</b> MAX　·　后退不再自动格挡</span>';
    sfx('coin'); beep(880, .10, 'square', .04);
    if (cv) cv.focus && cv.focus();
    kofBgm('kof.battle');
  }
  function backToMenu() {
    ui.screen = 'menu'; G = null; keys = {}; buf = [];
    $('kfFight').classList.add('hidden'); $('kfResult').classList.add('hidden');
    $('kfMenu').classList.remove('hidden'); renderMenu(); drawPortrait(); drawHeroArt();
    if (PC.Music && PC.Music.srcFor && PC.Music.srcFor('kof.menu')) kofBgm('kof.menu');
    else kofBgmRelease();
  }

  /* ================= 输入 ================= */
  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    ' ': 'up', a: 'a', s: 's', d: 'd', f: 'f', g: 'g', h: 'h',
    e: 'guard', Shift: 'guard', q: 'dash'
  };
  function dirName(k) {
    const f = G.p.facing;
    if (k === 'left') return f === -1 ? 'f' : 'b';
    return f === 1 ? 'f' : 'b';
  }
  function pushHist(n) { hist.push({ n, t: G.t }); if (hist.length > 12) hist.shift(); }
  function recent(seq) {
    const now = G.t, h = hist.filter(x => now - x.t < .6).map(x => x.n);
    let i = 0; for (const s of seq) { const k = h.indexOf(s, i); if (k < 0) return false; i = k + 1; }
    return true;
  }
  function resolveCommand(f, k) {
    const d = load(), sk = d.skills;
    if (k === 'a') return (recent(['d', 'f']) && sk.wave > 0 && f.meter >= 12) ? 'wave' : 'lp';
    if (k === 's') return (recent(['f', 'd', 'f']) && sk.dragon > 0) ? 'dragon' : 'hp';
    if (k === 'd') return (recent(['d', 'b']) && sk.tornado > 0) ? 'tornado' : 'lk';
    if (k === 'f') return 'hk';
    if (k === 'g') {
      if ((f.block || f.blockLow) && f.meter >= 50) return 'counter';   // 防御反击
      const order = ['wave', 'dragon', 'tornado'].filter(s => sk[s] > 0);
      if (!order.length) { toast('先去养成页解锁一个必杀'); return null; }
      return order[Math.floor(G.t / .8) % order.length];
    }
    if (k === 'h') return 'super';
    return null;
  }
  function doAttack(f, id, isInput) {
    const F = FX();
    if (!G || f.hitstun > 0 || f.guardBreak > 0) return false;
    if (f.attack) {
      const prev = MOVES[f.attack];
      if (!(f.cancelT > 0 && prev.cancel.indexOf(id) >= 0)) return false;
    }
    const d = load(), sk = d.skills, m = MOVES[id];
    if (!m) return false;
    if (!f.isAI) {
      if (id === 'wave' && sk.wave < 1) { toast('螺旋气功波未解锁'); return false; }
      if (id === 'dragon' && sk.dragon < 1) { toast('火焰升龙拳未解锁'); return false; }
      if (id === 'tornado' && sk.tornado < 1) { toast('旋风腿未解锁'); return false; }
      if (id === 'super' && sk.super < 1) { toast('MAX 奥义未解锁'); return false; }
    }
    if (id === 'super' || id === 'counter' || id === 'special') {
      const need = id === 'counter' ? 50 : 100;
      if (f.meter < need) { if (!f.isAI) toast((id === 'counter' ? '防反' : '奥义') + '需要 ' + need + ' 气'); return false; }
      f.meter -= need;
    }
    if (id === 'wave' && f.meter < 12) { if (!f.isAI) toast('气功波需要 12 气'); return false; }
    if (id === 'wave') f.meter = Math.max(0, f.meter - 12);

    if (id === 'super' && !f.isAI && G) G.usedSuper = true;
    f.attack = id; f.atkT = 0; f.atkFrame = 0; f.hitDone = false; f.cancelT = 0;
    f.air = f.y > 4 && ['lp', 'hp', 'lk', 'hk'].indexOf(id) >= 0;
    f.pose = m.pose; f.multi = m.multi || 0; f._step = -1; f._superStep = -1;
    if (m.invul) f.invul = .24;
    if (m.rise) { f.vy = 250; F.flame(f.x + 26 * f.facing, GY - 60, f.facing, true); }
    if (id === 'counter') { F.announce('防御反击 / GUARD CANCEL', '#7fe0c8'); F.guard(f.x + 20 * f.facing, GY - 60); }
    if (id === 'special' && f.special) {
      G.specialColor = f.special.color;
      F.announce(f.special.name, f.special.color);
      F.specialBurst(f.x + 30 * f.facing, GY - 70, f.special.color);
    }
    if (m.cinematic) {
      /* v3.18.6：吴铭玄大招全套演出 —— Cut-in + 全屏多段 + 金蓝光刃 + 残影 */
      F.cutIn(SP().get('super', 4, f.pal), '吴铭玄');
      F.superSequence(f.x + 30 * f.facing, GY - 40, f.facing);
      F.superWave(f.x, GY - 90); G.slowmo = .38;
      for (let i = 1; i <= 5; i++)
        F.ghost(SP().getSide('super', i * 2, f.pal), f.x - f.facing * i * 40, GY, f.facing,
          i % 2 ? '#ffd25a' : '#8fd8ff');
      F.flame(f.x + 20 * f.facing, GY - 30, f.facing, true);
    }
    if (id === 'wave') {
      G.shots.push({ x: f.x + 30 * f.facing, y: GY - 82, vx: 330 * f.facing, t: 0,
        owner: f.isAI ? 'e' : 'p', dir: f.facing, life: 2.2,
        dmg: m.dmg * (f.isAI ? f.diff.mul : build(d).dmg) * (1 + d.skills.wave * .12) });
    }
    if (id === 'tornado') F.wind(f.x + 34 * f.facing, GY - 66, f.facing);
    if (id === 'special' && f.special && f.special.kind === 'dragon') F.flame(f.x + 24 * f.facing, GY - 76, f.facing, true);
    if (id === 'dragon') F.ghost(SP().getSide('dragon', 3, f.pal), f.x, GY - f.y, f.facing, '#ff9a3a');
    if (id === 'super') for (let i = 1; i <= 3; i++)
      F.ghost(SP().getSide('super', i * 2, f.pal), f.x - f.facing * i * 46, GY, f.facing, '#ffd25a');
    sfx(m.sfx);
    if (isInput) hist = [];
    return true;
  }
  function onKey(e, down) {
    if (!active || ui.screen !== 'fight' || !G) return;
    const raw = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (down && raw === 'Escape') { e.preventDefault && e.preventDefault(); close(); return; }
    const k = KEYMAP[raw] || raw;
    if (['left', 'right', 'up', 'down', 'a', 's', 'd', 'f', 'g', 'h', 'guard', 'dash'].indexOf(k) < 0) return;
    e.preventDefault && e.preventDefault();
    if (!down) { delete keys[k]; return; }
    if (keys[k]) return;
    keys[k] = 1;
    if (k === 'left' || k === 'right') {
      pushHist(dirName(k));
      const now = G.t, key = k === 'left' ? 'l' : 'r';
      if (now - G.p.lastTap[key] < .22 && !G.p.attack) {
        G.p.dash = .22; G.p.dashDir = k === 'left' ? -1 : 1;
        FX().dust(G.p.x, GY, G.p.dashDir); sfx('dash');
      }
      G.p.lastTap[key] = now;
    }
    if (k === 'down') pushHist('d');
    if (k === 'up') pushHist('u');
    if (k === 'dash' && !G.p.attack && G.p.dash <= 0) {
      G.p.dash = .22; G.p.dashDir = keys.left ? -1 : keys.right ? 1 : G.p.facing;
      FX().dust(G.p.x, GY, G.p.dashDir); sfx('dash');
    }
    if ('asdfgh'.indexOf(k) >= 0) buf.push({ k, t: G.t });
  }
  function bindPads() {
    /* v3.18.6：整盘拖拽摇杆，四个方向键只作刻度指示，不再点按 */
    const stick = $('kfStick'), knob = $('kfKnob');
    const keyName = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
    const dirEl = { left: 'kfLeft', right: 'kfRight', up: 'kfUp', down: 'kfDown' };
    if (stick) {
      let pid = null;
      const apply = (dx, dy) => {
        const r = stick.getBoundingClientRect();
        const max = r.width * .34, d = Math.hypot(dx, dy), k = d > max ? max / d : 1;
        const ox = dx * k, oy = dy * k;
        if (knob) knob.style.transform = 'translate(-50%,-50%) translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)';
        const dead = r.width * .13;
        const want = { left: ox < -dead, right: ox > dead, up: oy < -dead, down: oy > dead };
        Object.keys(want).forEach(k2 => {
          const el = $(dirEl[k2]); if (el) el.classList.toggle('on', want[k2]);
          if (want[k2] && !keys[k2]) onKey({ key: keyName[k2], preventDefault() {} }, true);
          else if (!want[k2] && keys[k2]) onKey({ key: keyName[k2], preventDefault() {} }, false);
        });
      };
      const reset = () => {
        pid = null; stick.classList.remove('dragging');
        if (knob) knob.style.transform = '';
        Object.keys(dirEl).forEach(k2 => {
          const el = $(dirEl[k2]); if (el) el.classList.remove('on');
          if (keys[k2]) onKey({ key: keyName[k2], preventDefault() {} }, false);
        });
      };
      stick.addEventListener('pointerdown', e => {
        e.preventDefault(); pid = e.pointerId;
        try { stick.setPointerCapture(e.pointerId); } catch (er) {}
        stick.classList.add('dragging');
        const r = stick.getBoundingClientRect();
        apply(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      });
      stick.addEventListener('pointermove', e => {
        if (e.pointerId !== pid) return;
        e.preventDefault();
        const r = stick.getBoundingClientRect();
        apply(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev =>
        stick.addEventListener(ev, e => { if (pid === null || e.pointerId === pid) reset(); }));
    }
    /* 独立功能键：JUMP / DASH / GUARD（按住） */
    const funcs = { kfJump: 'up', kfDash: 'dash' };
    Object.keys(funcs).forEach(id => {
      const el = $(id); if (!el) return;
      const key = funcs[id] === 'up' ? 'ArrowUp' : 'q';
      el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('on');
        onKey({ key, preventDefault() {} }, true); });
      const off = e => { e.preventDefault(); el.classList.remove('on');
        onKey({ key, preventDefault() {} }, false); };
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, off));
    });
    const gd = $('kfGuard');
    if (gd) {
      gd.addEventListener('pointerdown', e => { e.preventDefault(); gd.classList.add('on');
        onKey({ key: 'e', preventDefault() {} }, true); });
      const off = e => { e.preventDefault(); gd.classList.remove('on');
        onKey({ key: 'e', preventDefault() {} }, false); };
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => gd.addEventListener(ev, off));
    }
    /* 技能盘 */
    const btns = { kfA: 'a', kB: 's', kfC: 'd', kfD: 'f', kfSP: 'g', kfGCR: 'g', kfMAX: 'h' };
    Object.keys(btns).forEach(id => {
      const el = $(id); if (!el) return;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); el.classList.add('on');
        onKey({ key: btns[id], preventDefault() {} }, true);
        setTimeout(() => { el.classList.remove('on'); onKey({ key: btns[id], preventDefault() {} }, false); }, 110);
      });
    });
  }
  function updatePads() {
    if (!G) return;
    const P = G.p, ids = ['kfA', 'kB', 'kfC', 'kfD', 'kfSP', 'kfGCR', 'kfMAX'];
    ids.forEach(id => { const el = $(id); if (el) el.style.setProperty('--cd', 0); });
    if (P.attack) {
      const m = MOVES[P.attack], total = m.startup + m.active + m.recover;
      const cd = clamp(100 * (1 - P.atkT / total), 0, 100), el = $(m.btn);
      if (el) el.style.setProperty('--cd', Math.round(cd));
    }
    const mw = $('kfMaxWrap'), ult = $('kfMAX');
    if (mw) { mw.style.setProperty('--charge', Math.round(P.meter)); mw.classList.toggle('ready', P.meter >= 100); }
    if (ult) { ult.style.setProperty('--charge', Math.round(P.meter)); ult.classList.toggle('ready', P.meter >= 100); }
    const gcr = $('kfGCR');
    if (gcr) gcr.style.boxShadow = (P.block || P.blockLow) && P.meter >= 50 ? '0 0 22px rgba(127,224,240,.85)' : '';
  }

  /* ================= 判定 ================= */
  function triggerBreak(f, x, y) {
    f.guard = 0; f.guardBreak = 1.2; f.hitstun = 1.2;
    f.block = false; f.blockLow = false; f.attack = null; f.atkT = 0;
    f.pose = 'hit'; f.vx = -f.facing * 60;
    FX().announce('破防 GUARD BREAK', '#ff6a7a');
    FX().spark(x, y, true, '#ff6a7a'); FX().shakeIt(8); sfx('break');
  }
  function hit(att, def, m, dmgOverride) {
    const F = FX();
    if (!G || def.invul > 0) return false;
    const dist = Math.abs(att.x - def.x);
    const right = (def.x - att.x) * att.facing > -14;
    if (!m.cinematic && !m.projectile && (!right || dist > m.range)) return false;
    const blocked = def.y < 12 && ((m.type === 'low' && def.blockLow) || (m.type !== 'low' && def.block)) &&
      (def.x - att.x) * def.facing > 0;
    let dmg = (dmgOverride === undefined ? m.dmg : dmgOverride) *
      (att.isAI ? att.diff.mul : build(load()).dmg) * (blocked ? .14 : 1) * (att.air ? .85 : 1);
    dmg = Math.max(1, dmg * (1 - (def.isAI ? 0 : build(load()).red * .34)));
    def.hp = Math.max(0, def.hp - dmg);
    if (!att.isAI) G.dmgDealt += dmg;
    def.flash = blocked ? 0 : .55; def.hitstun = blocked ? .10 : m.hit;
    def.vx = m.knock * att.facing * (blocked ? .30 : 1);
    def.pose = blocked ? 'block' : 'hit'; def.attack = null; def.atkT = 0;
    if (m.launch && !blocked) { def.vy = m.launch; def.y = Math.max(def.y, 1); def.canUkemi = true; }
    att.meter = Math.min(100, att.meter + (blocked ? 2 : 8) *
      (att.b.meter || 1) * (att.isAI ? 1 : 1));
    def.meter = Math.min(100, def.meter + 3);
    att.cancelT = .30;
    if (!blocked) {
      att.combo++; att.comboT = 1.2;
      if (att.combo > G.d.maxCombo) G.d.maxCombo = att.combo;
      /* 连击保护：被压到 10 连强制断开，避免名人堂一套带走 */
      if (att.combo >= 10 && !def.isAI &&
          (!G.breakT || G.t - G.breakT > 4)) {
        G.breakT = G.t;
        def.invul = .65; def.hitstun = 0; def.guardBreak = 0;
        def.vx = -att.facing * 230; def.vy = 120; def.y = Math.max(def.y, 1);
        att.combo = 0; att.cancelT = 0;
        F.announce('连击中断 / COMBO BREAK', '#7fe0c8');
        F.guard(def.x, GY - 70); F.shakeIt(10); sfx('break');
      }
    }
    const hx = (att.x + def.x) / 2, hy = GY - (m.type === 'low' ? 42 : 76);
    const col = m === MOVES.special && G.specialColor ? G.specialColor :
                (m.cinematic ? '#ffd25a' : '#fff3c4');
    if (blocked) {
      F.guard(hx, hy);
      def.guard -= m.dmg * 1.9;
      F.damage(hx, hy - 8, 'BLOCK', '#9fd0ff', false);
      if (def.guard <= 0 && !def.guardBreak) triggerBreak(def, hx, hy);
    } else {
      F.spark(hx, hy, m.dmg >= 16 || m.cinematic, col);
      F.chakra(hx, hy, '#8fd8ff', 8, 1.4);
      F.damage(hx, hy - 6, Math.round(dmg), col, m.dmg >= 16);
      F.ghost(SP().getSide(att.pose, att.atkFrame, att.pal), att.x - att.facing * 38, GY - att.y, att.facing);
      F.speed(.55); F.shakeIt(m.dmg >= 16 ? 9 : 5);
    }
    G.hitstop = blocked ? .03 : (m.cinematic ? .12 : m.dmg >= 16 ? .085 : .062);
    if (!blocked) { F.speed(m.cinematic ? 1.0 : m.dmg >= 16 ? .8 : .62);
      F.shakeIt(m.cinematic ? 15 : m.dmg >= 16 ? 12 : 8); }
    sfx(blocked ? 'block' : m.sfx);
    if (m.cinematic) F.flash(.8);
    return !blocked;
  }
  function ukemi(f) {
    const F = FX();
    f.hitstun = 0; f.invul = .45; f.vx = -f.facing * 130; f.pose = 'dash';
    f.canUkemi = false; f.dash = .14; f.dashDir = -f.facing;
    F.dust(f.x, GY, -f.facing); F.announce('受身 UKEMI', '#7fe0c8'); sfx('dash');
  }
  function updateFighter(f, dt, other) {
    const F = FX();
    f.t += dt; f.flash = Math.max(0, f.flash - dt * 2.6);
    f.invul = Math.max(0, f.invul - dt);
    f.cancelT = Math.max(0, f.cancelT - dt);
    f.guardBreak = Math.max(0, f.guardBreak - dt);
    if (f.comboT > 0) { f.comboT -= dt; if (f.comboT <= 0) f.combo = 0; }
    /* 护盾 / 破防条 */
    if (f.block || f.blockLow) {
      f.guard = Math.max(0, f.guard - 9 * dt);
      if (f.guard <= 0 && !f.guardBreak) triggerBreak(f, f.x, GY - 60);
    } else if (!f.guardBreak) f.guard = Math.min(100,
      f.guard + 22 * dt * (f.isAI ? (f.diff.guardReg || 1) : 1));
    /* 重力 / 受身 */
    if (f.y > 0 || f.vy > 0) {
      f.vy -= 700 * dt; f.y += f.vy * dt;
      if (f.y <= 0 && f.vy < 0) {
        const wantUkemi = f.canUkemi &&
          (f.isAI ? Math.random() < (f.diff.tech || 0) : (keys.guard || keys.up));
        if (wantUkemi) ukemi(f); else { F.dust(f.x, GY, f.facing); if (f.vy < -160) F.shakeIt(2); }
        f.y = 0; f.vy = 0; f.canUkemi = false;
      }
    }
    if (f.hitstun > 0) {
      f.hitstun -= dt; f.x = clamp(f.x + f.vx * dt, 40, VW - 40);
      f.vx *= Math.max(0, 1 - dt * 6);
      if (f.hitstun <= 0 && f.pose === 'hit') f.pose = 'idle';
      return;
    }
    /* 攻击帧推进 */
    if (f.attack) {
      const m = MOVES[f.attack];
      f.atkT += dt;
      const total = m.startup + m.active + m.recover;
      f.atkFrame = Math.min(Math.floor(f.atkT / Math.max(.016, total) * (SP().FRAMES[m.pose] || 4)),
                            (SP().FRAMES[m.pose] || 4) - 1);
      const a = m.startup, b = m.startup + m.active;
      if (f.atkT >= a && f.atkT < b) {
        if (m.multi) {
          const step = Math.floor((f.atkT - a) / .105);
          if (step !== f._step && step < m.multi) { f._step = step;
            other.invul = 0; other.hitstun = 0; hit(f, other, m, m.dmg / m.multi);
            F.wind(f.x + 30 * f.facing, GY - 60, f.facing); }
        } else if (!m.projectile && !m.cinematic && !f.hitDone) {
          hit(f, other, m); f.hitDone = true;
        }
        if (m.cinematic) {
          const step = Math.floor((f.atkT - a) / .13);
          if (step !== f._superStep && step < 6) { f._superStep = step;
            other.invul = 0; other.hitstun = 0; hit(f, other, m, m.dmg / 6);
            G.shots.length = 0; F.superWave(other.x + rnd(-20, 20), GY - 70);
            F.ghost(SP().getSide('super', step, f.pal), other.x - f.facing * 40, GY, f.facing,
              step % 2 ? '#ffd25a' : '#8fd8ff');
            F.beam(other.x, GY - 70, step % 2 ? '#ffd25a' : '#8fd8ff', -.4 - step * .12, 180, .3);
            F.specialBurst(other.x, GY - 70, step % 2 ? '#ff9a3a' : '#8fd8ff');
            F.speed(1); F.flash(.45); }
        }
      }
      if (f.atkT >= total) { f.attack = null; f.pose = 'idle'; f.hitDone = false; f.cancelT = 0; f.air = false; }
      /* 爆发帧整个人往前撞出去，动作不再原地空挥 */
      const lunge = f.atkT >= m.startup && f.atkT < m.startup + m.active
        ? f.facing * m.knock * .92 : 0;
      f.x = clamp(f.x + (f.vx * .25 + lunge) * dt, 40, VW - 40);
      f.vx *= Math.max(0, 1 - dt * 7);
      if (f.attack === 'dragon' && f.atkT >= a && f.atkT < b && Math.random() < .8)
        F.flame(f.x + 24 * f.facing, GY - f.y - 58, f.facing, false);
      if (['dragon', 'super', 'tornado', 'special'].indexOf(f.attack) >= 0 && Math.random() < .5)
        F.ghost(SP().getSide(f.pose, f.atkFrame, f.pal), f.x - f.facing * rnd(14, 34), GY - f.y, f.facing,
          f.attack === 'dragon' ? '#ff9a3a' : '#8fd8ff');
      return;
    }
    /* 玩家操作：后退 = 纯后退，格挡只由独立键触发 */
    if (!f.isAI) {
      let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      f.crouch = !!keys.down && f.y === 0;
      if (keys.up && f.y === 0 && !keys._jumped) { f.vy = 300; keys._jumped = 1; F.dust(f.x, GY, 0); sfx('kick'); }
      if (!keys.up) delete keys._jumped;
      const guarding = !!keys.guard && f.y === 0 && !f.guardBreak;
      f.block = guarding && !f.crouch;
      f.blockLow = guarding && f.crouch;
      if (f.dash > 0) {
        f.dash -= dt; dx = f.dashDir; f.pose = 'dash';
        F.ghost(SP().getSide('dash', Math.floor(f.t * 18) % 4, f.pal), f.x - f.facing * 28, GY - f.y, f.facing);
        if (Math.random() < .6) F.dust(f.x, GY, -f.dashDir);
      }
      const back = dx !== 0 && Math.sign(dx) === -f.facing;
      const spd = f.dash > 0 ? 330 : build(load()).speed * (back ? .82 : 1) * (f.crouch ? .45 : 1);
      if (!f.block && !f.blockLow) f.x += dx * spd * dt;
      else f.x += dx * spd * (f.y > 0 ? .75 : .38) * dt;
      if (f.pose !== 'dash')
        f.pose = f.y > 0 ? 'jump' : guarding ? 'block' : dx ? 'walk' : f.crouch ? 'crouch' : 'idle';
      buf = buf.filter(q => G.t - q.t < .18);
      for (let i = 0; i < buf.length; i++) {
        const id = resolveCommand(f, buf[i].k);
        if (id && doAttack(f, id, true)) { buf.splice(i, 1); break; }
      }
    } else {
      const D = f.diff, dist = f.x - other.x, ad = Math.abs(dist);
      /* 读玩家状态：起手 / 收招 / 硬直 / 浮空 / 格挡 */
      const pAtk = !!other.attack, pMove = other.attack ? MOVES[other.attack] : null;
      const pRecover = pAtk && pMove && other.atkT > pMove.startup + pMove.active;
      const pStartup = pAtk && pMove && other.atkT < pMove.startup;
      const pStun = other.hitstun > 0 || other.guardBreak > 0;
      const pAir = other.y > 10, pGuard = other.block || other.blockLow;
      const pMeter = other.meter;
      f.aiT -= dt;

      if (f.aiT <= 0) {
        f.aiT = D.react * (0.75 + Math.random() * .5);
        const roll = Math.random();
        let act = 'wait';

        /* ① 满气奥义：高难度几乎必开，低难度从不 */
        if (f.meter >= 100 && roll > (1 - D.zoning * .55) && D.zoning > .25) act = 'special';
        else if (f.meter >= 100 && roll > (1 - D.combo * .38) && D.combo > .3) act = 'super';
        /* ② 玩家浮空 / 硬直 → 追击 */
        else if (pStun && ad < 150 && roll < D.punish) act = ad < 90 ? 'hk' : 'tornado';
        /* ③ 玩家跳跃 → 升龙对空 */
        else if (pAir && ad < 130 && roll < D.antiAir) act = 'dragon';
        /* ④ 玩家收招 → 确反（难度核心差异） */
        else if (pRecover && ad < 120 && roll < D.punish) act = roll < D.punish * .55 ? 'hp' : 'hk';
        /* ⑤ 玩家起手重招 → 高难度后撤闪避 */
        else if (pStartup && pMove && pMove.dmg >= 14 && ad < 100 && roll < D.whiff) act = 'back';
        /* ⑥ 玩家一直格挡 → 下段破防 */
        else if (pGuard && ad < 100 && roll < D.zoning) act = roll < .5 ? 'lk' : 'hk';
        /* ⑦ 远距离牵制 */
        else if (ad > 170 && roll < D.zoning) act = 'wave';
        /* ⑧ 近身进攻 / 格挡 / 走位 */
        else if (ad > 105) act = roll < D.aggr ? 'rush' : roll < D.aggr + D.block ? 'block' : 'wait';
        else if (roll < D.aggr) act = ['lp', 'hp', 'lk', 'hk'][Math.floor(Math.random() * 4)];
        else if (roll < D.aggr + D.block) act = 'block';
        else act = roll < D.whiff * .5 ? 'back' : 'rush';
        f.aiAct = act;
      }

      /* 移动速度按难度 */
      if (f.aiAct === 'rush') {
        f.x -= Math.sign(dist) * (D.speed * (pStun ? 1.25 : 1)) * dt;
        f.pose = 'walk';
        if (Math.random() < .12) FX().dust(f.x, GY, -Math.sign(dist));
      }
      if (f.aiAct === 'back') { f.x += Math.sign(dist) * D.speed * .78 * dt; f.pose = 'walk'; }

      const guarding = f.aiAct === 'block' && !f.guardBreak;
      f.block = guarding; f.blockLow = false;
      if (guarding) f.pose = 'block';
      else if (f.aiAct !== 'rush' && f.aiAct !== 'back' && f.pose !== 'block') f.pose = 'idle';

      /* 发动招式：低难度只在很近才敢打 */
      if (MOVES[f.aiAct] && !f.attack && ad < (f.aiAct === 'wave' || f.aiAct === 'special' ? 420 : 110)) {
        const id = f.aiAct;
        const need = id === 'counter' ? 50 : (id === 'super' || id === 'special') ? 100 :
                     id === 'wave' ? 12 : 0;
        if (f.meter >= need) {
          if (doAttack(f, id, false)) f.meter = Math.min(100, f.meter + 4);
          f.aiAct = 'wait';
        } else f.aiAct = 'wait';
      }
      /* 连段取消：难度决定接段率 */
      if (f.attack && f.cancelT > 0 && Math.random() < D.combo * .22) {
        const next = MOVES[f.attack].cancel.filter(x => x !== 'super' && x !== 'special');
        if (next.length) doAttack(f, next[Math.floor(Math.random() * next.length)], false);
      }
    }
    f.x = clamp(f.x, 40, VW - 40);
    if (!f.attack && f.hitstun <= 0) {
      const want = other.x > f.x ? 1 : -1;
      if (want !== f.facing && Math.abs(other.x - f.x) > 10) f.facing = want;
    }
  }

  function update(dt) {
    if (!G) return;
    const F = FX();
    dt *= G.slowmo;
    if (F.slow > 0) dt *= .55;
    if (G.hitstop > 0) { G.hitstop -= dt; F.update(dt * .3); return; }
    G.t += dt;
    if (G.intro > 0) { G.intro -= dt; F.update(dt);
      if (G.intro <= 0) { G.msg = 'FIGHT!'; G.msgT = .9; sfx('dragon');
        if (F.startBanner) F.startBanner('战 斗 开 始', 'FIGHT · ROUND 1 · ' + G.stage.name); }
      return; }
    G.time = Math.max(0, G.time - dt);
    if (!G.over) {
      updateFighter(G.p, dt, G.e);
      updateFighter(G.e, dt, G.p);
      const MIN_D = 66, dx = G.e.x - G.p.x;
      if (Math.abs(dx) < MIN_D) {
        const sign = dx >= 0 ? 1 : -1, push = (MIN_D - Math.abs(dx)) / 2;
        G.p.x = clamp(G.p.x - sign * push, 40, VW - 40);
        G.e.x = clamp(G.e.x + sign * push, 40, VW - 40);
      }
      G.shots.forEach(s => {
        s.x += s.vx * dt; s.t += dt;
        const def = s.owner === 'p' ? G.e : G.p;
        if (Math.abs(s.x - def.x) < 24 && def.y < 40 && s.life > 0) {
          const blocked = def.block || def.blockLow;
          const dmg = s.dmg * (blocked ? .14 : 1);
          def.hp = Math.max(0, def.hp - dmg);
          if (s.owner === 'p') G.dmgDealt += dmg;
          def.flash = .5; def.hitstun = blocked ? .1 : .34;
          def.vx = 130 * s.dir; def.pose = blocked ? 'block' : 'hit';
          const att = s.owner === 'p' ? G.p : G.e;
          if (!blocked) { att.combo++; att.comboT = 1.2; att.cancelT = .3;
            if (att.combo > G.d.maxCombo) G.d.maxCombo = att.combo; }
          F.orbBurst(s.x, GY - 82, '#bfe4ff');
          F.damage(s.x, GY - 96, Math.round(dmg), '#bfe4ff', true);
          if (blocked) { def.guard -= 16; if (def.guard <= 0 && !def.guardBreak) triggerBreak(def, s.x, GY - 60); }
          s.life = 0;
        }
        if (s.x < -30 || s.x > VW + 30 || s.t > s.life) s.life = 0;
      });
      G.shots = G.shots.filter(s => s.life > 0);
      F.aura(G.p.x, GY - G.p.y, G.p.pal, G.p.meter, G.t);
      F.aura(G.e.x, GY - G.e.y, G.e.pal, G.e.meter, G.t + 1.4);
      if (G.p.meter >= 100 && Math.random() < .16) F.chakra(G.p.x, GY - 60, '#ffd25a', 1, 1.1);
      F.update(dt);
      G.p.hpShown += (G.p.hp - G.p.hpShown) * Math.min(1, dt * 7);
      G.e.hpShown += (G.e.hp - G.e.hpShown) * Math.min(1, dt * 7);
      if (G.msgT > 0) G.msgT -= dt;
      G.slowmo += (1 - G.slowmo) * Math.min(1, dt * 2.4);
      if (G.e.hp <= 0 || G.p.hp <= 0 || G.time <= 0) {
        let win;
        if (G.e.hp <= 0 && G.p.hp > 0) win = true;
        else if (G.p.hp <= 0 && G.e.hp > 0) win = false;
        else win = G.p.hp / G.p.maxhp >= G.e.hp / G.e.maxhp;
        endFight(win, G.time <= 0 ? 'TIME UP' : 'K.O.');
      }
    } else { F.update(dt); }
  }
  function endFight(win, why) {
    if (G.over) return;
    G.over = true; G.result = { win, why };
    G.comboThis = G.d.maxCombo || 0;
    G.slowmo = .3; FX().koFlash(); sfx(win ? 'win' : 'ko');
    if (win) G.p.pose = 'win'; else G.e.pose = 'win';
    const d = G.d, hpr = G.p.hp / G.p.maxhp;
    const score = (win ? 40 : 0) + Math.min(30, G.comboThis * 4) + Math.round(hpr * 30);
    G.grade = score >= 95 ? 'SSS' : score >= 85 ? 'SS' : score >= 75 ? 'S' :
              score >= 62 ? 'A' : score >= 48 ? 'B' : score >= 32 ? 'C' : 'D';
    if (G.mode !== 'practice') {
      const base = G.mode === 'challenge' ? G.rival.bounty : Math.round(60 + d.streak * 14);
      const first = G.mode === 'challenge' && !d.beaten[G.rival.id] ? Math.round(G.rival.bounty * .6) : 0;
      let pass = false, isFirst = false;
      if (G.mode === 'story' && G.story) {
        pass = win && storyCheck(G);
        isFirst = pass && !d.story[G.story.id];
      }
      const gain = G.mode === 'story'
        ? (isFirst ? G.story.reward : pass ? 24 : 10)
        : win ? base + first + Math.min(70, G.comboThis * 4) : 14;
      d.coins += gain;
      const lpDelta = G.mode === 'story' ? 0 : win ? 22 + Math.min(20, G.comboThis * 2) : -12;
      d.lp = Math.max(0, d.lp + lpDelta);
      if (win) { d.wins++; d.streak++; d.bestStreak = Math.max(d.bestStreak, d.streak);
        if (G.mode === 'challenge') d.beaten[G.rival.id] = 1; }
      else { d.losses++; d.streak = 0; }
      d.maxCombo = Math.max(d.maxCombo, G.comboThis);
      addExp(d, 40 + Math.round(G.dmgDealt / 12));
      /* 每日任务 */
      if (G.mode === 'match') questAdd(d, 0, 1);
      /* 剧情首通写档 */
      if (G.mode === 'story' && G.story) {
        if (isFirst) d.story[G.story.id] = 1;
        G.result.storyPass = pass; G.result.storyFirst = isFirst;
        G.result.storyNext = G.chapter + 1 < STORY.length && isFirst ? STORY[G.chapter + 1].title : null;
      }
      questAdd(d, 1, G.comboThis, true);
      if (G.mode === 'challenge' && win) questAdd(d, 2, 1);
      save(d);
      Object.assign(G.result, { gain, first, lpDelta, tierBefore: tierOf(d.lp - lpDelta), tierAfter: tierOf(d.lp) });
      try { PC.State.logMsg('拳皇吴铭玄：' + (G.story ? '剧情「' + G.story.title + '」' : '') +
        (win ? '击败 ' : '负于 ') + G.rival.name +
        '，评级 ' + G.grade + '，' + (lpDelta >= 0 ? '+' : '') + lpDelta + ' 胜点'); } catch (e) {}
    } else Object.assign(G.result, { gain: 0, first: 0, lpDelta: 0 });
    setTimeout(showResult, 1550);
  }
  function showResult() {
    if (!G || !G.result) return;
    const r = G.result, d = load();
    ui.screen = 'result';
    $('kfFight').classList.add('hidden'); $('kfResult').classList.remove('hidden');
    const q = d.quests;
    const qline = QUESTS.map((x, i) => x.icon + ' ' + Math.min(q.prog[i], x.goal) + '/' + x.goal +
      (q.claimed[i] ? ' ✓' : q.prog[i] >= x.goal ? ' 可领' : '')).join('　');
    $('kfResult').innerHTML =
      '<div class="grade">' + G.grade + '</div>' +
      '<div class="big' + (r.win ? '' : ' lose') + '">' + (r.win ? 'VICTORY' : 'DEFEAT') + '</div>' +
      '<div class="r">' + r.why + '　·　' + G.rival.name + '　·　<b>' + G.stage.name + '</b></div>' +
      '<div class="kf-rstats">' +
        '<div class="kf-rstat">本局连击<b>' + G.comboThis + '</b></div>' +
        '<div class="kf-rstat">剩余体力<b>' + Math.round(G.p.hp / G.p.maxhp * 100) + '%</b></div>' +
        '<div class="kf-rstat">造成伤害<b>' + Math.round(G.dmgDealt) + '</b></div>' +
        '<div class="kf-rstat">竞技币<b class="up">+' + r.gain + '</b></div>' +
        '<div class="kf-rstat">赛季胜点<b class="' + (r.lpDelta >= 0 ? 'up' : 'down') + '">' +
          (r.lpDelta >= 0 ? '+' : '') + r.lpDelta + '</b></div>' +
      '</div>' +
      '<div class="c">' + (G.mode === 'practice' ? '训练场不计战绩、胜点与奖励' :
        (r.tierAfter !== r.tierBefore ? '★ 段位' + (r.tierAfter > r.tierBefore ? '晋升' : '调整') + '：' +
          TIERS[r.tierAfter].name + '　·　' : '') +
        '当前 ' + TIERS[r.tierAfter].name + ' ' + d.lp + ' LP　·　Lv.' + d.level + '　·　' +
        d.wins + 'W / ' + d.losses + 'L<br>每日任务：' + qline) +
      (G.story ? '<div style="margin-top:10px;padding:9px 12px;border:1px solid var(--na-line);' +
        'border-radius:9px;background:rgba(255,255,255,.035);text-align:left;line-height:1.8">' +
        '<b style="color:' + (r.storyPass ? 'var(--na-gold)' : 'var(--na-red)') + '">' +
        (r.storyFirst ? '★ 剧情通关 · ' + G.story.title : r.storyPass ? '条件达成（已通关）' : '条件未达成，可重试') +
        '</b><br><span style="color:var(--na-dim)">' + (r.storyPass ? G.story.after :
          '条件：' + G.story.condText + '。再挑战一次即可。') + '</span>' +
        (r.storyNext ? '<br><span style="color:var(--na-cyan)">下一章解锁：' + r.storyNext + '</span>' : '') +
        '</div>' : '') + '</div>' +
      '<div class="kf-row" style="justify-content:center;margin-top:14px">' +
      '<button class="kf-card" style="flex:0 1 180px" id="kfAgain"><div class="n">↻ 再来一局</div>' +
      '<div class="d">同一对手，立刻重开</div></button>' +
      '<button class="kf-card" style="flex:0 1 180px" id="kfBack"><div class="n">返回大厅</div>' +
      '<div class="d">匹配 / 约战 / 剧情 / 天梯 / 养成</div></button></div>';
    $('kfAgain').onclick = () => startFight(G.rival, G.mode, G.chapter);
    $('kfBack').onclick = backToMenu;
  }

  /* ================= 绘制 ================= */
  function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function T(s, x, y, size, c, align, bold, a) {
    g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = c; g.textAlign = align || 'left';
    g.font = (bold ? 'bold ' : '') + size + 'px "WenQuanYi Micro Hei",monospace';
    g.fillText(s, Math.round(x), Math.round(y)); g.textAlign = 'left'; g.globalAlpha = 1;
  }
  function O(x, y, r, c, a) {
    g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = c;
    g.beginPath(); g.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  }
  function drawBackground(st) {
    R(0, 0, VW, VH, st.sky);
    if (st.id === 'arcade') {
      for (let i = 0; i < 9; i++) {
        const x = 8 + i * 72;
        R(x, 112, 56, 128, '#1c1a3e'); R(x + 4, 118, 48, 40, i % 2 ? '#3b3b8f' : '#5b4fb3');
        R(x + 4, 120, 48, 3, '#c3bfff'); R(x + 8, 128, 40, 24, '#141433');
        T(["KOF'WMX", 'RANKED', 'VS', 'S1'][i % 4], x + 28, 142, 8, '#ffd25a', 'center', true, .8);
        R(x + 8, 162, 40, 6, '#2b2b66');
        O(x + 20, 168, 2, i % 2 ? '#e2564d' : '#ffd25a'); O(x + 32, 168, 2, i % 2 ? '#e2564d' : '#ffd25a');
        R(x, 240, 56, 5, '#7a4ad0'); R(x + 6, 245, 44, 4, '#2a1848');
      }
      R(0, 106, VW, 3, '#5b4fb3');
      T("KOF 'WMX · ONLINE", VW / 2, 80, 17, '#c3bfff', 'center', true);
      T('无限起程 · 电竞馆', VW / 2, 98, 11, '#8f8fb5', 'center');
      for (let i = 0; i < 6; i++) { const x = 40 + i * 110;
        R(x, 0, 60, 5, '#3b3b8f'); R(x + 8, 5, 44, 3, '#a9b6ff');
        g.globalAlpha = .12; R(x - 10, 8, 80, 120, '#a9b6ff'); g.globalAlpha = 1; }
    } else if (st.id === 'roof') {
      R(0, 120, VW, 110, '#b8c4d8');
      for (let i = 0; i < 7; i++) { const x = 10 + i * 92;
        R(x, 96, 72, 134, '#8a3b3b'); R(x + 4, 100, 64, 4, '#a85050');
        for (let k = 0; k < 4; k++) R(x + 8 + (k % 2) * 34, 116 + k * 26, 26, 14, '#cfe4ff'); }
      R(0, 226, VW, 10, '#c9a227');
      for (let i = 0; i < 32; i++) R(i * 20, 236, 2, 20, '#d9d9e8');
      R(0, 254, VW, 2, '#d9d9e8');
      T('汾阳中学 · 六楼天台排球场', VW / 2, 40, 15, '#e9e0cc', 'center', true);
      R(70, 60, 2, 170, '#d9d9e8'); R(VW - 70, 60, 2, 170, '#d9d9e8'); R(70, 60, VW - 140, 2, '#d9d9e8');
      for (let i = 0; i < 22; i++) R(72 + i * 22, 60, 1, 168, 'rgba(255,255,255,.18)');
    } else if (st.id === 'night') {
      for (let i = 0; i < 11; i++) { const x = 4 + i * 60, h = 60 + (i * 41) % 90;
        R(x, 236 - h, 52, h, '#171c3e');
        for (let k = 0; k < 5; k++) R(x + 6 + (k % 2) * 22, 244 - h + k * 17, 9, 7, (i + k) % 3 ? '#ffd25a' : '#7fe0c8');
        R(x + 2, 238 - h, 48, 9, i % 2 ? '#5b4fb3' : '#a83b4b');
        T(['齐阵', 'M-COFFEE', '麦芬', '电竞馆'][i % 4], x + 26, 246 - h, 7, '#e9e0cc', 'center', true, .7); }
      R(0, 236, VW, 3, '#5b57ad');
      T('曙光路 · 21:40', VW / 2, 36, 14, '#c3bfff', 'center', true);
      for (let i = 0; i < 30; i++) O((i * 97) % VW, (i * 53) % 100, .8, '#fff', .5);
    } else {
      R(0, 130, VW, 80, '#c9c2b4');
      for (let i = 0; i < 16; i++) R(i * 42, 130, 3, 80, '#8a8272');
      R(0, 210, VW, 10, '#5b3a2a'); R(0, 224, VW, 4, '#e0d4b8');
      R(70, 66, 360, 62, '#d8d0bc'); R(70, 66, 360, 6, '#a83b4b');
      R(110, 82, 96, 38, '#233a6b'); T('迂 龙 路', 250, 98, 16, '#233a6b', 'center', true);
      T('S1 / S2 · 921', 250, 116, 10, '#8a8272', 'center');
      R(370, 82, 34, 38, '#7fe0c8'); T('17°', 387, 106, 10, '#1a1a2e', 'center', true);
      R(0, 242, VW, 3, '#9a9aa5'); R(0, 254, VW, 3, '#9a9aa5');
      for (let i = 0; i < 30; i++) R(i * 22, 240, 6, 18, '#5b4a3a');
    }
    R(0, GY, VW, VH - GY, st.floor);
    R(0, GY, VW, 3, '#e9e0cc');
    for (let i = 0; i < 20; i++) R(i * 34 + 6, GY + 10 + (i % 3) * 12, 24, 1, 'rgba(255,255,255,.10)');
    R(0, GY + 3, VW, 1, 'rgba(0,0,0,.3)');
  }
  function drawFighters() {
    const F = FX();
    F.drawBack(); F.drawGhosts();
    [G.e, G.p].forEach(f => {
      const img = SP().getSide(f.pose, f.pose === 'idle' || f.pose === 'walk' ? Math.floor(f.t * 9) : f.atkFrame, f.pal);
      g.save();
      g.translate(Math.round(f.x), Math.round(GY - f.y));
      const Z = 1.22;
      const pop = G.hitstop > 0 && f.attack ? 1.075 : 1;
      const squash = G.hitstop > 0 && f.hitstun > 0 ? .92 : 1;
      g.scale(f.facing * Z * pop, Z * squash);
      g.imageSmoothingEnabled = false;
      g.drawImage(img, -SP().CX, -SP().FOOT);
      if (f.meter >= 100) {
        g.globalCompositeOperation = 'screen'; g.globalAlpha = .28 + Math.sin(G.t * 10) * .1;
        g.drawImage(img, -SP().CX - 1, -SP().FOOT); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      g.restore();
    });
    G.shots.forEach(s => F.orb(s.x, s.y, s.dir, s.t, s.owner === 'p' ? '#8fd8ff' : '#ff9a8a'));
    F.drawFront();
  }
  function drawHUD() {
    const P = G.p, E = G.e, d = G.d;
    R(0, 0, VW, 54, 'rgba(6,10,24,.98)'); R(0, 52, VW, 2, 'rgba(130,170,255,.35)');
    const ti = tierOf(d.lp), tc = TIERS[ti].col;
    T('Lv.' + d.level, 12, 14, 9, '#8b9bc0');
    T('吴铭玄', 12, 28, 13, '#fff', 'left', true);
    T(TIERS[ti].short, 74, 28, 9, tc, 'left', true);
    T(G.rival.name.slice(0, 11), VW - 12, 28, 12, '#ffd0d8', 'right', true);
    T(G.diff.en + ' / ' + G.diff.name + ' · ' +
      (G.mode === 'match' ? '排位' : G.mode === 'story' ? '剧情' : G.mode === 'challenge' ? '约战' : '训练'),
      VW - 12, 14, 9, G.diff.col, 'right', true);
    function bar(x, w, val, shown, max, col, rev) {
      const a = clamp(shown / max, 0, 1), b = clamp(val / max, 0, 1);
      R(x, 32, w, 11, '#1a2338');
      if (rev) { R(x + w - w * a, 33, w * a, 9, '#d9c8a8'); R(x + w - w * b, 33, w * b, 9, col);
                 R(x + w - w * b, 33, w * b, 2, 'rgba(255,255,255,.28)'); }
      else { R(x, 33, w * a, 9, '#d9c8a8'); R(x, 33, w * b, 9, col);
             R(x, 33, w * b, 2, 'rgba(255,255,255,.28)'); }
      R(x, 32, w, 1, 'rgba(130,170,255,.5)');
    }
    bar(12, 224, P.hp, P.hpShown, P.maxhp, '#5fbf7a', false);
    bar(VW - 236, 224, E.hp, E.hpShown, E.maxhp, '#e2564d', true);
    /* 破防条 / 气槽 */
    function thin(x, w, v, col, rev) {
      R(x, 45, w, 4, 'rgba(255,255,255,.08)');
      const q = clamp(v, 0, 1);
      R(rev ? x + w - w * q : x, 45, w * q, 4, col);
    }
    thin(12, 120, P.guard / 100, P.guardBreak > 0 ? '#ff6a7a' : '#7fe0f0', false);
    thin(VW - 132, 120, E.guard / 100, E.guardBreak > 0 ? '#ff6a7a' : '#7fe0f0', true);
    T('GUARD', 136, 49, 7, '#5f8fa8');
    T('GUARD', VW - 136, 49, 7, '#5f8fa8', 'right');
    thin(160, 100, P.meter / 100, P.meter >= 100 ? '#ffd25a' : '#6ab0ff', false);
    thin(VW - 260, 100, E.meter / 100, '#e2564d', true);
    T(P.meter >= 100 ? 'MAX READY' : 'POW ' + Math.floor(P.meter), 264, 49, 8, P.meter >= 100 ? '#ffd25a' : '#8b9bc0');
    /* 计时 */
    R(VW / 2 - 26, 4, 52, 42, 'rgba(12,20,42,.95)'); R(VW / 2 - 26, 4, 52, 2, '#ffd25a');
    T(String(Math.ceil(G.time)).padStart(2, '0'), VW / 2, 33, 24, '#fff', 'center', true);
    T(G.mode === 'match' ? 'RANKED' : G.mode === 'challenge' ? 'ROOM' : 'TRAINING',
      VW / 2, 44, 7, '#8b9bc0', 'center');
    /* 连击 + 评级 */
    if (P.combo > 1) {
      const gr = P.combo >= 12 ? 'SSS' : P.combo >= 9 ? 'SS' : P.combo >= 7 ? 'S' :
                 P.combo >= 5 ? 'A' : P.combo >= 3 ? 'B' : 'C';
      T(P.combo + '', 26, 104, 40, '#ffd25a', 'left', true);
      T('COMBO  ' + gr, 28, 122, 11, '#fff3c4', 'left', true);
    }
    if (E.combo > 1) { T(E.combo + '', VW - 26, 104, 32, '#ff9a8a', 'right', true);
      T('COMBO', VW - 28, 122, 10, '#fff3c4', 'right', true); }
    /* 状态 */
    if (P.block || P.blockLow) T(P.blockLow ? '蹲防' : '格挡中', 12, VH - 12, 10, '#7fe0f0');
    if (P.guardBreak > 0) T('破防！', 12, VH - 12, 12, '#ff6a7a', 'left', true);
    if (P.air) T('AIR', 84, VH - 12, 9, '#b59bff');
    if (G.story) T('剧情条件 · ' + G.story.condText, VW / 2, VH - 10, 9, '#ffd25a', 'center', false, .85);
    const hh = hist.slice(-7).map(x => ({ f: '→', b: '←', d: '↓', u: '↑' }[x.n] || x.n)).join(' ');
    if (hh) T(hh, VW - 12, VH - 12, 10, '#8b9bc0', 'right', false, .7);
  }
  function drawVS() {
    const d = G.d, ti = tierOf(d.lp);
    R(0, 0, VW, VH, 'rgba(4,8,20,.86)');
    for (let i = 0; i < 5; i++) R(0, 70 + i * 46, VW, 1, 'rgba(130,170,255,.10)');
    g.imageSmoothingEnabled = false;
    const A = SP().get('idle', 2, SP().WMX), B = SP().get('idle', 2, G.e.pal);
    g.save(); g.translate(168, 236); g.scale(1.5, 1.5); g.drawImage(A, -SP().CX, -SP().FOOT); g.restore();
    g.save(); g.translate(472, 236); g.scale(-1.5, 1.5); g.drawImage(B, -SP().CX, -SP().FOOT); g.restore();
    T('吴铭玄', 168, 272, 15, '#fff', 'center', true);
    T(TIERS[ti].name, 168, 290, 10, TIERS[ti].col, 'center');
    T(G.rival.name.slice(0, 10), 472, 272, 15, '#fff', 'center', true);
    T(G.diff.en + ' · ' + G.diff.name, 472, 290, 11, G.diff.col, 'center', true);
    T('VS', VW / 2, 168, 62, '#ffd25a', 'center', true);
    T('MATCH START', VW / 2, 196, 12, '#c3bfff', 'center', true);
    if (G.story) {
      R(60, 300, VW - 120, 32, 'rgba(8,14,32,.8)');
      T('剧情 ' + G.story.no + ' · ' + G.story.title, VW / 2, 313, 11, '#ffd25a', 'center', true);
      T(G.story.condText, VW / 2, 326, 9, '#8b9bc0', 'center');
      T(G.story.before.slice(0, 34), VW / 2, 340, 9, '#c3bfff', 'center');
      T(G.diff.en + ' · ' + G.diff.perks.join(' / '), VW / 2, 354, 8, G.diff.col, 'center');
    } else {
      T(G.stage.name, VW / 2, 318, 10, '#8b9bc0', 'center');
      T(G.diff.en + ' · ' + G.diff.perks.join(' / '), VW / 2, 334, 8, G.diff.col, 'center');
    }
  }
  function draw() {
    if (!G) return;
    const F = FX();
    g.save();
    const sh = F.shake;
    if (sh > .1) g.translate(rnd(-sh, sh), rnd(-sh * .5, sh * .5));
    g.imageSmoothingEnabled = false;
    drawBackground(G.stage);
    drawFighters();
    drawHUD();
    if (G.intro > 0) drawVS();
    if (G.msgT > 0 && G.msg) {
      T(G.msg, VW / 2 + 2, 132 + 2, 38, '#8a2b20', 'center', true, .6);
      T(G.msg, VW / 2, 130, 38, '#ffd25a', 'center', true);
    }
    if (G.over) {
      R(0, VH / 2 - 34, VW, 68, 'rgba(8,12,28,.74)');
      T(G.result && G.result.why === 'K.O.' ? 'K.O.' : 'TIME UP', VW / 2 + 2, VH / 2 + 14, 44, '#8a2b20', 'center', true, .7);
      T(G.result && G.result.why === 'K.O.' ? 'K.O.' : 'TIME UP', VW / 2, VH / 2 + 12, 44, '#ffd25a', 'center', true);
    }
    F.drawScreen();
    g.restore();
    updatePads();
  }
  function loop(ts) {
    if (!active) return;
    const dt = Math.min(Math.max((ts - last) / 1000 || .016, 0), .05); last = ts;
    if (ui.screen === 'fight') { update(dt); draw(); }
    else if (ui.screen === 'menu' && $('kfHeroArt')) {
      const t = ts / 1000;
      if (!loop._ha || t - loop._ha > .06) { drawHeroArt(); loop._ha = t; }
    }
    raf = requestAnimationFrame(loop);
  }

  /* ================= 生命周期 ================= */
  function drawPortrait() {
    if (!portrait || !SP()) return;
    const c = portrait.getContext('2d'); c.imageSmoothingEnabled = false;
    const w = portrait.width, h = portrait.height;
    c.clearRect(0, 0, w, h);
    const img = SP().get('idle', 2, SP().WMX), k = Math.min(w / SP().W, h / SP().H) * .98;
    c.drawImage(img, (w - SP().W * k) / 2, h - SP().H * k, SP().W * k, SP().H * k);
  }
  /* 街机选人画面的大立绘：红色径向光 + 斜向速度线 + 火焰光柱 + 挥拳帧 + 火星 */
  function drawHeroArt() {
    const c0 = $('kfHeroArt'); if (!c0 || !SP()) return;
    const c = c0.getContext('2d'), w = c0.width, h = c0.height;
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, w, h);
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;

    /* 红色径向光 */
    /* v3.18.7：赤金背光（红色主调） */
    const gr = c.createRadialGradient(w * .5, h * .56, 6, w * .5, h * .56, w * .82);
    gr.addColorStop(0, 'rgba(255,70,50,.36)'); gr.addColorStop(.40, 'rgba(180,24,28,.20)');
    gr.addColorStop(.78, 'rgba(255,190,90,.08)'); gr.addColorStop(1, 'rgba(8,8,12,0)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);

    /* 斜向速度线（街机标题画面那种冲击线） */
    c.save(); c.translate(w / 2, h / 2); c.rotate(.34);
    for (let i = -14; i <= 14; i++) {
      const y = i * 17, a = .035 + (i % 3 === 0 ? .075 : 0);
      c.fillStyle = i % 4 === 0 ? 'rgba(255,207,63,' + a + ')' : 'rgba(130,210,255,' + a + ')';
      c.fillRect(-w, y, w * 2, i % 2 ? 1 : 2);
    }
    c.restore();

    /* 背后火焰光柱 */
    c.fillStyle = 'rgba(255,74,52,.11)';
    c.beginPath(); c.moveTo(w * .5, 4); c.lineTo(w * .16, h); c.lineTo(w * .84, h); c.closePath(); c.fill();
    /* 金色内芯光柱 */
    c.fillStyle = 'rgba(255,210,120,.075)';
    c.beginPath(); c.moveTo(w * .5, 22); c.lineTo(w * .43, h); c.lineTo(w * .57, h); c.closePath(); c.fill();

    /* 地面：金色台座环 */
    c.strokeStyle = 'rgba(255,150,110,.5)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(w / 2, h - 26, 84, 13, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(255,150,110,.12)';
    c.beginPath(); c.ellipse(w / 2, h - 26, 84, 13, 0, 0, Math.PI * 2); c.fill();

    /* v3.18.5：大立绘随所选模式换动作帧，并带轻微呼吸缩放（参考里立绘是静态的） */
    const tab = (PC.KOFLobby && PC.KOFLobby.tab) || 'match';
    const POSE = { match: ['wave', 5], challenge: ['hp', 4], story: ['super', 7],
      rank: ['win', 2], grow: ['idle', 2] }[tab] || ['wave', 5];
    const breathe = 1 + .012 * Math.sin(t * 1.7);
    const img = SP().get(POSE[0], POSE[1], SP().WMX), k = w / SP().W * 1.62 * breathe;
    c.save(); c.translate(w / 2, h - 8);
    c.scale(k, k); c.drawImage(img, -SP().CX, -SP().FOOT); c.restore();
    /* 双侧轮廓光：冷蓝 / 暖橙 */
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .16;
    c.translate(w / 2 - 3, h - 8); c.scale(k, k);
    c.drawImage(img, -SP().CX, -SP().FOOT); c.restore();
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .20;
    c.translate(w / 2 + 4, h - 8); c.scale(k, k);
    c.drawImage(img, -SP().CX, -SP().FOOT); c.restore(); c.globalAlpha = 1;

    /* 火星粒子 */
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + t * .42, rr = 62 + (i % 6) * 15;
      const x = w / 2 + Math.cos(a) * rr, y = h * .58 + Math.sin(a) * rr * .8;
      c.globalAlpha = .22 + .4 * Math.abs(Math.sin(t * 2.2 + i));
      c.fillStyle = i % 3 ? '#ff6a45' : '#ffd25a';
      c.fillRect(Math.round(x), Math.round(y), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
    }
    c.globalAlpha = 1;

    /* 底部渐隐，融进黑底 */
    const fade = c.createLinearGradient(0, h - 54, 0, h);
    fade.addColorStop(0, 'rgba(12,3,6,0)'); fade.addColorStop(1, 'rgba(12,3,6,.92)');
    c.fillStyle = fade; c.fillRect(0, h - 54, w, 54);
  }
  function open() {
    if (active) return;
    wrap = $('kofOverlay'); cv = $('kfCanvas'); portrait = $('kfPortrait');
    if (!wrap || !cv) return;
    g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    wrap.classList.remove('hidden'); wrap.setAttribute('aria-hidden', 'false');
    active = true; ui = { screen: 'menu', tab: ui.tab || 'match' };
    $('kfFight').classList.add('hidden'); $('kfResult').classList.add('hidden');
    $('kfMenu').classList.remove('hidden');
    const help = $('help');
    if (help && !help.classList.contains('hidden')) { help.classList.add('hidden'); wrap._help = 1; }
    $('kfExit').onclick = close;
    const sb = $('kfStartBtn');
    if (sb && !sb._bound) { sb._bound = 1; sb.onclick = () => openRivalPick(); }
    const rpc = $('kfRpClose');
    if (rpc && !rpc._bound) { rpc._bound = 1; rpc.onclick = closeRivalPick; }
    closeRivalPick();
    /* 点浮层外的空白处也能关掉 */
    const rpx = $('kfRivalPick');
    if (rpx && !rpx._bound) { rpx._bound = 1; rpx.addEventListener('pointerdown', e => {
      if (e.target === rpx) closeRivalPick();
    }); }
    document.addEventListener('keydown', onDown, true);
    document.addEventListener('keyup', onUp, true);
    document.addEventListener('keydown', onMenuKey);
    if (!padsBound) { bindPads(); padsBound = true; }
    renderMenu(); drawPortrait(); drawHeroArt();
    try { PC.Orientation && PC.Orientation.hide && PC.Orientation.hide(); } catch (e) {}
    last = performance.now(); raf = requestAnimationFrame(loop);
    if (PC.KOFLobby && PC.KOFLobby.start) { try { PC.KOFLobby.start(); } catch (e) { } }
    kofBgm('kof.menu');
  }
  function close() {
    if (!active) return;
    active = false; cancelAnimationFrame(raf); keys = {}; buf = []; G = null;
    clearInterval(queueT); queueT = null;
    document.removeEventListener('keydown', onDown, true);
    document.removeEventListener('keyup', onUp, true);
    document.removeEventListener('keydown', onMenuKey);
    if (wrap) { wrap.classList.add('hidden'); wrap.setAttribute('aria-hidden', 'true');
      if (wrap._help) { const h = $('help'); h && h.classList.remove('hidden'); } }
    try { PC.Orientation && PC.Orientation.sync && PC.Orientation.sync(); } catch (e) {}
    $('kfFight').classList.add('hidden'); $('kfResult').classList.add('hidden');
    if (PC.KOFLobby && PC.KOFLobby.stop) { try { PC.KOFLobby.stop(); } catch (e) { } }
    kofBgmRelease();          // 退出机台，恢复按场景本该播放的曲子
  }

  PC.KOF = {
    open, close, startFight, backToMenu, renderMenu, startQueue, load, save, power, build,
    get active() { return active; }, get game() { return G; }, get ui() { return ui; },
    get keys() { return keys; },
    RIVALS, SKILLS, EQUIPS, STATS, MOVES, TIERS, DIFFS, QUESTS, STORY, tierOf, questAdd, storyCheck, storyUnlocked,
    drawHeroArt, renderQuickBar, openRivalPick, closeRivalPick, rivalPickOpen, renderRivalPick,
    _tick: dt => { if (G) { update(dt); draw(); } },
    _key: (k, down) => onKey({ key: k, preventDefault() {} }, down),
    _hit: (who, move, dmg) => { if (G) hit(G[who], G[who === 'p' ? 'e' : 'p'], MOVES[move], dmg); },
    _end: win => { if (G) endFight(win, 'K.O.'); }
  };
})();
