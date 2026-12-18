/* ==================================================================
   seasons.js —— v3.18.15 · 四季系统（读取系统时间，不是游戏内天数）
   · 用真实 Date 的月份判季：3–5 春 / 6–8 夏 / 9–11 秋 / 12–2 冬
   · 天气抽取按季节加权：冬天常下雪、夏天多晴热、秋天多云、春天忽晴忽雨
   · 地面 / 空中粒子：冬季稀疏暗白雪点与压暗薄雪、秋季落叶、春季花瓣、夏季热浪
   · 社交：冬季大家发雪景 / 好冷，夏季海滩刷屏，秋季落叶，春季花开
   · 商店：霍尔德比等按季上衣服，咖啡店 / 便利店按季上饮品
   · 温度按季平移，但只改天气刷新时的基础温度，不碰存档结构
   测试可用 _override('winter') 指定季节，正常游玩永远读系统时间。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};
  const U = PC.U, D = PC.Draw;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SEASONS = {
    spring: {
      id: 'spring', name: '春', en: 'SPRING', icon: '🌸', label: '春天',
      tempShift: 7, tint: 'rgba(255,220,235,.05)', ground: 'petal', sky: 'petal',
      weather: ['sunny','sunny','sunny','cloudy','cloudy','overcast','fog','fog',
               'rain','rain','midRain','dusk','cold','hail','thunder'],
      topic: '春日随手拍', buzz: '花开了', beach: 0
    },
    summer: {
      id: 'summer', name: '夏', en: 'SUMMER', icon: '☀', label: '夏天',
      tempShift: 15, tint: 'rgba(255,220,140,.07)', ground: 'heat', sky: 'heat',
      weather: ['sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','sunny','dusk','cloudy','overcast',
               'rain','midRain','heavyRain','thunder','thunder','typhoon','hail','fog'],
      topic: '海滩今日', buzz: '海滩站全是人', beach: 1
    },
    autumn: {
      id: 'autumn', name: '秋', en: 'AUTUMN', icon: '🍂', label: '秋天',
      tempShift: 4, tint: 'rgba(210,150,90,.05)', ground: 'leaf', sky: 'leaf',
      weather: ['cloudy','cloudy','cloudy','overcast','overcast','sunny','sunny','fog','fog',
               'rain','midRain','heavyRain','cold','cold','dusk','typhoon','hail'],
      topic: '落叶季', buzz: '满地都是叶子', beach: 0
    },
    winter: {
      id: 'winter', name: '冬', en: 'WINTER', icon: '❄', label: '冬天',
      tempShift: -6, tint: 'rgba(196,214,236,.05)', ground: 'snow', sky: 'snow',
      weather: ['snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','snow','sleet','sleet','hail',
               'cold','cold','overcast','cloudy','fog','sunny','midRain','rain'],
      topic: '今天的雪', buzz: '好冷', beach: 0
    }
  };
  let override = null;
  function _override(id) { override = id && SEASONS[id] ? id : null; return current(); }
  function current(now) {
    if (override) return SEASONS[override];
    const m = (now instanceof Date ? now : new Date()).getMonth() + 1;
    if (m >= 3 && m <= 5) return SEASONS.spring;
    if (m >= 6 && m <= 8) return SEASONS.summer;
    if (m >= 9 && m <= 11) return SEASONS.autumn;
    return SEASONS.winter;
  }
  function info(now) {
    const s = current(now);
    return { id: s.id, name: s.name, en: s.en, icon: s.icon, label: s.label,
      tempShift: s.tempShift, ground: s.ground, sky: s.sky, topic: s.topic,
      buzz: s.buzz, beach: !!s.beach, weather: s.weather.slice(),
      desc: seasonDesc(s.id), override: override };
  }
  function seasonDesc(id) {
    return ({
      spring: '回暖了，街上有花瓣在飘，薄外套刚好。',
      summer: '热得发烫，海滩站人挤人，冰饮卖得最快。',
      autumn: '叶子一天比一天多，风一吹就满街纷飞。',
      winter: '常下雪，地上有积雪，大家都裹紧了发雪景。'
    })[id] || '';
  }

  /* ---------------- 天气：按季节权重池抽 ---------------- */
  /* v3.18.18：轮转天气。池由 PC.Weather.POOL 统一维护，连续不重样、同类不赖着不走 */
  function weatherId() {
    return PC.Weather ? PC.Weather.roll({ pool: current().weather }) : current().weather[0];
  }
  function weatherIdx() {
    return PC.Weather ? PC.Weather.seasonIdx() : 0;
  }

  /* ---------------- 季节商品：按店分配 ---------------- */
  const GOODS = {
    winter: {
      y_wardrobe: ['wdWinterCoat', 'wdScarf', 'wdThermal'],
      mloffe: ['hotCocoa', 'gingerLatte'],
      mart: ['hotCocoa', 'roastSweetPotato'],
      snack2: ['roastSweetPotato'],
      hardware: ['wdThermal'],
      familygo: ['wdWinterCoat']
    },
    summer: {
      y_wardrobe: ['wdSunShirt', 'wdStrawHat'],
      mloffe: ['icedLatte', 'sodaFloat'],
      mart: ['sodaFloat', 'icePop'],
      snack2: ['icePop'],
      familygo: ['wdSunShirt'],
      hardware: ['wdSunShirt']
    },
    autumn: {
      y_wardrobe: ['wdTrench', 'wdKnitVest'],
      mloffe: ['chestnutLatte'],
      mart: ['chestnutLatte'],
      familygo: ['wdKnitVest']
    },
    spring: {
      y_wardrobe: ['wdLightJacket', 'wdFloralTee'],
      mloffe: ['sakuraLatte'],
      mart: ['sakuraLatte'],
      familygo: ['wdFloralTee']
    }
  };
  function shopItems(shopId) {
    const s = current();
    return ((GOODS[s.id] || {})[shopId] || []).filter(id => PC.ITEMS && PC.ITEMS[id]);
  }
  function isSeasonal(itemId) {
    const s = current();
    const all = Object.values(GOODS[s.id] || {}).flat();
    return all.indexOf(itemId) >= 0;
  }

  /* ---------------- 社交：季节帖模板 ---------------- */
  const POSTS = {
    winter: [
      '❄ {place}这边雪下大了，拍了张雪景，手都冻红了。',
      '好冷。{temp}°C，{place}的台阶上已经有积雪了，走路慢点。',
      '{shop}门口堆了个歪歪扭扭的小雪人，路过的人都在拍。',
      '渊迂气象台：今夜有雪，明天早上{place}一带会积起来。',
      '冬季限定：{shop}的热饮今天卖得比咖啡快，柜台前排了四个人。',
      '{person}在{place}摔了一小跤，爬起来第一句是「好冷」。',
      '窗上起雾了。{place}的雪景随手拍都能当明信片。',
      '霍尔德比把羽绒服摆到最外面了，围巾一整排，配色还挺好看。'
    ],
    summer: [
      '☀ {temp}°C，热到路面发白。海滩站今天全是人。',
      '海滩受欢迎到什么程度：{place}的队伍拐了两个弯。',
      '{shop}的冰饮一上午卖空了两次，店员一直在补货。',
      '去海滩站吧，{weather}，{temp}°C，不下水坐着也值。',
      '{person}在{place}买了第三杯冰的，说这个夏天靠它续命。',
      '夏天就是：{place}的遮阳伞、冰饮、和永远在排队的人。'
    ],
    autumn: [
      '🍂 {place}的叶子今天特别多，风一吹整条街都在纷飞。',
      '地上落叶踩上去有声音，{place}那段最好听。',
      '{shop}把针织背心摆出来了，秋天是真的到了。',
      '{temp}°C，{person}在{place}捡了一片形状很完整的叶子。',
      '渊迂气象台：风有点大，{place}一带落叶会更多。'
    ],
    spring: [
      '🌸 {place}的花开了，风一过就飘一层花瓣。',
      '{temp}°C，回暖了，{shop}把薄外套挂到门口了。',
      '{person}在{place}拍了半天花，说这个季节怎么拍都行。',
      '春天限定：{shop}的新饮品杯子上印了一朵花。'
    ]
  };
  function postTemplate() {
    const s = current(), pool = POSTS[s.id] || [];
    return pool.length ? pool[U.randInt(0, pool.length - 1)] : null;
  }
  function topic() { return current().topic; }
  function buzz() { return current().buzz; }

  /* ================================================================
     v3.18.15 · 柔雪（按玩家反馈收敛亮度与数量）
     天上只留少量「暗白色小点」慢慢飘下来，不用大朵雪片、不铺雪幕，
     密度低到不挡视野；地面改成压暗的薄雪，不再一片白晃眼睛。
     ================================================================ */
  const SNOW = {
    /* 暗白 = 带灰蓝的白，不纯白、不高亮 */
    colors: ['rgba(196,208,222,.60)', 'rgba(182,198,216,.48)', 'rgba(208,218,232,.52)'],
    n: 24,            // 冬季常态：稀疏
    nHeavy: 34,       // 「雪」天略多，但依然不挡视野
    speed: [13, 18, 24],
    sway: 5.5
  };

  /* 地面：压暗的薄雪 + 少量雪埂与落雪点（世界坐标，不再高亮铺白） */
  function snowGround(ctx, cam, t, VW, VH) {
    const x0 = cam.x, y0 = cam.y;
    /* ① 极淡的灰蓝雪气，地砖照常看得清 */
    const g = ctx.createLinearGradient(x0, y0, x0, y0 + VH);
    g.addColorStop(0, 'rgba(206,220,236,.07)');
    g.addColorStop(.5, 'rgba(212,226,240,.10)');
    g.addColorStop(1, 'rgba(202,218,234,.08)');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, VW, VH);
    /* ② 少量起伏雪埂：偏灰蓝，不堆纯白 */
    for (let k = 0; k < 3; k++) {
      const by = y0 + ((k * 97 + 31) % VH);
      for (let j = 0; j < Math.ceil(VW / 42) + 1; j++) {
        const bx = x0 + j * 42 + ((k * 17) % 23);
        const rr = 6 + U.noise2(j, k, 71) * 7;
        const cy = by + Math.sin(j * .7 + k) * 3;
        ctx.fillStyle = 'rgba(190,208,228,.16)';
        ctx.beginPath(); ctx.ellipse(bx, cy + rr * .3, rr, rr * .48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(214,226,240,.20)';
        ctx.beginPath(); ctx.ellipse(bx, cy, rr * .82, rr * .38, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    /* ③ 落下来的暗白小点，稀稀拉拉 */
    for (let i = 0; i < 30; i++) {
      const h1 = U.noise2(i, 5, 91), h2 = U.noise2(i, 6, 97);
      const x = x0 + h1 * VW, y = y0 + h2 * VH;
      ctx.fillStyle = 'rgba(204,216,230,.34)';
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }
    /* ④ 几处浅脚印，保持一点积雪厚度感 */
    for (let i = 0; i < 9; i++) {
      const x = x0 + U.noise2(i, 8, 131) * VW, y = y0 + U.noise2(i, 9, 137) * VH;
      ctx.fillStyle = 'rgba(170,192,216,.20)';
      ctx.beginPath(); ctx.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 5, y + 4, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------------- 地面装饰（室外 tile 层之上） ---------------- */
  function drawGround(ctx, s, cam, t) {
    const se = current();
    if (s.indoor) return;
    const T = PC.CFG.TILE, tm = (t && t.time) || 0;
    const VW = PC.CFG.VIEW_W, VH = PC.CFG.VIEW_H;
    const x0 = Math.max(0, Math.floor(cam.x / T)), y0 = Math.max(0, Math.floor(cam.y / T));
    const x1 = Math.min(s.w - 1, Math.ceil((cam.x + VW) / T));
    const y1 = Math.min(s.h - 1, Math.ceil((cam.y + VH) / T));
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const g = s.ground[ty] && s.ground[ty][tx];
      if (!g || g === 'water' || g === 'road') { /* 雪也落水面边缘，先不排除 */ }
      const n = U.noise2(tx, ty, se.ground === 'snow' ? 7 : 3);
      const x = tx * T, y = ty * T;
      if (se.ground === 'snow') {
        /* v3.18.15：压暗的薄积雪，只在格底与角落留一点灰白 */
        D.rect(ctx, x, y, T, T, 'rgba(208,222,238,.07)');
        if (n > .34) D.rect(ctx, x, y + T - 3, T, 3, 'rgba(212,226,240,.20)');
        if (n > .68) D.rect(ctx, x + 2, y + 2, 7, 3, 'rgba(216,228,242,.24)');
      } else if (se.ground === 'leaf') {
        if (n > .60) {
          const c = ['#c2453f', '#d99b1f', '#8a6a4a'][Math.floor(n * 3) % 3];
          D.rect(ctx, x + 3 + (n * 9 | 0), y + 6, 3, 2, c);
          D.rect(ctx, x + 10, y + 12, 2, 2, 'rgba(160,110,60,.6)');
        }
      } else if (se.ground === 'petal') {
        if (n > .72) D.circle(ctx, x + 5 + (n * 6 | 0), y + 7, 1.5, 'rgba(240,170,190,.75)');
      } else if (se.ground === 'heat') {
        if (n > .80) D.rect(ctx, x + 2, y + T - 3, 12, 1, 'rgba(255,220,140,.22)');
      }
    }
    /* v3.18.15 柔雪：压暗薄雪，不铺高亮雪毯 */
    if (se.ground === 'snow') snowGround(ctx, cam, t, VW, VH);
    /* 秋季纷飞的落叶贴地滚动 */
    if (se.ground === 'leaf') {
      for (let i = 0; i < 18; i++) {
        const x = cam.x + ((i * 61 + tm * 9) % VW), y = cam.y + ((i * 43 + tm * 4) % VH);
        D.rect(ctx, x, y, 3, 2, i % 2 ? '#c2453f' : '#d99b1f');
      }
    }
    /* 每季都留一层明确的地面标记：暖浪横纹 / 花瓣点 / 霜粒 / 叶脉 */
    for (let i = 0; i < 14; i++) {
      const x = cam.x + ((i * 83 + 19) % VW), y = cam.y + ((i * 47 + 31) % VH);
      if (se.ground === 'heat') D.rect(ctx, x, y, 12, 2, 'rgba(255,220,140,.34)');
      else if (se.ground === 'petal') D.circle(ctx, x, y, 2, 'rgba(245,175,200,.82)');
      else if (se.ground === 'snow') D.rect(ctx, x, y, 2, 1, 'rgba(204,216,230,.42)');
      else D.rect(ctx, x, y, 3, 2, 'rgba(193,69,63,.75)');
    }
  }

  /* ---------------- 空中粒子 / 光（屏幕级 overlay） ---------------- */
  function drawOverlay(ctx, t, W, H, scene) {
    const se = current(), tm = (t && t.time) || 0;
    if (se.tint) { ctx.fillStyle = se.tint; ctx.fillRect(0, 0, W, H); }
    if (se.sky === 'snow') {
      /* v3.18.15：只留少量暗白色小点慢慢飘下来，不晃眼、不挡视野 */
      if (!(scene && scene.indoor)) {
        const heavy = PC.State && PC.Weather && PC.Weather.isSnowy(PC.State.weather().id);
        const N = Math.round((heavy ? SNOW.nHeavy : SNOW.n) * clamp(W / 640, .7, 1.4));
        for (let i = 0; i < N; i++) {
          const h1 = U.noise2(i, 1, 17), h2 = U.noise2(i, 2, 29), h3 = U.noise2(i, 3, 41);
          const layer = i % 3;
          const speed = SNOW.speed[layer] * (heavy ? 1.15 : 1);
          const spanY = H + 4;
          const y = ((h2 * spanY + tm * speed) % spanY + spanY) % spanY;
          const spanX = W + 4;
          const x = ((h1 * spanX + Math.sin(tm * .5 + i * 1.7) * SNOW.sway
                    + tm * 2.2) % spanX + spanX) % spanX;
          const sz = h3 > .82 ? 2 : 1;           // 绝大多数是 1px 小点
          ctx.fillStyle = SNOW.colors[layer];
          ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
        }
      }
    } else if (se.sky === 'leaf') {
      for (let i = 0; i < 32; i++) {
        const x = (U.noise2(i, 6, 1) * W + tm * (14 + i % 6) + Math.sin(tm + i) * 12) % W;
        const y = (U.noise2(i, 2, 8) * H + tm * (9 + i % 4)) % H;
        ctx.fillStyle = ['#c2453f', '#d99b1f', '#8a6a4a'][i % 3];
        ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
      }
    } else if (se.sky === 'petal') {
      for (let i = 0; i < 24; i++) {
        const x = (U.noise2(i, 1, 5) * W + tm * 11 + Math.sin(tm * .8 + i) * 10) % W;
        const y = (U.noise2(i, 8, 3) * H + tm * 7) % H;
        ctx.fillStyle = 'rgba(245,175,200,.75)';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    } else if (se.sky === 'heat') {
      /* 热浪：地平线附近缓慢晃动的暖色横纹 */
      for (let i = 0; i < 14; i++) {
        const y = H * .62 + i * 5 + Math.sin(tm * 1.3 + i) * 2;
        ctx.fillStyle = 'rgba(255,225,160,.045)';
        ctx.fillRect(0, y, W, 2);
      }
    }
  }

  PC.Seasons = {
    SEASONS, GOODS, POSTS, current, info, seasonDesc,
    weatherId, weatherIdx, shopItems, isSeasonal,
    postTemplate, topic, buzz, drawGround, drawOverlay, snowGround, SNOW,
    _override
  };
})();
