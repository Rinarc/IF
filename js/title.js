/* title.js —— 真正的开始游戏界面 · v3.18.19 地下轨道信息层
 * 不再用滚动显示屏：迂龙路的六节编组列车驶入 / 停站 / 驶出，轨道下方
 * 6 条枕木信息牌写版本号、更新日志、主角状态（读本地存档），
 * 列车每完整经过一次就换一批文字，与旧自动轮播是同一个意思。
 */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, D = PC.Draw;
  const $ = id => document.getElementById(id);

  const VER = PC.VERSION = {
    v: 'v3.18.22',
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
  /* v3.18.21 本轮更新内容：版本更新短信直接用这份清单，
     不再靠「前几条」这种会随版本漂移的取法。 */
  const RELEASE = [
    '◆ 3.2 大版本 · 全店铺沉浸式内装：24 家店全部重做店内：19 家通用店内不再是空墙加柜台',
    '◆ 每家店都有地面拼花 / 天花灯槽 / 墙面挂饰 / 消防监控 / 绿植 / 价签 / 吊旗',
    '◆ 按店型重画专属软装：咖啡机 / 挂衣杆 / 书架 / 钥匙墙 / 烤炉 / 机台 / 沙盘 等等',
    '◆ 专属动态氛围：蒸汽 / 屏闪 / 霓虹 / 水波 / 火花 / 火苗 / 浮尘，跟着同一台钟动',
    '◆ 店里多了逛动的顾客与店员台词，进店有门铃、欢迎横幅、氛围字幕与来访记录',
    '◆ 每店 3 个「细看」点：像素拍立得 + 氛围文字 + 3 件小事；5 家精绘店也补齐',
    '◆ 动作会改心情 / 体力 / 学识 / 体魄，写进日志，也照旧喂给極刻',
    '◆ 新增「店内见闻」图鉴：72 处见闻 / 24 家店 / 82 位顾客，来访与做过的小事都记在存档里'
  ];

  /* 上一轮（v3.18.21）的 8 条，留在枕木轮播的历史页里，不进本轮短信 */
  const PREV_RELEASE = [
    '◆ 存档转移改成全量打包：名字 / 雪人 / 预报 / 短信 / 相册 / 帖子都在主存档里',
    '◆ 探索迷雾 / 曲库链接 / 拳皇战绩 / 篮球进度 / 剧情解锁这些散落的键也一起带走',
    '◆ 导入时老存档自动补齐新字段，导入前连散落键一起备份，一键恢复能全量撤回',
    '◆ 手机设置里新增「本包清单」，逐项显示这一包到底带上了什么',
    '◆ 给每件商品画了专属像素小图：货架 / 背包 / 外卖 / 摆摊都看得到实物图案',
    '◆ 新增来短信提示：任意来信时屏幕右侧滑出一张来信卡，带提示音 / 震动 / 查看',
    '◆ 每次版本更新自动发一条「更新内容」短信，正文就是这轮的更新日志',
    '◆ 信息气泡支持换行，版本短信逐条列清楚；已发版本记进存档，升级后才再发'
  ];

  const UPDATES = RELEASE.concat(PREV_RELEASE, [
    '◆ 老界面全面升级：商店 / 背包 / 房产 / 目标 / 兼职等统一成卡片式货架',
    '◆ 购买页重做：店内头卡 / 当季限定横幅 / 两列商品卡 / 品类色徽标 / 金色买下键',
    '◆ 买完不再弹回顶部：同一面板重绘保留滚动位置，卡片上闪一下「已入袋」',
    '◆ 手感：面板淡入上浮、按钮按压涟漪、悬停抬升、滚动条美化',
    '◆ 提示条分成功 / 失败 / 普通三态，一眼看出这一下成没成',
    '◆ 形象衣柜 / 试衣间 / 理发店同步升级圆角层次、选中态与按压反馈',
    '◆ 手感重调：起步约 60ms 提到全速、松手约 45ms 收住，不再一按就窜 / 一松就定',
    '◆ 斜着走 45° 附近朝向不再左右横跳；撞墙那一轴会泄力，离墙角也不会突然窜出去',
    '◆ 走路动画 / 脚步声 / 步数统计都看真走出去的距离：贴墙不再原地踏步、不再空响',
    '◆ 脚步按累计步距触发（走 20px / 跑 26px 一步），60fps 与 144fps 听到的节奏一样',
    '◆ 移动拆成 ≤3px 子步再判碰撞，掉帧时不会一步穿过薄墙或卡进墙角',
    '◆ 镜头改指数缓动（约 90ms 跟上手），不再逐像素硬跟随；切场景瞬时对齐、静止时钉住',
    '◆ 长按 E / 空格不再靠系统自动重复连发交互；面板一开摇杆平滑值与速度一起清零',
    '◆ HUD / 底栏只在文字真变了才写 DOM，刷新更快也不拖帧；手机按钮不再反复重建',
    '◆ 顺手修：常驻指引条不再盖住兼职面板；交互气泡走到画面上沿不会被裁',
    '◆ 开始界面重做：取消滚动显示屏，改成迂龙路地下轨道的「枕木信息层」',
    '◆ 六节编组列车会驶入 / 停站 / 驶出，每完整经过一次，枕木文字就换一批',
    '◆ 枕木上轮着写更新内容、主角状态与版本信息，像滚动屏一样一直往前翻',
    '◆ 到站 LED / 屏蔽门 / 安全线 / 车影扫过枕木，全都跟着列车的钟走',
    '◆ 主界面重新排布：HUD 分组收敛、圆形小地图、底栏与操作区留白更清爽',
    '◆ 各种面板 / 对话 / 手机外壳统一圆角与间距，竖屏也不再挤在一起',
    '◆ 天气大扩：雷暴 / 台风 / 大雨 / 中雨 / 小雨 / 雨夹雪 / 冰雹轮着来',
    '◆ 还有晴 / 阴 / 多云 / 雾，各季有自己的天气权重池，连续不重样',
    '◆ 雨有疏密斜度、雷暴会闪、台风横着刮、冰雹会弹、雾一层层飘',
    '◆ 手机新增「天气预报」App：实况 / 逐小时 / 未来三天 / 预警 / 生活指数',
    '◆ 预报存在存档里，跨天自动往前滚；游戏里的天气照着预报轮，说得准',
    '◆ 手机图标全部重绘成纯图形（图标内不再有字）；極刻图标保持不动',
    '◆ 留了图片档位：给任意 App 填 img 路径就能换成自己画的图标',
    '◆ 極刻加了「个人中心」：在手机里改主角名字，不用控制台，沉浸式编辑',
    '◆ 改完以后全游戏统一改口：剧情名牌与旁白、極刻发帖作者、HUD、雪人明信片',
    '◆ 雪人明信片里多了 @用户名，代表这是玩家自己做的雪人',
    '◆ 左上角挂上「无限極人生」图标；点極刻的配图能看大图、还能保存到本地',
    '◆ 冬天地上加了六处大堆积雪：白茫茫带些许像素纹理，只堆局部不晃眼',
    '◆ 每堆积雪旁按 A 可以自己堆雪人：一整块方形雪砖，涂抹哪里就消掉哪里',
    '◆ 下一步给雪人加装饰：帽子 / 眼睛 / 鼻子 / 围巾 / 明信片 / 树枝手 / 各种小物',
    '◆ 完成的雪人逐格完美还原到街上并写进存档，刷新、导出导入都还在',
    '◆ 按 A 还能把雪人拍成明信片晒到極刻，配图就是你自己捏的样子',
    '◆ 雪收敛了：不再是大朵亮白鹅毛，改成稀疏的「暗白色小点」慢慢飘下来',
    '◆ 雪点数量砍到 24（雪天 34），绝大多数 1px，不晃眼也不挡视野',
    '◆ 去掉整屏雪幕提亮；地面厚雪毯改成压暗薄雪，地砖照常看得清',
    '◆ 季节与雪天 tint 同步调暗；室内依旧不飘雪',
    '◆ 雪重做了：地上鹅毛大雪、天上也是鹅毛大雪，不再是小雪点',
    '◆ 满屏五档大朵雪片（六出雪片 / 蓬松鹅毛团）分层飘落，带风斜着飞',
    '◆ 地面换成连续厚雪毯：起伏雪埂、落地鹅毛团、淡蓝雪影与脚印',
    '◆ 「雪」天雪最密最急，冬季其它天气也一直飘鹅毛；室内不再下雪',
    '◆ 健身器材全部改成小游戏：跑步机点「跑快 / 跑慢」把配速光标一直留在绿区',
    '◆ 举重 / 卧推 / 深蹲像捞锦鲤：光标来回跑，绿区正中「发力！」得 PERFECT',
    '◆ 瑜伽 / 平衡垫是稳重心：随机风把光标吹偏，点左倾右倾稳在中间',
    '◆ 20 台器材各有自己的速度 / 区宽 / 回合数，表现决定这一组练得多到位',
    '◆ 新增四季系统：读系统时间判春夏秋冬，不按游戏内天数',
    '◆ 冬天常下雪、地面积雪、空中飘雪；社交大家发雪景和「好冷」',
    '◆ 霍尔德比上冬季羽绒 / 围巾，咖啡店与便利店上热可可 / 姜汁拿铁 / 烤红薯',
    '◆ 夏天热浪与高温、海滩站刷屏；秋天满街落叶纷飞；春天花瓣与薄外套',
    '◆ 四季各有当季货架、街区话题与天气权重，HUD 与社交一起变',
    '◆ 新增身体机制：主角会饿、会瘦、会胖、会练壮；只按「天数」结算，不按游戏分钟',
    '◆ 饥饿条 3 天不吃才慢慢减到一半；吃饱了还吃会慢慢长肉，饿了会掉体脂',
    '◆ 体型直接改变主角像素：躯干加宽或收窄，默认体型一点不变',
    '◆ 硬件运动扩成 48×28 六分区大馆：自由重量 / 有氧 / 瑜伽 / 泳池 / 功能训练 / 前台更衣',
    '◆ 20 台精细器材：哑铃架、卧推、杠铃、深蹲架、跑步机、椭圆机、单车、划船机、爬楼机、泳池、战绳、跳箱、瑜伽球…',
    '◆ 器材会动：履带滚动、泳池水波、飞轮转动、战绳起伏、风扇、心率屏、金属高光',
    '◆ 健身练肌肉：下肢每 10 点移速 +0.01，最多 +0.10；一天最多练 3 组',
    '◆ HUD 加饥饿条，背包有身体状态卡，店里有身体数据屏与体重秤',
    '◆ 修唱片店剧情找不到地方：紫色 📖 标点常驻显示，头顶写清「和谁聊 / 做什么」',
    '◆ 当前该去的点会闪金色「▼ 下一步」箭头，不用再满街找小金点',
    '◆ 迂龙路唱片店门口新增剧情路牌与向上箭头，标明 x42~51 / 店门 x46 y15',
    '◆ 新增常驻「下一步去哪」指引条：明确地点 + 坐标 + 怎么操作，点开可看详情',
    '◆ 剧情回想顶部加「下一步去哪」卡片，附「带我去 →」一键直达标点旁',
    '◆ 蓝图（C 键）在 VIRTUALLAND 那格标出 📖 剧情入口与坐标',
    '◆ 重开提示补全具体坐标与紫色 📖 标点说明；通关后标点自动淡化',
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
  ]);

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
    { key: 'VERSION', tag: 'SYSTEM', title: '无限極人生', en: 'INFINITY LIVES / TRACK DISPLAY' },
    { key: 'UPDATE', tag: 'PATCH', title: '本次更新', en: 'WHAT IS NEW IN v3.18.22' },
    { key: 'STATUS', tag: 'SAVE', title: '主角状态', en: 'PLAYER STATUS / LOCAL SAVE' }
  ];

  /* ---------- v3.18.19 迂龙路地下轨道信息层 ----------
     不再用滚动显示屏：轨道下方一排「枕木信息牌」写着更新日志 / 主角状态 / 版本信息；
     一列六节编组列车按周期驶入 → 停站 → 驶出，每完整经过一次，
     枕木上的整批文字就换成下一批（和原来的自动轮播是同一个意思，但更有画面）。
     --------------------------------------------------------------- */
  const CW = 480, CH = 210;
  const PERIOD = 5.2;          // 一趟车 = 一次刷新
  const SLEEPERS = 6;          // 枕木信息牌数量
  const SL_Y = 94, SL_H = 15, SL_GAP = 2;

  const FAM2 = '"Courier New","WenQuanYi Micro Hei","Microsoft YaHei",monospace';
  function f2(ctx, sz, bold) { ctx.font = (bold ? 'bold ' : '') + sz + 'px ' + FAM2; }
  function T(ctx, s, x, y, sz, c, align, bold) {
    f2(ctx, sz, bold); ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = c || '#fff'; ctx.fillText(s, Math.round(x), Math.round(y));
  }
  function R2(ctx, x, y, w, h, c) {
    ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
  function FR(ctx, x, y, w, h, c) {
    ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x) + .5, Math.round(y) + .5, Math.round(w) - 1, Math.round(h) - 1);
  }
  function cut(ctx, s, sz, maxW) {
    f2(ctx, sz, false);
    if (ctx.measureText(s).width <= maxW) return s;
    let out = '';
    for (const ch of s) { if (ctx.measureText(out + ch + '…').width > maxW) break; out += ch; }
    return out + '…';
  }

  /* ---------- 枕木上的文本批次 ---------- */
  function statusLines() {
    return playerRows().map(r => r[0] + '  ' + r[1]);
  }
  function batches() {
    const ver = [
      '版本 ' + VER.v, '构建 ' + VER.build, '引擎 ' + VER.engine,
      '街区 曙光路 + 迂龙路 + 林景园', '存档 LOCAL / 自动保存',
      '按 ENTER 或点击「开始游戏」进入'
    ];
    const out = [{ tag: 'VERSION', title: '版本 / SYSTEM', lines: ver }];
    const ups = UPDATES.map(s => s.replace(/^◆\s*/, ''));
    const sts = statusLines();
    const ub = [], sb = [];
    const pad = (arr, fill) => { while (arr.length < SLEEPERS) arr.push(fill); return arr; };
    for (let i = 0; i < ups.length; i += SLEEPERS)
      ub.push({ tag: 'PATCH', title: '本次更新 / WHAT IS NEW',
        lines: pad(ups.slice(i, i + SLEEPERS), '◆ 更多更新，进游戏里慢慢翻') });
    for (let i = 0; i < sts.length; i += SLEEPERS)
      sb.push({ tag: 'SAVE', title: '主角状态 / PLAYER STATUS',
        lines: pad(sts.slice(i, i + SLEEPERS), '· 存档还在一天天记着') });
    /* 版本 → 更新 → 状态 → 更新 → 状态 …… 交错着来，像滚动屏那样一直往前 */
    const n = Math.max(ub.length, sb.length);
    for (let i = 0; i < n; i++) {
      if (ub[i]) out.push(ub[i]);
      if (sb[i]) out.push(sb[i]);
    }
    return out;
  }
  function batchAt(i, list) { return list[((i % list.length) + list.length) % list.length]; }
  function tripOf(tm) { return Math.floor(Math.max(0, tm) / PERIOD); }

  /* ---------- 列车：横向六节编组（沿用 ACW 细长车体语言） ---------- */
  function train(ctx, cx, cy, doors, moving, tm) {
    const w = 214, h = 26, x = cx - w / 2, y = cy - h / 2;
    if (x > CW + 12 || x + w < -12) return;
    R2(ctx, x + 3, y + h - 1, w - 6, 3, 'rgba(4,8,18,.42)');          // 轨上阴影
    R2(ctx, x + 2, y, w - 4, h, '#c8d2dc');
    R2(ctx, x + 2, y, w - 4, 3, '#eef4fa');
    R2(ctx, x + 2, y + h - 3, w - 4, 3, '#8896a4');
    R2(ctx, x + 4, y + 4, w - 8, h - 8, '#e9eef4');
    R2(ctx, x + 4, y + 5, w - 8, 3, '#4b8fd0');                        // 蓝 M 色带
    R2(ctx, x + 4, y + 8, w - 8, 1, '#7fe0c8');
    R2(ctx, x, y + 4, 4, h - 8, '#d5dee7'); R2(ctx, x + w - 4, y + 4, 4, h - 8, '#d5dee7');
    R2(ctx, x + 2, y + 2, 3, h - 4, '#d5dee7'); R2(ctx, x + w - 5, y + 2, 3, h - 4, '#d5dee7');
    /* 驾驶室窗 / 前灯 */
    R2(ctx, x + 3, y + 6, 6, h - 12, '#16273c');
    R2(ctx, x + 4, y + 7, 4, h - 14, '#4d7599');
    R2(ctx, x + w - 9, y + 6, 6, h - 12, '#16273c');
    R2(ctx, x + 2, y + h - 5, 2, 2, '#fff3b0'); R2(ctx, x + w - 4, y + h - 5, 2, 2, '#ff9a70');
    /* 车头目的地 LED */
    R2(ctx, x + 10, y + 3, 30, 6, '#0b1220'); T(ctx, '曙光路 SHUGUANG', x + 11, y + 3.5, 5, '#ffcf6a');
    R2(ctx, x + w - 40, y + 3, 30, 6, '#0b1220'); T(ctx, '曙光路 SHUGUANG', x + w - 39, y + 3.5, 5, '#ffcf6a');
    const carW = (w - 18) / 6;
    for (let c = 0; c < 6; c++) {
      const bx = x + 9 + c * carW;
      if (c) { R2(ctx, bx - 2, y + 3, 3, h - 6, '#6f7d8a'); R2(ctx, bx - 1, y + 4, 1, h - 8, '#3f4b58'); }
      R2(ctx, bx + carW * .24, y, carW * .42, 2, '#b4c0cc');           // 空调机组
      for (let q = 0; q < 3; q++) {                                      // 窗 + 乘客剪影
        const wx = bx + 5 + q * (carW - 10) / 3, ww = (carW - 12) / 3;
        R2(ctx, wx, y + 10, ww, 6, '#1a2c42');
        R2(ctx, wx + 1, y + 11, ww - 2, 4, moving ? '#6d9dc4' : '#f4d18a');
        R2(ctx, wx + 1, y + 11, 2, 4, 'rgba(190,230,255,.30)');
        if (U.noise2(c, q, 33) > .55) { ctx.fillStyle = '#1b2b40'; ctx.fillRect(wx + ww / 2, y + 13, 1, 2); }
      }
      const dw = 6, dx = bx + carW / 2 - 8;                              // 双开滑门
      for (let g = 0; g < 2; g++) {
        const gx = dx + g * 10, open = doors * dw;
        R2(ctx, gx - 1, y + 5, dw * 2 + 2, h - 9, '#c2ccd6');
        R2(ctx, gx, y + 6, dw - open, h - 11, '#d9e3ea');
        R2(ctx, gx + dw + open, y + 6, dw - open, h - 11, '#d9e3ea');
        R2(ctx, gx + dw - open, y + 6, open * 2, h - 11, '#101a28');
        if (open > .8) R2(ctx, gx + dw - open, y + h - 8, open * 2, 2, '#ffd25a');
      }
      if (PC.RailLogo && c % 2 === 1) PC.RailLogo.draw(ctx, bx + carW - 9, y + 9, 9);
      T(ctx, 'IL' + (101 + c), bx + 2, y + h - 6, 5, '#5d6c7a');
    }
    if (PC.RailLogo) PC.RailLogo.draw(ctx, x + w / 2 - 6, y + 7, 12);
    /* 行进速度线 */
    if (moving) {
      for (let i = 0; i < 3; i++) R2(ctx, x - 8 - i * 6, y + 9 + i * 4, 5, 1, 'rgba(190,225,255,.35)');
    }
  }

  /* ---------- 主绘制 ---------- */
  function draw(ctx, tm) {
    const w = CW, h = CH;
    const St = PC.State, d = St && St.d ? St.d() : null;
    const pulse = .5 + .5 * Math.sin(tm * 2.2);
    const trip = tripOf(tm), ph = (Math.max(0, tm) % PERIOD) / PERIOD;
    const list = batches(), page = batchAt(trip, list);

    /* 列车运动：驶入 → 停站 → 驶出 → 空轨 */
    let cx = -260, doors = 0, moving = false, state = '候车 STANDBY';
    if (ph < .10) { cx = CW + 140; state = '候车 STANDBY'; }
    else if (ph < .40) {
      const k = (ph - .10) / .30; cx = (CW + 140) + (CW / 2 - (CW + 140)) * (1 - Math.pow(1 - k, 2));
      moving = true; state = '即将进站 ARRIVING';
    } else if (ph < .62) {
      cx = CW / 2; doors = U.clamp(Math.min((ph - .40) / .04, (.62 - ph) / .04), 0, 1);
      state = '停站中 DWELL';
    } else if (ph < .92) {
      const k = (ph - .62) / .30; cx = CW / 2 + (-140 - CW / 2) * (k * k);
      moving = true; state = '列车已离站 DEPARTED';
    } else { cx = -140; state = '候车 STANDBY'; }
    const nextIn = Math.max(0, PERIOD - (Math.max(0, tm) % PERIOD));

    /* 底 / 边框 / 呼吸发光边 */
    R2(ctx, 0, 0, w, h, '#0b1128');
    ctx.fillStyle = 'rgba(90,210,220,' + (.20 + .30 * pulse).toFixed(3) + ')';
    ctx.fillRect(1, 1, w - 2, 2); ctx.fillRect(1, h - 3, w - 2, 2);
    ctx.fillRect(1, 1, 2, h - 2); ctx.fillRect(w - 3, 1, 2, h - 2);

    /* 隧道顶：管线 + 灯带 */
    R2(ctx, 4, 4, w - 8, 20, '#141d3c');
    R2(ctx, 10, 7, w - 20, 2, '#2b3a72');
    R2(ctx, 10, 13, w - 20, 2, '#1e2a55');
    for (let i = 0; i < 12; i++) {
      const lx = 18 + i * 39 + ((tm * 26) % 39);
      R2(ctx, lx % (w - 24) + 12, 5, 13, 2, 'rgba(190,235,255,' + (.28 + .25 * Math.sin(tm * 3 + i)).toFixed(2) + ')');
    }
    T(ctx, '◈ 迂龙路 YULONG ROAD · 地下轨道信息层', 13, 9, 8, '#ffd25a', 'left', true);
    T(ctx, '◉ LIVE · 第 ' + (trip + 1) + ' 趟', w / 2 + 40, 10, 7, '#7fe0c8', 'center', true);
    T(ctx, d ? ('D' + d.day + '  ' + (St.timeStr ? St.timeStr() : '08:00')) : 'D1  08:00',
      w - 13, 10, 8, '#c9d8f0', 'right', true);

    /* 到站 LED 屏：下一班 / 本批内容 / 倒计时（静态指示灯 / 下一班倒计时） */
    R2(ctx, 8, 27, w - 16, 19, '#263043'); FR(ctx, 8, 27, w - 16, 19, '#4a6b8a');
    R2(ctx, 10, 29, w - 20, 15, '#050b16');
    T(ctx, '下一班 NEXT', 15, 32, 7, '#8fd8ff', 'left', true);
    T(ctx, nextIn.toFixed(1) + 's', 78, 31, 10, '#ffd25a', 'left', true);
    T(ctx, '◆ ' + VER.v + '　' + page.title, 128, 32, 8, '#dff1ff');
    T(ctx, state, w - 15, 32, 7, '#7fe0c8', 'right', true);
    if (Math.floor(tm * 2) % 2 === 0) R2(ctx, w - 21, 41, 4, 3, '#ff6a5a');

    /* 站台 / 屏蔽门 / 安全线 */
    R2(ctx, 4, 48, w - 8, 18, '#1b2444');
    R2(ctx, 4, 48, w - 8, 2, '#374b7e');
    for (let i = 0; i < 15; i++) {
      const gx = 12 + i * 31;
      R2(ctx, gx, 51, 28, 11, '#243357'); FR(ctx, gx, 51, 28, 11, '#45618f');
      R2(ctx, gx + 1, 52, 26, 9, 'rgba(120,175,225,.10)');
      const op = doors * 8;
      R2(ctx, gx + 14 - op, 52, 2, 9, '#8fd8ff'); R2(ctx, gx + 14 + op, 52, 2, 9, '#8fd8ff');
      if (i % 3 === 0) T(ctx, '↑', gx + 3, 53, 7, '#ffd25a');
    }
    R2(ctx, 4, 65, w - 8, 2, '#ffd25a');
    for (let i = 0; i < 30; i++) R2(ctx, 8 + i * 16, 65, 8, 2, '#b5503c');

    /* 轨道：两条钢轨 + 隧道暗口 */
    R2(ctx, 4, 68, w - 8, 26, '#0a1024');
    R2(ctx, 4, 71, w - 8, 2, '#7a869c'); R2(ctx, 4, 89, w - 8, 2, '#7a869c');
    for (let i = 0; i < 40; i++) R2(ctx, 8 + i * 12, 73, 4, 16, '#2e3a56');
    ctx.save(); ctx.beginPath(); ctx.rect(4, 68, w - 8, 26); ctx.clip();
    train(ctx, cx, 81, doors, moving, tm);
    ctx.restore();

    /* ---------- 枕木信息牌：一批 6 条，列车经过一次换一批 ---------- */
    R2(ctx, 4, SL_Y - 3, w - 8, SLEEPERS * (SL_H + SL_GAP) + 4, '#131a34');
    const shadeX = (cx / w) * (w - 24) + 12;   // 车影扫过枕木
    for (let i = 0; i < SLEEPERS; i++) {
      const y = SL_Y + i * (SL_H + SL_GAP);
      const near = i / (SLEEPERS - 1), inset = 12 - near * 5;
      const bw = w - 8 - inset * 2;
      R2(ctx, inset, y + 2, bw, SL_H - 2, '#20182a');                     // 阴影
      R2(ctx, inset, y, bw, SL_H - 2, i % 2 ? '#6b4b32' : '#7a5638');     // 木枕
      R2(ctx, inset, y, bw, 2, '#a37a50');
      R2(ctx, inset, y + SL_H - 4, bw, 2, '#3d2a1d');
      for (let k = 0; k < 5; k++) R2(ctx, inset + 8 + k * (bw - 16) / 5, y + 3, 1, SL_H - 8, 'rgba(40,26,16,.35)');
      /* 钢轨扣件放在枕木两端边缘，不压住牌面上的字 */
      R2(ctx, inset + 1, y, 2, SL_H - 2, '#9aa6b8');
      R2(ctx, inset + bw - 3, y, 2, SL_H - 2, '#9aa6b8');
      R2(ctx, inset + 1, y + 3, 4, 2, '#c9d3de');
      R2(ctx, inset + bw - 5, y + 3, 4, 2, '#c9d3de');
      const s = page.lines[i] || '';
      T(ctx, String(i + 1).padStart(2, '0'), inset + 6, y + 3, 7, '#ffd25a', 'left', true);
      T(ctx, cut(ctx, s, 8, bw - 80), inset + 22, y + 3, 8, '#f4e9d2');
      T(ctx, page.tag, inset + bw - 6, y + 3, 6, '#d9b98a', 'right');
      /* 车影：随列车横移的一条窄暗带扫过枕木，不是整片压暗 */
      if (cx > 0 && cx < w && Math.abs(shadeX - (inset + bw / 2)) < 150) {
        R2(ctx, shadeX - 14, y, 28, SL_H - 2, 'rgba(12,20,40,.22)');
      }
    }
    /* 换批瞬间：整片枕木闪一下白，像老式翻牌 */
    const just = (Math.max(0, tm) % PERIOD);
    if (just < .18) {
      R2(ctx, 4, SL_Y - 3, w - 8, SLEEPERS * (SL_H + SL_GAP) + 4,
        'rgba(200,235,255,' + ((.18 - just) / .18 * .32).toFixed(3) + ')');
    }

    /* 底部状态条：固定说明文字 + 趟次计数 */
    R2(ctx, 4, h - 13, w - 8, 10, '#1b1030'); FR(ctx, 4, h - 13, w - 8, 10, '#d99b1f');
    T(ctx, '◆ 列车每经过一次，枕木上的更新内容 / 主角状态就刷新一批', 10, h - 11, 7, '#ffd25a');
    T(ctx, 'TRIP ' + String(trip + 1).padStart(3, '0') + ' / ' + list.length + ' 批', w - 10, h - 11, 7, '#7fe0c8', 'right', true);

    /* 扫描线 / 移动亮线 / 噪点 */
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    for (let j = 4; j < h - 4; j += 4) ctx.fillRect(4, j, w - 8, 1);
    ctx.fillStyle = 'rgba(150,230,255,.10)';
    ctx.fillRect(4, 4 + ((tm * 48) % (h - 8)), w - 8, 3);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let k = 0; k < 20; k++) {
      R2(ctx, 6 + U.noise2(k, Math.floor(tm * 8), 11) * (w - 12),
        6 + U.noise2(k, Math.floor(tm * 8), 12) * (h - 12), 1, 1, 'rgba(255,255,255,.18)');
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
  PC.Title = { VER, PAGES, UPDATES, RELEASE, playerRows, draw, batches, tripOf, batchAt, PERIOD, SLEEPERS };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
