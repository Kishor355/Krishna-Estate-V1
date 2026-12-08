export default function LoadingMap({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-line bg-paper-2/50">
      <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-faint">
        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
        {label}
      </span>
    </div>
  );
}
