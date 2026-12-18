/* ==================================================================
   sms-notify.js —— v3.18.21 · 来短信提示 + 版本更新自动发信
   · 任意一条新短信进来，屏幕右侧滑出一张「来信卡」：发件人 / 摘要 / 查看，
     带提示音与轻微震动，几秒后自己收起；点「查看」直接进手机信息 App。
   · 版本号变了（或第一次见到这台存档）就自动往收件箱发一条
     「本版更新内容」短信，正文就是这轮的更新日志，玩家不会错过新内容。
   · 已发过哪个版本记在存档 d.smsVersion，跟着存档导出导入走；
     升级 / 导入旧存档后版本号不同，会再发一次新版内容。
   API：PC.SmsNotify.notify(item) / checkUpdate() / notes()
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const $ = id => document.getElementById(id);
  let hideTimer = 0, lastItem = null;

  function notes() {
    const T = PC.Title || {};
    const list = (Array.isArray(T.RELEASE) && T.RELEASE.length) ? T.RELEASE :
      (Array.isArray(T.UPDATES) ? T.UPDATES.slice(0, 8) : []);
    return list.map(s => String(s).replace(/^◆\s*/, '· '));
  }
  function ver() { return (PC.Title && PC.Title.VER && PC.Title.VER.v) || (PC.VERSION && PC.VERSION.v) || ''; }

  /* ---------- 右侧来信卡 ---------- */
  function notify(item) {
    const el = $('smsToast'); if (!el) return false;
    item = item || {};
    lastItem = item;
    const from = item.from || '新信息', text = String(item.text || '').replace(/\s+/g, ' ');
    const f = $('smsToastFrom'), t = $('smsToastText');
    if (f) f.textContent = from;
    if (t) t.textContent = text.slice(0, 42) + (text.length > 42 ? '…' : '');
    el.classList.remove('hidden', 'out'); void el.offsetWidth;
    el.classList.add('in');
    try { PC.Audio.sfx('screen'); setTimeout(() => PC.Audio.sfx('pickup'), 120); } catch (e) { }
    try { if (navigator.vibrate) navigator.vibrate([18, 60, 18]); } catch (e) { }
    clearTimeout(hideTimer);
    hideTimer = setTimeout(dismiss, 6200);
    return true;
  }
  function dismiss() {
    const el = $('smsToast'); if (!el) return;
    el.classList.remove('in'); el.classList.add('out');
    setTimeout(() => el.classList.add('hidden'), 300);
  }
  function openSMS() {
    dismiss();
    try { PC.Audio.sfx('click'); } catch (e) { }
    if (PC.Phone && PC.Phone.open) PC.Phone.open('sms');
  }

  /* ---------- 版本更新短信 ---------- */
  function checkUpdate() {
    const St = PC.State;
    if (!St || !St.d || !PC.Phone || !PC.Phone.receiveSMS) return false;
    const d = St.d(), v = ver();
    if (!v || d.smsVersion === v) return false;
    const list = notes();
    const text = '【' + v + ' 更新送达】\n' +
      (list.length ? list.join('\n') : '街区又有新东西了，去逛逛吧。') +
      '\n—— 无限極人生 · 街区快讯';
    const item = {
      from: '无限極人生 · 街区快讯', avatar: '✉', tag: '版本更新',
      title: v + ' 更新内容', text, ver: v
    };
    d.smsVersion = v;
    St.save();
    PC.Phone.receiveSMS(item);
    /* receiveSMS 已经弹过一次提示，这里只记状态，不重复弹 */
    return true;
  }

  /* 进游戏（片头 / 标题页之后）再检查，免得标题画面上飘一张来信卡 */
  function waitForGame() {
    const appEl = $('app');
    const ready = PC.Main && PC.Main.started && appEl &&
      !appEl.classList.contains('opening-active') && !appEl.classList.contains('opening-fade');
    if (ready) { setTimeout(checkUpdate, 700); return; }
    setTimeout(waitForGame, 400);
  }
  function boot() {
    const el = $('smsToast'); if (!el) return;
    const btn = $('smsToastOpen');
    if (btn) btn.addEventListener('click', openSMS);
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('.sms-t-body')) openSMS(); });
    waitForGame();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  PC.SmsNotify = { notify, dismiss, openSMS, checkUpdate, notes, get lastItem() { return lastItem; } };
})();
