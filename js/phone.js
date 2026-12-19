/* phone.js —— 手机系统 v3.16.0
 *
 * 这一版把「手机」真正做成生活里的那台手机：
 *  · 全机不用系统 emoji：App 图标是彩色圆角方块 + 一个汉字，系统图形用 CSS 画。
 *  · 街区 → 極刻：微博 / 推特式信息流，内容来自 js/social.js 的事件流 + 世界流 + 闲聊流，
 *    玩家干什么、世界发生了什么，上面就有人发什么；玩家也能自己发一条，街区会回帖。
 *  · 主界面冗余面板全部收进手机：配乐、赚钱、兼职、委托、回收、摆摊、银行、成就、
 *    背包、房产、目标、游戏、信息、外卖、相机、相册。
 *  · 新增「顺路」：不再一键瞬移回家，叫一辆顺路车，等一会儿、付点车钱，司机会在楼下按喇叭。
 *  · 新增「上门回收」：不想去街区回收箱，就叫师傅上门；价按 65% 算，另扣运费。
 *  · 相机还原：九宫格、对焦框、闪光灯、前后摄、滤镜、快门动画；拍完直接看大图，
 *    照片以 JPEG 存进存档，相册里能一张张翻回去看、分享到極刻。
 */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, St = PC.State;
  const $ = id => document.getElementById(id);

  /* ---------------- App 表 v3.18.18 ----------------
     图标一律纯 SVG 图形，图标内不再有汉字；桌面下方的 App 名称照常保留。
     ！！图片档位：任意 App 填 img: 'icons/apps/xxx.png' 就改用图片；
        feed（極刻）保持原「極」字不动，等你以后自己做，填 img 即可替换。 */
  const APPS = [
    { id: 'feed',     g: '極', img: '', art: 'feed',    name: '極刻',     color: '#e2564d', desc: '街区正在发生' },
    { id: 'weather',  img: '', art: 'weather',          name: '天气预报', color: '#4b8fb5', desc: '未来三天 · 逐小时 · 预警' },
    { id: 'sms',      img: '', art: 'sms',              name: '信息',     color: '#4fb8a8', desc: '' },
    { id: 'delivery', img: '', art: 'delivery',         name: '外卖',     color: '#ffb347', desc: '送到你所在的地方' },
    { id: 'ride',     img: '', art: 'ride',             name: '顺路',     color: '#7fe0c8', desc: '打辆便车回家' },
    { id: 'earn',     img: '', art: 'earn',             name: '赚钱',     color: '#4caf7d', desc: '兼职 / 委托 / 银行 / 成就' },
    { id: 'pickup',   img: '', art: 'pickup',           name: '回收',     color: '#5b8f6b', desc: '叫师傅上门收废品' },
    { id: 'camera',   img: '', art: 'camera',           name: '相机',     color: '#4fb8a8', desc: '取景 / 滤镜 / 拍完可回看' },
    { id: 'album',    img: '', art: 'album',            name: '相册',     color: '#5b4fb3', desc: '拍过的都在这' },
    { id: 'music',    img: '', art: 'music',            name: '音乐',     color: '#c05b86', desc: '全曲库 · 接管配乐' },
    { id: 'bag',      img: '', art: 'bag',              name: '背包',     color: '#d99b1f', desc: '东西都在这儿' },
    { id: 'estate',   img: '', art: 'estate',           name: '房产',     color: '#9a6b4f', desc: '买 / 搬家 / 收租' },
    { id: 'goals',    img: '', art: 'goals',            name: '目标',     color: '#ffd25a', desc: '等级 / 挑战 / 图鉴' },
    { id: 'games',    img: '', art: 'games',            name: '游戏',     color: '#8fb8ff', desc: '抢金币 / 捞锦鲤' },
    { id: 'settings', img: '', art: 'settings',         name: '设置',     color: '#8f92b5', desc: '声音 / 壁纸' }
  ];
  const DOCK = ['feed', 'delivery', 'camera', 'music'];
  const APP_BY_ID = Object.create(null); APPS.forEach(a => APP_BY_ID[a.id] = a);
  /* 兼容旧存档 / 旧调用：home → ride，feed 仍叫 feed */
  const ALIAS = { home: 'ride', jobs: 'earn' };
  function norm(id) { return ALIAS[id] || id; }

  const RIDERS = ['小齐', '阿阵', '麦妃跑腿', '林景园老李', '无限起程夜班', '92 路顺路骑手'];
  const DRIVERS = [
    { n: '老李', car: '银色小面包', plate: '渊 A·9213', star: '4.9', line: '顺路回林景园，不绕路。' },
    { n: '齐阵夜班', car: '白色两厢', plate: '渊 A·0471', star: '4.8', line: '刚收工，正好往小区那边。' },
    { n: '麦妃跑腿', car: '小电驴带后座', plate: '渊 A·5512', star: '4.7', line: '带件外套，风有点大。' },
    { n: '林景园保安', car: '巡逻电瓶车', plate: '园区 03', star: '5.0', line: '巡逻顺路，捎你到楼下。' },
    { n: '92 路司机', car: '下班公交（空车）', plate: '渊 A·9200', star: '4.6', line: '末班收车，顺路停一站。' }
  ];
  const PICKERS = ['齐阵回收师傅', '老周废品站', '小区收废品的三轮', '骑三轮的阿阵'];
  const FILTERS = [
    { name: '原色', css: 'none' },
    { name: '暖阳', css: 'sepia(.45) saturate(1.35) brightness(1.05)' },
    { name: '夜色', css: 'brightness(.78) hue-rotate(195deg) saturate(1.2)' },
    { name: '黑白', css: 'grayscale(1) contrast(1.22)' }
  ];
  const FEED_TABS = ['推荐', '关注', '同城', '热搜', '我的'];
  /* v3.18.17 全游戏统一身份：没设名字时沿用原来的「我」 */
  const ME = () => (PC.Identity ? PC.Identity.label('我') : '我');
  const MEI = () => (PC.Identity ? PC.Identity.initial() : '我');
  /* 旧帖池保留作「早期街区存档」，只在时间线为空时垫底，不再用作主要刷帖来源 */
  const POSTS = [
    { id: 'p01', u: '曙光路观察员', txt: '92 路今天又停在过街通道口，司机说就等一小会儿，已经二十分钟了。', tag: '街区' },
    { id: 'p02', u: '蓝草咖啡中毒者', txt: 'M-Coffee 蓝草咖啡 7 折是真的，我连喝三天了。', tag: '麦妃咖啡' },
    { id: 'p03', u: '汾阳中学值日生', txt: 'PASS ALL EXAM! 麦芬文具的模拟卷五本装，做完感觉自己能考上任何东西。', tag: '学校' },
    { id: 'p04', u: '住在林景园', txt: '林景园旁边那排小屋真安静，晚上能听见喷泉的水声。', tag: '生活' },
    { id: 'p05', u: '有轨电车司机', txt: '我们真的有轨，两条钢轨竖着夹在游趣和法院中间。', tag: '轨道' }
  ];
  PC.PHONE_POSTS = POSTS;

  /* ---------------- 手机存档 ---------------- */
  function P() {
    const d = St.d();
    if (!d.phone) d.phone = {};
    const p = d.phone;
    const arr = k => { if (!Array.isArray(p[k])) p[k] = []; };
    ['feed', 'seen', 'orders', 'album', 'fav', 'sms', 'rides', 'pickups', 'liked', 'comments'].forEach(arr);
    if (typeof p.wall !== 'number') p.wall = 0;
    if (typeof p.likes !== 'number') p.likes = 0;
    if (typeof p.comments !== 'number') p.comments = 0;
    if (typeof p.shares !== 'number') p.shares = 0;
    if (!p.cam) p.cam = { filter: 0, grid: true, flash: false, facing: 'back', ratio: 0 };
    if (!p.pending) p.pending = null;
    if (!p.pickup) p.pickup = null;
    if (!p.ride) p.ride = null;
    return p;
  }
  function absMin() { const d = St.d(); return d.day * 1440 + d.minute; }
  function fmt(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function menu() {
    const out = [];
    Object.keys(PC.ITEMS).forEach(id => {
      const it = PC.ITEMS[id];
      if (!it || it.tag !== 'food' || it.price > 60) return;
      const shop = (PC.SHOPS || []).find(s => (s.items || []).indexOf(id) >= 0);
      out.push({ id, it, shop: shop ? shop.name : '街区小店', shopId: shop ? shop.id : '' });
    });
    return out;
  }
  function rollFeed() { const ids = POSTS.map(q => q.id); P().feed = ids; St.save(); return ids; }
  function shortScene() {
    const l = (PC.Main && PC.Main.scene) ? PC.Main.scene.label : '曙光路';
    return String(l).split(' / ')[0];
  }

  /* ---------------- 屏幕状态 ---------------- */
  let screen = 'desk';
  let gameKind = 'coins', musicQuery = '', tickCount = 0, camFlashPending = false;
  let feedTab = '推荐', feedLimit = 12, feedTopic = '';
  let view = null;                 // { kind:'photo'|'compose'|'mineDetail', idx, id, attach }
  let locked = false, lastClose = 0, showNotify = false, showControl = false;
  let smsOpen = -1, bright = 1;
  const cc = [false, true, true, true, false, false];

  function open(which) {
    which = norm(which || 'desk');
    screen = (which && APP_BY_ID[which]) ? which : 'desk';
    if (screen === 'feed' && PC.Social) P().feedRead = PC.Social.ensure(St.d()).posts.length;
    locked = Date.now() - lastClose > 20000;
    showNotify = false; showControl = false; smsOpen = -1; view = null;
    if (screen === 'feed' && PC.Social) PC.Social.seed(St.d());
    PC.Audio.sfx('bag');
    draw();
  }
  function toggle() {
    const UI = PC.UI;
    if (UI.panelOpen && $('panelTitle').textContent.indexOf('手机') >= 0) {
      lastClose = Date.now(); UI.closePanel(); return;
    }
    open('desk');
  }
  function go(id) {
    id = norm(id);
    if (screen === 'games' && PC.Play) PC.Play.stopGame();
    screen = APP_BY_ID[id] ? id : 'desk';
    if (screen === 'feed' && PC.Social) P().feedRead = PC.Social.ensure(St.d()).posts.length;
    locked = false; showNotify = false; showControl = false; smsOpen = -1; view = null;
    feedLimit = 12;
    if (screen === 'feed' && PC.Social) PC.Social.seed(St.d());
    PC.Audio.sfx('click');
    draw();
  }

  /* ---------------- 系统外壳（纯 CSS 图形，无 emoji） ---------------- */
  function battLevel() { return Math.max(18, 96 - (Math.floor(absMin() / 40) % 62)); }
  function weekDay(off) { return ['日', '一', '二', '三', '四', '五', '六'][(St.d().day + (off || 0)) % 7]; }
  function glyph(a, cls) {
    let inner = '';
    if (a.img) inner = '<img class="ph-app-img" src="' + U.escape(a.img) + '" alt="">';
    else if (a.id === 'feed') inner = a.g || '極';   /* 極刻图标原样保留，留给玩家自己做 */
    else inner = (PC.PhoneIcons && PC.PhoneIcons.art(a.art)) || '';
    return '<span class="ph-glyph ' + (cls || '') + (inner.indexOf('<svg') >= 0 ? ' svg-mode' : '') +
      '" style="--appc:' + a.color + '">' + inner + '</span>';
  }
  function statusBar() {
    const batt = battLevel();
    return '<div class="ph-status">' +
      '<button class="ph-sb-left" data-ph="notify"><span id="phClock">' + St.timeStr() + '</span></button>' +
      '<div class="ph-sb-right"><span class="ph-signal"><i></i><i></i><i></i><i></i></span>' +
      '<span class="ph-wifi"></span>' +
      '<button class="ph-batt' + (batt < 25 ? ' low' : '') + '" data-ph="control">' +
      '<span class="ph-batt-fill" style="width:' + Math.round(batt / 100 * 19) + 'px"></span></button>' +
      '</div></div>';
  }
  function appBar(a) {
    return '<div class="ph-appbar"><button class="ph-back" data-ph="desk">‹</button>' +
      '<b>' + glyph(a, 'tiny') + ' ' + U.escape(a.name) + '</b>' +
      '<span class="ph-appbar-r">' + U.escape(shortScene()) + '</span></div>';
  }
  function dockHTML() {
    return '<div class="ph-dock">' + DOCK.map(id => {
      const a = APP_BY_ID[id];
      return '<button class="ph-dock-app' + (screen === id ? ' on' : '') +
        '" data-ph="app:' + id + '" style="--appc:' + a.color + '">' +
        glyph(a) + '<small>' + a.name + '</small></button>';
    }).join('') + '</div>';
  }
  function lockHTML() {
    const d = St.d(), w = St.weather(), batt = battLevel();
    const M = PC.Music, manual = M && M.isManual && M.isManual();
    let cards = '<div class="ph-lock-card"><i class="ph-dotg"></i><div><b>' + batt + '%</b><small>电池</small></div></div>' +
      '<div class="ph-lock-card"><i class="ph-sung"></i><div><b>' + U.escape(w.name) + ' ' + St.tempAt() +
      '°C</b><small>' + U.escape(shortScene()) + '</small></div></div>';
    if (manual && M.nowPlaying) {
      const np = M.nowPlaying();
      cards += '<div class="ph-lock-card"><i class="ph-noteg"></i><div><b>' + U.escape(np.name) +
        '</b><small>' + (np.playing ? '正在播放' : '已暂停') + '</small></div></div>';
    }
    return '<div class="ph-lock"><button class="ph-lock-tap" data-ph="unlock"></button>' +
      '<div class="ph-lock-inner"><div class="ph-lock-date">D' + d.day + ' · 周' + weekDay() + '</div>' +
      '<div class="ph-lock-clock" id="phLockClock">' + St.timeStr() + '</div>' +
      '<div class="ph-lock-weather">' + U.escape(w.name) + '　' + St.tempAt() + '°C</div></div>' +
      '<div class="ph-lock-cards">' + cards + '</div>' +
      '<div class="ph-lock-status"><span class="ph-signal"><i></i><i></i><i></i><i></i></span>' +
      '<span class="ph-wifi"></span><span class="ph-batt"><span class="ph-batt-fill" style="width:' +
      Math.round(batt / 100 * 19) + 'px"></span></span></div>' +
      '<div class="ph-lock-quick"><button data-ph="cctorch">手电</button>' +
      '<button data-ph="app:camera">相机</button></div></div>';
  }
  function notifyHTML() {
    const w = St.weather(), batt = battLevel(), p = P();
    const M = PC.Music, manual = M && M.isManual && M.isManual();
    let h = '<div class="ph-overlay"><button class="ph-overlay-bg" data-ph="closeSheets"></button>' +
      '<div class="ph-sheet"><div class="ph-sheet-handle"></div>' +
      '<div class="ph-sheet-date">D' + St.d().day + ' · 周' + weekDay() + '　' + St.timeStr() + '</div>';
    h += '<div class="ph-ncard"><i class="ph-sung"></i><div><b>' + U.escape(w.name) + ' ' + St.tempAt() +
      '°C</b><small>天气 · ' + U.escape(shortScene()) + '</small></div></div>';
    h += '<div class="ph-ncard"><i class="ph-dotg"></i><div><b>' + batt + '%</b><small>电池</small></div></div>';
    if (p.pending) h += '<div class="ph-ncard"><i class="ph-boxg"></i><div><b>外卖在路上</b><small>' +
      U.escape(PC.ITEMS[p.pending.item] ? PC.ITEMS[p.pending.item].name : '订单') + ' · ' + U.escape(p.pending.rider) + '</small></div></div>';
    if (p.pickup) h += '<div class="ph-ncard"><i class="ph-boxg"></i><div><b>回收师傅在路上</b><small>还有 ' +
      Math.max(0, Math.ceil(p.pickup.at - absMin())) + ' 分钟</small></div></div>';
    if (p.ride) h += '<div class="ph-ncard"><i class="ph-carg"></i><div><b>顺路车还有 ' +
      Math.max(0, Math.ceil(p.ride.at - absMin())) + ' 分钟到</b><small>' + U.escape(p.ride.driver.n) + ' · ' +
      U.escape(p.ride.driver.plate) + '</small></div></div>';
    if (manual && M.nowPlaying) {
      const np = M.nowPlaying();
      h += '<div class="ph-ncard"><i class="ph-noteg"></i><div><b>' + U.escape(np.name) + '</b><small>' +
        (np.playing ? '正在播放' : '已暂停') + '</small></div>' +
        '<button class="mini" data-ph="mstop">停止</button></div>';
    }
    h += '<div class="ph-ncard"><i class="ph-clockg"></i><div><b>' + St.timeStr() + '</b><small>时钟</small></div></div>';
    return h + '</div></div>';
  }
  function controlHTML() {
    const M = PC.Music, np = M && M.nowPlaying ? M.nowPlaying() : { volume: .55 };
    const items = [['飞行', '飞行模式'], ['信号', '蜂窝数据'], ['无线', 'Wi-Fi'],
                   ['蓝牙', '蓝牙'], ['静音', '静音'], ['锁定', '方向锁定']];
    let h = '<div class="ph-overlay"><button class="ph-overlay-bg" data-ph="closeSheets"></button>' +
      '<div class="ph-cc"><div class="ph-sheet-handle"></div><div class="ph-cc-grid">';
    items.forEach((it, i) => {
      h += '<button class="ph-cc-t' + (i === 4 ? ' mute' : '') + (cc[i] ? ' on' : '') +
        '" data-ph="cctoggle:' + i + '"><i class="ph-cc-g">' + it[0] + '</i>' + it[1] + '</button>';
    });
    h += '</div><div class="ph-cc-slider"><span>亮度</span><input type="range" min="60" max="120" value="' +
      Math.round(bright * 100) + '" data-ph="bright"><span>' + Math.round(bright * 100) + '%</span></div>';
    h += '<div class="ph-cc-slider"><span>音量</span><input type="range" min="0" max="100" value="' +
      Math.round(np.volume * 100) + '" data-ph="volrange"><span>' + Math.round(np.volume * 100) + '%</span></div>';
    h += '<div class="ph-cc-quick"><button data-ph="cctorch">手电</button>' +
      '<button data-ph="app:camera">相机</button><button data-ph="wall">墙纸</button></div>';
    return h + '</div></div>';
  }

  /* ---------------- 桌面 ---------------- */
  function badge(id) {
    const p = P(), d = St.d();
    if (id === 'sms') { const n = p.sms.filter(m => m.unread).length; return n ? String(n) : ''; }
    if (id === 'delivery' && p.pending) return '1';
    if (id === 'pickup' && p.pickup) return '1';
    if (id === 'ride' && p.ride) return '1';
    if (id === 'feed') { const s = PC.Social && PC.Social.ensure(d); return s && s.posts.length > (p.feedRead || 0) ? '新' : ''; }
    if (id === 'goals' && PC.Play) {
      const q = PC.Play.ensure(d);
      return q.challenges.filter(c => !q.claimed.includes(c) &&
        PC.Play.progress(d, PC.Play.CHALLENGES.find(x => x.id === c) || { goal: 1, stat: 'shops' }) >=
        (PC.Play.CHALLENGES.find(x => x.id === c) || { goal: 1 }).goal).length ? String(q.challenges.length) : '';
    }
    if (id === 'music' && PC.Music && PC.Music.isManual && PC.Music.isManual()) return '播';
    if (id === 'album' && p.album.length) return String(Math.min(9, p.album.length));
    if (id === 'earn' && PC.JobSystem) {
      const n = PC.JobSystem.readyAchievements(d).length; return n ? String(n) : '';
    }
    return '';
  }
  function deskHTML() {
    const p = P(), d = St.d(), night = St.isNight(), w = St.weather();
    let h = '<div class="ph-wall wall' + (p.wall % 4) + (night ? ' night' : '') + '"></div>';
    h += '<div class="ph-widget"><div class="ph-widget-date">周' + weekDay() + '　D' + d.day + '</div>' +
      '<div class="ph-widget-clock">' + St.tempAt() + '°</div>' +
      '<div class="ph-widget-weather">' + U.escape(w.name) + '　·　' + U.escape(shortScene()) + '</div></div>';
    h += '<div class="ph-grid">' + APPS.map(a => {
      const bdg = badge(a.id);
      return '<button class="ph-app" data-ph="app:' + a.id + '" style="--appc:' + a.color + '">' +
        (bdg ? '<span class="ph-badge">' + bdg + '</span>' : '') + glyph(a) +
        '<span class="ph-app-nm">' + U.escape(a.name) + '</span></button>';
    }).join('') + '</div><div class="ph-pages"><i class="on"></i><i></i></div>';
    return h;
  }

  /* ---------------- v3.18.18 天气预报 App ---------------- */
  function weatherHTML() {
    const d = St.d(), W = PC.Weather; if (!W) return '<div class="ph-empty">天气服务暂未加载</div>';
    const f = W.forecast(d), cur = St.weather(), now = f[0];
    const season = PC.Seasons ? PC.Seasons.info() : null;
    const warn = cur.warn || now.warn || '';
    const windTxt = ['无风', '微风', '轻风', '有点风', '风不小', '风很大', '大风', '狂风'];
    let h = '<div class="wx-page">';
    /* 实况大卡 */
    h += '<div class="wx-now">' +
      '<div class="wx-now-top"><span>' + U.escape(shortScene()) + '　·　' +
      U.escape(season ? season.label : '') + '</span><small>D' + d.day + ' ' + St.timeStr() + '</small></div>' +
      '<div class="wx-now-main"><div class="wx-ic-big">' + W.iconSVG(cur.id, 64) + '</div>' +
      '<div class="wx-now-temp">' + St.tempAt() + '<i>°</i></div>' +
      '<div class="wx-now-meta"><b>' + U.escape(cur.name) + '</b>' +
      '<small>今天 ' + now.hi + '° / ' + now.lo + '°</small>' +
      '<small>降水 ' + now.pop + '%　' + windTxt[Math.min(7, cur.wind || 2)] + '</small></div></div>' +
      '<div class="wx-now-desc">' + U.escape(cur.desc || now.desc) + '</div></div>';
    if (warn) h += '<div class="wx-warn">⚠ ' + U.escape(warn) + '</div>';
    /* 逐小时 */
    h += '<div class="wx-sec">未来几小时 <small>照今天的天气轮着来</small></div><div class="wx-hours">';
    W.hours(d).forEach((q, i) => {
      const lab = ['现在','+2h','+4h','+6h','+8h','+10h'][i];
      h += '<div class="wx-hour"><span>' + lab + '</span>' + W.iconSVG(q.id, 26) +
        '<b>' + q.temp + '°</b><small>' + q.pop + '%</small></div>';
    });
    h += '</div>';
    /* 三天预报 */
    h += '<div class="wx-sec">未来三天 <small>预报存在存档里，刷新不变</small></div><div class="wx-days">';
    ['今天','明天','后天'].forEach((lab, i) => {
      const q = f[i];
      h += '<div class="wx-day' + (i === 0 ? ' on' : '') + '">' +
        '<div class="wx-day-n"><b>' + lab + '</b><small>D' + q.day + ' 周' + weekDay(q.day - d.day) + '</small></div>' +
        '<div class="wx-day-ic">' + W.iconSVG(q.id, 34) + '<span>' + U.escape(q.name) + '</span></div>' +
        '<div class="wx-day-t"><b>' + q.hi + '°</b><small>/ ' + q.lo + '°</small></div>' +
        '<div class="wx-day-x"><span>降水 ' + q.pop + '%</span><span>' +
          windTxt[Math.min(7, q.wind)] + '</span></div>' +
        (q.warn ? '<div class="wx-day-warn">⚠ ' + U.escape(q.warn) + '</div>' :
          '<div class="wx-day-desc">' + U.escape(q.desc) + '</div>') + '</div>';
    });
    h += '</div>';
    /* 生活指数 */
    h += '<div class="wx-sec">生活指数</div><div class="wx-tips">' +
      W.tips(d).map(x => '<div class="wx-tip' + (x.hot ? ' hot' : '') + '"><b>' + U.escape(x.k) +
        '</b><span>' + U.escape(x.n) + '</span><small>' + U.escape(x.v) + '</small></div>').join('') + '</div>';
    h += '<div class="ph-desc wx-foot">预报按存档里的日子推进，游戏里的天气会照着它轮着来；' +
      '导出的存档也带着这份预报。</div></div>';
    return h;
  }

  /* ---------------- 極刻 · 微博式信息流 ---------------- */
  function postCard(q) {
    const p = P(), liked = !!p.liked[q.id];
    let h = '<div class="jk-card" data-post="' + q.id + '">' +
      '<div class="jk-head"><span class="jk-av" style="--appc:' + q.ac.c + '">' +
      U.escape(q.mine ? MEI() : q.ac.a) + '</span>' +
      '<div class="jk-who"><b>' + U.escape(q.mine ? ME() : q.ac.n) + '</b>' +
      (q.ac.v ? '<span class="jk-v">' + U.escape(q.ac.v) + '</span>' : '') +
      '<small>' + U.escape(q.t) + '　来自 ' + U.escape(q.source || '極刻') + '</small></div>' +
      '<button class="jk-more" data-ph="postmenu:' + q.id + '">···</button></div>';
    h += '<div class="jk-text">' + U.escape(q.text) + '</div>';
    if (q.photo) h += '<div class="jk-photo"><img src="' + q.photo + '" alt="配图"></div>';
    h += '<button class="jk-topic" data-ph="topic:' + U.escape(q.topic) + '">#' + U.escape(q.topic) + '#</button>';
    h += '<div class="jk-ops">' +
      '<button class="' + (liked ? 'on' : '') + '" data-ph="jklike:' + q.id + '">' +
        (liked ? '已赞' : '赞') + ' <b>' + q.likes + '</b></button>' +
      '<button data-ph="jkcomment:' + q.id + '">评 <b>' + q.comments + '</b></button>' +
      '<button data-ph="jkshare:' + q.id + '">转 <b>' + q.reposts + '</b></button>' +
      (q.mine ? '<span class="jk-mine">' + U.escape(ME()) + '发的</span>' : '') + '</div></div>';
    return h;
  }
  /* 極刻顶栏：推荐 / 关注 / 同城 / 热搜 / 我的，五个 tab 共用 */
  function jkHeader(hot) {
    let h = '<div class="jk-top"><span class="jk-logo">極</span><b>極刻</b>' +
      '<span class="jk-sub">' + U.escape(shortScene()) + ' · ' + St.timeStr() + ' · ' +
      U.escape(St.weather().name) + ' ' + St.tempAt() + '°C</span>' +
      '<button class="jk-me-btn" data-ph="jkprofile" title="个人中心">' + U.escape(MEI()) + '</button></div>';
    h += '<div class="jk-tabs">' + FEED_TABS.map(t =>
      '<button class="' + (feedTab === t && !feedTopic ? 'on' : '') + '" data-ph="jktab:' + t + '">' + t + '</button>').join('') + '</div>';
    if (feedTopic) h += '<div class="jk-filter">话题 #' + U.escape(feedTopic) +
      '# <button class="mini" data-ph="jkclear">清除</button></div>';
    /* 推荐页顶部挂一条街区热搜，像微博那样一进来先看见大家在聊什么 */
    if (!feedTopic && feedTab !== '热搜' && feedTab !== '我的' && hot.length) {
      h += '<div class="jk-hotbar"><b>街区热搜</b>' + hot.slice(0, 3).map((t, i) =>
        '<button data-ph="topic:' + U.escape(t.name) + '">' + (i + 1) + ' ' +
        U.escape(t.name) + '</button>').join('') + '</div>';
    }
    return h;
  }
  function feedHTML() {
    const d = St.d(), p = P();
    if (PC.Social) PC.Social.seed(d);
    const posts = PC.Social ? PC.Social.feed(d, feedTopic || feedTab, feedLimit) : [];
    const hot = PC.Social ? PC.Social.topics(d) : [];
    let h = jkHeader(hot);
    h += '<button class="jk-compose" data-ph="jkcompose"><span class="jk-av me">' + U.escape(MEI()) + '</span>' +
      '<span>说说这条街现在怎么样…</span><b>发一条</b></button>';
    if (feedTab === '热搜') {
      h += '<div class="jk-hot"><div class="section-t">街区热搜 · 实时</div>';
      hot.forEach((t, i) => {
        h += '<button class="jk-hotrow" data-ph="topic:' + U.escape(t.name) + '"><i>' + (i + 1) + '</i>' +
          '<span>#' + U.escape(t.name) + '#</span><small>' + t.n + ' 条</small></button>';
      });
      h += '</div>';
    }
    h += '<div class="jk-feed">';
    if (!posts.length) h += '<div class="ph-empty">这一栏还空着，刷新一下看看街区在聊什么。</div>';
    posts.forEach(q => { h += postCard(q); });
    h += '</div>';
    h += '<div class="jk-ops2"><button class="mini" data-ph="jkrefresh">刷新一下 <small>游戏时间 +2 分钟</small></button>' +
      '<button class="mini" data-ph="jkmore">更早的</button></div>';
    h += '<div class="ph-stat">街区共 ' + (PC.Social ? PC.Social.ensure(d).posts.length : 0) +
      ' 条动态　赞 ' + p.likes + '　评 ' + p.comments + '　转 ' + p.shares + '</div>';
    return h;
  }

  /* ---------------- 我发过的 · 历史发帖永久保留 ---------------- */
  function mineHTML() {
    const d = St.d(), list = PC.Social ? PC.Social.myPosts(d) : [];
    const hot = PC.Social ? PC.Social.topics(d) : [];
    let L = 0, C = 0, R = 0;
    list.forEach(q => { L += q.likes || 0; C += q.comments || 0; R += q.reposts || 0; });
    let h = jkHeader(hot);
    h += '<div class="jk-mine-stat">' +
      '<div><b>' + list.length + '</b><small>发过</small></div>' +
      '<div><b>' + L + '</b><small>收到赞</small></div>' +
      '<div><b>' + C + '</b><small>收到评</small></div>' +
      '<div><b>' + R + '</b><small>被转发</small></div></div>';
    h += '<button class="jk-compose" data-ph="jkcompose"><span class="jk-av me">' + U.escape(MEI()) + '</span>' +
      '<span>再记一笔这条街…</span><b>发一条</b></button>';
    if (!list.length) h += '<div class="ph-empty">还没在極刻发过东西。<br>发一条，以后翻回来还能看见。</div>';
    list.forEach(q => {
      h += '<div class="jk-card mine"><div class="jk-head">' +
        '<span class="jk-av me">' + U.escape(MEI()) + '</span><div class="jk-who"><b>' + U.escape(ME()) + '</b>' +
        '<small>' + U.escape(q.t || '') + '　来自 ' + U.escape(q.source || '極刻') + '</small></div>' +
        (q.replied ? '<span class="jk-mine">有人回过</span>' : '') + '</div>';
      h += '<div class="jk-text">' + U.escape(q.text) + '</div>';
      if (q.photo) h += '<div class="jk-photo"><img src="' + q.photo + '" alt="配图"></div>';
      h += '<button class="jk-topic" data-ph="topic:' + U.escape(q.topic) + '">#' + U.escape(q.topic) + '#</button>';
      h += '<div class="jk-mine-nums">赞 ' + (q.likes || 0) + '　·　评 ' + (q.comments || 0) +
        '　·　转 ' + (q.reposts || 0) + '</div>';
      h += '<div class="jk-ops"><button data-ph="mineopen:' + q.id + '">再看这条</button>' +
        '<button data-ph="minedel:' + q.id + '">删除</button></div></div>';
    });
    h += '<div class="ph-desc" style="margin-top:.5em">这些帖子单独存着：信息流刷掉多少条都还在，' +
      '导出存档时也会一起带走，换台设备翻回来还能看。</div>';
    return h;
  }
  function mineDetailHTML(id) {
    const d = St.d();
    const q = PC.Social ? PC.Social.myPosts(d).find(x => x.id === id) : null;
    if (!q) { view = null; return mineHTML(); }
    let h = '<div class="pv-head"><button class="mini" data-ph="mineback">返回我发过的</button>' +
      '<span>历史帖子</span><button class="mini" data-ph="minedel:' + q.id + '">删除</button></div>';
    h += '<div class="jk-card mine"><div class="jk-head"><span class="jk-av me">' + U.escape(MEI()) + '</span>' +
      '<div class="jk-who"><b>' + U.escape(ME()) + '</b><small>' + U.escape(q.t || '') + '　' +
      U.escape(q.source || '極刻') + '</small></div></div>';
    h += '<div class="jk-text big">' + U.escape(q.text) + '</div>';
    if (q.photo) h += '<div class="jk-photo big"><img src="' + q.photo + '" alt="配图"></div>';
    h += '<div class="jk-mine-nums">#' + U.escape(q.topic) + '#　·　赞 ' + (q.likes || 0) +
      '　·　评 ' + (q.comments || 0) + '　·　转 ' + (q.reposts || 0) +
      (q.replied ? '　·　街区有人回过' : '') + '</div></div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="jkcompose">再发一条</button>' +
      '<button class="mini" data-ph="jktab:推荐">回極刻看看</button></div>';
    return h;
  }
  function composeHTML() {
    const p = P();
    const last = p.album.length ? p.album[p.album.length - 1] : null;
    return '<div class="jk-compose-box">' +
      '<div class="jk-head"><span class="jk-av me">' + U.escape(MEI()) + '</span><div class="jk-who"><b>' + U.escape(ME()) + '</b><small>' +
      U.escape(shortScene()) + ' · D' + St.d().day + ' ' + St.timeStr() + '</small></div>' +
      '<button class="mini" data-ph="jkclosecompose">取消</button></div>' +
      '<textarea id="jkText" class="jk-input" maxlength="140" placeholder="这一刻，' +
      U.escape(shortScene()) + '发生了什么"></textarea>' +
      '<div class="jk-attach">' + (last ?
        '<button class="mini" data-ph="jkattach">附上刚拍的照片</button>' :
        '<span class="ph-desc">相机里还没有照片</span>') +
      '<span class="jk-count">最多 140 字</span></div>' +
      '<button class="mini ph-big" data-ph="jksend">发布到極刻</button>' +
      '<div class="ph-desc">发出去以后，街区里的人会看见，过一会儿可能回你一句。</div></div>';
  }

  /* ---------------- v3.18.17 極刻 · 个人中心（沉浸式改名） ---------------- */
  function profileHTML() {
    const d = St.d(), p = P(), I = PC.Identity;
    const nm = ME(), id = I ? I.uid(d) : 'YK1000';
    const mine = PC.Social ? PC.Social.myPosts(d) : [];
    const likes = mine.reduce((a, q) => a + (q.likes || 0), 0);
    const cmts = mine.reduce((a, q) => a + (q.comments || 0), 0);
    const reps = mine.reduce((a, q) => a + (q.reposts || 0), 0);
    const since = (I && I.ensure(d).since) ? 'D' + I.ensure(d).since + ' 起的街坊' : '这条街的常客';
    let h = '<div class="jk-profile">';
    h += '<div class="jk-pf-cover"><span>無限極人生 · INFINITE LIFE</span></div>';
    h += '<div class="jk-pf-head"><div class="jk-pf-av">' + U.escape(MEI()) + '</div>' +
      '<div class="jk-pf-id"><b>' + U.escape(nm) + '</b><small>@' + U.escape(id) + '　·　' +
      U.escape(since) + '</small></div>' +
      '<button class="mini" data-ph="jkprofileback">返回極刻</button></div>';
    h += '<div class="jk-pf-stat"><div><b>' + mine.length + '</b><small>发过</small></div>' +
      '<div><b>' + likes + '</b><small>收到赞</small></div>' +
      '<div><b>' + cmts + '</b><small>收到评</small></div>' +
      '<div><b>' + reps + '</b><small>被转发</small></div></div>';
    h += '<div class="jk-pf-card"><div class="section-t">✎ 编辑昵称</div>' +
      '<div class="jk-pf-row"><input id="jkRename" class="jk-pf-input" maxlength="' +
      (I ? I.MAX : 10) + '" value="' + U.escape(I ? I.name() : '') + '" placeholder="给自己起个名字">' +
      '<button class="jk-pf-save" data-ph="jkrename">保存</button></div>' +
      '<div class="jk-pf-preview" id="jkPfPreview">现在大家叫你 <b>' + U.escape(nm) +
      '</b>　·　' + U.escape(I ? I.at() : '@你') + '</div>' +
      '<div class="jk-pf-tip">最多 10 个字，中文 / 英文 / 数字 / _ · - 都行。' +
      '改完以后剧情名牌、旁白、極刻发帖作者、HUD 名牌、雪人明信片会一起改口；' +
      '之前发过的帖子也显示新名字，存档导出导入都带着。</div>' +
      '<div class="ph-ops"><button class="mini" data-ph="jkrenameclear">恢复默认称呼</button></div></div>';
    if (mine.length) {
      h += '<div class="jk-pf-recent"><div class="section-t">最近发的</div>';
      mine.slice(0, 2).forEach(q => { h += postCard(q); });
      h += '</div>';
    }
    h += '<div class="ph-desc">个人中心 · 極刻 @' + U.escape(id) +
      '　·　街区共 ' + (PC.Social ? PC.Social.ensure(d).posts.length : 0) + ' 条动态</div></div>';
    return h;
  }

  /* ---------------- 極刻配图：看大图 / 保存到本地 ---------------- */
  function openImage(src) {
    const ov = document.getElementById('jkLightbox');
    if (!ov || !src) return;
    document.getElementById('jkLbImg').src = src;
    const a = document.getElementById('jkLbSave');
    a.href = src;
    a.setAttribute('download', '極刻配图_D' + St.d().day + '_' + St.timeStr().replace(':', '') + '.jpg');
    ov.classList.remove('hidden');
  }
  function closeImage() {
    const ov = document.getElementById('jkLightbox');
    if (ov) ov.classList.add('hidden');
  }
  function initLightbox() {
    const ov = document.getElementById('jkLightbox');
    if (!ov) return;
    ov.addEventListener('click', e => {
      if (e.target.id === 'jkLbClose' || e.target.classList.contains('jk-lb-dim') ||
          e.target.id === 'jkLightbox') { closeImage(); return; }
      if (e.target.closest('#jkLbSave')) {
        PC.UI.toast('↓ 图片已保存到本地下载目录'); PC.Audio.sfx('screen');
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !ov.classList.contains('hidden')) {
        e.preventDefault(); e.stopPropagation(); closeImage();
      }
    }, true);
  }

  /* ---------------- 信息 ---------------- */
  function smsHTML() {
    const p = P(), list = p.sms || [];
    if (smsOpen >= 0 && list[smsOpen]) {
      const m = list[smsOpen];
      const when = m.t ? new Date(m.t).toLocaleString('zh-CN',
        { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      return '<div class="ph-msg-head"><button class="ph-back" data-ph="smsback">‹</button>' +
        '<span class="ph-msg-av">' + U.escape(m.avatar || '信') + '</span>' +
        '<b>' + U.escape(m.from || '信息') + '</b></div>' +
        '<div class="ph-msg-date">' + when + '</div>' +
        (m.title ? '<div class="section-t">' + U.escape(m.title) + '</div>' : '') +
        '<div class="ph-bubble">' + U.escape(m.text || '') + '</div>';
    }
    smsOpen = -1;
    let h = '<div class="ph-msg-head"><b>信息</b>' +
      '<button class="mini" style="margin-left:auto" data-ph="smsread">全部已读</button></div>';
    if (!list.length) return h + '<div class="ph-empty">无信息</div>';
    list.forEach((m, i) => {
      const when = m.t ? new Date(m.t).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) : '';
      const preview = String(m.text || '').replace(/\s+/g, ' ').slice(0, 30);
      h += '<button class="ph-msg-row" data-ph="smsopen:' + i + '">' +
        '<span class="ph-msg-av">' + U.escape(m.avatar || '信') + '</span>' +
        '<span class="ph-msg-txt"><b>' + (m.unread ? '<i class="ph-dot"></i>' : '') +
        U.escape(m.from || '信息') + '</b><small>' + U.escape(preview) + '</small></span>' +
        '<span class="ph-msg-meta">' + when + '　›</span></button>';
    });
    return h;
  }
  function receiveSMS(item) {
    const p = P();
    if (!Array.isArray(p.sms)) p.sms = [];
    p.sms.unshift(Object.assign({ t: Date.now(), unread: true }, item || {}));
    p.sms = p.sms.slice(0, 30);
    St.save();
    if (screen === 'sms') draw();
    /* v3.18.21：来信时右侧滑出提示卡，玩家不用自己翻手机 */
    if (PC.SmsNotify && PC.SmsNotify.notify) PC.SmsNotify.notify(item);
    return true;
  }

  /* ---------------- 外卖 ---------------- */
  function deliveryHTML() {
    const p = P(), d = St.d();
    let h = '';
    if (p.pending) {
      const o = p.pending, total = Math.max(1, o.at - o.from), done = U.clamp((absMin() - o.from) / total, 0, 1);
      h += '<div class="ph-order"><div class="ph-order-t">配送中 · ' +
        U.escape(PC.ITEMS[o.item] ? PC.ITEMS[o.item].name : '订单') + '</div>' +
        '<div class="ph-desc">来自 ' + U.escape(o.shop) + '　骑手 ' + U.escape(o.rider) + '　实付 ' + U.money(o.price) + '</div>' +
        '<div class="ph-bar"><i style="width:' + Math.round(done * 100) + '%"></i></div>' +
        '<div class="ph-desc">预计 ' + Math.max(0, Math.ceil(o.at - absMin())) + ' 游戏分钟后送达 · ' + Math.round(done * 100) + '%</div>' +
        '<div class="ph-ops"><button class="mini" data-ph="urge">催一下单</button>' +
        '<button class="mini" data-ph="cancel">取消订单</button></div></div>';
    }
    h += '<div class="section-t">今日可送　·　配送费 ¥4</div>';
    menu().forEach(m => {
      const price = m.it.price + 4;
      h += '<div class="row"><canvas class="item-art" data-art="' + m.id + '"></canvas><div><span class="name">' + U.escape(m.it.name) + '</span>' +
        '<span class="desc">' + U.escape(m.shop) + ' · ' + U.escape(m.it.desc) + '</span></div>' +
        '<div style="text-align:right"><span class="price">' + U.money(price) + '</span><br>' +
        '<button class="mini" data-ph="order:' + m.id + '"' + (p.pending || d.money < price ? ' disabled' : '') + '>' +
        (p.pending ? '配送中' : d.money < price ? '钱不够' : '下单') + '</button></div></div>';
    });
    if (p.orders.length) {
      h += '<div class="section-t">历史订单 · ' + p.orders.length + ' 单</div>';
      p.orders.slice(-5).reverse().forEach(o => {
        h += '<div class="logline"><span>' + U.escape(o.t) + '</span>' + U.escape(o.name) + ' · ' +
          U.money(o.price) + ' · ' + U.escape(o.state) + '</div>';
      });
    }
    return h;
  }

  /* ---------------- 顺路 · 打便车回家 ---------------- */
  function rideHTML() {
    const p = P(), d = St.d(), unit = PC.Estate ? PC.Estate.homeUnit() : { name: '林景园 3 栋 502' };
    let h = '<div class="ride-hero"><div class="ride-from">' + U.escape(shortScene()) + '</div>' +
      '<div class="ride-line"><i></i><span>顺路</span><i></i></div>' +
      '<div class="ride-to">' + U.escape(unit.name) + '</div></div>';
    if (p.ride) {
      const o = p.ride, total = Math.max(1, o.at - o.from), done = U.clamp((absMin() - o.from) / total, 0, 1);
      h += '<div class="ph-order"><div class="ph-order-t">司机在路上 · ' + U.escape(o.driver.n) + '</div>' +
        '<div class="ph-desc">' + U.escape(o.driver.car) + '　' + U.escape(o.driver.plate) +
        '　' + U.escape(o.driver.line) + '</div>' +
        '<div class="ph-bar"><i style="width:' + Math.round(done * 100) + '%"></i></div>' +
        '<div class="ph-desc">还有 ' + Math.max(0, Math.ceil(o.at - absMin())) + ' 分钟到楼下 · 车费 ' +
        U.money(o.fee) + '　·　' + Math.round(done * 100) + '%</div>' +
        '<div class="ph-ops"><button class="mini" data-ph="ridecancel">不坐了</button></div></div>';
    } else {
      h += '<div class="section-t">附近有顺路车</div>';
      const dv = DRIVERS[Math.floor(absMin() / 37) % DRIVERS.length];
      const fee = 2 + Math.floor(absMin() / 53) % 4;
      h += '<div class="ride-card"><div class="ride-car">' + U.escape(dv.car.slice(0, 1)) + '</div>' +
        '<div class="ride-info"><b>' + U.escape(dv.n) + '　' + U.escape(dv.car) + '</b>' +
        '<small>' + U.escape(dv.plate) + '　评分 ' + dv.star + '　·　' + U.escape(dv.line) + '</small></div>' +
        '<span class="ride-price">' + U.money(fee) + '</span></div>';
      h += '<div class="ph-desc">不是瞬移：叫了车要等 ' + 8 + '–' + 14 +
        ' 分钟，司机到了才回林景园。顺路车不绕路，所以只收个油钱。</div>';
      h += '<button class="mini ph-big" data-ph="ridehail:' + DRIVERS.indexOf(dv) + ':' + fee + '">叫这辆顺路车 · ' +
        U.money(fee) + '</button>';
    }
    h += '<div class="section-t">今日概览</div><div class="stat-grid">' +
      '<div class="stat">现金<b>' + U.money(d.money) + '</b></div>' +
      '<div class="stat">顺路车<b>' + p.rides.length + ' 次</b></div>' +
      '<div class="stat">外卖<b>' + p.orders.length + ' 单</b></div></div>';
    h += '<div class="ph-desc">D' + d.day + ' ' + St.timeStr() + ' · ' + St.weather().name + ' ' + St.tempAt() +
      '°C　·　' + (PC.Estate ? U.escape(PC.Estate.summary()) : '') + '</div>';
    if (p.rides.length) {
      h += '<div class="section-t">坐过的顺路车</div>';
      p.rides.slice(-4).reverse().forEach(r => {
        h += '<div class="logline"><span>' + U.escape(r.t) + '</span>' + U.escape(r.driver) + ' · ' +
          U.escape(r.car) + ' · ' + U.money(r.fee) + '</div>';
      });
    }
    return h;
  }
  function hailRide(driverIdx, fee) {
    const p = P(), d = St.d();
    if (p.ride) { PC.UI.toast('已经叫过车了，司机快到了'); return; }
    if (introGuard()) return;
    if (d.money < fee) { PC.UI.toast('口袋里连 ' + U.money(fee) + ' 都不够，走回去吧'); PC.Audio.sfx('error'); return; }
    const dv = DRIVERS[driverIdx] || DRIVERS[0];
    d.money -= fee;
    p.ride = { from: absMin(), at: absMin() + 8 + Math.floor(Math.random() * 7),
      driver: dv, fee, t: 'D' + d.day + ' ' + St.timeStr(), dest: PC.Estate ? PC.Estate.homeUnit().name : '林景园' };
    St.logMsg('在' + shortScene() + '叫了 ' + dv.n + ' 的顺路车回林景园，车费 ' + U.money(fee));
    PC.Audio.sfx('cash'); St.save();
    PC.UI.toast(dv.n + '：「' + dv.line + '」　等一会儿，到了叫你');
    draw();
  }
  function introGuard() {
    if (PC.Main && PC.Main.intro && PC.Main.intro.phase !== 'play') {
      PC.UI.toast('先点「开始游戏」进街区'); return true;
    }
    return false;
  }
  function arriveRide() {
    const p = P(), o = p.ride;
    if (!o) return;
    p.rides.push({ t: o.t, driver: o.driver.n, car: o.driver.car, fee: o.fee });
    p.ride = null;
    St.save();
    PC.UI.closePanel();
    PC.Audio.sfx('doorBell');
    PC.UI.toast(o.driver.n + ' 在楼下按了一下喇叭：到啦，慢走');
    if (PC.Main && PC.Main.goHome) PC.Main.goHome();
  }

  /* ---------------- 上门回收 ---------------- */
  function pickupQuote() {
    const d = St.d();
    const v = PC.JobSystem ? PC.JobSystem.recycleValue(d) : { n: 0, sum: 0 };
    const gross = Math.round(v.sum * .65);
    const fee = 6;
    return { n: v.n, street: v.sum, gross, fee, net: Math.max(0, gross - fee) };
  }
  function pickupHTML() {
    const p = P(), d = St.d(), q = pickupQuote();
    let h = '<div class="pick-hero"><b>不想跑回收箱？</b><span>叫师傅上门，袋子放在门口就行。</span></div>';
    if (p.pickup) {
      const o = p.pickup, total = Math.max(1, o.at - o.from), done = U.clamp((absMin() - o.from) / total, 0, 1);
      h += '<div class="ph-order"><div class="ph-order-t">' + U.escape(o.picker) + ' 在路上</div>' +
        '<div class="ph-desc">' + o.n + ' 件　货值 ' + U.money(o.gross) + '　运费 ' + U.money(o.fee) +
        '　到手 ' + U.money(o.net) + '</div>' +
        '<div class="ph-bar"><i style="width:' + Math.round(done * 100) + '%"></i></div>' +
        '<div class="ph-desc">还有 ' + Math.max(0, Math.ceil(o.at - absMin())) + ' 分钟到 · ' +
        Math.round(done * 100) + '%</div>' +
        '<div class="ph-ops"><button class="mini" data-ph="pickcancel">不收了</button></div></div>';
    }
    h += '<div class="section-t">回收袋 · ' + q.n + ' 件</div>';
    const keys = Object.keys(d.recycleBag || {}).filter(k => d.recycleBag[k] > 0);
    if (!keys.length) h += '<div class="ph-empty">袋子空着。街上捡点易拉罐、纸箱再叫。</div>';
    keys.forEach(k => {
      const it = PC.RECYCLE[k];
      h += '<div class="row"><div><span class="name">' + U.escape(it.name) + ' ×' + d.recycleBag[k] +
        '</span><span class="desc">街区回收单价 ' + U.money(it.value) + '</span></div></div>';
    });
    if (q.n) {
      h += '<div class="pick-calc">' +
        '<div><span>自己去街区卖</span><b>' + U.money(q.street) + '</b></div>' +
        '<div><span>上门收货价 65%</span><b>' + U.money(q.gross) + '</b></div>' +
        '<div><span>上门运费</span><b>−' + U.money(q.fee) + '</b></div>' +
        '<div class="sum"><span>预计到手</span><b>' + U.money(q.net) + '</b></div></div>';
      h += '<div class="ph-desc">图省事就要少赚一点：师傅要跑一趟，运费从货款里扣。声望加成仍算在货值里。</div>';
      h += '<button class="mini ph-big" data-ph="pickhail">叫师傅上门 · 预计 ' + U.money(q.net) + '</button>';
    }
    h += '<div class="ph-ops"><button class="mini" data-ph="pickstreet">去街区回收箱（卖全价）</button>' +
      '<button class="mini" data-ph="app:earn">赚钱里看看别的路子</button></div>';
    if (p.pickups.length) {
      h += '<div class="section-t">上门记录</div>';
      p.pickups.slice(-4).reverse().forEach(o => {
        h += '<div class="logline"><span>' + U.escape(o.t) + '</span>' + o.n + ' 件 · ' +
          U.escape(o.picker) + ' · 到手 ' + U.money(o.net) + '</div>';
      });
    }
    return h;
  }
  function hailPickup() {
    const p = P(), q = pickupQuote();
    if (p.pickup) return;
    if (q.n <= 0) { PC.UI.toast('袋子是空的，先去街上捡点'); PC.Audio.sfx('error'); return; }
    const picker = PICKERS[Math.floor(absMin() / 41) % PICKERS.length];
    p.pickup = { from: absMin(), at: absMin() + 9 + Math.floor(Math.random() * 6),
      n: q.n, gross: q.gross, fee: q.fee, net: q.net, picker, t: 'D' + St.d().day + ' ' + St.timeStr() };
    St.logMsg('在手机叫了 ' + picker + ' 上门回收 ' + q.n + ' 件，运费 ' + U.money(q.fee));
    PC.Audio.sfx('cash'); St.save();
    PC.UI.toast(picker + ' 接单了，说半小时（游戏时间）内到');
    draw();
  }
  function arrivePickup() {
    const p = P(), o = p.pickup;
    if (!o) return;
    const d = St.d();
    d.recycleBag = {};
    d.money += o.net;
    d.earnedToday = (d.earnedToday || 0) + o.net;
    d.earnedTotal = (d.earnedTotal || 0) + o.net;
    p.pickups.push({ t: o.t, n: o.n, picker: o.picker, net: o.net });
    p.pickup = null;
    St.logMsg(o.picker + ' 上门收走 ' + o.n + ' 件，扣运费后到手 ' + U.money(o.net));
    St.save();
    PC.Audio.sfx('coin');
    PC.UI.toast(o.picker + '：「袋子我拎走啦」　到账 ' + U.money(o.net));
    PC.UI.updateHUD();
    if (PC.UI.panelOpen && screen === 'pickup') draw();
  }

  /* ---------------- 赚钱 · 兼职 / 委托 / 回收 / 摆摊 / 银行 / 成就 ---------------- */
  function jobCtx() {
    const id = PC.Main && PC.Main.scene ? PC.Main.scene.id : 'street';
    if (id === 'yulong') return 'y_dapaidang';
    if (id === 'metro' || id === 'train') return 'metro';
    if (id === 'campus') return 'campus';
    if (id === 'park' || id === 'home' || id.indexOf('villa:') === 0) return 'park';
    if (id === 'beach' || id === 'yulong') return 'street';
    return 'street';
  }
  function earnHTML() {
    const d = St.d();
    if (PC.JobSystem) PC.JobSystem.ensure(d);
    const rec = PC.JobSystem ? PC.JobSystem.recycleValue(d) : { n: 0, sum: 0 };
    const stall = PC.JobSystem ? PC.JobSystem.stallValue(d) : { n: 0, sum: 0 };
    const ctx = jobCtx(), jobs = (PC.JOBS && PC.JOBS[ctx]) || [];
    const left = PC.JobSystem ? PC.JobSystem.workLeft(d) : 2;
    let h = '<div class="stat-grid">';
    [['现金', U.money(d.money)], ['今日赚', U.money(d.earnedToday || 0)], ['累计赚', U.money(d.earnedTotal || 0)],
     ['银行', U.money(d.bank || 0)], ['回收袋', rec.n + ' 件'], ['可摆摊', stall.n + ' 件']]
      .forEach(s => { h += '<div class="stat"><b>' + s[1] + '</b>' + s[0] + '</div>'; });
    h += '</div>';
    /* 附近兼职 */
    h += '<div class="section-t">附近兼职 · ' + U.escape(shortScene()) + '　今日可上工 ' + left + ' 份</div>';
    if (!jobs.length) h += '<div class="ph-empty">这一带暂时没有空缺，去别的街区看看。</div>';
    jobs.slice(0, 6).forEach(j => {
      h += '<div class="row"><div><span class="name">' + U.escape(j.title) + '</span>' +
        '<span class="desc">' + U.escape(j.desc) + '　·　' + U.money(j.pay[0]) + '–' + U.money(j.pay[1]) +
        '　·　' + j.minutes + ' 分钟</span></div>' +
        '<button class="mini" data-ph="job:' + ctx + ':' + j.id + '"' + (left <= 0 ? ' disabled' : '') + '>' +
        (left <= 0 ? '明日' : '接单上工') + '</button></div>';
    });
    h += '<div class="ph-desc">接单后会关掉手机进现场，按表现结算工钱。一天最多两份。</div>';
    /* 委托 · 3.11：写明送到哪儿、先讲一小段剧情，手上的单可看位置 / 放弃 */
    const JS = PC.JobSystem;
    h += '<div class="section-t">今日委托 · 每单都有一小段故事</div>';
    if (d.gigActive) {
      const wp = JS.gigWaypoint(d.gigActive);
      h += '<div class="row" style="background:rgba(255,210,90,.10)"><div>' +
        '<span class="name">🔖 手上的单：' + U.escape(d.gigActive.title) + '</span>' +
        '<span class="desc">来自 ' + U.escape(d.gigActive.from) + '　·　送到 <b>' + U.escape(wp.place) +
        '</b>（' + U.escape(JS.sceneName(wp.scene)) + '）<br>' + U.escape(wp.hint) +
        '　·　靠近按 A/E 交差</span></div>' +
        '<div style="text-align:right"><span class="price">' + U.money(d.gigActive.pay) + '</span><br>' +
        '<button class="mini" data-ph="gigwhere">看位置</button> ' +
        '<button class="mini" data-ph="gigdrop">放弃</button></div></div>';
      h += '<div class="ph-desc">📖 ' + U.escape((JS.gigStory(d.gigActive, 'intro') || d.gigActive.desc).split('\n')[0]) + '</div>';
    }
    (d.gigs || []).slice(0, 3).forEach(g => {
      const wp = JS.gigWaypoint(g);
      h += '<div class="row"><div><span class="name">' + U.escape(g.title) + '</span>' +
        '<span class="desc">来自 ' + U.escape(g.from) + ' · ' + U.escape(g.desc) +
        '<br>送到 ' + U.escape(wp.place) + '（' + U.escape(JS.sceneName(wp.scene)) + '）</span></div>' +
        '<div style="text-align:right"><span class="price">' + U.money(g.pay) + '</span><br>' +
        '<button class="mini" data-ph="gig:' + g.id + '"' + (d.gigActive ? ' disabled' : '') + '>看剧情 / 接单</button></div></div>';
    });
    if (!d.gigActive && !(d.gigs || []).length) h += '<div class="ph-empty">今天的单都被接走了，明天刷新。</div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="giglog">📖 委托手记</button>' +
      '<button class="mini" data-ph="gigsgo">看委托板</button></div>';
    h += '<div class="ph-desc">接单前会先讲一段小剧情；走到交付点按 A/E 交差，中途不想送了可以按「放弃」退回板子。</div>';
    /* 回收 / 摆摊 */
    h += '<div class="section-t">手上的东西</div>';
    h += '<div class="row"><div><span class="name">废品 ' + rec.n + ' 件</span>' +
      '<span class="desc">街区自卖 ' + U.money(rec.sum) + '　·　上门约 ' +
      U.money(Math.max(0, Math.round(rec.sum * .65) - 6)) + '</span></div>' +
      '<button class="mini" data-ph="app:pickup">叫上门</button></div>';
    h += '<div class="row"><div><span class="name">可摆摊 ' + stall.n + ' 件</span>' +
      '<span class="desc">六五折出手，顺带涨声望</span></div>' +
      '<button class="mini" data-ph="stallgo">开摊</button></div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="pickstreet">去街区回收箱</button></div>';
    /* 银行 */
    h += '<div class="section-t">沁银行 · 日息 1.5%</div>';
    h += '<div class="ph-desc">账户 ' + U.money(d.bank || 0) + '　明日预计日息 ' +
      U.money(Math.max(1, Math.floor((d.bank || 0) * .015))) + '</div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="bank:100">存 ¥100</button>' +
      '<button class="mini" data-ph="bank:500">存 ¥500</button>' +
      '<button class="mini" data-ph="bank:-100">取 ¥100</button>' +
      '<button class="mini" data-ph="bank:-100000">全部取出</button></div>';
    /* 成就 */
    const ready = PC.JobSystem ? PC.JobSystem.readyAchievements(d) : [];
    h += '<div class="section-t">成就奖金 · 可领 ' + ready.length + ' 项</div>';
    (PC.ACHIEVEMENTS || []).forEach(a => {
      const got = !!d.achClaimed[a.id], ok = a.cond(d);
      h += '<div class="row"><div><span class="name">' + (got ? '已领 · ' : ok ? '可领 · ' : '') +
        U.escape(a.title) + '</span><span class="desc">' + U.escape(a.desc) + '　' + U.money(a.bonus) + '</span></div>' +
        (!got && ok ? '<button class="mini" data-ph="ach:' + a.id + '">领取</button>' : '') + '</div>';
    });
    /* 工钱记录 */
    if ((d.jobLog || []).length) {
      h += '<div class="section-t">最近工钱</div>';
      d.jobLog.slice(0, 6).forEach(l => h += '<div class="logline"><span>' +
        U.escape(l.t) + '</span>' + U.escape(l.text) + '</div>');
    }
    return h;
  }

  /* ---------------- 相机：取景 / 九宫格 / 对焦 / 滤镜 / 快门 ---------------- */
  function nearbySpot() {
    const M = PC.Main;
    if (!M || !M.scene || !M.player) return null;
    let best = 1e9, found = null;
    (M.scene.points || []).forEach(pt => {
      if (pt.type !== 'photo') return;
      const dist = Math.hypot(M.player.x - pt.x, M.player.y - pt.y);
      if (dist < best) { best = dist; found = pt; }
    });
    return found && best < 160 ? found : null;
  }
  function cameraHTML() {
    const p = P(), c = p.cam, spot = nearbySpot();
    let h = '<div class="cam-top"><span class="cam-pill' + (c.flash ? ' on' : '') +
      '" data-ph="camflash">闪光灯 ' + (c.flash ? '开' : '关') + '</span>' +
      '<span class="cam-pill" data-ph="camgrid">九宫格 ' + (c.grid ? '开' : '关') + '</span>' +
      '<span class="cam-pill">' + battLevel() + '%</span></div>';
    h += '<div class="ph-cam ' + FILTERS[c.filter].name + '" data-ph="camfocus">' +
      '<canvas id="phCam" width="240" height="135"></canvas>' +
      (c.grid ? '<div class="cam-grid"><i></i><i></i><i></i><i></i></div>' : '') +
      '<div class="cam-focus"><i></i></div>' +
      '<div class="ph-cam-hud">D' + St.d().day + ' ' + St.timeStr() + '　' + U.escape(shortScene()) +
      '　' + U.escape(St.weather().name) + ' ' + St.tempAt() + '°C</div>' +
      '<div class="cam-tag">' + (c.facing === 'front' ? '前摄' : '后摄') + ' · 4:3 · ' +
      U.escape(FILTERS[c.filter].name) + '</div>' +
      '<div class="ph-flash" id="phFlash"></div></div>';
    h += '<div class="cam-modes"><button class="' + (c.facing === 'back' ? 'on' : '') +
      '" data-ph="camface:back">街景</button><button class="' + (c.facing === 'front' ? 'on' : '') +
      '" data-ph="camface:front">自拍</button><span>' +
      (spot ? '附近有打卡点' : '随手拍') + '</span></div>';
    h += '<div class="ph-filters">' + FILTERS.map((f, i) =>
      '<button class="mini' + (c.filter === i ? ' on' : '') + '" data-ph="camfilter:' + i + '">' + f.name + '</button>').join('') + '</div>';
    h += '<div class="cam-bottom">' +
      '<button class="cam-thumb" data-ph="app:album">' +
      (p.album.length ? '<img src="' + p.album[p.album.length - 1].data + '" alt="上一张">' : '<span>册</span>') + '</button>' +
      '<button class="cam-shutter" data-ph="shoot"><i></i></button>' +
      '<button class="cam-flip" data-ph="camflip">翻转</button></div>';
    h += '<div class="ph-desc" style="text-align:center">按快门拍一张，拍完直接看大图，也会存进相册</div>';
    return h;
  }
  function renderCamera() {
    const c = $('phCam'); if (!c) return;
    const g = $('game'); if (!g) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const ratio = c.width / c.height, gr = g.width / g.height;
    let sw = g.width, sh = g.height;
    if (gr > ratio) sw = g.height * ratio; else sh = g.width / ratio;
    try {
      ctx.save();
      const p = P();
      if (p.cam.facing === 'front') { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
      ctx.filter = FILTERS[p.cam.filter].css;
      ctx.drawImage(g, (g.width - sw) / 2, (g.height - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      ctx.restore();
    } catch (e) { ctx.filter = 'none'; }
    /* 老数码机的扫描线与暗角 */
    for (let y = 0; y < c.height; y += 3) { ctx.fillStyle = 'rgba(10,12,30,.09)'; ctx.fillRect(0, y, c.width, 1); }
    const grd = ctx.createRadialGradient(c.width / 2, c.height / 2, 30, c.width / 2, c.height / 2, c.width * .7);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(4,8,22,.32)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, c.width, c.height);
  }
  function flash() {
    const f = $('phFlash'); if (!f) return;
    f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  }
  function shoot() {
    const p = P(), d = St.d(), M = PC.Main;
    const scene = M && M.scene ? M.scene.label : '街区';
    const c = $('phCam'); if (!c) return;
    /* 真画面：JPEG 0.5，控制存档体积；最多留 18 张 */
    let data = '';
    try { data = c.toDataURL('image/jpeg', 0.5); } catch (e) { data = ''; }
    const filter = FILTERS[p.cam.filter].name, t = 'D' + d.day + ' ' + St.timeStr();
    const selfie = p.cam.facing === 'front';
    camFlashPending = true;
    PC.Audio.sfx('use');
    d.minute += 2;
    let name = (selfie ? '自拍 · ' : '随手拍 · ') + String(scene).slice(0, 10);
    let kind = selfie ? '自拍' : '随手拍', spotKey = '';
    if (!selfie && nearbySpot() && PC.Play) {
      const spot = nearbySpot(), r = PC.Play.photo(spot.spot);
      if (r.ok) { name = spot.label.replace('打卡 · ', ''); kind = '打卡'; spotKey = spot.spot; PC.Audio.sfx('ach'); }
    }
    if (!selfie && !spotKey) { St.change('mood', 1); }
    if (PC.Play) PC.Play.xpAdd(4, '拍照');
    const entry = { name, scene: String(scene).slice(0, 16), filter, t, kind, spot: spotKey,
      data, w: c.width, h: c.height, facing: p.cam.facing };
    p.album.push(entry);
    if (p.album.length > 18) p.album.shift();
    St.logMsg('在' + String(scene).slice(0, 10) + '拍了一张' + kind + '照片');
    St.save();
    /* 拍完直接进入大图回看 */
    view = { kind: 'photo', idx: p.album.length - 1 };
    draw();
  }
  function photoHTML(idx) {
    const p = P(), a = p.album[idx];
    if (!a) { view = null; return albumHTML(); }
    let h = '<div class="pv-head"><button class="mini" data-ph="pvback">返回相册</button>' +
      '<span>' + (idx + 1) + ' / ' + p.album.length + '</span>' +
      '<button class="mini" data-ph="pvdel:' + idx + '">删除</button></div>';
    h += '<div class="pv-stage">' +
      (a.data ? '<img src="' + a.data + '" alt="' + U.escape(a.name) + '">' :
        '<div class="pv-empty">这张是旧存档里的照片，没有画面数据</div>') + '</div>';
    h += '<div class="pv-nav">' +
      '<button class="mini" data-ph="pvprev">上一张</button>' +
      '<button class="mini" data-ph="pvnext">下一张</button></div>';
    h += '<div class="section-t">' + U.escape(a.name) + '</div>';
    h += '<div class="ph-desc">' + U.escape(a.scene) + '　·　' + U.escape(a.filter || '原色') +
      '　·　' + U.escape(a.kind || '随手拍') + '<br>' + U.escape(a.t) + '　·　4:3　·　' +
      (a.facing === 'front' ? '前摄' : '后摄') + '</div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="pvshare:' + idx + '">分享到極刻</button>' +
      '<button class="mini" data-ph="app:camera">再拍一张</button></div>';
    return h;
  }
  function albumHTML() {
    const p = P(), spots = PC.Play ? PC.Play.PHOTO_SPOTS : {};
    const taken = PC.Play ? PC.Play.ensure(St.d()).col.photos : [];
    let h = '<div class="section-t">街区打卡 ' + taken.length + ' / ' + Object.keys(spots).length + '</div>';
    h += '<div class="ph-chips">' + Object.keys(spots).map(k =>
      '<span class="ph-chip' + (taken.indexOf(k) >= 0 ? ' got' : '') + '">' +
      (taken.indexOf(k) >= 0 ? '✓ ' : '○ ') + U.escape(spots[k]) + '</span>').join('') + '</div>';
    h += '<div class="section-t">我的胶卷 · ' + p.album.length + ' 张　<small>点开能重新看</small></div>';
    if (!p.album.length) h += '<div class="ph-empty">胶卷还是空的，去相机按一张。</div>';
    else {
      h += '<div class="al-grid">';
      p.album.slice().reverse().forEach((a, i) => {
        const idx = p.album.length - 1 - i;
        h += '<button class="al-cell" data-ph="pvopen:' + idx + '">' +
          (a.data ? '<img src="' + a.data + '" alt="">' : '<span class="al-no">' + U.escape(a.name.slice(0, 1)) + '</span>') +
          '<small>' + U.escape(a.name.slice(0, 7)) + '</small></button>';
      });
      h += '</div>';
    }
    h += '<div class="ph-ops"><button class="mini" data-ph="app:camera">去拍照</button>' +
      (p.album.length ? '<button class="mini" data-ph="albumclear">清空胶卷</button>' : '') + '</div>';
    return h;
  }

  /* ---------------- 音乐（原功能，去 emoji） ---------------- */
  function musicHTML() {
    const M = PC.Music;
    if (!M) return '<div class="ph-empty">配乐模块没加载。</div>';
    const np = M.nowPlaying();
    const configured = M.slots.filter(s => M.srcFor(s.key)).length;
    let h = '<div class="ph-now"><div class="ph-disc' + (np.playing ? ' spin' : '') + '" id="phDisc">音</div>' +
      '<div class="ph-now-info"><b id="phNowName">' + U.escape(np.name) + '</b>' +
      '<div class="ph-desc" id="phNowSub">' + U.escape(np.group) + ' · ' +
      (np.manual ? '<span style="color:#ffd25a">手动接管中</span>' : '游戏自动配乐') + '</div>' +
      '<div class="ph-mbar"><i id="phMBar"></i></div>' +
      '<div class="ph-desc"><span id="phMTime">0:00</span> / <span id="phMDur">0:00</span>　' +
      (np.playing ? '播放中' : '未播放') + '</div></div></div>';
    h += '<div class="ph-ops ph-controls">' +
      '<button class="mini" data-ph="mstep:-1">上一首</button>' +
      '<button class="mini" data-ph="mrand">随机</button>' +
      '<button class="mini" data-ph="mstep:1">下一首</button></div>';
    h += '<button class="mini ph-big ph-stop" data-ph="mstop">关掉音乐 · 恢复游戏配乐</button>';
    h += '<div class="section-t">全部曲库 · ' + configured + ' / ' + M.slots.length + ' 已配置</div>';
    h += '<input id="phSearch" class="ph-input" placeholder="搜曲库 / 场景 / 店铺" value="' + U.escape(musicQuery) + '">';
    const groups = [];
    M.slots.forEach(s => { if (!groups.includes(s.group)) groups.push(s.group); });
    groups.forEach(g => {
      h += '<div class="ph-group" data-group="' + U.escape(g) + '">▸ ' + U.escape(g) + '</div>';
      M.slots.filter(s => s.group === g).forEach(s => {
        const src = M.srcFor(s.key), cur = np.key === s.key;
        h += '<div class="ph-song' + (cur ? ' cur' : '') + '" data-key="' + U.escape(s.key) +
          '" data-name="' + U.escape(s.name + ' ' + s.key + ' ' + (s.hint || '')) + '">' +
          '<button class="mini ph-play" data-ph="mplay:' + U.escape(s.key) + '">' + (cur && np.manual ? '播' : '放') + '</button>' +
          '<div class="ph-song-t"><b>' + U.escape(s.name) + '</b><small>' + U.escape(s.hint || s.key) + '</small></div>' +
          (src ? '<span class="ph-tag ok">有音源</span>' :
            '<button class="mini" data-ph="mfill:' + U.escape(s.key) + '">填链接</button>') + '</div>';
      });
    });
    h += '<div class="section-t">音源</div>';
    h += '<select id="phSrcSlot" class="ph-input">' + M.slots.map(s =>
      '<option value="' + U.escape(s.key) + '"' + (np.key === s.key ? ' selected' : '') + '>' +
      U.escape(s.group + ' · ' + s.name) + (M.srcFor(s.key) ? ' 已配置' : '（空）') + '</option>').join('') + '</select>';
    h += '<input id="phSrcInput" class="ph-input" placeholder="music/xxx.mp3 或 https://…/xxx.mp3">';
    h += '<div class="ph-ops"><button class="mini" data-ph="msetsrc">保存并播放</button>' +
      '<button class="mini" data-ph="mclearsrc">清空该槽位</button></div>';
    h += '<div class="section-t">音量</div>';
    h += '<input id="phVol" class="ph-vol" type="range" min="0" max="100" value="' + Math.round(np.volume * 100) + '">' +
      '<div class="ph-desc">当前 ' + Math.round(np.volume * 100) + '%　·　全局声音：' +
      (np.enabled ? '开' : '关') + '　<button class="mini" data-ph="mtoggle">' +
      (np.enabled ? '关掉声音' : '打开声音') + '</button></div>';
    h += '<div class="ph-desc">主界面那个配乐按钮已经撤了，配乐、音源、音量都在这里管。</div>';
    return h;
  }
  function updateMusicUI() {
    if (screen !== 'music' || !PC.UI.panelOpen) return;
    const M = PC.Music; if (!M || !M.nowPlaying) return;
    const np = M.nowPlaying();
    const bar = $('phMBar'), tm = $('phMTime'), du = $('phMDur'), nm = $('phNowName'), sub = $('phNowSub'), disc = $('phDisc');
    if (bar) bar.style.width = (np.duration ? Math.min(100, np.time / np.duration * 100) : 0) + '%';
    if (tm) tm.textContent = fmt(np.time);
    if (du) du.textContent = np.duration ? fmt(np.duration) : '∞ 循环';
    if (nm) nm.textContent = np.name;
    if (sub) sub.innerHTML = U.escape(np.group) + ' · ' + (np.manual ?
      '<span style="color:#ffd25a">手动接管中</span>' : '游戏自动配乐');
    if (disc) disc.classList.toggle('spin', !!np.playing);
  }

  /* ---------------- 背包 / 房产 / 目标 / 游戏 / 设置 ---------------- */
  function bagHTML() {
    const d = St.d();
    let h = '<div class="section-t">钱包</div><div class="ph-desc">现金 ' + U.money(d.money) +
      '　·　今日赚 ' + U.money(d.earnedToday || 0) + '　·　沁银行 ' + U.money(d.bank || 0) + '</div>';
    h += '<div class="section-t">持有 · 点击使用</div>';
    const keys = Object.keys(d.bag || {}).filter(k => d.bag[k] > 0);
    if (!keys.length) h += '<div class="ph-empty">空空的。</div>';
    keys.forEach(id => {
      const it = PC.ITEMS[id]; if (!it) return;
      h += '<div class="row"><canvas class="item-art" data-art="' + id + '"></canvas><div><span class="name">' + U.escape(it.name) + ' ×' + d.bag[id] +
        '</span><span class="desc">' + U.escape(it.desc) + '</span></div>' +
        '<button class="mini" data-ph="useitem:' + id + '">使用</button></div>';
    });
    h += '<div class="section-t">已激活</div><div class="ph-chips">';
    const owned = (d.owned || []).slice();
    Object.keys(d.coupons || {}).forEach(c => { if (d.coupons[c] > 0) owned.push((PC.SHOP_BY_ID[c] ? PC.SHOP_BY_ID[c].name : c) + ' 8 折券 ×' + d.coupons[c]); });
    h += owned.length ? owned.map(o => '<span class="ph-chip got">' + U.escape(o) + '</span>').join('') :
      '<span class="ph-chip">暂无</span>';
    h += '</div><div class="section-t">街区</div><div class="ph-desc">D' + d.day + ' · ' + St.timeStr() +
      ' · ' + U.escape(St.weather().name) + ' ' + St.tempAt() + '°C<br>买过 ' + (d.stats.bought || 0) +
      ' 件 · 事件 ' + (d.stats.events || 0) + ' 次 · 进店 ' + (d.stats.shops || 0) + ' 次</div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="app:earn">去赚钱</button>' +
      '<button class="mini" data-ph="app:pickup">叫回收</button></div>';
    return h;
  }
  function estateHTML() {
    const E = PC.Estate, d = St.d();
    if (!E) return '<div class="ph-empty">房产模块没加载。</div>';
    E.ensure(d);
    let h = '<div class="ph-desc">' + U.escape(E.summary()) + '　·　现金 ' + U.money(d.money) + '</div>';
    E.units.forEach(u => {
      const own = E.owned(u.id), home = E.isHome(u.id), rented = E.isRented(u.id);
      h += '<div class="row"><div><span class="name">' + U.escape(u.name) + '</span>' +
        '<span class="desc">' + U.escape(u.desc.slice(0, 34)) + '　·　' +
        (u.price ? U.money(u.price) : '现有住宅') + (u.rent ? '　·　日租 ' + U.money(u.rent) : '') + '</span></div>' +
        '<div style="text-align:right">' +
        (home ? '<span class="tag own">现在的家</span>' :
          own ? '<button class="mini" data-ph="esthome:' + u.id + '">搬回来</button>' :
            '<button class="mini" data-ph="estbuy:' + u.id + '">买下</button>') +
        (own && !home ? '<br><button class="mini" data-ph="estrent:' + u.id + '">' +
          (rented ? '收回来' : '挂出租') + '</button>' : '') + '</div></div>';
    });
    h += '<div class="ph-ops"><button class="mini" data-ph="app:ride">叫顺路车回家</button></div>';
    return h;
  }
  function goalsHTML() {
    if (!PC.Play) return '<div class="ph-empty">目标模块没加载。</div>';
    const d = St.d(), P2 = PC.Play, L = P2.levelInfo(), q = P2.ensure(d);
    let h = '<div class="lv-card"><span class="lv-rank">' + U.escape(L.rank) + '</span> ' +
      '<span class="lv-title">' + U.escape(L.title) + '</span>' +
      '<div class="lv-xpbar"><i style="width:' + Math.round(L.pct * 100) + '%"></i></div>' +
      '<div class="ph-desc">经验 ' + L.xp + (L.max ? ' · 已达顶级' : ' / ' + L.nextXp) +
      '　购物 ' + Math.round((1 - P2.passive('discount')) * 100) + '% OFF</div></div>';
    h += '<div class="section-t">今日挑战 · D' + d.day + '</div>';
    q.challenges.forEach(cid => {
      const c = P2.CHALLENGES.find(x => x.id === cid); if (!c) return;
      const cur = P2.progress(d, c), done = cur >= c.goal, got = q.claimed.includes(cid);
      h += '<div class="ch-row ' + (got ? 'claimed' : done ? 'done' : '') + '">' +
        '<span class="name">' + U.escape(c.title) + '</span> ' +
        (got ? '<span class="tag">已领</span>' : done ? '<span class="tag vip">可领</span>' : '') +
        '<div class="ch-bar"><i style="width:' + Math.round(Math.min(1, cur / c.goal) * 100) + '%"></i></div>' +
        '<div class="ph-desc">' + Math.min(cur, c.goal) + ' / ' + c.goal + '　' + U.escape(c.tip) + '</div></div>';
    });
    h += '<div class="section-t">图鉴进度</div><div class="ph-chips">' + P2.collection().map(r =>
      '<span class="ph-chip' + (r.done ? ' got' : '') + '">' + U.escape(r.name.split(' ')[1] || r.name) +
      ' ' + r.have + '/' + r.total + '</span>').join('') + '</div>';
    h += '<button class="mini ph-big" data-ph="goalsgo">打开完整目标板 · 领奖</button>';
    return h;
  }
  function gamesHTML() {
    let h = '<div class="ph-ops"><button class="mini" data-ph="game:coins">抢金币</button>' +
      '<button class="mini" data-ph="game:fish">捞锦鲤</button>' +
      '<button class="mini" data-ph="gachaPhone">扭蛋 ¥20</button></div>' +
      '<div id="phGame" class="ph-game"></div>';
    return h;
  }
  function startPhoneGame() { const host = $('phGame'); if (host && PC.Play) PC.Play.startGame(gameKind, host); }
  /* ---------------- 存档 · 导出 / 导入（换设备继续玩） ---------------- */
  const SAVE_KEY = (PC.CFG && PC.CFG.SAVE_KEY) || 'shuguanglu-pixel-city-v1';
  function z2(n) { return ('0' + n).slice(-2); }
  function stamp() {
    const t = new Date();
    return t.getFullYear() + z2(t.getMonth() + 1) + z2(t.getDate()) + '-' +
      z2(t.getHours()) + z2(t.getMinutes());
  }
  function savePayload() {
    const d = St.d();
    return JSON.stringify({
      app: '无限極人生 · 像素街区', ver: PC.Title.VER.v, at: new Date().toISOString(),
      day: d.day, time: St.timeStr(), data: d,
      /* v3.18.21：散落在别的 localStorage 键里的进度也一起打包 */
      extras: (PC.SaveTransfer && PC.SaveTransfer.snapshot) ? PC.SaveTransfer.snapshot() : {},
      includes: ['identity', 'snowmen', 'forecast', 'phone.sms', 'phone.album',
        'explored', 'music', 'kof', 'bball', 'story']
    });
  }
  function doExport() {
    const text = savePayload();
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = '无限極人生_存档_D' + St.d().day + '_' + stamp() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { } }, 2500);
      PC.UI.toast('存档已导出：拿去另一台设备，在设置里导入就行');
      PC.Audio.sfx('ok');
    } catch (e) { PC.UI.toast('这台浏览器不给下载，用「生成存档码」复制走'); PC.Audio.sfx('error'); }
  }
  function doCode() {
    const box = $('phSaveBox'); if (!box) return;
    box.value = savePayload(); box.focus(); box.select();
    PC.UI.toast('存档码生成好了，长按或 Ctrl+C 复制'); PC.Audio.sfx('click');
  }
  function doCopy() {
    const box = $('phSaveBox'); if (!box) return;
    if (!box.value) box.value = savePayload();
    const t = box.value, done = () => PC.UI.toast('存档码已复制，粘到另一台设备就行');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done).catch(() => {
        box.focus(); box.select();
        try { document.execCommand('copy'); } catch (e) { }
        PC.UI.toast('已选中，长按或 Ctrl+C 复制');
      });
    } else {
      box.focus(); box.select();
      try { document.execCommand('copy'); } catch (e) { }
      PC.UI.toast('已选中，长按或 Ctrl+C 复制');
    }
  }
  function applySave(text, label) {
    let o;
    try { o = JSON.parse(text); } catch (e) {
      PC.UI.toast('这不是有效的存档文本'); PC.Audio.sfx('error'); return false;
    }
    const d = o && o.data ? o.data : o;
    if (!d || typeof d !== 'object' || typeof d.day !== 'number' ||
        typeof d.minute !== 'number' || typeof d.money !== 'number' || !d.bag) {
      PC.UI.toast('存档格式不对，认不出这是本游戏的进度'); PC.Audio.sfx('error'); return false;
    }
    try {
      /* 先备份当前进度，导错了能一键撤回（主存档 + 散落键一起备） */
      localStorage.setItem(SAVE_KEY + '_backup', JSON.stringify(St.d()));
      if (PC.SaveTransfer) PC.SaveTransfer.backup();
      /* 老存档缺的字段先补齐，免得导入后只认得出钱和背包 */
      const def = {
        owned: [], members: [], coupons: {}, flags: {}, log: [], phone: {}, story: {},
        identity: null, snowmen: [], snowmenSeq: 1, forecast: null, forecastDay: null,
        body: null, bank: 0, earnedToday: 0, earnedTotal: 0, smsVersion: ''
      };
      Object.keys(def).forEach(k => {
        if (d[k] === undefined || d[k] === null && k !== 'identity' && k !== 'body' &&
            k !== 'forecast' && k !== 'snowmen') d[k] = def[k];
      });
      if (!d.phone) d.phone = {};
      if (!Array.isArray(d.phone.sms)) d.phone.sms = [];
      localStorage.setItem(SAVE_KEY, JSON.stringify(d));
      /* 内存里也立刻换成导入的这份：导入到 reload 之间若撞上自动存档
         （極刻发帖 / 位置记录），不会再把旧进度写回去覆盖掉刚导入的数据 */
      try { St.data = d; } catch (e) { }
      if (PC.SaveTransfer) PC.SaveTransfer.restore(o.extras);
    } catch (e) { PC.UI.toast('这台设备存不下（空间不足）'); PC.Audio.sfx('error'); return false; }
    PC.UI.toast((label || '导入') + '成功，正在重新进入街区…');
    PC.Audio.sfx('ach');
    setTimeout(() => { try { location.reload(); } catch (e) { } }, 650);
    return true;
  }
  function restoreBackup() {
    try {
      const b = localStorage.getItem(SAVE_KEY + '_backup');
      if (!b) { PC.UI.toast('还没有导入前的备份'); PC.Audio.sfx('error'); return; }
      localStorage.setItem(SAVE_KEY, b);
      /* v3.18.21：散落键也跟着撤回到导入之前 */
      if (PC.SaveTransfer && PC.SaveTransfer.restoreBackup) PC.SaveTransfer.restoreBackup();
      PC.UI.toast('已恢复导入前的进度，正在重新进入…');
      setTimeout(() => { try { location.reload(); } catch (e) { } }, 650);
    } catch (e) { PC.UI.toast('恢复失败'); }
  }
  function saveHTML() {
    const d = St.d();
    let kb = '—';
    try { kb = (new Blob([savePayload()]).size / 1024).toFixed(1); } catch (e) { }
    let h = '<div class="ph-set-group save-group"><div class="ph-set-title">存档 · 换设备继续玩</div>' +
      '<div class="ph-desc">整条街一次带走：主存档里的名字、雪人、预报、短信、相册、帖子，' +
      '和散落在别处的探索迷雾 / 曲库链接 / 拳皇战绩 / 篮球进度 / 剧情解锁，' +
      '全都打进同一个包。导入后接着 D' + d.day + ' ' + St.timeStr() + ' 继续逛。</div>';
    /* v3.18.21 存档体检：逐项显示「这一包里有没有」 */
    if (PC.SaveTransfer) {
      const inv = PC.SaveTransfer.inventory(d);
      const ext = PC.SaveTransfer.snapshot();
      const items = inv.concat(PC.SaveTransfer.KEYS.map(x => ({ label: x.label, ok: !!ext[x.k], n: 0 })));
      h += '<div class="save-inv-t">本包清单 · ' + items.filter(q => q.ok).length + '/' + items.length + ' 项已带上</div>';
      h += '<div class="save-inv">' + items.map(q =>
        '<span class="save-inv-i' + (q.ok ? ' ok' : '') + '">' + (q.ok ? '✓ ' : '— ') +
        U.escape(q.label) + (q.n > 1 ? ' ×' + q.n : '') + '</span>').join('') + '</div>';
      h += '<div class="ph-desc">导入时这些会一并写回新设备；导入前自动全量备份，导错了能一键恢复。</div>';
    }
    h += '<div class="ph-set-row"><span>当前进度</span><b>D' + d.day + ' · ' + kb + ' KB</b></div>';
    h += '<div class="ph-ops"><button class="mini" data-ph="saveexport">导出存档文件</button>' +
      '<button class="mini" data-ph="savecode">生成存档码</button>' +
      '<button class="mini" data-ph="savecopy">复制</button></div>';
    h += '<textarea id="phSaveBox" class="ph-save-box" readonly ' +
      'placeholder="点「生成存档码」后这里出现一长串文字，可以全选复制发给自己"></textarea>';
    h += '<div class="section-t">导入存档</div>';
    h += '<div class="ph-desc">选一个 .json 文件，或把存档码粘到下面。导入前会自动备份当前进度，导错了能撤回。</div>';
    h += '<input type="file" id="phLoadFile" class="ph-input" accept=".json,application/json">';
    h += '<textarea id="phLoadBox" class="ph-save-box" placeholder="把另一台设备的存档码粘在这里"></textarea>';
    h += '<button class="mini ph-big" data-ph="saveimport">导入并重新进入</button>';
    h += '<div class="ph-ops"><button class="mini" data-ph="saverestore">恢复导入前的备份</button></div></div>';
    return h;
  }

  function settingsHTML() {
    const M = PC.Music, np = M ? M.nowPlaying() : { enabled: true, volume: .55 };
    const d = St.d(), p = P();
    let h = '<div class="ph-set-group"><div class="ph-set-title">声音</div>' +
      '<div class="ph-set-row"><span>音量</span><span class="ph-vol-row">' +
      '<button class="mini" data-ph="vol:-">−</button><b>' + Math.round(np.volume * 100) + '%</b>' +
      '<button class="mini" data-ph="vol:+">＋</button></span></div>' +
      '<div class="ph-set-row"><span>全局开关</span><button class="mini" data-ph="mtoggle">' +
      (np.enabled ? '开' : '关') + '</button></div>' +
      '<div class="ph-set-row"><span>自动配乐</span><button class="mini" data-ph="mstop">恢复</button></div></div>';
    h += '<div class="ph-set-group"><div class="ph-set-title">显示</div>' +
      '<div class="ph-set-row"><span>墙纸</span><button class="mini" data-ph="wall">更换</button></div>' +
      '<div class="ph-set-row"><span>照片</span><b>' + p.album.length + ' 张</b></div>' +
      '<div class="ph-set-row"><span>清空胶卷</span><button class="mini" data-ph="albumclear">清空</button></div></div>';
    h += '<div class="ph-set-group"><div class="ph-set-title">关于本机</div>' +
      '<div class="ph-set-row"><span>名称</span><b>Infinite Lives Phone</b></div>' +
      '<div class="ph-set-row"><span>系统版本</span><b>' + U.escape(PC.Title.VER.v) + '</b></div>' +
      '<div class="ph-set-row"><span>型号</span><b>IL-921</b></div>' +
      '<div class="ph-set-row"><span>序列号</span><b>IL9212026</b></div>' +
      '<div class="ph-set-row"><span>容量</span><b>128 GB</b></div>' +
      '<div class="ph-set-row"><span>账户</span><b>' + U.money(d.money) + '　·　体力 ' +
      Math.round(d.stamina) + '</b></div>' +
      '<div class="ph-set-row"><span>声望等级</span><b>Lv.' +
      (PC.Fame ? PC.Fame.level(d) : Math.round(d.fame)) + ' / 100</b></div></div>';
    return h + saveHTML();
  }

  function appHTML(id) {
    if (view && view.kind === 'photo') return photoHTML(view.idx);
    if (view && view.kind === 'compose') return composeHTML();
    if (view && view.kind === 'mineDetail') return mineDetailHTML(view.id);
    if (view && view.kind === 'profile') return profileHTML();
    switch (id) {
      case 'feed': return feedTab === '我的' ? mineHTML() : feedHTML();
      case 'weather': return weatherHTML();
      case 'sms': return smsHTML();
      case 'delivery': return deliveryHTML();
      case 'ride': return rideHTML();
      case 'pickup': return pickupHTML();
      case 'earn': return earnHTML();
      case 'camera': return cameraHTML();
      case 'album': return albumHTML();
      case 'music': return musicHTML();
      case 'bag': return bagHTML();
      case 'estate': return estateHTML();
      case 'goals': return goalsHTML();
      case 'games': return gamesHTML();
      case 'settings': return settingsHTML();
      default: return deskHTML();
    }
  }

  /* 同一 App 里重绘（点赞 / 滤镜 / 开关）保持滚动位置；切 App、换视图、刷新才回顶部 */
  let lastDrawScreen = '', lastViewKey = '';
  function draw(resetScroll) {
    const a = APP_BY_ID[screen], night = St.isNight();
    const oldBody = document.querySelector('#panelBody .ph-body');
    const viewKey = view ? view.kind + ':' + (view.idx !== undefined ? view.idx : (view.id || '')) : '';
    const keepScroll = (!resetScroll && oldBody && screen === lastDrawScreen && viewKey === lastViewKey)
      ? oldBody.scrollTop : 0;
    const inner = '<div class="phone-shell' + (night ? ' ph-night' : '') +
      '" style="filter:brightness(' + bright + ')">' + statusBar() +
      (a ? appBar(a) + '<div class="ph-body ph-screen">' + appHTML(screen) + '</div>'
         : '<div class="ph-body ph-desk">' + deskHTML() + '</div>' + dockHTML()) + '</div>';
    /* 底部系统条放在所有 overlay 之后：锁屏 / 通知 / 控制中心盖不住「放下手机」 */
    const body = '<div class="phone-device"><span class="ph-power"></span><div class="ph-screen">' +
      '<div class="ph-island"></div>' + inner +
      (locked ? lockHTML() : '') + (showNotify ? notifyHTML() : '') +
      (showControl ? controlHTML() : '') +
      '<div class="ph-bottombar">' +
        '<button class="ph-bb" data-ph="desk">‹ 桌面</button>' +
        '<span class="ph-bb-ind"></span>' +
        '<button class="ph-bb down" data-ph="putdown"><i class="ph-bb-arrow"></i>放下手机</button>' +
      '</div></div></div>';
    PC.UI.openPanel(a ? '手机 · ' + a.name : '手机', body, '');
    const newBody = document.querySelector('#panelBody .ph-body');
    if (newBody && keepScroll) newBody.scrollTop = keepScroll;
    lastDrawScreen = screen; lastViewKey = viewKey;
    if (screen === 'camera' && !(view && view.kind === 'photo')) {
      renderCamera(); if (camFlashPending) { flash(); camFlashPending = false; }
    } else if (screen === 'games') startPhoneGame();
    else if (screen === 'music') { filterSongs(); updateMusicUI(); }
  }

  function filterSongs() {
    const q = musicQuery.trim().toLowerCase();
    document.querySelectorAll('#panelBody .ph-song').forEach(el => {
      el.style.display = (!q || (el.dataset.name || '').toLowerCase().includes(q)) ? '' : 'none';
    });
    document.querySelectorAll('#panelBody .ph-group').forEach(g => {
      const next = g.nextElementSibling;
      if (!next || !next.classList.contains('ph-song')) return;
      let n = next, any = false;
      while (n && n.classList.contains('ph-song')) { if (n.style.display !== 'none') any = true; n = n.nextElementSibling; }
      g.style.display = any ? '' : 'none';
    });
  }

  /* ---------------- 外卖 / 便车 / 回收 的时间推进 ---------------- */
  function order(itemId) {
    const p = P(), d = St.d(), it = PC.ITEMS[itemId];
    if (!it || p.pending) return;
    const m = menu().find(q => q.id === itemId), price = it.price + 4;
    if (d.money < price) { PC.UI.toast('钱不够，还差 ' + U.money(price - d.money)); PC.Audio.sfx('error'); return; }
    d.money -= price;
    p.pending = { item: itemId, shop: m ? m.shop : '街区小店', price, rider: U.pick(RIDERS),
      from: absMin(), at: absMin() + 14, t: 'D' + d.day + ' ' + St.timeStr() };
    p.orders.push({ t: p.pending.t, name: it.name, price, state: '配送中' });
    St.logMsg('手机下单：' + it.name + ' ' + U.money(price) + '，' + p.pending.rider + ' 接单');
    PC.Audio.sfx('cash'); St.save();
    PC.UI.toast(p.pending.rider + ' 接单了，正在赶来');
  }
  function deliver() {
    const p = P(), o = p.pending;
    if (!o) return;
    St.addItem(o.item, 1);
    const last = p.orders[p.orders.length - 1];
    if (last && last.state === '配送中') last.state = '已送达';
    p.pending = null;
    St.logMsg('外卖到了：' + (PC.ITEMS[o.item] ? PC.ITEMS[o.item].name : '订单') + ' 已放进背包');
    PC.Audio.sfx('doorBell');
    PC.UI.toast(o.rider + ' 把东西放门口了，已放进背包');
    St.save();
    if (PC.UI.panelOpen && screen === 'delivery') draw();
    PC.UI.updateHUD();
  }
  function tick() {
    const p = P(), d = St.d();
    if (p.pending && absMin() >= p.pending.at) deliver();
    if (p.pickup && absMin() >= p.pickup.at) arrivePickup();
    if (p.ride && absMin() >= p.ride.at) arriveRide();
    if (PC.Social) PC.Social.tick(d, tickCount);
    if (!PC.UI.panelOpen || $('panelTitle').textContent.indexOf('手机') < 0) return;
    tickCount++;
    const clock = $('phClock'); if (clock) clock.textContent = St.timeStr();
    const lc = $('phLockClock'); if (lc) lc.textContent = St.timeStr();
    if (screen === 'music') updateMusicUI();
    if (screen === 'camera' && !(view && view.kind === 'photo') && tickCount % 12 === 0) renderCamera();
    if (screen === 'delivery' && p.pending && tickCount % 30 === 0) {
      const bar = document.querySelector('#panelBody .ph-bar i');
      if (bar) { const o = p.pending, total = Math.max(1, o.at - o.from);
        bar.style.width = Math.round(U.clamp((absMin() - o.from) / total, 0, 1) * 100) + '%'; }
    }
    if ((screen === 'ride' && p.ride || screen === 'pickup' && p.pickup) && tickCount % 20 === 0) draw();
  }

  /* ---------------- 交互 ---------------- */
  function feedRefresh() {
    const p = P(), d = St.d();
    d.minute += 2;
    const n = PC.Social.refresh(d, 3);
    p.feedRead = PC.Social.ensure(d).posts.length;
    PC.Audio.sfx('screen'); St.save();
    PC.UI.toast('刷到 ' + n + ' 条新动态 · 游戏时间 +2 分钟');
    draw(true);
  }
  function musicDo(act) {
    const M = PC.Music; if (!M) return;
    let r = null;
    if (act.indexOf('mplay:') === 0) r = M.request(act.slice(6));
    else if (act === 'mstop') r = M.release();
    else if (act === 'mstep:1') r = M.step(1);
    else if (act === 'mstep:-1') r = M.step(-1);
    else if (act === 'mrand') {
      M.init(); const list = M.slots.filter(s => M.srcFor(s.key));
      r = list.length ? M.request(U.pick(list).key) : { ok: false, msg: '曲库还是空的，先填个链接' };
    } else if (act === 'mtoggle') {
      M.setEnabled(!M.enabled);
      r = { ok: true, msg: M.enabled ? '声音已打开，恢复游戏自动配乐' : '声音已关掉' };
    } else if (act === 'msetsrc') {
      const sel = $('phSrcSlot'), inp = $('phSrcInput');
      if (!sel || !inp || !inp.value.trim()) { PC.UI.toast('先选槽位、再粘贴一个链接或相对路径'); return; }
      M.setSrc(sel.value, inp.value.trim()); r = M.request(sel.value);
    } else if (act === 'mclearsrc') {
      const sel = $('phSrcSlot'); if (!sel) return;
      const key = sel.value, name = (M.slot(key) || { name: key }).name;
      const wasPlaying = M.isManual() && M.manualKey() === key;
      M.clearSrc(key); if (wasPlaying) M.release();
      r = { ok: true, msg: '已清空「' + name + '」的音源' + (wasPlaying ? '，并恢复游戏配乐' : '') };
    }
    if (r) { PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'ok' : 'error'); }
    draw();
  }

  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'jkRename') {
      const box = document.getElementById('jkPfPreview');
      if (box) {
        const v = PC.Identity ? PC.Identity.clean(e.target.value) : e.target.value.trim();
        const nm = v || '我';
        box.innerHTML = '预览：大家叫你 <b>' + (PC.U ? PC.U.escape(nm) : nm) +
          '</b>　·　@' + (PC.U ? PC.U.escape(v || '你') : (v || '你'));
      }
    }
  });
  document.addEventListener('click', e => {
    /* v3.18.17 点極刻配图看大图（图片本身没有 data-ph，先在这里截住） */
    const pic = e.target.closest && e.target.closest('.jk-photo img');
    if (pic && $('panelBody') && $('panelBody').contains(pic)) {
      e.preventDefault(); e.stopPropagation(); openImage(pic.src); return;
    }
    const b = e.target.closest('[data-ph]'); if (!b) return;
    if (!$('panelBody') || !$('panelBody').contains(b)) return;
    PC.Audio.init();
    const act = b.dataset.ph, p = P(), d = St.d();

    if (act === 'bright' || act === 'volrange') return;
    /* 放下手机：触屏上也能真的关掉手机，不用去找 ESC 或再点 HUD */
    if (act === 'putdown') {
      lastClose = Date.now();
      PC.Audio.sfx('bag');
      PC.UI.closePanel();
      return;
    }
    /* 存档导出 / 导入 */
    if (act === 'saveexport') { doExport(); return; }
    if (act === 'savecode') { doCode(); return; }
    if (act === 'savecopy') { doCopy(); return; }
    if (act === 'saveimport') {
      const box = $('phLoadBox');
      if (!box || !box.value.trim()) { PC.UI.toast('先选一个存档文件，或把存档码粘进来'); PC.Audio.sfx('error'); return; }
      applySave(box.value.trim(), '导入'); return;
    }
    if (act === 'saverestore') { restoreBackup(); return; }
    /* ---- v3.18.17 个人中心 / 改名 / 图片大图 ---- */
    if (act === 'jkprofile') {
      view = { kind: 'profile' }; screen = 'feed'; feedTopic = '';
      PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'jkprofileback') {
      view = null; feedTab = '我的'; PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'jkrename') {
      const inp = $('jkRename');
      const r = PC.Identity ? PC.Identity.set(inp ? inp.value : '') : { ok: false, msg: '未加载' };
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'screen' : 'error'); draw(); return;
    }
    if (act === 'jkrenameclear') {
      const r = PC.Identity ? PC.Identity.reset() : { ok: false };
      if (r.ok) PC.UI.toast('恢复成默认称呼了');
      PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'jkimgclose') { closeImage(); return; }
    if (act === 'unlock') { locked = false; PC.Audio.sfx('click'); draw(); return; }
    if (act === 'notify') { showNotify = !showNotify; showControl = false; PC.Audio.sfx('click'); draw(); return; }
    if (act === 'control') { showControl = !showControl; showNotify = false; PC.Audio.sfx('click'); draw(); return; }
    if (act === 'closeSheets') { showNotify = false; showControl = false; draw(); return; }
    if (act.indexOf('cctoggle:') === 0) {
      const i = Number(act.slice(9)); cc[i] = !cc[i];
      if (i === 0 && cc[0]) { cc[1] = false; cc[2] = false; }
      if ((i === 1 || i === 2) && cc[i]) cc[0] = false;
      if (i === 4 && PC.Music && PC.Music.setEnabled) PC.Music.setEnabled(!cc[4]);
      PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'cctorch') { bright = bright > 1 ? 1 : 1.22; draw(); return; }
    if (act === 'vol:-' || act === 'vol:+') {
      const M = PC.Music; if (M && M.setVolume)
        M.setVolume(Math.max(0, Math.min(1, (M.nowPlaying ? M.nowPlaying().volume : .55) + (act === 'vol:+' ? .1 : -.1))));
      PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'desk') { go('desk'); return; }
    if (act.indexOf('app:') === 0) { go(act.slice(4)); return; }
    /* 旧存档 / 旧面板里的调用兼容 */
    if (act.indexOf('tab:') === 0) { go(act.slice(4)); return; }
    if (act === 'gohome') { PC.Phone.hailRide(); return; }
    if (act === 'camselfie') { p.cam.facing = 'front'; shoot(); return; }
    if (act.indexOf('albumdel:') === 0) { p.album.splice(Number(act.slice(9)), 1); view = null; St.save(); draw(); return; }
    if (act === 'refresh') { feedRefresh(); return; }
    if (act.indexOf('like:') === 0 || act.indexOf('comment:') === 0 || act.indexOf('share:') === 0) {
      const sep = act.indexOf(':'), k = act.slice(0, sep), id = act.slice(sep + 1);
      const q = PC.Social.ensure(d).posts.find(x => x.id === id);
      if (!q) return;
      if (k === 'like') { if (!p.liked[id]) { p.liked[id] = true; PC.Social.bump(d, id, 'likes', 1); p.likes++; } }
      else if (k === 'comment') { PC.Social.bump(d, id, 'comments', 1); p.comments++; }
      else { PC.Social.bump(d, id, 'reposts', 1); p.shares++; }
      St.save(); draw(); return;
    }
    if (act === 'wall') { p.wall = (p.wall + 1) % 4; St.save(); PC.Audio.sfx('click'); draw(); return; }

    /* ---- 極刻 ---- */
    if (act.indexOf('jktab:') === 0) { feedTab = act.slice(6); feedTopic = ''; feedLimit = 12; view = null; screen = 'feed'; PC.Audio.sfx('click'); draw(); return; }
    if (act.indexOf('topic:') === 0) { feedTopic = act.slice(6); feedTab = '推荐'; feedLimit = 12; screen = 'feed'; view = null; PC.Audio.sfx('click'); draw(); return; }
    if (act === 'jkclear') { feedTopic = ''; draw(); return; }
    if (act === 'jkcompose') { view = { kind: 'compose' }; screen = 'feed'; draw(); return; }
    if (act === 'jkclosecompose') { view = null; draw(); return; }
    if (act === 'jkattach') { view = { kind: 'compose', attach: true }; draw(); return; }
    if (act === 'jksend') {
      const inp = $('jkText'), txt = inp ? inp.value.trim() : '';
      if (!txt) { PC.UI.toast('写点什么再发'); return; }
      const photo = (view && view.attach && p.album.length) ? p.album[p.album.length - 1].data : '';
      const q = PC.Social.post(d, txt, { photo });
      if (!q) { PC.UI.toast('这条刚发过，换句话试试'); return; }
      p.comments += 0; view = null; PC.Audio.sfx('screen');
      PC.UI.toast('发到極刻了，等会儿看看有没有人回');
      St.save(); draw(); return;
    }
    if (act === 'jkrefresh') { feedRefresh(); return; }
    if (act === 'jkmore') { feedLimit += 12; draw(); return; }
    if (act.indexOf('jklike:') === 0) {
      const id = act.slice(7), q = PC.Social.ensure(d).posts.find(x => x.id === id);
      if (!q) return;
      if (p.liked[id]) { p.liked[id] = false; PC.Social.bump(d, id, 'likes', -1); }
      else { p.liked[id] = true; PC.Social.bump(d, id, 'likes', 1); p.likes++; St.change('mood', 1); }
      PC.Audio.sfx('ok'); St.save(); draw(); return;
    }
    if (act.indexOf('jkcomment:') === 0) {
      const id = act.slice(10), q = PC.Social.ensure(d).posts.find(x => x.id === id);
      if (!q) return;
      PC.Social.bump(d, id, 'comments', 1); p.comments++; St.change('mood', 1);
      PC.Audio.sfx('click'); PC.UI.toast('留了句「这条街真不错」');
      St.save(); draw(); return;
    }
    if (act.indexOf('jkshare:') === 0) {
      const id = act.slice(8), q = PC.Social.ensure(d).posts.find(x => x.id === id);
      if (!q) return;
      PC.Social.bump(d, id, 'reposts', 1); p.shares++;
      PC.Social.refresh(d, 1);
      PC.Audio.sfx('screen'); PC.UI.toast('转出去了，街区又多一条');
      St.save(); draw(); return;
    }
    if (act.indexOf('postmenu:') === 0) { PC.UI.toast('长按能收藏，这里先点个赞吧'); return; }
    if (act.indexOf('mineopen:') === 0) { view = { kind: 'mineDetail', id: act.slice(9) }; screen = 'feed'; draw(); return; }
    if (act === 'mineback') { view = null; feedTab = '我的'; screen = 'feed'; draw(); return; }
    if (act.indexOf('minedel:') === 0) {
      PC.Social.deleteMine(d, act.slice(8));
      view = null; PC.Audio.sfx('error'); PC.UI.toast('这条删掉了'); draw(); return;
    }

    /* ---- 照片回看 ---- */
    if (act.indexOf('pvopen:') === 0) { view = { kind: 'photo', idx: Number(act.slice(7)) }; screen = 'album'; draw(); return; }
    if (act === 'pvback') { view = null; screen = 'album'; draw(); return; }
    if (act === 'pvprev') { view.idx = (view.idx - 1 + p.album.length) % p.album.length; draw(); return; }
    if (act === 'pvnext') { view.idx = (view.idx + 1) % p.album.length; draw(); return; }
    if (act.indexOf('pvdel:') === 0) {
      p.album.splice(Number(act.slice(6)), 1); view = null; St.save(); PC.Audio.sfx('error'); draw(); return;
    }
    if (act.indexOf('pvshare:') === 0) {
      const a = p.album[Number(act.slice(8))]; if (!a) return;
      PC.Social.post(d, '刚在' + a.scene + '拍了一张，' + a.filter + '。', { photo: a.data, topic: '随手拍' });
      PC.Audio.sfx('screen'); PC.UI.toast('照片发到極刻了');
      St.save(); view = null; screen = 'feed'; draw(); return;
    }
    if (act === 'albumclear') { p.album = []; view = null; St.save(); PC.UI.toast('胶卷清空了'); PC.Audio.sfx('error'); draw(); return; }

    /* ---- 相机 ---- */
    if (act.indexOf('camfilter:') === 0) { p.cam.filter = Number(act.slice(10)) || 0; St.save(); PC.Audio.sfx('click'); renderCamera(); draw(); return; }
    if (act === 'camgrid') { p.cam.grid = !p.cam.grid; St.save(); draw(); return; }
    if (act === 'camflash') { p.cam.flash = !p.cam.flash; St.save(); draw(); return; }
    if (act.indexOf('camface:') === 0) { p.cam.facing = act.slice(8); St.save(); renderCamera(); draw(); return; }
    if (act === 'camflip') { p.cam.facing = p.cam.facing === 'back' ? 'front' : 'back'; St.save(); renderCamera(); draw(); return; }
    if (act === 'camfocus') { PC.Audio.sfx('click'); return; }
    if (act === 'shoot') { shoot(); return; }

    /* ---- 顺路 ---- */
    if (act.indexOf('ridehail:') === 0) {
      const q = act.split(':'); hailRide(Number(q[1]), Number(q[2])); return;
    }
    if (act === 'ridecancel') {
      const o = p.ride; if (!o) return;
      St.change('money', Math.floor(o.fee / 2));
      p.ride = null;
      PC.UI.toast('跟司机说了声不用了，退回一半车钱'); PC.Audio.sfx('error');
      St.save(); draw(); PC.UI.updateHUD(); return;
    }
    /* ---- 上门回收 ---- */
    if (act === 'pickhail') { hailPickup(); return; }
    if (act === 'pickcancel') {
      p.pickup = null; PC.UI.toast('跟师傅说不用来了'); PC.Audio.sfx('error'); St.save(); draw(); return;
    }
    if (act === 'pickstreet') {
      PC.UI.closePanel(); if (PC.UI.openRecycle) PC.UI.openRecycle(); return;
    }

    /* ---- 赚钱：兼职 / 委托 / 摆摊 / 银行 / 成就 ---- */
    if (act.indexOf('job:') === 0) {
      const q = act.split(':');
      PC.UI.closePanel(); PC.UI.startJob(q[1], q[2]); return;
    }
    if (act.indexOf('gig:') === 0) {
      /* 3.11：接单前先放那一小段剧情，玩家看完再决定接不接 */
      PC.JobSystem.openGigStory(act.slice(4));
      return;
    }
    if (act === 'gigwhere') { PC.JobSystem.openGigWhere(); return; }
    if (act === 'gigdrop')  { PC.JobSystem.openGigDrop(); return; }
    if (act === 'giglog')   { PC.JobSystem.openGigLog(); return; }
    if (act === 'gigsgo') { PC.UI.closePanel(); PC.UI.openGigBoard(); return; }
    if (act === 'stallgo') { PC.UI.closePanel(); PC.UI.openStall(); return; }
    if (act.indexOf('bank:') === 0) {
      const v = Number(act.slice(5));
      if (v > 0) {
        if (d.money < v) { PC.UI.toast('现金不够存'); PC.Audio.sfx('error'); return; }
        d.money -= v; d.bank = (d.bank || 0) + v;
        St.logMsg('往沁银行存了 ' + U.money(v));
        PC.UI.toast('存入 ' + U.money(v) + '，每日 1.5% 日息'); PC.Audio.sfx('coin');
      } else {
        const q0 = -v, amt = Math.min(q0, d.bank || 0);
        if (amt <= 0) { PC.UI.toast('账户里没这么多'); PC.Audio.sfx('error'); return; }
        d.bank -= amt; d.money += amt;
        St.logMsg('从沁银行取了 ' + U.money(amt));
        PC.UI.toast('取出 ' + U.money(amt)); PC.Audio.sfx('coin');
      }
      St.save(); draw(); PC.UI.updateHUD(); return;
    }
    if (act.indexOf('ach:') === 0) {
      const r = PC.JobSystem.claim(act.slice(4));
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'coin' : 'error');
      draw(); PC.UI.updateHUD(); return;
    }
    if (act === 'goalsgo') { PC.UI.closePanel(); PC.UI.openPlay(); return; }

    /* ---- 背包 / 房产 ---- */
    if (act.indexOf('useitem:') === 0) {
      const r = St.useItem(act.slice(8));
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'ok' : 'error');
      St.save(); draw(); PC.UI.updateHUD(); return;
    }
    if (act.indexOf('estbuy:') === 0) {
      const r = PC.Estate.buy(act.slice(7));
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'coin' : 'error');
      if (r.ok && PC.World && PC.World.refresh) { PC.World.refresh('home'); PC.World.refresh('park'); }
      St.save(); draw(); PC.UI.updateHUD(); return;
    }
    if (act.indexOf('esthome:') === 0) {
      const r = PC.Estate.setHome(act.slice(8));
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'ok' : 'error');
      if (r.ok && PC.World && PC.World.refresh) PC.World.refresh('park');
      draw(); return;
    }
    if (act.indexOf('estrent:') === 0) {
      const r = PC.Estate.toggleRent(act.slice(8));
      PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'ok' : 'error'); draw(); return;
    }

    /* ---- 信息 / 音乐 / 外卖 / 游戏 ---- */
    if (act.indexOf('smsopen:') === 0) {
      smsOpen = Number(act.slice(8));
      const m = p.sms[smsOpen]; if (m) { m.unread = false; St.save(); }
      PC.Audio.sfx('click'); draw(); return;
    }
    if (act === 'smsback') { smsOpen = -1; PC.Audio.sfx('click'); draw(); return; }
    if (act === 'smsread') { p.sms.forEach(m => { m.unread = false; }); smsOpen = -1; St.save(); draw(); return; }
    if (act.indexOf('mplay:') === 0 || act === 'mstop' || act.indexOf('mstep:') === 0 ||
        act === 'mrand' || act === 'mtoggle' || act === 'msetsrc' || act === 'mclearsrc') { musicDo(act); return; }
    if (act.indexOf('mfill:') === 0) {
      const sel = $('phSrcSlot');
      if (sel) { sel.value = act.slice(6); const inp = $('phSrcInput'); if (inp) inp.focus(); }
      PC.UI.toast('已选中该槽位，在下面粘贴链接再点「保存并播放」'); return;
    }
    if (act.indexOf('order:') === 0) { order(act.slice(6)); draw(); return; }
    if (act === 'urge') {
      if (!p.pending) return;
      if (U.chance(.35)) { p.pending.at -= 6; PC.UI.toast('骑手说马上马上，真的快了 6 分钟'); PC.Audio.sfx('ok'); }
      else { St.change('mood', -2); PC.UI.toast('骑手回了个「…」，心情 -2'); PC.Audio.sfx('error'); }
      St.save(); draw(); return;
    }
    if (act === 'cancel') {
      if (!p.pending) return;
      const back = Math.round(p.pending.price * .8);
      St.change('money', back);
      const last = p.orders[p.orders.length - 1]; if (last) last.state = '已取消';
      p.pending = null;
      PC.UI.toast('订单取消，退回 ' + U.money(back));
      PC.Audio.sfx('error'); St.save(); draw(); PC.UI.updateHUD(); return;
    }
    if (act.indexOf('game:') === 0) { gameKind = act.slice(5); PC.Play.stopGame(); draw(); return; }
    if (act === 'gachaPhone') {
      const r = PC.Play.gacha(); PC.UI.toast(r.msg); PC.Audio.sfx(r.ok ? 'coin' : 'error');
      PC.UI.updateHUD(); return;
    }
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (!$('panelBody') || !$('panelBody').contains(t)) return;
    if (t.id === 'phVol' && PC.Music) {
      PC.Music.setVolume(Number(t.value) / 100);
      const lab = t.nextElementSibling;
      if (lab) lab.innerHTML = lab.innerHTML.replace(/当前 \d+%/, '当前 ' + t.value + '%');
    }
    if (t.dataset && t.dataset.ph === 'bright') {
      bright = Number(t.value) / 100;
      const sh = document.querySelector('#panelBody .phone-shell');
      if (sh) sh.style.filter = 'brightness(' + bright + ')';
      const lab = t.nextElementSibling; if (lab) lab.textContent = t.value + '%';
    }
    if (t.dataset && t.dataset.ph === 'volrange' && PC.Music && PC.Music.setVolume) {
      PC.Music.setVolume(Number(t.value) / 100);
      const lab = t.nextElementSibling; if (lab) lab.textContent = t.value + '%';
    }
    if (t.id === 'phSearch') { musicQuery = t.value; filterSongs(); }
  });

  /* 选了 .json 存档文件：读进文本框，让用户自己点「导入并重新进入」确认 */
  document.addEventListener('change', e => {
    const t = e.target;
    if (!t || t.id !== 'phLoadFile' || !t.files || !t.files[0]) return;
    const r = new FileReader();
    r.onload = () => {
      const box = $('phLoadBox');
      if (box) box.value = String(r.result || '');
      PC.UI.toast('存档文件读好了，点「导入并重新进入」确认');
      PC.Audio.sfx('click');
    };
    r.onerror = () => { PC.UI.toast('文件读不出来，换一个试试'); PC.Audio.sfx('error'); };
    r.readAsText(t.files[0]);
  });

  /* ---------------- 对外 API ---------------- */
  PC.Phone = {
    open, toggle, tick, deliver, rollFeed, menu, POSTS, APPS, receiveSMS,
    unlock: () => { locked = false; draw(); },
    /* 主界面冗余入口全部重定向到这里 */
    gotoEarn: () => open('earn'),
    gotoMusic: () => open('music'),
    gotoRecycle: () => open('pickup'),
    gotoJobs: () => open('earn'),
    gotoBag: () => open('bag'),
    gotoEstate: () => open('estate'),
    putDown: () => {
      lastClose = Date.now();
      PC.UI.closePanel();
      PC.Audio.sfx('bag');
    },
    hailRide: () => {
      open('ride');
      PC.UI.toast('顺路车在这儿叫，挑一辆等一会儿就到家');
    },
    get locked() { return locked; },
    get screen() { return screen; },
    get tab() { return screen; }, set tab(v) { screen = APP_BY_ID[norm(v)] ? norm(v) : 'desk'; },
    draw, openImage, closeImage, profileHTML, weatherHTML, glyph,
    go, draw
  };
  initLightbox();
  if (PC.UI) {
    PC.UI.openPhone = open;
    PC.UI.togglePhone = toggle;
    /* 主界面旧面板统一改成手机内对应 App，不再另开一层 */
    PC.UI.openMusic = () => open('music');
    PC.UI.toggleMusic = () => open('music');
    PC.UI.openEarn = () => open('earn');
  }
})();
