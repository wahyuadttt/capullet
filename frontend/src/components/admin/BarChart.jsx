import { useEffect, useRef, useState } from 'react';
import { formatRupiah, formatRupiahShort } from '../../utils/format';

/**
 * Grafik batang satu seri.
 * - mode default: sumbu Y + grid samar (laporan).
 * - mode `compact`: gaya "Trend Penjualan" di Figma – tanpa sumbu Y, nilai (ribu Rp) di atas batang,
 *   batang terakhir (hari ini) berwarna gelap, hari tanpa transaksi tampil sebagai garis tipis.
 * data: [{ date: 'YYYY-MM-DD', total: number, ... }]
 */
export default function BarChart({ data = [], valueKey = 'total', label = 'Total', height = 220, extra, compact = false }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = compact ? { top: 18, right: 4, bottom: 22, left: 4 } : { top: 12, right: 8, bottom: 26, left: 46 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = Math.max(...data.map((d) => d[valueKey]), 0);
  const step = niceStep(max / 4);
  const niceMax = compact ? Math.max(max, 1) : Math.max(step, Math.ceil(max / step) * step);
  const ticks = compact ? [] : Array.from({ length: Math.round(niceMax / step) + 1 }, (_, i) => i * step);
  const slot = data.length ? innerW / data.length : innerW;
  const barW = Math.max(2, Math.min(compact ? 22 : 24, slot * 0.6));
  const labelEvery = Math.ceil(data.length / Math.max(1, Math.floor(innerW / 52)));
  const y = (v) => pad.top + innerH - (niceMax ? (v / niceMax) * innerH : 0);
  const baseY = pad.top + innerH;

  const activeDatum = active !== null ? data[active] : null;
  const tooltipLeft = active !== null ? pad.left + slot * active + slot / 2 : 0;

  return (
    <div className="relative w-full min-w-0" ref={wrapRef}>
      <svg width={width} height={height} role="img" aria-label={`Grafik ${label}`} className="block overflow-visible font-sans">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="stroke-line-3" />
            <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle text-[9.5px]">
              {formatRupiahShort(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.left + slot * i + (slot - barW) / 2;
          const v = d[valueKey];
          const h = Math.max(0, baseY - y(v));
          const isLast = compact && i === data.length - 1;
          return (
            <g key={d.date}>
              {h > 0 ? (
                <path d={roundedTopBar(x, baseY - h, barW, h, 4)} className={`transition-opacity ${isLast ? 'fill-navy' : 'fill-sky'} ${active === i ? 'opacity-75' : ''}`} />
              ) : (
                compact && <rect x={x} y={baseY - 3} width={barW} height={3} rx={1.5} className="fill-line-3" />
              )}
              {compact && (
                <text x={x + barW / 2} y={baseY - h - 5} textAnchor="middle" className="fill-navy text-[9.5px] font-bold">
                  {Math.round(v / 1000)}
                </text>
              )}
              {(compact || i % labelEvery === 0) && (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="fill-subtle text-[9.5px]">
                  {shortDate(d.date)}
                </text>
              )}
              <rect
                x={pad.left + slot * i}
                y={pad.top}
                width={slot}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive(i)}
              />
            </g>
          );
        })}
        {!compact && <line x1={pad.left} x2={width - pad.right} y1={baseY} y2={baseY} className="stroke-line-2" />}
      </svg>
      {activeDatum && (
        <div
          className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-full flex-col gap-px rounded-[10px] bg-navy px-2.5 py-[7px] text-[10.5px] whitespace-nowrap text-white shadow-soft"
          style={{ left: Math.min(Math.max(tooltipLeft, 80), width - 80), top: Math.max(0, y(activeDatum[valueKey]) - 14) }}
        >
          <strong>{longDate(activeDatum.date)}</strong>
          <span>
            {label}: {formatRupiah(activeDatum[valueKey])}
          </span>
          {extra && <span>{extra(activeDatum)}</span>}
        </div>
      )}
    </div>
  );
}

function niceStep(v) {
  if (v <= 0) return 25000;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
}

function roundedTopBar(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

const shortDate = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const longDate = (key) =>
  new Date(`${key}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
