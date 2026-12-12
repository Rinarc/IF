/* ================================================================
   virtualland.js —— v3.17.2 · 虚拟实体实非虚（剧情数据与音乐档位）
   · v3.17.0：场景 id、剧情状态结构、一个专属音乐档位
   · v3.17.1：对白 / 选项 / 整曲播放 / 结局奖励已由 virtualland-story.js 接线
   · v3.17.2：奖励单曲「通关前锁定」——曲库里不出现、点不响、不剧透
   · 始终不动用户版 music.js / music-extra.js（逐字节一致）
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const M = PC.Music;

  /* 用户指定的文件名；剧本正文里写作 I_m_a_little_hamster.mp3，
     两个名字都登记在案，通关后在手机曲库里「填链接」可以随手换过去。 */
  const HAMSTER = 'music/I_am_a_little_hamster.mp3';
  const HAMSTER_ALT = 'music/I_m_a_little_hamster.mp3';
  const KEY = 'story.hamster';

  /* v3.18.4：所有档位定义统一放在 js/music-slots.js 里，这里只按 key 取。
     现场环境音常驻；奖励单曲带 locked，通关前不注册进曲库（保持不剧透）。 */
  const SLOTS = PC.MusicSlots;
  const LIVE_SLOT = (SLOTS && SLOTS.get('livehouse')) || {
    key: 'livehouse', name: '阿弦的地下 Livehouse · 现场', group: '剧情', src: '',
    hint: '预留：破音响 / 闷热现场环境音，留空则静默'
  };
  const REWARD_SLOT = (SLOTS && SLOTS.get(KEY)) || {
    key: KEY, name: '我是一只小仓鼠 · 豆沙包先生', group: '剧情', src: HAMSTER,
    hint: '《虚拟实体实非虚》结局奖励 · 通关后才出现在曲库'
  };

  function pushSlot(s) {
    if (M && Array.isArray(M.slots) && !M.slots.find(q => q.key === s.key)) M.slots.push(s);
  }
  pushSlot(LIVE_SLOT);          // 现场槽位常驻；奖励槽位走 revealHamster()

  /* 剧情状态：v3.17.0 只预留结构，v3.17.1 起真正落盘。
     step = 已完成章节数（0→7），seen = 看过的段落 id，choices = 两处 A/B，
     mind = 剧本里那句「心态值」，cue = 「稍后再看」留下的续播锚点。 */
  function ensure(d) {
    if (!d.story) d.story = {};
    if (!d.story.vl) d.story.vl = {};
    const f = d.story.vl;
    /* 兼容 v3.17.0 的 seen:false（布尔）以及缺字段的旧存档 */
    if (!Array.isArray(f.seen)) f.seen = [];
    if (typeof f.step !== 'number') f.step = 0;
    if (!f.choices || typeof f.choices !== 'object') f.choices = {};
    if (typeof f.mind !== 'number') f.mind = 70;
    if (typeof f.cue !== 'string') f.cue = '';
    /* v3.18.3：区分「游戏退出时没播完」与「玩家主动点稍后再看」。
       前者重开自动接着播，后者只留在回想/门口等玩家自己点。 */
    /* 老存档没有这个字段：只要还搁着一段，就当作「退出时没播完」接回来 */
    if (typeof f.autoResume !== 'boolean') f.autoResume = !!f.cue;
    if (typeof f.likedIt !== 'boolean') f.likedIt = false;
    if (typeof f.reward !== 'boolean') f.reward = false;
    if (typeof f.demoHeard !== 'boolean') f.demoHeard = false;
    if (typeof f.done !== 'boolean') f.done = false;
    return f;
  }

  const VL = PC.VL = {
    VER: 'v3.17.2',
    SHOP: 'y_virtualland',
    STAGE: 'livehouse',
    MUSIC: {
      /* 取总表里填的路径：你在 music-slots.js 改了文件名，剧情里整曲播完也跟着变 */
      get hamster() { const s = SLOTS && SLOTS.get(KEY); return (s && s.src) || HAMSTER; },
      hamsterAlt: HAMSTER_ALT, key: KEY,
      shopSlot: 'shop:y_virtualland', liveSlot: 'livehouse'
    },
    ensure,
    state() { try { return ensure(PC.State.d()); } catch (e) { return null; } },

    /* 通关后才把奖励槽位放进曲库；幂等，可在 grantReward / 老存档加载时反复调 */
    revealHamster() {
      if (!this.hasReward()) return false;
      if (SLOTS && SLOTS.reveal) SLOTS.reveal(KEY);
      else pushSlot(REWARD_SLOT);
      return true;
    },
    /* 曲库里此刻是否看得见这首歌（UI / 测试用） */
    hamsterVisible() {
      return !!(M && Array.isArray(M.slots) && M.slots.find(s => s.key === KEY));
    },
    /* 剧情回想 / 结局「打开手机曲库听一听」会调它。
       未通关一律拒绝，且绝不偷偷发奖励。 */
    playHamster() {
      if (!this.hasReward()) {
        try { PC.UI.toast('……曲库里还没有这首歌。先把那段故事走完吧。'); } catch (e) { }
        return { ok: false, msg: '剧情未完成 · 单曲未解锁' };
      }
      if (!M || !M.request) return { ok: false, msg: '配乐模块没加载' };
      this.revealHamster();
      return M.request(KEY);
    },
    hasReward() {
      try {
        const d = PC.State.d();
        return !!(ensure(d).reward || (d.bag && d.bag.hamsterSingle));
      } catch (e) { return false; }
    },
    /* 结局奖励：单曲进背包 + 曲库解锁标记（终章 onEnd 调用） */
    grantReward() {
      try {
        const d = PC.State.d(), f = ensure(d);
        f.reward = true;
        if (PC.State.addItem) PC.State.addItem('hamsterSingle');
        PC.State.save();
        this.revealHamster();          // 通关这一刻，曲库里才出现这首歌
        return true;
      } catch (e) { return false; }
    }
  };

  /* 双保险：就算绕过 UI 直接 request('story.hamster')（或旧存档残留了链接），
     未通关也一律拒绝，不会偷偷把歌放出来。不改用户版 music-player.js。 */
  if (M && typeof M.request === 'function' && !M._vlRequestPatched) {
    M._vlRequestPatched = true;
    const origReq = M.request;
    M.request = function (key) {
      if (key === KEY && !VL.hasReward()) {
        return { ok: false, msg: '这首单曲还没解锁——先把《虚拟实体实非虚》走到结局' };
      }
      return origReq.call(this, key);
    };
  }

  /* 进 Livehouse 时用预留的现场槽位（空则静默），别让大街的歌串进来 */
  if (M && typeof M.resolve === 'function' && !M._vlResolvePatched) {
    M._vlResolvePatched = true;
    const orig = M.resolve;
    M.resolve = function (sceneId, night, weatherId) {
      if (sceneId === VL.STAGE) return 'livehouse';
      return orig.call(this, sceneId, night, weatherId);
    };
  }

  /* 已通关的老存档：进游戏时把奖励槽位补回曲库（幂等）。
     延到下一轮事件循环，确保 State.init() 已跑完。 */
  setTimeout(() => { try { VL.revealHamster(); } catch (e) { } }, 0);

  /* 场景里两处「看一眼」路牌的文案，跟剧本台词对应 */
  if (PC.SIGNS) Object.assign(PC.SIGNS, {
    vlGramophonePoint: {
      t: '老式唱片机 · 现在谁还用唱片机啊',
      body: '木质柜台旁边偏偏摆着一台。开售铃一响，有人刚拿到专辑就迫不及待放了起来。\n「噔噔噔，噔噔噔噔」\n明明歌词幼稚得要命，旋律简单得过分，可它听完竟有一点点洗脑。'
    },
    liveBrokenNote: {
      t: '那个破音',
      body: '阿弦唱得声嘶力竭，中间破了一个音，自己也笑场，台下也笑，然后一起把这一句唱过去。\n「完美不需要被原谅，所以也不会被记住。」\n会心动的，永远是不完美里的那点真。'
    }
  });
})();
