/**
 * statistics.js — tiny dependency-free canvas chart renderer used by admin.html.
 * Not a general-purpose charting library: just enough for bar / line / doughnut.
 */

const Charts = (() => {

  function themeColors() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      ink: dark ? '#A9BAC6' : '#55697A',
      line: dark ? '#223140' : '#E0E8ED',
      palette: ['#1D6FA5', '#2E9E75', '#DE9F2C', '#D8555A', '#7C6FD8', '#3EB8C2', '#B26FB0', '#8598A6']
    };
  }

  function setupHiDPI(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || canvas.parentElement.clientWidth || 400;
    const height = canvas.height || 220;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx, width, height };
  }

  function barChart(canvas, labels, values, opts = {}) {
    const { ctx, width, height } = setupHiDPI(canvas);
    const { ink, line, palette } = themeColors();
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 16, right: 12, bottom: 34, left: 36 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const maxVal = Math.max(1, ...values);

    // gridlines
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.font = '11px Manrope, sans-serif'; ctx.fillStyle = ink;
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + chartH - (chartH / gridLines) * i;
      ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(width - padding.right, y); ctx.stroke();
      ctx.fillText(Math.round((maxVal / gridLines) * i), 4, y + 3);
    }

    const barW = chartW / labels.length;
    labels.forEach((label, i) => {
      const val = values[i] || 0;
      const barH = (val / maxVal) * chartH;
      const x = padding.left + i * barW + barW * 0.2;
      const y = padding.top + chartH - barH;
      const w = barW * 0.6;
      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, opts.color || palette[0]);
      grad.addColorStop(1, (opts.color || palette[0]) + 'AA');
      ctx.fillStyle = grad;
      ctx.beginPath();
      const r = Math.min(6, w / 2);
      ctx.moveTo(x, y + barH);
      ctx.lineTo(x, y + r);
      ctx.arcTo(x, y, x + r, y, r);
      ctx.lineTo(x + w - r, y);
      ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + barH);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, height - padding.bottom + 16);
      ctx.textAlign = 'left';
    });
  }

  function lineChart(canvas, labels, values, opts = {}) {
    const { ctx, width, height } = setupHiDPI(canvas);
    const { ink, line, palette } = themeColors();
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 16, right: 12, bottom: 30, left: 32 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;
    const maxVal = Math.max(1, ...values);

    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.font = '10.5px Manrope, sans-serif'; ctx.fillStyle = ink;
    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const y = padding.top + chartH - (chartH / gridLines) * i;
      ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(width - padding.right, y); ctx.stroke();
      ctx.fillText(Math.round((maxVal / gridLines) * i), 2, y + 3);
    }

    const stepX = labels.length > 1 ? chartW / (labels.length - 1) : chartW;
    const points = values.map((v, i) => ({
      x: padding.left + i * stepX,
      y: padding.top + chartH - (v / maxVal) * chartH
    }));

    // area fill
    const color = opts.color || palette[0];
    const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    grad.addColorStop(0, color + '55'); grad.addColorStop(1, color + '05');
    ctx.beginPath();
    ctx.moveTo(points[0].x, padding.top + chartH);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    // line
    ctx.beginPath();
    points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

    // dots
    points.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); });

    // x labels (skip some if crowded)
    const skip = Math.ceil(labels.length / 8);
    ctx.fillStyle = ink; ctx.textAlign = 'center';
    labels.forEach((l, i) => { if (i % skip === 0) ctx.fillText(l, points[i].x, height - padding.bottom + 16); });
    ctx.textAlign = 'left';
  }

  function doughnutChart(canvas, labels, values, opts = {}) {
    const { ctx, width, height } = setupHiDPI(canvas);
    const { ink, palette } = themeColors();
    ctx.clearRect(0, 0, width, height);

    const total = values.reduce((a, b) => a + b, 0) || 1;
    const cx = 90, cy = height / 2, rOuter = 70, rInner = 42;
    let start = -Math.PI / 2;

    values.forEach((v, i) => {
      const angle = (v / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOuter, start, start + angle);
      ctx.closePath();
      ctx.fillStyle = (opts.colors || palette)[i % palette.length];
      ctx.fill();
      start += angle;
    });

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(cx, cy, rInner, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // legend
    const legendX = 190;
    let legendY = height / 2 - (labels.length * 22) / 2 + 8;
    ctx.font = '12px Manrope, sans-serif'; ctx.textBaseline = 'middle';
    labels.forEach((label, i) => {
      const color = (opts.colors || palette)[i % palette.length];
      ctx.fillStyle = color; ctx.fillRect(legendX, legendY - 6, 12, 12);
      ctx.fillStyle = ink;
      ctx.fillText(`${label} (${values[i]})`, legendX + 18, legendY);
      legendY += 22;
    });
  }

  return { barChart, lineChart, doughnutChart };
})();
