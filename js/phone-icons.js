/* ==================================================================
   phone-icons.js —— v3.18.18 · 重绘手机图标（纯图形，图标内不再有汉字）
   · 每个 App 一个内联 SVG，白色描边 + 少量实心，仍套在原来的彩色圆角方块里。
   · 極刻（feed）保持原「極」字不动：用户之后自己做，这里只留图片档位。
   · 任意 App 在 phone.js 的 APPS 里填 `img: 'icons/apps/xxx.png'`，
     glyph() 会改用图片渲染，方便以后整套替换成自己画的图标。
   ================================================================== */
(function () {
  const PC = window.PC = window.PC || {};

  const P = {
    /* 信息：对话气泡 + 三个点 */
    sms: '<path d="M6 8h20v13H15l-5 4v-4H6z"/><circle cx="12" cy="14.5" r="1.1" fill="#fff" stroke="none"/><circle cx="16" cy="14.5" r="1.1" fill="#fff" stroke="none"/><circle cx="20" cy="14.5" r="1.1" fill="#fff" stroke="none"/>',
    /* 外卖：餐盒 + 提手 */
    delivery: '<path d="M7 13h18l-1.4 12H8.4z"/><path d="M12 13V9.5a4 4 0 0 1 8 0V13"/><path d="M7 17.5h18"/><path d="M13 13v4M19 13v4" opacity=".65"/>',
    /* 顺路：小车正面 */
    ride: '<path d="M5 20l2-7h18l2 7v4H5z"/><path d="M9 13l2.5-4h9L23 13"/><path d="M8.5 20h15"/><circle cx="10" cy="24" r="1.6" fill="#fff" stroke="none"/><circle cx="22" cy="24" r="1.6" fill="#fff" stroke="none"/>',
    /* 赚钱：钱袋 + 円 */
    earn: '<path d="M11 7h10l-2 4h-6z"/><path d="M13 11c-5 3-7 7-7 11a9 9 0 0 0 18 0c0-4-2-8-7-11"/><path d="M13 17h6M13 20h6M16 15v7" opacity=".9"/>',
    /* 回收：循环箭头 + 箱 */
    pickup: '<path d="M6 17a10 10 0 0 1 17-6"/><path d="M23 6v5h-5"/><path d="M26 15a10 10 0 0 1-17 6"/><path d="M9 26v-5h5"/><path d="M12 18h8v6h-8z" opacity=".8"/>',
    /* 相机 */
    camera: '<path d="M5 11h6l2-3h6l2 3h6v15H5z"/><circle cx="16" cy="18.5" r="5"/><circle cx="16" cy="18.5" r="2.2" fill="#fff" stroke="none"/>',
    /* 相册：叠照片 + 山 */
    album: '<rect x="6" y="6" width="18" height="18" rx="2"/><path d="M9 21l5-6 3 3.5 2.5-3 3.5 5.5"/><circle cx="12" cy="11.5" r="1.6"/><path d="M24 10h3v16H9" opacity=".55"/>',
    /* 音乐：双八分音符 */
    music: '<path d="M12 22V8l12-2v13"/><ellipse cx="9" cy="23" rx="3.2" ry="2.6"/><ellipse cx="21" cy="20" rx="3.2" ry="2.6"/><path d="M12 11l12-2" opacity=".7"/>',
    /* 背包 */
    bag: '<path d="M10 10c0-4 2-6 6-6s6 2 6 6"/><path d="M7 12c0-3 3-4 9-4s9 1 9 4v14H7z"/><path d="M7 19h18"/><rect x="13" y="20" width="6" height="4" rx="1"/>',
    /* 房产：屋顶 + 门 */
    estate: '<path d="M4 15L16 5l12 10"/><path d="M7 14v13h18V14"/><path d="M13 27v-8h6v8"/><path d="M22 13h4v5h-4" opacity=".65"/>',
    /* 目标：靶心 + 箭 */
    goals: '<circle cx="16" cy="16" r="10"/><circle cx="16" cy="16" r="6"/><circle cx="16" cy="16" r="2.2" fill="#fff" stroke="none"/><path d="M22 6l4-3M22 6l1 4M22 6l3 2" opacity=".85"/>',
    /* 游戏：手柄 */
    games: '<path d="M9 12h14c3 0 5 3 5 7s-2 6-5 6l-3-5H12l-3 5c-3 0-5-2-5-6s2-7 5-7z"/><path d="M10 17v5M7.5 19.5h5"/><circle cx="22" cy="17.5" r="1.4" fill="#fff" stroke="none"/><circle cx="25" cy="21" r="1.4" fill="#fff" stroke="none"/>',
    /* 设置：齿轮 */
    settings: '<circle cx="16" cy="16" r="4.2"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M24.5 7.5l-2.1 2.1M9.6 22.4l-2.1 2.1"/><circle cx="16" cy="16" r="9" opacity=".55"/>',
    /* 天气预报：太阳 + 云 + 雨点 */
    weather: '<circle cx="11" cy="10" r="4.2" fill="#fff" stroke="none" opacity=".9"/><path d="M11 2.5v2M4.5 10h2M11 17.5v1.5M5.4 4.4l1.5 1.5M16.6 4.4l-1.5 1.5" opacity=".8"/><path d="M10 24h14a4 4 0 0 0 .3-8 6 6 0 0 0-11.4-1.4A4 4 0 0 0 10 24z" fill="#fff" stroke="none" opacity=".82"/><path d="M13 27l-1 2.5M19 27l-1 2.5M25 27l-1 2.5" opacity=".9"/>'
  };

  function art(key) {
    const body = P[key];
    if (!body) return '';
    return '<svg class="ph-ic-svg" viewBox="0 0 32 32" aria-hidden="true" ' +
      'fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      body + '</svg>';
  }

  PC.PhoneIcons = { art, keys: Object.keys(P), has: k => !!P[k] };
})();
