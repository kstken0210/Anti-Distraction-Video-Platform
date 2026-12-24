(function () {
  'use strict';

  const SERIF = '"Noto Serif TC", "Songti TC", "PMingLiU", Georgia, serif';
  const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const DEMO_NEWS_LINES = [
    '頭條：今天窗外的雲移動速度大致正常，無需緊急刷新。',
    '快訊：某處有人煮了一壺水，等它滾了，然後關火。',
    '財經：你的專注力仍然是很貴的資源，不建議隨便免費送出。',
    '氣象：螢幕亮度如果調低一點，眼睛可能會比較感謝你。',
    '生活：大多數標註「震驚」的消息，三天後就沒有人記得了。',
    '結語：以上是今天全部的非必要新聞。'
  ];

  const DEMO_THOUGHT_LINES = [
    '你剛才是為什麼打開這個網頁的？',
    '如果現在不看任何東西，三分鐘會很漫長嗎？',
    '我們習慣用螢幕填滿每一段等待的縫隙。',
    '但空白並不是浪費時間。',
    '試著把視線離開這個長方形幾秒鐘。',
    '影片快結束了，等一下不會有下一支。'
  ];

  const DUCK_SUBTITLES = [
    '咕。',
    '今天的江水比時間流得慢。',
    '浮標剛剛好像動了一下——應該只是水草。',
    '嘎……魚今天大概也不想上班。',
    '什麼都沒釣到，也是很完整的一天。'
  ];

  const ANCHOR_STORIES = [
    {
      tag: '生活',
      icon: 'cup',
      headline: '某位市民成功忍住沒有回工作訊息，直到明天早上。',
      body: '專家表示，地球並未因此停止轉動；該市民喝了一杯溫水後，感覺還不錯。'
    },
    {
      tag: '時間',
      icon: 'clock',
      headline: '今日調查：大部分「馬上要看」的通知，其實都能晚三小時。',
      body: '本台提醒觀眾，不必跟紅色小圓點進行沒有獎金的比賽。'
    },
    {
      tag: '自然',
      icon: 'cloud',
      headline: '晚間天空維持正常亮度，偶爾抬頭看雲仍屬免費服務。',
      body: '目前尚無平臺試圖對「發呆五分鐘」收取訂閱費用。'
    },
    {
      tag: '財經',
      icon: 'ledger',
      headline: '專注力行情平穩，建議保留大部分額度給自己。',
      body: '分析師指出：把這支新聞看完後直接關掉分頁，算是相當漂亮的獲利了結。'
    },
    {
      tag: '晚安',
      icon: 'power',
      headline: '以上是今天全部的新聞，本台即將進入安靜。',
      body: '下一節播報時間不一定，你可以先去伸個懶腰。'
    }
  ];

  const ANCHOR_TICKER =
    '  ·  江邊咕咕嘎嘎今日釣魚進度：0 條（心情穩定）  ·  本台絕不插播「震驚」與「毀三觀」  ·  提醒您：肩膀可以稍微放下來  ·  喝一口水比再滑十支短影音有用  ·  如果你現在想關掉這個網頁，本台完全支持  ·  ';

  const WEATHER_SLOTS = [
    {
      period: '清晨薄霧',
      temp: '17°C',
      wind: '微風 1.8 m/s',
      water: '16°C',
      visibility: '尚可，適合看遠方',
      advice: '把螢幕亮度調暗一點，去開一下窗戶。'
    },
    {
      period: '午後微風',
      temp: '22°C',
      wind: '徐風 2.6 m/s',
      water: '19°C',
      visibility: '良好，雲層緩慢移動',
      advice: '適合去江邊散步、發呆，或學咕咕嘎嘎坐著。'
    },
    {
      period: '傍晚微涼',
      temp: '19°C',
      wind: '微風 2.1 m/s',
      water: '18°C',
      visibility: '柔和灰階，適合收工',
      advice: '沒急事的話，今天可以提早放下手機。'
    },
    {
      period: '深夜靜風',
      temp: '15°C',
      wind: '靜風 0.9 m/s',
      water: '16°C',
      visibility: '安靜，燈光變少',
      advice: '別再滑最後一支了，睡覺比較實在。'
    }
  ];

  const ARCHIVE_STORIES = [
    {
      issue: '72 HOURS AGO · 01',
      stamp: '已降溫',
      headline: '三天前吵翻天的那篇熱門貼文，現在幾乎沒人在提。',
      comment: '當時很多人氣到睡不著，但今天回頭看，它對你的生活沒有產生任何影響。'
    },
    {
      issue: '72 HOURS AGO · 02',
      stamp: '不再緊急',
      headline: '某個寫著「限時倒數」的優惠，三天後又換個名字重新開賣。',
      comment: '真正重要的東西，很少逼你在十秒內決定。'
    },
    {
      issue: '72 HOURS AGO · 03',
      stamp: '已遺忘',
      headline: '三天前你原本很想點開的那十幾支推薦影片，你還記得幾支？',
      comment: '大腦天生擅長丟掉不重要的噪音，我們只要幫它少塞一點就好。'
    },
    {
      issue: '72 HOURS AGO · 04',
      stamp: '照常運轉',
      headline: '延遲三日結論：這三天少看一點新聞，世界依然照常運轉。',
      comment: '如果真的發生非知不可的大事，通常不用演算法提醒，你也會知道。'
    }
  ];

  function createState(kind) {
    const state = {
      rainDrops: [],
      clouds: [],
      waves: [],
      steamSeeds: []
    };

    if (kind === 'rain') {
      for (let i = 0; i < 65; i += 1) {
        state.rainDrops.push({
          x: Math.random() * 960,
          y: Math.random() * 540,
          len: 18 + Math.random() * 34,
          speed: 95 + Math.random() * 140,
          alpha: 0.14 + Math.random() * 0.28
        });
      }
    }

    if (kind === 'duck-fishing') {
      state.clouds = [
        { x: 180, y: 92, s: 1.0, speed: 6.5 },
        { x: 540, y: 74, s: 0.78, speed: 4.5 },
        { x: 820, y: 120, s: 0.9, speed: 5.5 }
      ];
      for (let i = 0; i < 18; i += 1) {
        state.waves.push({
          x: Math.random() * 960,
          y: 332 + Math.random() * 138,
          len: 28 + Math.random() * 68,
          speed: 14 + Math.random() * 20,
          alpha: 0.22 + Math.random() * 0.26
        });
      }
    }

    if (kind === 'kettle') {
      for (let i = 0; i < 6; i += 1) {
        state.steamSeeds.push({
          phase: i * 1.15,
          drift: (i - 2.5) * 7,
          speed: 0.7 + (i % 3) * 0.2
        });
      }
    }

    return state;
  }

  function wrapLines(ctx, text, maxWidth) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let current = '';
    for (const ch of chars) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawCenteredText(ctx, text, x, y, maxWidth, lineHeight) {
    const lines = wrapLines(ctx, text, maxWidth);
    const startY = y - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, x, startY + idx * lineHeight);
    });
  }

  function drawLeftText(ctx, text, x, y, maxWidth, lineHeight) {
    const lines = wrapLines(ctx, text, maxWidth);
    lines.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineHeight);
    });
  }

  function renderRain(ctx, w, h, dt, state) {
    ctx.fillStyle = '#252624';
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = 1;
    for (const drop of state.rainDrops || []) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.08 * dt;
      if (drop.y > h + 40) {
        drop.y = -40;
        drop.x = Math.random() * (w + 60);
      }
      ctx.strokeStyle = `rgba(225, 222, 214, ${drop.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - drop.len * 0.08, drop.y + drop.len);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(20, 20, 18, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h * 0.56);
    ctx.lineTo(w, h * 0.56);
    ctx.stroke();

    ctx.fillStyle = 'rgba(225, 222, 214, 0.55)';
    ctx.font = `18px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('窗外下著小雨。沒有什麼需要急著完成。', w / 2, h - 42);
  }

  function renderNews(ctx, w, h, elapsed, totalDur) {
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    ctx.fillStyle = '#6e6c66';
    ctx.font = `15px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('UNFOCUS SLOW BULLETIN', 76, 94);

    const idx = Math.min(
      DEMO_NEWS_LINES.length - 1,
      Math.floor((elapsed / totalDur) * DEMO_NEWS_LINES.length)
    );
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `28px ${SERIF}`;
    ctx.textAlign = 'center';
    drawCenteredText(ctx, DEMO_NEWS_LINES[idx], w / 2, h / 2, w - 200, 44);

    ctx.fillStyle = '#6e6c66';
    ctx.font = `14px ${MONO}`;
    ctx.fillText(`${idx + 1} / ${DEMO_NEWS_LINES.length}`, w / 2, h - 76);
  }

  function renderThought(ctx, w, h, elapsed, totalDur) {
    ctx.fillStyle = '#1e1e1c';
    ctx.fillRect(0, 0, w, h);

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.7);
    const r = 64 + pulse * 18;
    ctx.strokeStyle = 'rgba(220, 216, 206, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 22, r, 0, Math.PI * 2);
    ctx.stroke();

    const idx = Math.min(
      DEMO_THOUGHT_LINES.length - 1,
      Math.floor((elapsed / totalDur) * DEMO_THOUGHT_LINES.length)
    );
    ctx.fillStyle = '#f0ede6';
    ctx.font = `28px ${SERIF}`;
    ctx.textAlign = 'center';
    drawCenteredText(ctx, DEMO_THOUGHT_LINES[idx], w / 2, h / 2 - 22, w - 220, 44);

    ctx.fillStyle = 'rgba(220, 216, 206, 0.45)';
    ctx.font = `14px ${MONO}`;
    ctx.fillText('慢一點也沒關係', w / 2, h - 54);
  }

  function drawCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#f5f3ee';
    ctx.strokeStyle = '#9c988e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-42, 12);
    ctx.lineTo(42, 12);
    ctx.arc(32, 0, 14, Math.PI * 0.5, Math.PI * 1.45, true);
    ctx.arc(8, -10, 20, 0, Math.PI, true);
    ctx.arc(-20, 0, 16, Math.PI * 1.15, Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderDuckFishing(ctx, w, h, elapsed, totalDur, dt, state) {
    // Warm paper sky
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, 0, w, h);

    // Subtle faint sun/moon circle
    ctx.fillStyle = '#f6f4ef';
    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(730, 122, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Slow drifting clouds
    for (const c of state.clouds || []) {
      c.x -= c.speed * dt;
      if (c.x < -90) c.x = w + 90;
      drawCloud(ctx, c.x, c.y, c.s);
    }

    // Distant monochrome mountain silhouette
    ctx.fillStyle = '#d8d4ca';
    ctx.strokeStyle = '#9c988e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 316);
    ctx.lineTo(0, 250);
    ctx.quadraticCurveTo(130, 192, 270, 244);
    ctx.quadraticCurveTo(420, 175, 580, 238);
    ctx.quadraticCurveTo(735, 195, 860, 246);
    ctx.lineTo(w, 224);
    ctx.lineTo(w, 316);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // River surface
    ctx.fillStyle = '#dedad0';
    ctx.fillRect(0, 316, w, h - 316);

    // Horizon riverbank divider
    ctx.strokeStyle = '#5e5c56';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 316);
    ctx.lineTo(w, 316);
    ctx.stroke();

    // Subtle mountain reflection lines
    ctx.strokeStyle = 'rgba(110, 108, 102, 0.16)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i += 1) {
      const y = 326 + i * 9;
      const sway = Math.sin(elapsed * 0.8 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(460 + sway + i * 8, y);
      ctx.lineTo(760 + sway - i * 12, y);
      ctx.stroke();
    }

    // Drifting ink wave dashes
    ctx.lineWidth = 1.3;
    for (const wave of state.waves || []) {
      wave.x -= wave.speed * dt;
      if (wave.x + wave.len < 0) {
        wave.x = w + 10 + Math.random() * 40;
      }
      ctx.strokeStyle = `rgba(94, 92, 86, ${wave.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(wave.x, wave.y);
      ctx.lineTo(wave.x + wave.len, wave.y);
      ctx.stroke();
    }

    // Bottom subtitle paper band
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, h - 76, w, 76);
    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 76);
    ctx.lineTo(w, h - 76);
    ctx.stroke();

    // Left riverbank foreground
    ctx.fillStyle = '#cbc6ba';
    ctx.strokeStyle = '#2c2b28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.quadraticCurveTo(180, 286, 305, 316);
    ctx.quadraticCurveTo(356, 330, 392, 376);
    ctx.quadraticCurveTo(418, 412, 418, h - 76);
    ctx.lineTo(0, h - 76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Swaying river reeds behind bank
    const reedBases = [74, 94, 114, 134, 152];
    ctx.strokeStyle = '#3a3936';
    ctx.lineWidth = 1.8;
    reedBases.forEach((rx, i) => {
      const hgt = 74 + (i % 3) * 20;
      const sway = Math.sin(elapsed * 0.9 + i * 0.8) * (7 + (i % 2) * 3);
      ctx.beginPath();
      ctx.moveTo(rx, 312);
      ctx.quadraticCurveTo(rx + sway * 0.45, 312 - hgt * 0.55, rx + sway, 312 - hgt);
      ctx.stroke();
      // Cattail tip on alternating reeds
      if (i % 2 === 1) {
        ctx.fillStyle = '#3a3936';
        ctx.beginPath();
        ctx.ellipse(rx + sway * 0.92, 312 - hgt + 10, 3.2, 10, sway * 0.012, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Small sitting stone for the duck
    ctx.fillStyle = '#b4afa2';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(278, 356, 46, 17, 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nibble timing cycle (~11 seconds per gentle nibble)
    const nibbleCycle = elapsed % 11;
    const isNibbling = nibbleCycle > 7.4 && nibbleCycle < 9.4;
    const nibbleAmt = isNibbling ? Math.sin((nibbleCycle - 7.4) * Math.PI * 2.5) * 5.5 : 0;
    const breath = Math.sin(elapsed * 1.4) * 1.6;
    const lean = isNibbling ? 3.5 : 0;

    // Fishing bobber position on the river
    const bobberX = 696;
    const bobberY = 398 + Math.sin(elapsed * 2.1) * 2.2 + Math.max(0, nibbleAmt);

    // Ripple rings around bobber
    const ripplePhase = isNibbling ? (nibbleCycle - 7.4) / 2.0 : (elapsed % 3.8) / 3.8;
    const rippleCount = isNibbling ? 3 : 2;
    for (let r = 0; r < rippleCount; r += 1) {
      const p = (ripplePhase + r * 0.35) % 1;
      const rx = 10 + p * (isNibbling ? 44 : 26);
      const ry = 3 + p * (isNibbling ? 12 : 7);
      const alpha = (1 - p) * (isNibbling ? 0.55 : 0.28);
      ctx.strokeStyle = `rgba(30, 30, 28, ${alpha.toFixed(2)})`;
      ctx.lineWidth = isNibbling ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.ellipse(bobberX, 400, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ---- Draw 咕咕嘎嘎 (cute monochrome duck/goose) ----
    ctx.save();
    ctx.translate(274 + lean, 344 + breath * 0.4);

    // Tail feather
    ctx.fillStyle = '#fbfaf7';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.lineTo(-46, -24);
    ctx.lineTo(-22, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Little webbed foot peeking on stone
    ctx.fillStyle = '#6e6c66';
    ctx.beginPath();
    ctx.ellipse(14, 7, 11, 4.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump body
    ctx.fillStyle = '#fbfaf7';
    ctx.beginPath();
    ctx.ellipse(0, -10, 36, 23, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Curved neck + round head
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.quadraticCurveTo(18, -56, 12, -74);
    ctx.arc(20, -76, 17, Math.PI * 1.1, Math.PI * 0.25, false);
    ctx.quadraticCurveTo(32, -48, 30, -18);
    ctx.fill();
    ctx.stroke();

    // Tiny head tuft (personality!)
    ctx.beginPath();
    ctx.moveTo(12, -91);
    ctx.quadraticCurveTo(6, -102, 16, -98);
    ctx.quadraticCurveTo(12, -106, 22, -93);
    ctx.stroke();

    // Subtle open mouth when saying 咕/嘎
    const quackCycle = elapsed % 13;
    const isQuacking = quackCycle > 1.8 && quackCycle < 3.6;

    // Flat bill (darker monochrome gray for crisp contrast)
    ctx.fillStyle = '#5e5c56';
    ctx.beginPath();
    ctx.moveTo(35, -78);
    ctx.quadraticCurveTo(56, -80, 58, -73);
    ctx.quadraticCurveTo(54, -68, 35, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isQuacking) {
      ctx.beginPath();
      ctx.moveTo(35, -70);
      ctx.quadraticCurveTo(51, -64, 54, -66);
      ctx.stroke();
    }

    // Eye (blinks calmly every ~6s)
    const blinkCycle = elapsed % 6.2;
    const isBlinking = blinkCycle > 5.85;
    ctx.fillStyle = '#1e1e1c';
    if (isBlinking) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, -80);
      ctx.lineTo(30, -80);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(26, -80, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny wing holding the fishing rod
    ctx.fillStyle = '#ece9e1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(2, -12, 21, 10, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Minimalist speech bubble on quack
    if (isQuacking) {
      const bubbleWord = Math.floor(elapsed / 13) % 2 === 0 ? '咕…' : '嘎…';
      ctx.fillStyle = '#fbfaf7';
      ctx.strokeStyle = '#1e1e1c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(54, -124, 58, 30, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e1e1c';
      ctx.font = `15px ${SERIF}`;
      ctx.textAlign = 'center';
      ctx.fillText(bubbleWord, 83, -104);
    }

    ctx.restore();

    // Bamboo fishing rod extending out over the river
    const rodStartX = 286 + lean;
    const rodStartY = 330 + breath * 0.4;
    const rodTipX = 692;
    const rodTipY = 204 + (isNibbling ? nibbleAmt * 1.8 : Math.sin(elapsed * 1.2) * 2.5);

    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(rodStartX, rodStartY);
    ctx.quadraticCurveTo(500, 212, rodTipX, rodTipY);
    ctx.stroke();

    // Fine fishing line dropping to bobber
    ctx.strokeStyle = 'rgba(30, 30, 28, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    ctx.quadraticCurveTo(rodTipX + 4, (rodTipY + bobberY) * 0.5, bobberX, bobberY - 4);
    ctx.stroke();

    // Monochrome bobber (top dark ink, bottom white paper)
    ctx.fillStyle = '#fbfaf7';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bobberX, bobberY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e1e1c';
    ctx.beginPath();
    ctx.arc(bobberX, bobberY, 5.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    // Little antenna pin
    ctx.beginPath();
    ctx.moveTo(bobberX, bobberY - 5);
    ctx.lineTo(bobberX, bobberY - 12);
    ctx.stroke();

    // Subtle corner tag
    ctx.fillStyle = '#6e6c66';
    ctx.font = `12px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('RIVERBANK CAM · 0 CATCH TODAY', 28, 34);

    // Calm rotating subtitle
    const subIdx = Math.min(
      DUCK_SUBTITLES.length - 1,
      Math.floor((elapsed / totalDur) * DUCK_SUBTITLES.length)
    );
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `20px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(DUCK_SUBTITLES[subIdx], w / 2, h - 30);
  }

  function drawPipIcon(ctx, kind, cx, cy, elapsed) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#1e1e1c';
    ctx.fillStyle = '#fbfaf7';
    ctx.lineWidth = 2;

    if (kind === 'cup') {
      ctx.beginPath();
      ctx.rect(-24, -10, 44, 34);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(20, 7, 10, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      for (let i = -1; i <= 1; i += 1) {
        const sx = i * 11;
        const sway = Math.sin(elapsed * 2 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(sx, -16);
        ctx.quadraticCurveTo(sx + sway, -30, sx - sway * 0.6, -42);
        ctx.stroke();
      }
    } else if (kind === 'clock') {
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const ang = elapsed * 0.25;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - 1.2) * 16, Math.sin(ang - 1.2) * 16);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang * 2.2) * 23, Math.sin(ang * 2.2) * 23);
      ctx.stroke();
    } else if (kind === 'cloud') {
      drawCloud(ctx, 0, 4, 1.05);
      ctx.beginPath();
      ctx.arc(28, -22, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#dcd8ce';
      ctx.fill();
      ctx.strokeStyle = '#5e5c56';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (kind === 'ledger') {
      ctx.strokeRect(-38, -26, 76, 52);
      ctx.fillStyle = '#1e1e1c';
      ctx.font = `18px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('0 / 0', 0, 6);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI * 0.25, Math.PI * 1.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(0, -4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function formatRealClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function renderNewsAnchor(ctx, w, h, elapsed, totalDur) {
    // Warm monochrome studio backdrop
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, 0, w, h);

    // Subtle studio grid lines
    ctx.strokeStyle = '#d8d4ca';
    ctx.lineWidth = 1;
    for (let x = 60; x < w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 54);
      ctx.lineTo(x, h - 52);
      ctx.stroke();
    }
    for (let y = 90; y < h - 52; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle background globe circle on left studio wall
    ctx.strokeStyle = 'rgba(110, 108, 102, 0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(240, 210, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(240, 210, 56, 118, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(122, 210);
    ctx.lineTo(358, 210);
    ctx.stroke();

    // Top broadcast header bar
    ctx.fillStyle = '#1e1e1c';
    ctx.fillRect(0, 0, w, 54);
    ctx.fillStyle = '#ece9e1';
    ctx.font = `15px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('UNFOCUS NEWS · CH 01  [慢速晚間播報]', 28, 33);
    ctx.textAlign = 'right';
    ctx.fillText(formatRealClock(), w - 28, 33);

    // ---- Minimalist monochrome news anchor (left-center) ----
    const anchorX = 236;
    const blinkCycle = elapsed % 5.4;
    const isBlinking = blinkCycle > 5.15;
    const storyFrac = (elapsed / totalDur) * ANCHOR_STORIES.length;
    const storyIdx = Math.min(ANCHOR_STORIES.length - 1, Math.floor(storyFrac));
    const localProgress = storyFrac - Math.floor(storyFrac);
    const isTalking = localProgress < 0.72;
    const mouthOpen = isTalking ? Math.abs(Math.sin(elapsed * 7.5)) * 5 : 0;
    const headBob = isTalking ? Math.sin(elapsed * 2.2) * 1.8 : 0;

    // Anchor shoulders / suit
    ctx.fillStyle = '#2c2b28';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(anchorX - 88, 386);
    ctx.quadraticCurveTo(anchorX - 82, 272, anchorX - 24, 260);
    ctx.lineTo(anchorX + 24, 260);
    ctx.quadraticCurveTo(anchorX + 82, 272, anchorX + 88, 386);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp white shirt collar & monochrome tie
    ctx.fillStyle = '#fbfaf7';
    ctx.beginPath();
    ctx.moveTo(anchorX - 22, 260);
    ctx.lineTo(anchorX, 314);
    ctx.lineTo(anchorX + 22, 260);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5e5c56';
    ctx.beginPath();
    ctx.moveTo(anchorX - 6, 268);
    ctx.lineTo(anchorX + 6, 268);
    ctx.lineTo(anchorX + 9, 318);
    ctx.lineTo(anchorX, 328);
    ctx.lineTo(anchorX - 9, 318);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.save();
    ctx.translate(anchorX, 202 + headBob);
    ctx.fillStyle = '#fbfaf7';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair cap
    ctx.fillStyle = '#2c2b28';
    ctx.beginPath();
    ctx.arc(0, -10, 43, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(22, -26, -12, -24);
    ctx.quadraticCurveTo(-30, -24, -42, -10);
    ctx.fill();

    // Glasses frames
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(-28, -8, 22, 14);
    ctx.strokeRect(6, -8, 22, 14);
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(6, -1);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#1e1e1c';
    if (isBlinking) {
      ctx.beginPath();
      ctx.moveTo(-22, -1);
      ctx.lineTo(-12, -1);
      ctx.moveTo(12, -1);
      ctx.lineTo(22, -1);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-17, -1, 2.3, 0, Math.PI * 2);
      ctx.arc(17, -1, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Calm talking mouth
    ctx.beginPath();
    if (mouthOpen > 1.2) {
      ctx.fillStyle = '#2c2b28';
      ctx.ellipse(0, 21, 7, 1.5 + mouthOpen * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(-8, 21);
      ctx.lineTo(8, 21);
      ctx.stroke();
    }
    ctx.restore();

    // Studio anchor desk
    ctx.fillStyle = '#232220';
    ctx.fillRect(42, 360, 388, 128);
    ctx.strokeStyle = '#ece9e1';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(56, 374, 360, 98);
    // Paper stack on desk
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(198, 353, 76, 8);
    ctx.fillStyle = '#ece9e1';
    ctx.font = `18px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('UNFOCUS', 236, 428);

    // ---- Right-side PiP News Card ----
    const story = ANCHOR_STORIES[storyIdx];
    ctx.fillStyle = '#fbfaf7';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.fillRect(468, 92, 446, 356);
    ctx.strokeRect(468, 92, 446, 356);

    // PiP header strip
    ctx.fillStyle = '#dcd8ce';
    ctx.fillRect(469, 93, 444, 34);
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`BULLETIN ${storyIdx + 1}/${ANCHOR_STORIES.length} · [${story.tag}]`, 486, 115);

    // PiP graphic icon area
    ctx.fillStyle = '#efece4';
    ctx.fillRect(492, 144, 398, 118);
    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(492, 144, 398, 118);
    drawPipIcon(ctx, story.icon, 691, 203, elapsed);

    // Headline + body
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `21px ${SERIF}`;
    ctx.textAlign = 'left';
    drawLeftText(ctx, story.headline, 492, 298, 398, 30);

    ctx.fillStyle = '#5e5c56';
    ctx.font = `15px ${SERIF}`;
    drawLeftText(ctx, story.body, 492, 376, 398, 25);

    // Bottom dark ticker strip
    ctx.fillStyle = '#1e1e1c';
    ctx.fillRect(0, h - 52, w, 52);
    ctx.save();
    ctx.beginPath();
    ctx.rect(128, h - 52, w - 140, 52);
    ctx.clip();
    ctx.fillStyle = '#ece9e1';
    ctx.font = `15px ${MONO}`;
    ctx.textAlign = 'left';
    const tickerW = ctx.measureText(ANCHOR_TICKER).width;
    const tx = -((elapsed * 42) % tickerW);
    ctx.fillText(ANCHOR_TICKER, 128 + tx, h - 20);
    ctx.fillText(ANCHOR_TICKER, 128 + tx + tickerW, h - 20);
    ctx.restore();

    ctx.fillStyle = '#dcd8ce';
    ctx.fillRect(0, h - 52, 118, 52);
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `14px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('慢訊', 59, h - 20);
  }

  function renderNewsWeather(ctx, w, h, elapsed, totalDur) {
    ctx.fillStyle = '#f0ede6';
    ctx.fillRect(0, 0, w, h);

    // Outer frame
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 34, w - 72, h - 68);

    // Masthead
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `22px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText('江岸慢速氣象與潮汐簡報', 62, 76);
    ctx.fillStyle = '#6e6c66';
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('UNFOCUS WEATHER & TIDE · NO ALERTS', w - 62, 74);

    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(56, 94);
    ctx.lineTo(w - 56, 94);
    ctx.moveTo(436, 94);
    ctx.lineTo(436, h - 56);
    ctx.stroke();

    // Left top: Animated wind compass
    const cx = 246;
    const cy = 208;
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#c8c3b8';
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#6e6c66';
    ctx.font = `12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 76);
    ctx.fillText('S', cx, cy + 86);
    ctx.fillText('W', cx - 80, cy + 4);
    ctx.fillText('E', cx + 80, cy + 4);

    const needleAngle = -0.65 + Math.sin(elapsed * 0.45) * 0.42;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAngle);
    ctx.fillStyle = '#1e1e1c';
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(7, 0);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8c3b8';
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(6, 0);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#1e1e1c';
    ctx.font = `13px ${MONO}`;
    ctx.fillText('WIND DIRECTION', cx, cy + 108);

    // Left bottom: Tide sine wave
    const tx0 = 72;
    const tx1 = 412;
    const tyBase = 408;
    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tx0, tyBase);
    ctx.lineTo(tx1, tyBase);
    ctx.stroke();

    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = tx0; x <= tx1; x += 4) {
      const u = (x - tx0) / (tx1 - tx0);
      const y = tyBase - Math.sin(u * Math.PI * 2 + elapsed * 0.25) * 30;
      if (x === tx0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const markerU = (elapsed / totalDur) % 1;
    const mx = tx0 + markerU * (tx1 - tx0);
    const my = tyBase - Math.sin(markerU * Math.PI * 2 + elapsed * 0.25) * 30;
    ctx.fillStyle = '#1e1e1c';
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6e6c66';
    ctx.font = `11px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('滿潮 HIGH', tx0, tyBase - 42);
    ctx.textAlign = 'right';
    ctx.fillText('乾潮 LOW', tx1, tyBase + 46);

    // Right column: Cycling calm report
    const idx = Math.min(
      WEATHER_SLOTS.length - 1,
      Math.floor((elapsed / totalDur) * WEATHER_SLOTS.length)
    );
    const slot = WEATHER_SLOTS[idx];

    ctx.fillStyle = '#6e6c66';
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`時段 ${idx + 1} / ${WEATHER_SLOTS.length}`, 474, 134);

    ctx.fillStyle = '#1e1e1c';
    ctx.font = `32px ${SERIF}`;
    ctx.fillText(slot.period, 474, 180);

    ctx.strokeStyle = '#dcd8ce';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(474, 200);
    ctx.lineTo(w - 64, 200);
    ctx.stroke();

    const rows = [
      ['氣溫', slot.temp],
      ['風速', slot.wind],
      ['江水', slot.water],
      ['能見', slot.visibility]
    ];
    rows.forEach(([k, v], i) => {
      const ry = 240 + i * 38;
      ctx.fillStyle = '#6e6c66';
      ctx.font = `15px ${MONO}`;
      ctx.fillText(k, 474, ry);
      ctx.fillStyle = '#1e1e1c';
      ctx.font = `17px ${SERIF}`;
      ctx.fillText(v, 540, ry);
    });

    ctx.fillStyle = '#efece4';
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 1.2;
    ctx.fillRect(474, 392, w - 538, 72);
    ctx.strokeRect(474, 392, w - 538, 72);
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `16px ${SERIF}`;
    drawLeftText(ctx, `今日建議：${slot.advice}`, 494, 424, w - 578, 26);
  }

  function renderNewsArchive(ctx, w, h, elapsed, totalDur) {
    ctx.fillStyle = '#ece9e1';
    ctx.fillRect(0, 0, w, h);

    // Double vintage newspaper border
    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 32, w - 80, h - 64);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(47, 39, w - 94, h - 78);

    // Masthead
    ctx.fillStyle = '#1e1e1c';
    ctx.font = `28px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('延遲三日日報', w / 2, 86);
    ctx.fillStyle = '#6e6c66';
    ctx.font = `12px ${MONO}`;
    ctx.fillText('THE DELAYED GAZETTE  ·  INTENTIONALLY 72 HOURS LATE', w / 2, 110);

    ctx.strokeStyle = '#1e1e1c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(74, 126);
    ctx.lineTo(w - 74, 126);
    ctx.moveTo(74, 132);
    ctx.lineTo(w - 74, 132);
    ctx.stroke();

    const idx = Math.min(
      ARCHIVE_STORIES.length - 1,
      Math.floor((elapsed / totalDur) * ARCHIVE_STORIES.length)
    );
    const item = ARCHIVE_STORIES[idx];

    ctx.fillStyle = '#6e6c66';
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(item.issue, 84, 168);

    // Rotated monochrome stamp box
    ctx.save();
    ctx.translate(w - 178, 178);
    ctx.rotate(-0.14);
    ctx.strokeStyle = '#2c2b28';
    ctx.lineWidth = 2;
    ctx.strokeRect(-56, -22, 112, 44);
    ctx.fillStyle = '#2c2b28';
    ctx.font = `18px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(item.stamp, 0, 7);
    ctx.restore();

    ctx.fillStyle = '#1e1e1c';
    ctx.font = `28px ${SERIF}`;
    ctx.textAlign = 'left';
    drawLeftText(ctx, item.headline, 84, 240, w - 210, 42);

    ctx.strokeStyle = '#c8c3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(84, 336);
    ctx.lineTo(w - 84, 336);
    ctx.stroke();

    ctx.fillStyle = '#5e5c56';
    ctx.font = `19px ${SERIF}`;
    drawLeftText(ctx, item.comment, 84, 378, w - 168, 32);

    ctx.fillStyle = '#6e6c66';
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`舊聞索引 ${idx + 1} / ${ARCHIVE_STORIES.length}  ·  沒有急著要你轉發`, w / 2, h - 60);
  }

  function renderKettle(ctx, w, h, elapsed, totalDur, state) {
    ctx.fillStyle = '#232220';
    ctx.fillRect(0, 0, w, h);

    const progress = Math.max(0, Math.min(1, elapsed / totalDur));
    const temp = Math.round(24 + progress * 76);
    const vibe = progress > 0.7 ? Math.sin(elapsed * 32) * (progress - 0.7) * 3.5 : 0;

    // Tabletop horizon line
    ctx.strokeStyle = '#6e6c66';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(180, 392);
    ctx.lineTo(w - 180, 392);
    ctx.stroke();

    // Temperature readout top-left
    ctx.fillStyle = 'rgba(232, 228, 219, 0.65)';
    ctx.font = `16px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`WATER TEMP  ${temp}°C`, 64, 58);

    // Rising sinuous steam ribbons from spout tip
    const spoutX = w / 2 + 128;
    const spoutY = 238;
    const steamAlpha = Math.max(0, Math.min(0.68, (progress - 0.12) * 0.85));
    if (steamAlpha > 0.02) {
      ctx.lineWidth = 1.6;
      for (const s of state.steamSeeds || []) {
        const rise = 45 + progress * 135;
        ctx.strokeStyle = `rgba(232, 228, 219, ${(steamAlpha * 0.7).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(spoutX + vibe, spoutY - 4);
        const w1 = Math.sin(elapsed * s.speed * 2 + s.phase) * (10 + progress * 14);
        const w2 = Math.cos(elapsed * s.speed * 1.6 + s.phase) * (12 + progress * 16);
        ctx.bezierCurveTo(
          spoutX + s.drift + w1,
          spoutY - rise * 0.35,
          spoutX + s.drift - w2,
          spoutY - rise * 0.7,
          spoutX + s.drift * 1.4 + w1 * 0.5,
          spoutY - rise
        );
        ctx.stroke();
      }
    }

    // Minimalist gooseneck kettle line-art
    ctx.save();
    ctx.translate(w / 2 + vibe, 392);
    ctx.strokeStyle = '#e8e4db';
    ctx.fillStyle = '#2c2b28';
    ctx.lineWidth = 2.6;

    // Kettle body (slightly tapered cylinder)
    ctx.beginPath();
    ctx.moveTo(-84, 0);
    ctx.lineTo(-68, -118);
    ctx.lineTo(68, -118);
    ctx.lineTo(84, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lid & knob
    ctx.beginPath();
    ctx.moveTo(-72, -118);
    ctx.quadraticCurveTo(0, -138, 72, -118);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -140, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Handle on left
    ctx.beginPath();
    ctx.moveTo(-74, -92);
    ctx.bezierCurveTo(-144, -92, -144, -18, -80, -24);
    ctx.stroke();

    // Gooseneck spout on right
    ctx.beginPath();
    ctx.moveTo(78, -26);
    ctx.bezierCurveTo(132, -32, 108, -124, 128, -154);
    ctx.stroke();
    ctx.restore();

    // Calm status caption
    let caption = '水還沒滾，先不用急著滑手機。';
    if (progress > 0.3 && progress <= 0.65) {
      caption = '壺底開始有細小的聲音了。';
    } else if (progress > 0.65 && progress <= 0.88) {
      caption = '白煙慢慢飄起來，可以稍微站起來一下。';
    } else if (progress > 0.88) {
      caption = '水快開了，準備去倒一杯溫水吧。';
    }

    ctx.fillStyle = 'rgba(232, 228, 219, 0.78)';
    ctx.font = `20px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText(caption, w / 2, h - 54);
  }

  function renderFrame(ctx, w, h, kind, elapsed, totalDur, dt, state) {
    const safeDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
    const safeDur = Math.max(15, Number(totalDur) || 45);
    const safeState = state || createState(kind);

    if (kind === 'rain') return renderRain(ctx, w, h, safeDt, safeState);
    if (kind === 'news') return renderNews(ctx, w, h, elapsed, safeDur);
    if (kind === 'thought') return renderThought(ctx, w, h, elapsed, safeDur);
    if (kind === 'duck-fishing') return renderDuckFishing(ctx, w, h, elapsed, safeDur, safeDt, safeState);
    if (kind === 'news-anchor') return renderNewsAnchor(ctx, w, h, elapsed, safeDur);
    if (kind === 'news-weather') return renderNewsWeather(ctx, w, h, elapsed, safeDur);
    if (kind === 'news-archive') return renderNewsArchive(ctx, w, h, elapsed, safeDur);
    if (kind === 'kettle') return renderKettle(ctx, w, h, elapsed, safeDur, safeState);
    return renderThought(ctx, w, h, elapsed, safeDur);
  }

  window.UnfocusDemoRenderer = {
    createState,
    renderFrame
  };
})();
