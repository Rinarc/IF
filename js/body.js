/* ==================================================================
   body.js —— v3.18.12 · 身体机制（会饿 / 会瘦 / 会胖 / 会变强壮）
   · 刻意「慢」：只按「天数」结算，不按游戏分钟、更不按现实秒。
     从满到半要整整 3 天不吃东西，玩家不用不停找吃的。
   · hunger 饥饿条：每天 -16.7（100 → 50 恰好 3 天），吃东西回升
   · fat 体脂：吃饱了还吃会慢慢涨；饿了会慢慢掉
   · muscle 肌肉：健身器材练出来；下肢训练累积到档位给移速加成
   · 下肢每满 10 点 +0.01 移速倍率，最多 +0.10（10 档封顶）
   · 体型直接影响主角像素：躯干横向加宽/收窄，默认体型完全不变
   存档字段 d.body，旧存档第一次进入自动补齐，不改动其它系统。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DAY_DRAIN = 16.7;          // 3 天 × 16.7 ≈ 50
  const MAX_TRAIN_PER_DAY = 3;     // 训练也按天限量，不刷
  const MILESTONES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  function def() {
    return {
      hunger: 100, fat: 8, muscle: 0, lower: 0, speedTicks: 0,
      hungerDay: 1, lastEatDay: 1, eatCount: 0,
      trainDay: 0, trainCount: 0, milestones: [], totalTrain: 0, log: []
    };
  }
  function ensure(d) {
    d = d || St.d();
    if (!d.body || typeof d.body !== 'object') d.body = def();
    const b = d.body, f = def();
    for (const k in f) if (!(k in b)) b[k] = f[k];
    if (!Array.isArray(b.milestones)) b.milestones = [];
    if (!Array.isArray(b.log)) b.log = [];
    if (b.hungerDay === 1 && d.day > 1 && b.hunger === 100) b.hungerDay = d.day;
    return b;
  }
  function save() { try { St.save(); } catch (e) { } }

  /* 体型：默认 fat=8 / muscle=0 → widen 恰好 0，历史像素一个不动 */
  function shape() {
    const b = ensure();
    return {
      fat: b.fat, muscle: b.muscle,
      widen: clamp((b.fat - 8) * .006 + b.muscle * .0022, -.12, .30)
    };
  }
  function speedBonus() { return ensure().speedTicks / 100; }
  function speedPct() { return '+' + (ensure().speedTicks).toFixed(0) + '%'; }

  function shapeName() {
    const b = ensure();
    if (b.fat < 3) return '精瘦';
    if (b.fat >= 38) return '圆润';
    if (b.fat >= 26) return '微胖';
    if (b.muscle >= 45) return '健硕';
    if (b.muscle >= 20) return '结实';
    if (b.fat < 6) return '偏瘦';
    return '标准';
  }
  function hungerName() {
    const h = ensure().hunger;
    return h >= 85 ? '饱' : h >= 60 ? '不饿' : h >= 40 ? '有点饿' : h >= 20 ? '饿了' : '饥肠辘辘';
  }

  /* 吃：只有 tag==='food' 的物品算进食；吃饱了还吃更容易长肉 */
  function onEat(itemId) {
    const it = PC.ITEMS && PC.ITEMS[itemId];
    if (!it || it.tag !== 'food') return null;
    const b = ensure(), d = St.d();
    let pw = clamp(((it.eff && it.eff.stamina) || 8) / 10, .8, 3.6);
    const over = b.hunger > 70;
    if (over) pw *= 1.5;
    b.hunger = clamp(b.hunger + 18 + pw * 8, 0, 100);
    b.fat = clamp(b.fat + pw * .55, 0, 100);
    b.lastEatDay = d.day; b.hungerDay = d.day;
    b.eatCount++;
    note('吃了「' + it.name + '」 · 饥饿 ' + Math.round(b.hunger) + (over ? ' · 有点吃撑了' : ''));
    save();
    return { hunger: b.hunger, fat: b.fat, over };
  }

  /* 按天结算（newDay 里调用，一天最多一次，睡觉连跨多天按天数折） */
  function onNewDay(d) {
    const b = ensure(d);
    const days = clamp(d.day - b.hungerDay, 1, 14);
    b.hunger = clamp(b.hunger - DAY_DRAIN * days, 0, 100);
    if (b.hunger < 60) b.fat = clamp(b.fat - 1.4 * days, 0, 100);
    if (b.hunger < 30) b.muscle = clamp(b.muscle - .6 * days, 0, 100);
    b.hungerDay = d.day;
    b.trainCount = 0;
    if (b.hunger < 50) note('第 ' + d.day + ' 天 · ' + hungerName() + '（饥饿 ' + Math.round(b.hunger) + '）');
    save();
    return { days, hunger: b.hunger, fat: b.fat };
  }

  /* 训练：eq 来自 PC.HardwareSport.EQ */
  function train(eq, quality) {
    const b = ensure(), d = St.d();
    if (!eq || !eq.id) return { ok: false, msg: '这台器材还没接好' };
    if (b.trainDay !== d.day) { b.trainDay = d.day; b.trainCount = 0; }
    if (b.trainCount >= MAX_TRAIN_PER_DAY) return { ok: false, msg: '今天已经练了 3 组，明天再来（身体机制按天算）' };
    if (b.hunger < 12) return { ok: false, msg: '太饿了，先吃点东西再练' };
    b.trainCount++; b.totalTrain = (b.totalTrain || 0) + 1;
    /* v3.18.13：小游戏表现决定这一组练得多到位（0.65~1.35） */
    const q = clamp(typeof quality === 'number' ? quality : 1, .5, 1.5);
    b.fat = clamp(b.fat - (eq.fat || 1.2) * q, 0, 100);
    b.muscle = clamp(b.muscle + (eq.muscle || 2) * q, 0, 100);
    b.lower = clamp(b.lower + (eq.lower || 0) * q, 0, 100);
    b.hunger = clamp(b.hunger - 3.5, 0, 100);
    St.applyEff({ stamina: -(eq.sta || 6), mood: 3, fitness: eq.fit || 2 });
    let up = '';
    MILESTONES.forEach(t => {
      if (b.lower >= t && b.milestones.indexOf(t) < 0 && b.speedTicks < 10) {
        b.milestones.push(t); b.speedTicks++;
        up = ' · 下肢达标！移速 ' + speedPct();
      }
    });
    note('练了「' + eq.name + '」 · 肌肉 ' + Math.round(b.muscle) + ' · 下肢 ' + Math.round(b.lower) + up);
    save();
    return {
      ok: true, msg: eq.done || ('一组 ' + eq.name + ' 完成') + up,
      left: MAX_TRAIN_PER_DAY - b.trainCount, up
    };
  }

  function note(s) {
    const b = ensure();
    b.log.unshift({ d: St.d().day, t: s });
    if (b.log.length > 24) b.log.length = 24;
  }
  function info() {
    const b = ensure();
    return {
      hunger: Math.round(b.hunger), fat: +b.fat.toFixed(1), muscle: +b.muscle.toFixed(1),
      lower: +b.lower.toFixed(1), speed: b.speedTicks / 100, speedPct: speedPct(),
      shape: shapeName(), hungerName: hungerName(), lastEatDay: b.lastEatDay,
      eatCount: b.eatCount, totalTrain: b.totalTrain || 0,
      trainLeft: MAX_TRAIN_PER_DAY - (b.trainDay === St.d().day ? b.trainCount : 0),
      nextMilestone: MILESTONES.find(t => b.milestones.indexOf(t) < 0) || null,
      log: b.log.slice(0, 8)
    };
  }

  PC.Body = {
    ensure, def, shape, shapeName, hungerName, info, note,
    speedBonus, speedPct, onEat, onNewDay, train,
    DAY_DRAIN, MAX_TRAIN_PER_DAY, MILESTONES
  };
})();
