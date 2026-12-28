/** 纯 SVG 的八轴道心图：数值以每宗理论满分为 100%，不把倾向画成命运。 */
export function radarSvg(items, topId) {
  const size = 360;
  const center = 180;
  const radius = 102;
  const maxRaw = Math.max(...items.map((item) => item.raw), 1);
  const relative = (item) => Math.max(0.04, Math.min(1, item.raw / maxRaw));
  const point = (index, scale = 1) => {
    const angle = (-90 + index * 45) * Math.PI / 180;
    return [center + Math.cos(angle) * radius * scale, center + Math.sin(angle) * radius * scale];
  };
  const polygon = (scale) => items.map((_, index) => point(index, scale).map((n) => n.toFixed(1)).join(',')).join(' ');
  const dataPoints = items.map((item, index) => {
    const distance = relative(item);
    const [x, y] = point(index, distance);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const rings = [0.25, 0.5, 0.75, 1].map((scale) => `<polygon class="radar__ring" points="${polygon(scale)}" />`).join('');
  const axes = items.map((_, index) => {
    const [x, y] = point(index);
    return `<line class="radar__axis" x1="${center}" y1="${center}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />`;
  }).join('');
  const dots = items.map((item, index) => {
    const distance = relative(item);
    const [x, y] = point(index, distance);
    return `<circle class="radar__dot${item.id === topId ? ' radar__dot--top' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${item.id === topId ? 5 : 3.5}" />`;
  }).join('');
  const labels = items.map((item, index) => {
    const [x, y] = point(index, 1.39);
    const anchor = x < 140 ? 'end' : x > 220 ? 'start' : 'middle';
    return `<text class="radar__label${item.id === topId ? ' radar__label--top' : ''}" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${anchor}">${item.short}</text>`;
  }).join('');
  return `<svg class="radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="八宗道心倾向雷达图">
    <circle class="radar__halo" cx="${center}" cy="${center}" r="${radius + 27}" />
    ${rings}${axes}
    <polygon class="radar__shape" points="${dataPoints}" />
    ${dots}${labels}
  </svg>`;
}
