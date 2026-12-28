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
      night.addColorStop(0, '#071C1D');
      night.addColorStop(0.52, '#0D302E');
      night.addColorStop(1, '#092322');
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const glow = ctx.createRadialGradient(540, 300, 10, 540, 300, 410);
      glow.addColorStop(0, 'rgba(229, 204, 149, .22)');
      glow.addColorStop(0.48, 'rgba(229, 204, 149, .08)');
      glow.addColorStop(1, 'rgba(229, 204, 149, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, WIDTH, 780);

      ctx.strokeStyle = 'rgba(221, 187, 119, .62)';
      ctx.lineWidth = 2;
      roundRect(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 28);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(221, 187, 119, .22)';
      ctx.lineWidth = 1;
      roundRect(ctx, 48, 48, WIDTH - 96, HEIGHT - 96, 21);
      ctx.stroke();

      const stars = [[112,174,2],[206,114,1.5],[870,161,2],[948,272,1.5],[164,342,1.6],[902,392,2],[246,250,1.2],[804,104,1.2]];
      ctx.fillStyle = 'rgba(245, 226, 184, .56)';
      stars.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });

      ctx.fillStyle = 'rgba(245, 226, 184, .1)';
      ctx.beginPath();
      ctx.arc(540, 323, 205, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 226, 184, .24)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(540, 323, 184, 0, Math.PI * 2);
      ctx.stroke();

      mountainPath(ctx, 610, [[0,522],[108,458],[214,542],[344,472],[465,574],[610,396],[742,534],[874,458],[1000,532],[1080,480]], 'rgba(5,24,25,.5)');
      mountainPath(ctx, 640, [[0,580],[140,510],[250,562],[404,492],[540,608],[678,492],[815,574],[938,506],[1080,570]], 'rgba(5,24,25,.72)');
      mountainPath(ctx, 680, [[0,622],[120,562],[274,648],[424,558],[560,646],[706,540],[842,630],[988,554],[1080,610]], 'rgba(5,24,25,.9)');

      ctx.fillStyle = '#DFC38A';
      ctx.font = '26px "Songti SC", "STSong", "SimSun", serif';
      spacedText(ctx, '问心入道 · 修仙宗门测试', 540, 108, 5);

      ctx.save();
      ctx.translate(540, 316);
      ctx.rotate(-0.035);
      ctx.shadowColor = 'rgba(0,0,0,.28)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#B44834';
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
      ctx.fillStyle = '#FFF2D8';
      ctx.font = 'bold 92px "Songti SC", "STSong", serif';
      ctx.fillText(top.name, 540, 548);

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
      ctx.fillStyle = '#F5EDDD';
      roundRect(ctx, 84, 770, 912, 566, 34);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#17403D';
      ctx.font = 'bold 26px "Songti SC", "STSong", serif';
      spacedText(ctx, '八 宗 道 心 图 谱', 540, 825, 2);
      ctx.strokeStyle = 'rgba(23,64,61,.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(136, 850);
      ctx.lineTo(944, 850);
      ctx.stroke();

      result.ranking.forEach((item, index) => {
        const y = 897 + index * 49;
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
        roundRect(ctx, barX, y - 6, barW, 12, 6);
        ctx.fill();
        const fillW = Math.max(12, barW * (item.raw / Math.max(top.raw, 1)));
        ctx.fillStyle = item.color;
        roundRect(ctx, barX, y - 6, fillW, 12, 6);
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
      ctx.fillText('原创修仙世界观趣味测试 · 仅供娱乐与自我观察', 540, 1382);

      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not create the poster.'));
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}
