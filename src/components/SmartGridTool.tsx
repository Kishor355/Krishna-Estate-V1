"use client";

import { useMemo, useState } from "react";
import { Check, Grid3X3, Loader2, Sparkles, WandSparkles, X } from "lucide-react";
import { hasPlotOutline } from "@/lib/geometryPolicy";
import type { ProjectedPlot } from "@/lib/disclosure";
import type { Point, Venture } from "@/lib/types";

type Suggestion = { plotId: string; label: string; points: Point[] };
type Props = {
  venture: Venture;
  plots: ProjectedPlot[];
  onSave: (items: { plotId: string; points: Point[] }[]) => void | Promise<void>;
  onApplied: (plotId: string, count: number) => void;
};

export function SmartGridTool({ venture, plots, onSave, onApplied }: Props) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState("2");
  const [columns, setColumns] = useState("3");
  const [margin, setMargin] = useState("8");
  const [gap, setGap] = useState("1");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const blankPlots = useMemo(() => plots.filter((plot) => !hasPlotOutline(plot)), [plots]);

  const generate = () => {
    const r = Number(rows), c = Number(columns), m = Number(margin), g = Number(gap);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 1 || c < 1 || r > 20 || c > 20 || r * c > 200) {
      setMessage("Use whole-number rows and columns, with no more than 200 suggestions."); return;
    }
    if (!Number.isFinite(m) || !Number.isFinite(g) || m < 0 || m > 35 || g < 0 || g > 10) {
      setMessage("Margin must be 0–35% and gap must be 0–10%."); return;
    }
    if (r * c > blankPlots.length) {
      setMessage(`This grid needs ${r * c} plots, but only ${blankPlots.length} blank records remain. Reduce the grid or reset outlines you intend to replace.`); return;
    }
    const width = 1 - 2 * m / 100;
    const height = 1 - 2 * m / 100;
    const cellW = width / c, cellH = height / r;
    const gapX = g / 100, gapY = g / 100;
    if (cellW <= gapX || cellH <= gapY) { setMessage("The gap is too large for these rows and columns."); return; }
    const next: Suggestion[] = [];
    for (let row = 0; row < r; row += 1) {
      for (let column = 0; column < c; column += 1) {
        const plot = blankPlots[next.length];
        const x1 = m / 100 + column * cellW + gapX / 2;
        const y1 = m / 100 + row * cellH + gapY / 2;
        const x2 = m / 100 + (column + 1) * cellW - gapX / 2;
        const y2 = m / 100 + (row + 1) * cellH - gapY / 2;
        const point = (x: number, y: number): Point => [Number(x.toFixed(5)), Number(y.toFixed(5))];
        next.push({ plotId: plot.id, label: plot.label, points: [point(x1, y1), point(x2, y1), point(x2, y2), point(x1, y2)] });
      }
    }
    setItems(next);
    setMessage(`Previewing ${next.length} unsaved suggestions. Compare the block with your source before applying.`);
  };

  const apply = async () => {
    if (!items.length) return;
    setBusy(true); setMessage(null);
    try {
      await Promise.resolve(onSave(items.map(({ plotId, points }) => ({ plotId, points }))));
      const first = items[0].plotId, count = items.length;
      setItems([]); setOpen(false);
      onApplied(first, count);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "The suggestions could not be saved.");
    } finally { setBusy(false); }
  };

  return (
    <div className="mb-3 rounded-xl border border-gold/25 bg-gradient-to-br from-gold-soft/40 to-paper p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-[#795c20]"><WandSparkles size={15} /></span>
          <div><h3 className="text-[12.5px] font-semibold text-ink">Smart Engine · Grid suggestions</h3><p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-soft">Optional assistance for simple rectangular blocks. {blankPlots.length} blank plot{blankPlots.length === 1 ? "" : "s"} available.</p></div>
        </div>
        <button data-testid="smart-grid-open" type="button" onClick={() => { setOpen((old) => !old); setMessage(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-gold/35 bg-paper px-3 py-1.5 text-[11px] font-semibold text-[#71561f] hover:bg-gold-soft/40"><Sparkles size={12} />{open ? "Close Smart Engine" : "Try Smart Engine"}</button>
      </div>

      {open && (
        <div className="mt-3 border-t border-gold/20 pt-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <NumberField testId="smart-grid-rows" label="Rows" value={rows} onChange={setRows} min={1} max={20} />
            <NumberField testId="smart-grid-columns" label="Columns" value={columns} onChange={setColumns} min={1} max={20} />
            <NumberField testId="smart-grid-margin" label="Margin %" value={margin} onChange={setMargin} min={0} max={35} />
            <NumberField testId="smart-grid-gap" label="Gap %" value={gap} onChange={setGap} min={0} max={10} />
            <button data-testid="smart-grid-generate" type="button" onClick={generate} disabled={!blankPlots.length} className="mt-[21px] inline-flex h-[38px] items-center justify-center gap-1.5 rounded-lg bg-forest px-3 text-[11px] font-semibold text-paper hover:bg-forest-2 disabled:opacity-40"><Grid3X3 size={13} />Preview grid</button>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">Suggestions fill the sheet inside your margin in row-major order. They do not read dimensions, detect roads or certify accuracy. Existing outlines are not replaced.</p>

          {items.length > 0 && (
            <div data-testid="smart-grid-preview" className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_210px]">
              <div className="overflow-hidden rounded-lg border border-line bg-white">
                <svg viewBox={`0 0 ${venture.planW} ${venture.planH}`} className="block max-h-[420px] w-full" role="img" aria-label={`${items.length} Smart Grid suggestions`}>
                  {venture.sheetImage && <image href={venture.sheetImage} x="0" y="0" width={venture.planW} height={venture.planH} preserveAspectRatio="none" />}
                  {items.map((item, index) => {
                    const points = item.points.map(([x, y]) => `${x * venture.planW},${y * venture.planH}`).join(" ");
                    const cx = item.points.reduce((sum, point) => sum + point[0], 0) / 4 * venture.planW;
                    const cy = item.points.reduce((sum, point) => sum + point[1], 0) / 4 * venture.planH;
                    return <g key={item.plotId}><polygon data-testid="smart-grid-shape" points={points} fill="rgba(215,169,69,.28)" stroke="#8b6823" strokeWidth="2" vectorEffect="non-scaling-stroke" /><text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(12, venture.planW * 0.014)} fontWeight="700" fill="#263b2f">{item.label || index + 1}</text></g>;
                  })}
                </svg>
              </div>
              <div className="flex flex-col rounded-lg border border-line bg-paper p-3">
                <p className="text-[12px] font-semibold text-ink">Review before saving</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-ink-soft">Apply only if this regular block is a useful starting point. You can select and adjust every outline afterwards.</p>
                <div className="mt-2 max-h-28 overflow-auto rounded border border-line-soft bg-paper-2/40 p-2 text-[10px] text-ink-soft">{items.map((item) => <span key={item.plotId} className="mr-1.5 inline-block">Plot {item.label}</span>)}</div>
                <button data-testid="smart-grid-apply" type="button" disabled={busy} onClick={() => void apply()} className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-available px-3 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-40">{busy ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}{busy ? "Saving…" : `Apply ${items.length} to draft`}</button>
                <button type="button" disabled={busy} onClick={() => { setItems([]); setMessage("Suggestions discarded. No geometry was saved."); }} className="mt-1.5 inline-flex items-center justify-center gap-1 rounded-lg border border-line px-3 py-1.5 text-[10.5px] text-ink-soft hover:bg-paper-2"><X size={11} /> Discard</button>
              </div>
            </div>
          )}
          {message && <p role="status" className="mt-2 rounded-lg bg-paper px-3 py-2 text-[11px] leading-relaxed text-ink-soft">{message}</p>}
        </div>
      )}
    </div>
  );
}

function NumberField({ testId, label, value, onChange, min, max }: { testId: string; label: string; value: string; onChange: (value: string) => void; min: number; max: number }) {
  return <label><span className="mb-1 block text-[10px] font-semibold text-ink-soft">{label}</span><input data-testid={testId} type="number" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} className="h-[38px] w-full rounded-lg border border-line bg-paper px-2.5 text-[12px] text-ink outline-none focus:border-forest" /></label>;
}
