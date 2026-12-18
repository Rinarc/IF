/* ==================================================================
   identity.js —— v3.18.17 · 主角自定义名称（全游戏统一身份中枢）
   · 名字存在存档 d.identity.name，导出 / 导入存档会一起带走。
   · 玩家在極刻「个人中心」里改，改完广播 pc:identity：
     HUD 名牌、手机、剧情名牌、玩家卡当场跟着变，不用重开游戏。
   · 没设过名字时一律沿用旧文案（「你」/「我」/「主角」），不破坏原剧本。
   API：
     I.name()        自定义名（没设返回 ''）
     I.has()         是否设过
     I.label(def)    自定义名 || 默认文案
     I.initial()     头像字（自定义名首字 || '我'）
     I.at()          '@' + label('你')
     I.narr(text)    把旁白里的「主角」换成自定义名
     I.set(name)     校验并保存 + 广播，返回 {ok,msg}
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  /* 本文件在 systems.js 之前加载：State 要动态取，不能模块级捕获 */
  const St = {
    d: () => PC.State.d(),
    save: () => PC.State.save(),
    logMsg: m => PC.State.logMsg(m)
  };
  const MAX = 10;
  const $ = id => document.getElementById(id);

  function ensure(d) {
    d = d || (St && St.d());
    if (!d) return { name: '' };
    if (!d.identity || typeof d.identity !== 'object') d.identity = { name: '' };
    if (typeof d.identity.name !== 'string') d.identity.name = '';
    return d.identity;
  }
  function name() { return ensure().name || ''; }
  function has() { return !!name(); }
  function label(def) { return name() || (def === undefined ? '你' : def); }
  function initial() { const n = name(); return n ? Array.from(n)[0] : '我'; }
  function at() { return '@' + label('你'); }
  function narr(text) {
    if (!has() || !text) return text;
    return String(text).replace(/主角/g, name());
  }
  /* 極刻 ID：固定不随改名变，像真账号 */
  function uid(d) {
    const q = ensure(d);
    if (!q.uid) {
      let h = 0, s = String((d && d.day) || 1) + '-' + (d && d.stats ? d.stats.steps : 0) + '-无限極人生';
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      q.uid = 'YK' + String(1000 + h % 8999);
    }
    return q.uid;
  }
  function clean(v) {
    return String(v || '').replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/[<>"'`\\]/g, '').trim().replace(/\s+/g, ' ');
  }
  function set(raw) {
    const v = clean(raw);
    if (!v) return { ok: false, msg: '名字不能为空' };
    const chars = Array.from(v);
    if (chars.length > MAX) return { ok: false, msg: '最多 ' + MAX + ' 个字' };
    if (!/^[\u4e00-\u9fa5a-zA-Z0-9_·\- ]+$/.test(v)) return { ok: false, msg: '只能用中文 / 英文 / 数字 / _ · -' };
    const d = St.d(), q = ensure(d);
    if (q.name === v) return { ok: true, msg: '名字没变', same: true };
    q.name = v;
    q.since = d.day;
    uid(d);
    St.save();
    broadcast(v);
    return { ok: true, msg: '好，以后这条街都叫你「' + v + '」', name: v };
  }
  function reset() {
    const q = ensure(); q.name = ''; St.save(); broadcast('');
    return { ok: true, msg: '恢复成默认称呼' };
  }
  function broadcast(v) {
    try { document.dispatchEvent(new CustomEvent('pc:identity', { detail: { name: v } })); } catch (e) {}
    /* 当场刷新几处常驻显示，不等下一帧 */
    try {
      const el = $('hudName');
      if (el) { el.textContent = v || ''; el.classList.toggle('hidden', !v); }
      if (PC.Phone && PC.Phone.draw && PC.UI && PC.UI.panelOpen &&
          $('panelTitle') && $('panelTitle').textContent.indexOf('手机') >= 0) PC.Phone.draw();
      if (PC.Story && PC.Story.refreshNameplate) PC.Story.refreshNameplate();
      if (PC.VLStory && PC.VLStory.refreshNameplate) PC.VLStory.refreshNameplate();
      if (PC.UI && PC.UI.toast) PC.UI.toast('✎ 名字改好了：' + (v || '默认称呼'));
    } catch (e) {}
    /* 世界也留一句日志，讓「与世界共呼吸」的街區能提到新名字 */
    try {
      if (v && St && St.logMsg) St.logMsg('✎ 主角有了名字：' + v + '，極刻与剧情都改口了');
    } catch (e) {}
  }

  PC.Identity = { ensure, name, has, label, initial, at, narr, uid, clean, set, reset, broadcast, MAX };
})();
