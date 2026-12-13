/* title.js —— 真正的开始游戏界面 · 中央动态信息屏
 * 视觉语言沿用街区「地面 LED 显示屏」：呼吸发光边 / 点阵底纹 / 切页闪白 /
 * 进度条 / 滚动跑马灯 / 扫描线 / 移动亮线 / 噪点；但轮播内容换成
 * 版本号、更新日志、主角状态（读本地存档），每 4.6 秒自动切换。
 */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, D = PC.Draw;
  const $ = id => document.getElementById(id);

  const VER = PC.VERSION = {
    v: 'v3.18.10',
    build: 'BUILD 2026.11.29 · REAL LEAGUE FINAL',
    engine: 'HTML5 / CANVAS 2D',
    title: '无限極人生'
  };

  /* 局部文字：固定字号，不受游戏画布 TEXT_SCALE 影响 */
  const FAM = '"Courier New","WenQuanYi Micro Hei","Microsoft YaHei",monospace';
  function font(ctx, size, bold) { ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FAM; }
  function txt(ctx, str, x, y, size, color, align, bold) {
    font(ctx, size, bold);
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = color || '#fff';
    ctx.fillText(str, Math.round(x), Math.round(y));
  }
  function shadow(ctx, str, x, y, size, color, align) {
    txt(ctx, str, x + 1, y + 1, size, '#050818', align, true);
    txt(ctx, str, x, y, size, color || '#fff', align, true);
  }
  function measure(ctx, str, size) { font(ctx, size, false); return ctx.measureText(str).width; }

  /* ---------- 轮播页数据 ---------- */
  const UPDATES = [
    '◆ 修回家：亲自走到林景园自家楼下按 A 直接推门进屋，不再弹手机叫车',
    '◆ 街区便车点新增「走路回林景园」，从南门进小区自己走过去，不花钱',
    '◆ 竖屏摇杆重做：手指按哪就以哪为原点，带死区与奔跑迟滞',
    '◆ 竖屏摇杆放大抬高，拖动完全跟手、松手柔和回中，不再一碰就冲',
    '◆ 打开对话 / 面板自动松开摇杆，关掉后角色不再朝旧方向滑',
    '◆ 摇杆输出做帧级平滑，斜向与微操不再突跳',
    '◆ 乘车加减速：发车提速 / 区间匀速 / 进站减速，窗外隧道灯与走字屏跟着变',
    '◆ 到站车门 0.75 秒渐进滑开，伴随开门叮咚，站台屏蔽门同步开合',
    '◆ 新增车厢广播字幕条，与每次报站同屏滚动',
    '◆ 到站屏右上角显示运行状态（启动 / 运行中 / 减速进站 / 停站中）',
    '◆ 站台候车乘客在开门后缓慢走动，吊环摆幅随车速变化',
    '◆ 到站屏详情补上「最近一条车厢广播」',
    '◆ 乘地铁重做：车门上方双 LCD 到站屏（下一站 / 开门侧 / 倒计时 / 站序点亮）',
    '◆ 动态线路图屏：站名、当前站高亮、换乘站标识随车程推进',
    '◆ LED 走字屏按发车 / 区间 / 即将到站 / 到站四阶段换文案，到站自动播报',
    '◆ 车厢内饰更像地铁：分段座椅、优先席、吊环扶手、塞拉门、贯通道、安全标识',
    '◆ 车窗隧道灯流动，快到站时窗外真的出现站台与候车乘客',
    '◆ 可交互：看到站屏、看线路图、看车门指示灯、紧急通话器',
    '◆ 菜单大简化：底部只留 01/02/03 编号键 + 金色开始对战',
    '◆ 去掉左下角难度选项与网页式大面板，开启对局改成极简选人清单',
    '◆ 吴铭玄巨型立绘居中，横屏竖屏都在正中间',
    '◆ 对手从 6 位扩到 12 位，点「开始对战」一行一个直接开打',
    '◆ 主色调改红色：赤月夜空 / 红金网格 / 火星流 / 红色名牌与按键',
    '◆ 大厅动态加强：自转赤月光环、环绕火星、彗尾扫光、周期爆发',
    '◆ 拳皇主界面按参考重做：深蓝夜空 / 大月亮 / 巨型立绘 / 细线顶栏',
    '◆ 左上标题与公告、右上角色卡、难度条、底部简明按钮排 + 金色开始对战',
    '◆ 战斗键改成半透明斜切八边形：大字汉字 + 键位 + 招式名 + 金色 ULTIMATE',
    '◆ 方向操控改为整盘拖拽摇杆，四个方向键只作刻度指示，不再点按',
    '◆ 对局开始上方「战斗开始」横幅动画：砸落、速度线、光环与粒子',
    '◆ 吴铭玄专属蓝金气焰；汾阳乱舞大招重制：Cut-in + 全屏多段光刃 + 残影',
    '◆ 特效引擎新增开场横幅、交叉光刃、金蓝双色冲击环与色差慢镜',
    '◆ 拳皇吴铭玄大厅重做：顶栏标签 / 扫光品牌 / 角色档案 / 公告跑马灯',
    '◆ 五个立体菜单按钮排取代旧列表，五档难度画像与养成条全部可点',
    '◆ 新增动态氛围层：上升火星 / 斜向速度线 / 查克拉光斑 / 地面脉冲环',
    '◆ 按钮涟漪与粒子爆发、技能格浮动详情、赛季倒计时、在线人数波动',
    '◆ 大立绘随所选模式换动作帧并带呼吸缩放，大厅色调五套随模式切换',
    '◆ 战斗屏虚拟按键与结算完全不动；五种视口实测零溢出',
    '◆ 全部音乐档位收进 js/music-slots.js：59 档一行一条，填第 4 个引号即可',
    '◆ 你给的 music.js / music-extra.js 逐字节未动，启动时由总表统一接管',
    '◆ 旧配乐面板补齐「小游戏 / 剧情」分组；手机曲库 58 档按五组全显示',
    '◆ 剧情奖励单曲仍通关前锁定；拳皇大厅 / 对战 BGM 档位也留好并接上线',
    '◆ 修复：唱片店剧情中途退出再打开，会自动回到原场景接着播，不用再找门口的续播点',
    '◆ 区分「退出时没播完」与「主动稍后再看」；老存档搁下的剧情也能自动接回',
    '◆ 继续进度没丢：进度 / A-B 选择 / 心态 / 隐藏思绪 / 奖励解锁全部随存档保留',
    '◆ 街上、唱片店内、Livehouse 三处都有常驻「继续剧情」点；重开还会提示下一步去哪',
    '◆ 修复买衣服界面竖屏：立绘不再被压成一条，按钮不再溢出面板底部',
    '◆ 竖屏改分类横滑 + 列表 / 预览 / 操作三段独立滚动，选性别与理发店同样适配',
    '◆ 主角像素精绘：每格拆成 2×2 子像素（24×32），笔触数 ×2.7~3.1，尺寸一点没变',
    '◆ 补眉眼/眼神光/鼻影/唇线/耳/腮红、一缕缕发丝、领口罗纹、门襟纽扣、口袋缝线',
    '◆ 补鞋带/鞋头高光、裤缝与裙褶、手指分隔、衣服体积高光与布料细点',
    '◆ 单品小图标同步细化；街区小人（sc=1）自动回退整格，逐像素与旧版一致',
    '◆ PC.Avatar.setDetail(false) 可一键切回老观感，方便自己 A/B 对比',
    '◆ 霍尔德比内部精绘：地砖导视动线 / 品牌墙 / 玻璃橱窗反光 / 暖光锥',
    '◆ 十排货架按 A~F 六区摆开，分区吊牌 + 价签 + 促销立牌，走到哪排试哪排',
    '◆ 货架前按 A 直接打开对应分区衣柜；真人模特穿的就是能买到的那一件',
    '◆ 全身镜实时映出主角当前这身；2F 加玻璃礼服展柜与限定礼服台',
    '◆ 收银台精绘 POS / 扫码枪 / 购物袋 / 会员牌 / 一米线，另有店员推荐与购物小票',
    '◆ 大动作：主角形象可变 —— 进游戏先选性别，男女各一套标志形象',
    '◆ 霍尔德比新增「形象衣柜」：56 件上衣 / 下装 / 帽子 / 鞋子 / 腰带 / 配饰',
    '◆ 购买界面能实时看到像素样式：点一件先试穿，满意再买、买下自动穿上',
    '◆ 独立试衣间场景：三间帘子 / 三面镜 / 衣架，换已购衣服、存三套搭配',
    '◆ 迂龙路另一面涂鸦墙改成「转角理发店」：12 发型 + 12 发色，头部特写预览',
    '◆ 全部形象、已购清单与搭配自动存档，换设备也在；旧存档自动补默认形象',
    '◆ 单曲奖励锁定：通关前曲库里不出现、点不响，更新日志也不剧透歌名',
    '◆ 通关那一刻才把剧情单曲放进手机「音乐」，老存档自动补回',
    '◆ 新剧情《虚拟实体实非虚》接完：进迂龙路自动触发，八段剧本全程可玩',
    '◆ 两处 A/B 选项：凑热闹/社恐、不过是程序/又哼一遍（心态 -5 + 隐藏思绪）',
    '◆ 三段特殊演出：整曲播完（可选真 mp3）、手机搜歌结果页、二十年前 Demo',
    '◆ 稍后再看留续播点、剧情回想可只读重读；结局解锁一首剧情单曲',
    '◆ 新剧情《虚拟实体实非虚》第一轮：迂龙路砖墙改成 Virtualland 唱片音乐店',
    '◆ 地下小吃街街尾新开「阿弦的地下 Livehouse」，能推门进去看舞台',
    '◆ 预留剧情音乐档位，通关后自动出现在手机曲库',
    '◆ 店内木质柜台 / 老式唱片机 / 一整墙 CD，舞台有破音响、麦架与光锥',
    '◆ 手机底部加「放下手机」：触屏上也能真关掉，不用找 ESC 或再点 HUD',
    '◆ 主界面留一个画出来的手机符号 +「手机」二字，一眼认得出来（仍不是 emoji）',
    '◆ 发过的帖子单独永久存档：極刻新增「我的」页，能翻回历史帖、看配图与赞评转',
    '◆ 手机设置里加导出 / 导入存档：下载 .json 或复制存档码，换设备接着逛',
    '◆ 导入前自动备份当前进度，导错了能一键恢复；旧存档缺字段也能安全导入',
    '◆ 手机全机去 emoji：App 图标改成彩色方块 + 单字，系统图形走 CSS',
    '◆ 街区 → 極刻：微博式信息流，玩家做什么 / 世界发生什么，上面就发什么',
    '◆ 主界面配乐与赚钱面板撤掉，全部收进手机；背包 / 房产 / 目标也能在手机上办',
    '◆ 新增上门回收：叫师傅上门，货值 65%、另扣运费 ¥6',
    '◆ 一键回家改成打便车：挑顺路车、等一会儿、付点车钱，司机到楼下按喇叭',
    '◆ 相机还原九宫格 / 对焦框 / 前后摄 / 快门动画；拍完直接看大图，相册能翻回去',
    '◆ 轨交 logo 换成你做的像素版：逐格取样还原，菱形环 / 方块 / 蓝 M 全按原图',
    '◆ 曙光路站列车不再另画「宽地铁」，复用迂龙路 ACW 同一台细长六节编组列车',
    '◆ 迂龙路「北中 51」= 迂龙路地铁站本身：删掉门前多余的「坐地铁」入口，门点直接进站',
    '◆ 全交通线统一「渊迂轨道交通」蓝 M 菱形环 logo：地铁 / 有轨电车 / ACW 机场联络线 / 站牌 / 车体 / 蓝图',
    '◆ 曙光路站重做：整齐的下沉式站口、到站 LED、闸机；站厅三层分区不再叠字',
    '◆ 曙光路站列车真的会来：24 秒一轮驶入 → 停站开门上下客 → 关门离站，街面与站内共用一台钟',
    '◆ KOF 战斗屏重排：画布完整铺满、操作键改成直接浮在画面上的虚拟按键',
    '◆ 修复 iPad / 大屏下摇杆与技能键被屏底裁掉一半；竖屏 / 横屏矮屏同样完整可见',
    '◆ 按键层不吃事件、避开安全区；MAX 悬浮在技能盘上方，搓招提示缩成画面下沿小条',
    '◆ 配乐更新：music.js / music-extra.js 替换为你提供的最新版（逐字节）',
    '◆ 新增预置路径：店铺通用 music/shop.default.mp3、海滩浪声 music/beach.mp3',
    '◆ 霍尔德比 1F / 2F 接入店铺专属配乐槽位；PWA 缓存同步刷新',
    '◆ 删除 MN 柳 / 迂龙交通两家店：不设门点、不做室内、不卖商品、不给兼职',
    '◆ 原稿那两处手写字保留为涂鸦墙（淡墨复刻，标注「无此店铺」），蓝图同步标注',
    '◆ 迂龙地下通道重做：去掉飞起来的长斜线 / 金扶手 / 玻璃雨棚 / 白气',
    '◆ 改成贴地的下沉方口：水平台阶逐级收窄变暗、短斜线只贴侧墙、坑底黑口',
    '◆ 右侧长条重做：迂龙有轨电车双轨 / 接触网 / 左右两座站台 / 道口停车杆',
    '◆ 有轨电车 28 秒一轮进站停靠离站；进站时停车杆落下、红灯闪烁亮起',
    '◆ 左右站台都能买票上车；时刻表、屏蔽门、车门、候车人共用一台钟',
    '◆ 轨道右边：上半庄严法院（柱廊 / 国徽 / 大台阶），下半商务总部（仅外观）',
    '◆ 斑马线重画：立体条纹 / 磨损 / 停止线 / 让行标；标语缩小移到斑马线下方',
    '◆ 渊迂中学删除：地上大箭头只作指引导向，不设校门、不做学校场景',
    '◆ 左上迂龙地下通道重做：装饰大门 + 精细透视台阶 / 扶手 / 灯带 / 霓虹',
    '◆ 霍尔德比：两格宽两层玻璃外墙；内部两层卖场，扶梯互通、试衣间可试穿',
    '◆ 游趣改卖「拳皇吴铭玄 实体光碟版」与 ES5 主机；买回家安装后可在家打拳皇'
  ];

  function playerRows() {
    const St = PC.State;
    if (!St || !St.d) return [['存档', '读取中…']];
    const d = St.d();
    const music = PC.Music ? PC.Music.status().configured : 0;
    return [
      ['现金', '¥' + Math.round(d.money).toLocaleString('zh-CN')],
      ['体力', Math.round(d.stamina) + ' / 100'],
      ['心情', Math.round(d.mood) + ' / 100'],
      ['学识', Math.round(d.knowledge)],
      ['体魄', Math.round(d.fitness)],
      ['声望', 'Lv.' + (PC.Fame ? PC.Fame.level(d) : Math.round(d.fame))],
      ['形象', (() => { try { const a = PC.Avatar.summary(); return (a.gender === 'f' ? '女' : a.gender === 'm' ? '男' : '未选') + ' · 已购 ' + a.owned + ' 件'; } catch (e) { return '—'; } })()],
      ['今日赚', '¥' + Math.round(d.earnedToday || 0)],
      ['累计赚', '¥' + Math.round(d.earnedTotal || 0)],
      ['街区', (() => {
        const id = PC.Main && PC.Main.scene ? PC.Main.scene.id : 'street';
        return ({ yulong: '迂龙路', underground: '地下小吃街', livehouse: '地下 Livehouse', 'shop:y_virtualland': 'Virtualland', fitting: '霍尔德比 · 试衣间', 'shop:y_barbershop': '转角理发店', yuanyu: '渊迂中学', metro: '地铁站', train: '列车车厢', campus: '汾阳中学', park: '林景园小区', home: '林景园 · 我家' })[id] || (id.indexOf('villa:') === 0 ? '林景园 · 别墅' : '曙光路');
      })()],
      ['外卖', ((d.phone && d.phone.orders) || []).length + ' 单'],
      ['探索', (PC.Minimap && PC.Main && PC.Main.scene ? PC.Minimap.exploredPct(PC.Main.scene) : 0) + '%'],
      ['等级', (PC.Play ? 'RANK ' + PC.Play.levelInfo().rank + ' · ' + PC.Play.levelInfo().title : '—')],
      ['挑战', (PC.Play ? PC.Play.ensure(PC.State.d()).claimed.length + '/3 已领' : '—')],
      ['图鉴', (PC.Play ? Math.round(PC.Play.collection().reduce((a, r) => a + r.have, 0) / Math.max(1, PC.Play.collection().reduce((a, r) => a + r.total, 0)) * 100) + '%' : '—')],
      ['房产', (PC.Estate ? PC.Estate.summary() : '—')],
      ['手机', ((d.phone && d.phone.album) || []).length + ' 张照片 · ' + ((d.phone && d.phone.orders) || []).length + ' 单外卖'],
      ['正在听', (PC.Music && PC.Music.nowPlaying ? (PC.Music.nowPlaying().manual ? '♫ ' : '自动 · ') + PC.Music.nowPlaying().name : '—')],
      ['配乐', music + ' / ' + (PC.Music ? PC.Music.slots.length : 24) + ' 槽']
    ];
  }

  const PAGES = [
    { key: 'VERSION', tag: 'SYSTEM', title: '无限極人生', en: 'INFINITY LIVES / TITLE SCREEN' },
    { key: 'UPDATE', tag: 'PATCH', title: '本次更新', en: 'WHAT IS NEW IN v3.18.10' },
    { key: 'STATUS', tag: 'SAVE', title: '主角状态', en: 'PLAYER STATUS / LOCAL SAVE' }
  ];

  /* ---------- 绘制 ---------- */
  function draw(ctx, tm) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const St = PC.State, d = St && St.d ? St.d() : null;
    const pulse = .5 + .5 * Math.sin(tm * 2.2);

    /* 底座 / 外框 / 呼吸发光边 */
    D.rect(ctx, 3, 4, w, h, 'rgba(8,8,24,.42)');
    D.rect(ctx, 0, 0, w, h, '#1b1c3a');
    D.rect(ctx, 3, 3, w - 6, h - 6, '#070c22');
    ctx.fillStyle = 'rgba(90,210,220,' + (.25 + .35 * pulse).toFixed(3) + ')';
    ctx.fillRect(1, 1, w - 2, 2); ctx.fillRect(1, h - 3, w - 2, 2);
    ctx.fillRect(1, 1, 2, h - 2); ctx.fillRect(w - 3, 1, 2, h - 2);
    ctx.fillStyle = 'rgba(90,120,200,.13)';
    for (let j = 6; j < h - 6; j += 6) for (let i = 6; i < w - 6; i += 6) ctx.fillRect(i, j, 1, 1);
    [[8, 8], [w - 10, 8], [8, h - 10], [w - 10, h - 10]].forEach(q => D.circle(ctx, q[0], q[1], 2, '#4b4b78'));

    /* 顶部状态条 */
    const barY = 7;
    D.rect(ctx, 9, barY, w - 18, 19, '#122048');
    D.rect(ctx, 9, barY, w - 18, 2, '#4fb8a8');
    txt(ctx, VER.title, 15, barY + 5, 9, '#ffd25a', 'left', true);
    txt(ctx, 'SHUGUANG LU', 68, barY + 7, 6, '#6f8fd0');
    txt(ctx, '◉ LIVE FEED', w / 2, barY + 6, 8, '#ffffff', 'center', true);
    const live = d ? ('D' + d.day + '  ' + (St.timeStr ? St.timeStr() : '')) : 'D1  08:00';
    txt(ctx, live, w - 15, barY + 6, 8, '#7fe0c8', 'right', true);
    if (Math.floor(tm * 2) % 2 === 0) D.rect(ctx, 226, barY + 7, 4, 8, '#ffd25a');

    /* 主区 */
    const mainY = 32, mainH = h - mainY - 25;
    const split = Math.floor(w * .65);
    D.rect(ctx, 9, mainY, split - 13, mainH, '#0e1a3e');
    D.rect(ctx, split + 2, mainY, w - split - 11, mainH, '#0a1430');
    D.frame(ctx, 9, mainY, split - 13, mainH, '#2b3a72', 1);
    D.frame(ctx, split + 2, mainY, w - split - 11, mainH, '#2b3a72', 1);

    const dur = 4.6;
    const n = Math.max(0, tm) / dur;
    const idx = Math.floor(n) % PAGES.length;
    const slot = n - Math.floor(n);
    const page = PAGES[idx] || PAGES[0];

    /* 切页瞬间闪白（与街区地面屏同一套效果） */
    if (slot < .06) {
      ctx.fillStyle = 'rgba(180,230,255,' + ((.06 - slot) / .06 * .55).toFixed(3) + ')';
      ctx.fillRect(9, mainY, split - 13, mainH);
    }

    const ax = 17, ay = mainY + 6;
    D.rect(ctx, ax, ay, 38, 11, idx === 1 ? '#e2564d' : '#3b3b8f');
    txt(ctx, page.tag, ax + 19, ay + 2, 6, '#fff', 'center', true);
    txt(ctx, 'PAGE ' + (idx + 1) + ' / ' + PAGES.length, ax + 44, ay + 3, 6, '#6f8fd0');
    shadow(ctx, page.title, ax, ay + 14, 11, '#ffd25a');
    txt(ctx, page.en, ax, ay + 28, 6, '#7fa6d0');

    /* 三页不同内容 */
    const rowY = ay + 36;   // 74，进度条在 132，五行 ×11 刚好放得下
    if (page.key === 'VERSION') {
      const rows = [
        ['版本', VER.v], ['构建', VER.build], ['引擎', VER.engine],
        ['街区', '曙光路 + 迂龙路 + 林景园'], ['存档', 'LOCAL / 自动']
      ];
      rows.forEach((r, i) => {
        const yy = rowY + i * 11;
        txt(ctx, r[0], ax, yy, 9, '#6f8fd0');
        txt(ctx, r[1], ax + 40, yy, 9, i === 0 ? '#ffd25a' : '#c9d8f0', 'left', i === 0);
      });
    } else if (page.key === 'UPDATE') {
      UPDATES.forEach((s, i) => {
        txt(ctx, s, ax, rowY + i * 11, 9, i % 2 ? '#a9e6f5' : '#c9d8f0');
      });
    } else {
      const rows = playerRows().slice(0, 12);
      const colW = Math.floor((split - 30) / 2);
      rows.forEach((r, i) => {
        const cx = ax + (i % 2) * colW, cy = rowY + Math.floor(i / 2) * 10;
        txt(ctx, r[0], cx, cy, 8, '#6f8fd0');
        txt(ctx, String(r[1]).slice(0, 8), cx + 36, cy, 8, '#ffe9a8');
      });
    }

    /* 轮播进度条 */
    D.rect(ctx, ax, mainY + mainH - 11, split - 30, 7, '#122048');
    D.rect(ctx, ax, mainY + mainH - 11, (split - 30) * slot, 7, '#4fb8a8');
    txt(ctx, 'AUTO ' + dur.toFixed(1) + 's', split - 8, mainY + mainH - 10, 6, '#6f8fd0', 'right');

    /* 右侧实时信息区：时间 / 天气 / 配乐 / 开始提示 */
    const rx = split + 10;
    txt(ctx, 'LIVE', rx, mainY + 6, 8, '#6f8fd0');
    const clock = d && St.timeStr ? St.timeStr() : '08:00';
    shadow(ctx, clock, rx, mainY + 17, 16, '#ffffff');
    txt(ctx, d ? ('DAY ' + d.day) : 'DAY 1', rx, mainY + 39, 9, '#ffd25a', 'left', true);
    const wth = St && St.weather ? St.weather() : { name: '晴', icon: '☀' };
    const temp = d && St.tempAt ? St.tempAt(d.pos && d.pos.scene) : 9;
    txt(ctx, wth.icon + ' ' + temp + '°C ' + wth.name, rx, mainY + 52, 8, '#7fe0c8', 'left', true);
    const mst = PC.Music ? PC.Music.status() : { configured: 0, total: 24 };
    txt(ctx, 'BGM  ' + mst.configured + '/' + mst.total, rx, mainY + 65, 8, '#a9e6f5');
    txt(ctx, 'AUTO SAVE', rx, mainY + 79, 8, '#6f8fd0');
    txt(ctx, 'ENTER ▸ START', rx, mainY + 92, 8, '#ffd25a');
    D.circle(ctx, w - 26, mainY + 22, 6 + pulse * 2, 'rgba(255,210,90,' + (.12 + .18 * pulse).toFixed(3) + ')');
    txt(ctx, '◉', w - 26, mainY + 17, 10, '#ffd25a', 'center', true);

    /* 底部滚动字幕 */
    const tickY = h - 21;
    D.rect(ctx, 9, tickY, w - 18, 15, '#1b1030');
    D.frame(ctx, 9, tickY, w - 18, 15, '#d99b1f', 1);
    const tick = '◆ 无限極人生 INFINITY LIVES　◆　' + VER.v + ' ' + VER.build +
      '　◆　' + (d ? '存档 D' + d.day + ' / ¥' + Math.round(d.money) : '新档案 等待首次瞬移') +
      '　◆　更新内容 / 主角状态 自动轮播　◆　按 ENTER 或点击开始游戏　◆　';
    ctx.save();
    ctx.beginPath(); ctx.rect(11, tickY + 2, w - 22, 12); ctx.clip();
    const tw = measure(ctx, tick, 8);
    const off = (tm * 40) % tw;
    txt(ctx, tick, 11 - off, tickY + 4, 8, '#ffd25a');
    txt(ctx, tick, 11 - off + tw, tickY + 4, 8, '#ffd25a');
    ctx.restore();

    /* 扫描线 / 移动亮线 / 噪点 */
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    for (let j = 4; j < h - 4; j += 4) ctx.fillRect(4, j, w - 8, 1);
    ctx.fillStyle = 'rgba(150,230,255,.13)';
    ctx.fillRect(4, 4 + ((tm * 48) % (h - 8)), w - 8, 3);
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    for (let k = 0; k < 20; k++) {
      ctx.fillRect(Math.round(6 + U.noise2(k, Math.floor(tm * 8), 11) * (w - 12)),
        Math.round(6 + U.noise2(k, Math.floor(tm * 8), 12) * (h - 12)), 1, 1);
    }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    const cv = $('titleScreen');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const t0 = performance.now();
    function loop(now) {
      const help = $('help');
      if (!help || help.classList.contains('hidden')) return; // 进入游戏后停掉标题屏动画
      // rAF 的帧时间戳偶尔会早于注册时的 performance.now()，一律钳到非负
      const tm = Math.max(0, ((typeof now === 'number' ? now : performance.now()) - t0) / 1000);
      draw(ctx, tm);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    // 真正的开始界面：回车 / 空格也能开始
    window.addEventListener('keydown', e => {
      const help = $('help');
      if (!help || help.classList.contains('hidden')) return;
      const appEl = $('app');
      // 开场视频期间、以及片头淡出 / 标题渐显期间都不启动游戏
      if (appEl && (appEl.classList.contains('opening-active') || appEl.classList.contains('opening-fade'))) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const b = $('btnStart'); if (b) b.click();
      }
    });

    // 版本角标
    const tag = $('titleBuild');
    if (tag) tag.textContent = VER.v + ' · ' + VER.build;
  }

  /* 便于控制台查看 / 以后改版本与更新日志 */
  PC.Title = { VER, PAGES, UPDATES, playerRows, draw };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
