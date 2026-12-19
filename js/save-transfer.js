/* ==================================================================
   save-transfer.js —— v3.18.21 · 存档转移「全量打包」
   问题：主存档 shuguanglu-pixel-city-v1 只是一个 localStorage 键，
   但探索迷雾、曲库覆盖、拳皇战绩、篮球进度、剧情成绩各自另存了一个键，
   老版导出只带主存档，换设备后这些全丢（看起来就像「用户名 / 雪人没带过来」）。
   做法：把散落的键一起收进存档的 extras，导入时一并写回；
   导入前连主存档与 extras 一起备份，「恢复导入前的进度」也能全量撤回。
   API：
     PC.SaveTransfer.KEYS / snapshot() / restore(extras)
     backup() / restoreBackup() / inventory(d)
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const SAVE_KEY = (PC.CFG && PC.CFG.SAVE_KEY) || 'shuguanglu-pixel-city-v1';
  const BK = SAVE_KEY + '_extras_backup';

  /* 每项写清是什么，方便在手机设置页里给玩家看「这一包都带了什么」 */
  const KEYS = [
    { k: 'pixel-city-explored-v1', label: '街区探索迷雾' },
    { k: 'pixel-city-music-v1', label: '曲库链接覆盖' },
    { k: 'pixel-city-kof-v1', label: '拳皇战绩' },
    { k: 'pixel-city-bball-progress-v1', label: '篮球场进度' },
    { k: 'story.hamster', label: '剧情单曲解锁' }
  ];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) { } }

  function snapshot() {
    const o = {};
    KEYS.forEach(x => { const v = get(x.k); if (v !== null && v !== undefined) o[x.k] = v; });
    return o;
  }
  function restore(extras) {
    const o = extras && typeof extras === 'object' ? extras : {};
    KEYS.forEach(x => {
      if (typeof o[x.k] === 'string' && o[x.k]) put(x.k, o[x.k]);
      else del(x.k);   // 老存档没有这些项时清掉本机残留，免得新旧混在一起
    });
    return snapshot();
  }
  /* 导入前备份：主存档 + 散落键，一起存一个 JSON */
  function backup() {
    try {
      localStorage.setItem(BK, JSON.stringify({ main: get(SAVE_KEY), extras: snapshot() }));
    } catch (e) { }
  }
  function restoreBackup() {
    let o = null;
    try { o = JSON.parse(get(BK) || 'null'); } catch (e) { }
    if (!o) return false;
    if (typeof o.main === 'string') put(SAVE_KEY, o.main);
    restore(o.extras);
    return true;
  }
  function hasBackup() {
    try { return !!JSON.parse(get(BK) || 'null'); } catch (e) { return false; }
  }
  /* 主存档里那些「后来才加的字段」也算清点项目，一眼看出有没有带过来 */
  function inventory(d) {
    d = d || (PC.State && PC.State.d && PC.State.d()) || {};
    const p = d.phone || {};
    const one = (label, ok, n) => ({ label, ok: !!ok, n: n === undefined ? (ok ? 1 : 0) : n });
    return [
      one('自定义主角名', d.identity && d.identity.name, 1),
      one('堆过的雪人', (d.snowmen || []).length, (d.snowmen || []).length),
      one('落华城店内见闻', d.lhi && Object.keys(d.lhi.seen || {}).length,
        d.lhi ? Object.keys(d.lhi.seen || {}).length : 0),
      one('三天天气预报', (d.forecast || []).length, (d.forecast || []).length),
      one('手机短信', (p.sms || []).length, (p.sms || []).length),
      one('相册照片', (p.album || []).length, (p.album || []).length),
      one('我发过的帖子', (p.fav || []).length, (p.fav || []).length),
      one('身体状态', !!d.body, 1),
      one('房产与租收', !!(d.estate && d.estate.owned), (d.estate && d.estate.owned || []).length),
      one('剧情进度', !!(d.story && Object.keys(d.story).length), Object.keys(d.story || {}).length)
    ];
  }
  PC.SaveTransfer = { KEYS, SAVE_KEY, snapshot, restore, backup, restoreBackup, hasBackup, inventory };
})();
