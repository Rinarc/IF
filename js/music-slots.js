/* ================================================================
   music-slots.js —— v3.18.4 · 全部音乐档位总表
   ★ 这是你「一个一个填」的唯一文件 ★

   怎么填：
     每一行第 4 个引号里就是音源路径，把 "" 换成自己的文件即可。
       S("yulong.day", "迂龙路 · 白天", "街区", "", "17°C 晴 · 第二张设计稿")
                                              ↑ 填这里
     1) 把 mp3 / ogg / wav 放进本项目的 music/ 目录，写 "music/xxx.mp3"
     2) 或写完整链接 "https://example.com/xxx.mp3"
     3) 留 "" = 这个档位静默，不报错、不打断游戏
     4) 也可以按 N 打开手机「音乐」App，在曲库里逐个粘链接，
        会存到本机 localStorage 并优先于这里（想让本文件生效就在面板里清掉）

   说明：
     · 共 59 档（58 个常驻 + 1 个通关后才解锁的剧情奖励单曲）。
     · 你给的 music.js / music-extra.js 逐字节未动；它们仍会生成基础槽位，
       但启动时本总表会接管：同名槽位换成这里的定义，顺序也按这里排。
       所以只改这一个文件就够了，别再去改那两个。
     · 每家店一个专属位；新加店铺若没写进本表，会自动补一个空位排在末尾。
     · 「剧情」里的 story.hamster 带 locked：通关前不注册进曲库，
       保持 v3.17.2「通关前不知道有这首歌」的设定；通关时自动解锁。
     · 分组：街区 / 场景 / 店铺 / 小游戏 / 剧情；手机曲库与配乐面板都按此显示。
   ================================================================ */
(function () {
  const PC = window.PC = window.PC || {};
  const S = (key, name, group, src, hint, opt) =>
    Object.assign({ key, name, group, src: src || '', hint: hint || '' }, opt || {});

  const ALL = [
    /* ── 街区 ────────────────────────────────────────── */
    S("street.day", "曙光路 · 白天", "街区", "music/street_day.mp3", "晴天的中心街"),
    S("street.night", "曙光路 · 夜晚", "街区", "music/street_night.mp3", "19:00–06:00 自动切换"),
    S("street.rain", "曙光路 · 雨天", "街区", "music/street_rain.mp3", "可选；留空则沿用白天/夜晚"),
    S("yulong.day", "迂龙路 · 白天", "街区", "music/yulong_day.mp3", "17°C 晴 · 第二张设计稿"),
    S("yulong.night", "迂龙路 · 夜晚", "街区", "music/yulong_night.mp3", "19:00–06:00 自动切换"),
    S("yulong.rain", "迂龙路 · 雨天", "街区", "music/street_rain.mp3", "可选；留空沿用白天/夜晚"),
    S("beach", "海滩 · 浪声", "街区", "music/beach.mp3", "留空则静默 · 可放海浪环境音"),
    S("beach.night", "海滩 · 夜晚", "街区", "", "留空沿用 beach"),
    S("beach.rain", "海滩 · 雨天", "街区", "", "留空沿用 beach"),
    S("luohua.day", "落华城 · 早市", "街区", "music/luohua_day.mp3", "开市到日落 · 灯笼还没点的那段"),
    S("luohua.night", "落华城 · 灯市", "街区", "music/luohua_night.mp3", "入夜自动换曲 · 第一盏灯合上闸时起"),

    /* ── 场景 ────────────────────────────────────────── */
    S("campus", "渊迂市汾阳中学", "场景", "music/fenyang_school.mp3", "进校园自动播放"),
    S("metro", "曙光路站 · 地下街", "场景", "music/metro.mp3", "地铁与站台"),
    S("metro.hall", "地铁站厅 · 闸机", "场景", "", "留空则沿用 metro 槽位"),
    S("train", "地铁车厢 · 行驶中", "场景", "", "坐车那几秒"),
    S("tram", "有轨电车 · 站台", "场景", "", "留空则静默"),
    S("park", "林景园", "场景", "music/harbour.mp3", "公园"),
    S("estate", "林景园 · 小区", "场景", "music/harbour.mp3", "小区中轴 / 水池 / 健身区 · 留空则静默"),
    S("villa", "林景园 · 别墅", "场景", "", "A / B / C 座通用 · 留空则静默"),
    S("home", "林景园 · 公寓家里", "场景", "music/harbour.mp3", "留空则沿用大街"),
    S("underground", "地下小吃一条街", "场景", "", "下沉街 · 留空则静默"),
    S("yuanyu", "渊迂市渊迂中学", "场景", "", "第二张稿的校门 · 留空则静默"),

    /* ── 店铺 ────────────────────────────────────────── */
    S("shop.default", "店铺 · 通用", "店铺", "music/shop_default.mp3", "未单独配乐的店都用它"),
    S("shop:jishe", "极设数码", "店铺", "", "店内专属"),
    S("shop:mloffe", "M-Coffee 麦妃咖啡", "店铺", "", "店内专属"),
    S("shop:familygo", "FAMILY GO 齐率", "店铺", "", "店内专属"),
    S("shop:snack2", "食趣 SNACK²", "店铺", "", "店内专属"),
    S("shop:hardware", "硬件运动", "店铺", "", "店内专属"),
    S("shop:mart", "齐阵", "店铺", "", "店内专属"),
    S("shop:book", "消遣书屋", "店铺", "", "店内专属"),
    S("shop:travel", "环球旅行", "店铺", "", "店内专属"),
    S("shop:estate", "户连房产", "店铺", "", "店内专属"),
    S("shop:gym", "游泳健身", "店铺", "", "店内专属"),
    S("shop:lock", "曙光锁匠", "店铺", "", "店内专属"),
    S("shop:myworld", "麦芬文具", "店铺", "", "店内专属"),
    S("shop:bbq", "蒸汽烤肉", "店铺", "", "店内专属"),
    S("shop:arcade", "无限起程电玩", "店铺", "", "店内专属"),
    S("shop:pixelgame", "像素电玩", "店铺", "", "店内专属"),
    S("shop:rent", "旺铺招租", "店铺", "", "店内专属"),
    S("shop:vending", "自助售卖机", "店铺", "", "店内专属"),
    S("shop:y_snackstreet", "小吃一条街", "店铺", "", "店内专属"),
    S("shop:y_netbar", "星晨网吧", "店铺", "", "店内专属"),
    S("shop:y_wardrobe", "霍尔德比 Honor Wardrobe", "店铺", "", "店内专属"),
    S("shop:y_virtualland", "Virtualland 虚拟歌手音乐店", "店铺", "", "店内专属"),
    S("shop:y_barbershop", "转角理发店 Corner Barber", "店铺", "", "店内专属"),
    S("shop:y_paynow", "PAY NOW 游趣", "店铺", "", "店内专属"),
    S("shop:y_court", "渊迂市高级人民法院", "店铺", "", "店内专属"),
    S("shop:y_arrival", "迂龙路站 · 北中 51", "店铺", "", "店内专属"),
    S("shop:y_metrooffice", "迂广地铁商务公司", "店铺", "", "店内专属"),
    S("shop:y_dapaidang", "迂龙大排档", "店铺", "", "店内专属"),
    S("shop:y_telecom", "星降电信", "店铺", "", "店内专属"),
    S("shop:y_airport", "ACW 机场联络线 · 迂龙路站", "店铺", "", "店内专属"),
    S("shop:y_sline", "S1 / S2 线 站台", "店铺", "", "店内专属"),
    S("shop:y_hiring", "We are hiring! 公司招人", "店铺", "", "店内专属"),
    S("shop:y_police", "POLICE 保安亭", "店铺", "", "店内专属"),

    /* ── 小游戏 ────────────────────────────────────────── */
    S("basketball.1", "半场篮球 · 曲 1", "小游戏", "music/streetbattle-1.mp3", "streetbattle-1.mp3 · 进场与曲 2 随机轮换"),
    S("basketball.2", "半场篮球 · 曲 2", "小游戏", "music/streetbattle-2.mp3", "streetbattle-2.mp3 · 播完自动随机切歌"),
    S("kof.menu", "拳皇吴铭玄 · 大厅", "小游戏", "music/kof.mp3", "进机台选模式时播放 · 你说自己做 BGM，这里留档位"),
    S("kof.battle", "拳皇吴铭玄 · 对战", "小游戏", "music/kof.mp3", "开打那一刻切到它 · 退出机台恢复按场景该播的曲子"),

    /* ── 剧情 ────────────────────────────────────────── */
    S("livehouse", "阿弦的地下 Livehouse · 现场", "剧情", "music/livehouse.mp3", "预留：破音响 / 闷热现场环境音，留空则静默"),
    S("story.hamster", "我是一只小仓鼠 · 豆沙包先生", "剧情", "music/I_am_a_little_hamster.mp3", "《虚拟实体实非虚》结局奖励 · 通关前锁定，曲库里不出现", { locked: true, unlock: 'vl' }),
  ];

  const byKey = {};
  ALL.forEach(s => { byKey[s.key] = s; });

  /* ---- 接管：把总表里的对象直接放进 PC.Music.slots（同一引用，改这里立即生效） ---- */
  const M = PC.Music;
  if (M && Array.isArray(M.slots)) {
    ALL.forEach(item => {
      if (item.locked) return;                       // 锁定档位等剧情解锁
      const i = M.slots.findIndex(s => s.key === item.key);
      if (i >= 0) M.slots[i] = item; else M.slots.push(item);
    });
    /* 按总表顺序排好；总表之外（例如以后新加的店铺）补空位排在最后 */
    const rank = {}; ALL.forEach((s, i) => { rank[s.key] = i; });
    const r = k => rank[k] === undefined ? 99999 : rank[k];
    M.slots.sort((a, b) => r(a.key) - r(b.key));
  }

  PC.MusicSlots = {
    ALL,
    get(key) { return byKey[key] || null; },
    list() { return ALL.slice(); },
    count() { return ALL.length; },
    configured() { return ALL.filter(s => !!s.src).length; },
    locked(key) { return !!(byKey[key] && byKey[key].locked); },
    /* 剧情通关后把 locked 档位放进曲库；幂等 */
    reveal(key) {
      if (!M || !Array.isArray(M.slots)) return false;
      const s = byKey[key];
      if (!s) return false;
      if (M.slots.some(q => q.key === key)) return true;
      const copy = Object.assign({}, s);
      delete copy.locked; delete copy.unlock;
      M.slots.push(copy);
      return true;
    }
  };
  PC.MUSIC_SLOTS = ALL;        // 控制台可直接查看 / 批量替换
})();
