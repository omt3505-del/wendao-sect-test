const WIDTH = 1080;
const HEIGHT = 1440;

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function spacedText(ctx, text, x, y, spacing) {
  const chars = [...text];
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let cursor = x - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((char, index) => {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + spacing;
  });
}

function mountainPath(ctx, baseline, peaks, color) {
  ctx.beginPath();
  ctx.moveTo(0, HEIGHT);
  ctx.lineTo(0, baseline);
  peaks.forEach(([x, y], index) => {
    const previousX = index === 0 ? 0 : peaks[index - 1][0];
    const previousY = index === 0 ? baseline : peaks[index - 1][1];
    ctx.bezierCurveTo((previousX + x) / 2, previousY, (previousX + x) / 2, y, x, y);
  });
  ctx.lineTo(WIDTH, peaks.at(-1)[1]);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawCloudCurl(ctx, x, y, scale, flip, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 / scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-128, 22);
  ctx.bezierCurveTo(-105, 9, -90, -5, -67, 5);
  ctx.bezierCurveTo(-65, -21, -34, -34, -8, -22);
  ctx.bezierCurveTo(12, -48, 55, -42, 67, -12);
  ctx.bezierCurveTo(92, -20, 119, -3, 137, 21);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-38, 7, 18, Math.PI * 0.24, Math.PI * 1.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(33, 3, 27, Math.PI * 0.3, Math.PI * 1.72);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-99, 31);
  ctx.bezierCurveTo(-25, 39, 62, 36, 142, 27);
  ctx.stroke();
  ctx.restore();
}

function drawSparkle(ctx, x, y, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.quadraticCurveTo(x + radius * 0.16, y - radius * 0.16, x + radius, y);
  ctx.quadraticCurveTo(x + radius * 0.16, y + radius * 0.16, x, y + radius);
  ctx.quadraticCurveTo(x - radius * 0.16, y + radius * 0.16, x - radius, y);
  ctx.quadraticCurveTo(x - radius * 0.16, y - radius * 0.16, x, y - radius);
  ctx.fill();
  ctx.restore();
}

/** 在浏览器本地把结果绘成 1080 × 1440 的邀请函式长图，不经过任何服务器。 */
export function createPosterBlob(result) {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is unavailable.');
      const top = result.top;

      const night = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
      night.addColorStop(0, '#061827');
      night.addColorStop(0.46, '#0D3448');
      night.addColorStop(0.77, '#145354');
      night.addColorStop(1, '#0A3039');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const glow = ctx.createRadialGradient(525, 288, 12, 540, 312, 430);
      glow.addColorStop(0, 'rgba(228, 250, 232, .3)');
      glow.addColorStop(0.3, 'rgba(156, 230, 226, .18)');
      glow.addColorStop(0.58, 'rgba(255, 224, 169, .075)');
      glow.addColorStop(1, 'rgba(160, 224, 230, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, 810);

      const blueVeil = ctx.createRadialGradient(172, 185, 0, 172, 185, 320);
      blueVeil.addColorStop(0, 'rgba(155, 184, 247, .11)');
      blueVeil.addColorStop(1, 'rgba(155, 184, 247, 0)');
      ctx.fillStyle = blueVeil;
      ctx.fillRect(0, 0, 560, 560);

      const jadeVeil = ctx.createRadialGradient(918, 482, 0, 918, 482, 330);
      jadeVeil.addColorStop(0, 'rgba(149, 235, 215, .12)');
      jadeVeil.addColorStop(1, 'rgba(149, 235, 215, 0)');
      ctx.fillStyle = jadeVeil;
      ctx.fillRect(550, 80, 530, 700);

      ctx.strokeStyle = 'rgba(221, 187, 119, .62)';
      ctx.lineWidth = 2;
      roundRect(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 28);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(221, 187, 119, .22)';
      ctx.lineWidth = 1;
      roundRect(ctx, 48, 48, WIDTH - 96, HEIGHT - 96, 21);
      ctx.stroke();

      const stars = [[112,174,2],[206,114,1.5],[870,161,2],[948,272,1.5],[164,342,1.6],[902,392,2],[246,250,1.2],[804,104,1.2],[362,132,1.4],[706,154,1.2],[976,500,1.4],[86,438,1.3]];
      ctx.fillStyle = 'rgba(236, 246, 220, .67)';
      stars.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });

      drawSparkle(ctx, 302, 204, 7, 'rgba(255, 242, 198, .75)');
      drawSparkle(ctx, 878, 304, 6, 'rgba(223, 251, 237, .72)');
      drawSparkle(ctx, 184, 396, 4.5, 'rgba(223, 242, 255, .64)');

      const moonHalo = ctx.createRadialGradient(516, 284, 15, 540, 323, 258);
      moonHalo.addColorStop(0, 'rgba(255, 250, 222, .26)');
      moonHalo.addColorStop(0.52, 'rgba(189, 239, 230, .105)');
      moonHalo.addColorStop(1, 'rgba(164, 225, 226, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(540, 323, 258, 0, Math.PI * 2);
      ctx.fill();

      const moonFill = ctx.createRadialGradient(486, 263, 8, 540, 323, 205);
      moonFill.addColorStop(0, 'rgba(255, 251, 226, .25)');
      moonFill.addColorStop(0.5, 'rgba(197, 241, 230, .12)');
      moonFill.addColorStop(1, 'rgba(148, 219, 221, .035)');
      ctx.fillStyle = moonFill;
      ctx.beginPath();
      ctx.arc(540, 323, 205, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(225, 248, 228, .36)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(540, 323, 184, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 226, 184, .29)';
      ctx.setLineDash([3, 9]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(540, 323, 232, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(185, 240, 232, .12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawCloudCurl(ctx, 184, 244, 0.86, false, 'rgba(211, 249, 239, .29)');
      drawCloudCurl(ctx, 878, 176, 0.58, true, 'rgba(255, 235, 185, .25)');
      drawCloudCurl(ctx, 886, 446, 0.8, true, 'rgba(201, 242, 239, .26)');
      drawCloudCurl(ctx, 205, 526, 0.62, false, 'rgba(224, 244, 224, .2)');

      mountainPath(ctx, 610, [[0,522],[108,458],[214,542],[344,472],[465,574],[610,396],[742,534],[874,458],[1000,532],[1080,480]], 'rgba(31, 91, 102, .45)');
      mountainPath(ctx, 640, [[0,580],[140,510],[250,562],[404,492],[540,608],[678,492],[815,574],[938,506],[1080,570]], 'rgba(13, 59, 73, .66)');
      mountainPath(ctx, 680, [[0,622],[120,562],[274,648],[424,558],[560,646],[706,540],[842,630],[988,554],[1080,610]], 'rgba(6, 31, 43, .88)');

      const mountainMist = ctx.createLinearGradient(0, 468, 0, 742);
      mountainMist.addColorStop(0, 'rgba(190, 239, 231, 0)');
      mountainMist.addColorStop(0.42, 'rgba(190, 239, 231, .085)');
      mountainMist.addColorStop(0.62, 'rgba(236, 244, 224, .075)');
      mountainMist.addColorStop(1, 'rgba(190, 239, 231, 0)');
      ctx.fillStyle = mountainMist;
      ctx.fillRect(0, 460, WIDTH, 290);

      ctx.fillStyle = '#DFC38A';
      ctx.font = '26px "Songti SC", "STSong", "SimSun", serif';
      spacedText(ctx, '问心入道 · 热门仙侠门派测试', 540, 108, 5);

      ctx.save();
      ctx.translate(540, 316);
      ctx.rotate(-0.035);
      ctx.shadowColor = 'rgba(255, 222, 164, .34)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      const sealGradient = ctx.createLinearGradient(-82, -82, 82, 82);
      sealGradient.addColorStop(0, '#C25A43');
      sealGradient.addColorStop(1, '#A83E30');
      ctx.fillStyle = sealGradient;
      roundRect(ctx, -82, -82, 164, 164, 18);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,238,205,.8)';
      ctx.lineWidth = 3;
      roundRect(ctx, -70, -70, 140, 140, 11);
      ctx.stroke();
      ctx.fillStyle = '#FFF1D7';
      ctx.font = 'bold 96px "Songti SC", "STSong", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(top.glyph, 0, 3);
      ctx.restore();

      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'center';
      ctx.save();
      ctx.shadowColor = 'rgba(255, 230, 179, .34)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#FFF2D8';
      ctx.font = 'bold 92px "Songti SC", "STSong", serif';
      ctx.fillText(top.name, 540, 548);
      ctx.restore();

      ctx.fillStyle = '#D9B978';
      ctx.font = '24px "Avenir Next", "Helvetica Neue", sans-serif';
      spacedText(ctx, top.roman, 540, 595, 7);
      ctx.fillStyle = '#F6EBD4';
      ctx.font = '34px "Songti SC", "STSong", serif';
      ctx.fillText(`「${top.title}」`, 540, 650);
      ctx.fillStyle = 'rgba(246,235,212,.74)';
      ctx.font = '28px "Songti SC", "STSong", serif';
      ctx.fillText(top.motto, 540, 704);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.24)';
      ctx.shadowBlur = 38;
      ctx.shadowOffsetY = 16;
      const paperGradient = ctx.createLinearGradient(84, 770, 996, 1336);
      paperGradient.addColorStop(0, '#FFFAEE');
      paperGradient.addColorStop(0.56, '#F8F3E5');
      paperGradient.addColorStop(1, '#EDF5EC');
      ctx.fillStyle = paperGradient;
      roundRect(ctx, 84, 770, 912, 566, 34);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#17403D';
      ctx.font = 'bold 26px "Songti SC", "STSong", serif';
      spacedText(ctx, '九 宗 道 心 图 谱', 540, 825, 2);
      ctx.strokeStyle = 'rgba(23,64,61,.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(136, 850);
      ctx.lineTo(944, 850);
      ctx.stroke();

      const denseRows = result.ranking.length > 8;
      const rowStep = denseRows ? 44 : 49;
      const firstRowY = denseRows ? 890 : 897;
      const barHeight = denseRows ? 10 : 12;
      result.ranking.forEach((item, index) => {
        const y = firstRowY + index * rowStep;
        const isTop = item.id === top.id;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isTop ? '#9F392C' : '#173B39';
        ctx.font = `${isTop ? 'bold ' : ''}29px "Songti SC", "STSong", serif`;
        ctx.fillText(item.short, 136, y);
        if (isTop) {
          ctx.fillStyle = '#B44834';
          ctx.beginPath();
          ctx.arc(215, y, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        const barX = 264;
        const barW = 514;
        ctx.fillStyle = 'rgba(23,64,61,.1)';
        roundRect(ctx, barX, y - barHeight / 2, barW, barHeight, barHeight / 2);
        ctx.fill();
        const fillW = Math.max(12, barW * (item.normalized / Math.max(top.normalized, Number.EPSILON)));
        ctx.fillStyle = item.color;
        roundRect(ctx, barX, y - barHeight / 2, fillW, barHeight, barHeight / 2);
        ctx.fill();

        ctx.textAlign = 'right';
        ctx.fillStyle = '#173B39';
        ctx.font = `${isTop ? 'bold ' : ''}27px "Avenir Next", "Helvetica Neue", sans-serif`;
        ctx.fillText(`${item.percent}%`, 944, y);
      });

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#5E6C64';
      ctx.font = '24px "Songti SC", "STSong", serif';
      ctx.fillText(`主修 ${top.school}  ·  辅修 ${result.second.school}  ·  24 次问心`, 540, 1308);

      ctx.fillStyle = 'rgba(223,195,138,.78)';
      ctx.font = '21px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText('非官方仙侠门派趣味二创 · 仅供娱乐与自我观察', 540, 1382);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not create the poster.'));
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}
