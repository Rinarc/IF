/* ================================================================
   fame.js —— 声望等级系统（v3.4.0）
   · 「声望」不再是一个裸数值：d.fame 变成声望经验，等级由累计经验换算
   · 一级一级所需经验严格递增：need(L) = 4 + L + ⌊L²/300⌋
   · 最高 100 级；每升一级自动发一批道具，等级越高奖励越厚
   · 旧存档的 d.fame 直接当经验起点，平滑续上，不丢进度
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const MAX = 100;

  /* 从 L 级升到 L+1 级所需经验：L 每加 1，需求至少加 1，严格逐级递增 */
  function need(L) {
    if (L >= MAX) return Infinity;
    return 4 + L + Math.floor(L * L / 300);
  }
  /* 到第 L 级所需的累计经验；TOTAL[1] = 0 */
  const TOTAL = [0, 0];
  for (let L = 2; L <= MAX; L++) TOTAL[L] = TOTAL[L - 1] + need(L - 1);

  function levelOf(exp) {
    const e = Math.max(0, Math.floor(exp || 0));
    let lo = 1, hi = MAX;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (TOTAL[mid] <= e) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  /* ---------------- 每级道具奖励 ----------------
     基础池按等级轮换；3 / 5 / 10 / 25 级叠加；50 / 100 级给大件。
     全部只发真实存在的 PC.ITEMS，缺 id 自动跳过。 */
  const BASE = [
    ['water', 1], ['onigiri', 1], ['postcard', 1], ['charm', 1],
    ['newsPaper', 1], ['chips', 1], ['pen', 1], ['keyring', 1],
    ['comic', 1], ['atlas', 1], ['wristBand', 1], ['blueCoffee', 1],
    ['beer', 1], ['stationery', 1], ['skewer', 1]
  ];
  function rewardFor(L) {
    const out = [];
    const push = (id, n) => out.push([id, n || 1]);
    push(BASE[(L - 2) % BASE.length][0], BASE[(L - 2) % BASE.length][1]);
    if (L % 3 === 0) push('postcard', 2);
    if (L % 5 === 0) push('nightCoupon', 1);
    if (L % 10 === 0) { push('cake', 1); push('bbqSet', 1); }
    if (L % 25 === 0) push('earphone', 1);
    if (L === 50) push('iceJacket', 1);
    if (L === 75) push('sneaker', 1);
    if (L === 100) push('phone15', 1);
    return out.filter(r => PC.ITEMS && PC.ITEMS[r[0]]);
  }
  function rewardText(L) {
    return rewardFor(L).map(r => {
      const it = PC.ITEMS[r[0]];
      return it.name + (r[1] > 1 ? ' ×' + r[1] : '');
    }).join('、');
  }

  const F = PC.Fame = {
    MAX,
    need,
    total: L => TOTAL[Math.max(1, Math.min(MAX, L))],
    levelOf,
    level(d) { return levelOf((d || St.d()).fame); },
    ensure(d) {
      d = d || St.d();
      if (!d.fameLevel) d.fameLevel = 1;
      if (!Array.isArray(d.fameLog)) d.fameLog = [];
      return d;
    },
    progress(d) {
      d = this.ensure(d);
      const exp = Math.max(0, Math.floor(d.fame || 0));
      const L = Math.min(MAX, levelOf(exp));
      const base = TOTAL[L];
      const req = L >= MAX ? 0 : need(L);
      return {
        level: L, exp: exp - base, need: req, total: exp,
        pct: L >= MAX ? 1 : Math.min(1, (exp - base) / Math.max(1, req)),
        maxed: L >= MAX,
        nextReward: L >= MAX ? '已满级' : rewardText(L + 1),
        lastReward: d.fameLog.length ? d.fameLog[0] : null
      };
    },
    /* 发一级奖励：直接写背包，不逐件 save；跨多级时由 check() 末尾统一落盘 */
    grant(d, L) {
      const names = [];
      d.bag = d.bag || {};
      rewardFor(L).forEach(r => {
        d.bag[r[0]] = (d.bag[r[0]] || 0) + r[1];
        names.push(PC.ITEMS[r[0]].name + (r[1] > 1 ? ' ×' + r[1] : ''));
      });
      d.fameLog.unshift({
        level: L, items: names,
        t: 'D' + d.day + ' ' + (St.timeStr ? St.timeStr() : '')
      });
      if (d.fameLog.length > 30) d.fameLog.length = 30;
      return names;
    },
    /* 在 St.change('fame', +n) 之后调用：补发所有跨过的等级 */
    check(d) {
      d = this.ensure(d);
      const L = Math.min(MAX, levelOf(d.fame));
      if (L <= d.fameLevel) return null;
      const gained = [];
      for (let k = d.fameLevel + 1; k <= L; k++) {
        const names = this.grant(d, k);
        gained.push({ level: k, items: names });
      }
      d.fameLevel = L;
      const last = gained[gained.length - 1];
      const txt = gained.length > 1
        ? '⭐ 声望连升 ' + gained.length + ' 级 → Lv.' + L + '！获得 ' + last.items.join('、')
        : '⭐ 声望升到 Lv.' + L + '！获得 ' + last.items.join('、');
      St.logMsg(txt);
      try { PC.UI && PC.UI.toast(txt); PC.Audio && PC.Audio.sfx('ach'); } catch (e) {}
      St.save();   // 整批奖励一次落盘
      return { level: L, gained, msg: txt };
    },
    rewardText
  };
})();
