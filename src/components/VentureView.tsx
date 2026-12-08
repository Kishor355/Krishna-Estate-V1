"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Check, ChevronRight, FileText, Layers,
  Lock, MapPin, PencilRuler, Settings2, ShieldCheck, X,
} from "lucide-react";
import { LayoutDetailsEditor } from "./LayoutDetailsEditor";
import { PlanMap } from "./PlanMap";
import { OverlayEditor } from "./OverlayEditor";
import { OverlayQuickTools } from "./OverlayQuickTools";
import { useOverlayEditor } from "./useOverlayEditor";
import { ActualPlan } from "./ActualPlan";
import { PlotSchedule } from "./PlotSchedule";
import { GeometryNotice } from "./GeometryNotice";
import { ViewToggle, type ViewMode } from "./ViewToggle";
import LoadingMap from "./LoadingMap";
import { PlotDrawer } from "./PlotDrawer";
import { PlotMetadataEditor } from "./PlotMetadataEditor";
import { HostedReleaseControls } from "./HostedReleaseControls";
import { ContactDialog } from "./ContactOptions";
import { useRole } from "./RoleContext";
import { STATUS_META, STATUS_ORDER, countByStatus } from "@/lib/status";
import { projectPlot } from "@/lib/disclosure";
import { getFloorPlots } from "@/lib/plans";
import { useOverlayGeometry, withOverlayGeometry } from "@/lib/overlayStore";
import { usePlotMetadata, withPlotMetadata } from "@/lib/plotMetadataStore";
import { get3DAccess, hasPlotOutline, requiresManualOverlay } from "@/lib/geometryPolicy";
import { HOSTED_BETA } from "@/lib/hostedConfig";
import { useHostedVenture } from "@/lib/hostedClient";
import type { PlotStatus, Venture } from "@/lib/types";

const PlotScene3D = dynamic(() => import("./PlotScene3D"), {
  ssr: false,
  loading: () => <LoadingMap label="Loading 3D site view…" />,
});

const ROLE_COPY = {
  guest: {
    title: "Guest access",
    points: ["Availability, area and status for every plot", "Indicative price bands on open plots", "Enquire through Krishna — never direct to the owner"],
    cta: "Paid members see dimensions, facing, site notes and ownership-verification signals — never owner identity or contact.",
  },
  paid: {
    title: "Paid member access",
    points: ["Dimensions, facing and site notes on every plot", "Exact asking price and date listed", "Ownership verified on sold plots, plus a request queue"],
    cta: "Owner identity and contact stay private even here — you get verification, not the name.",
  },
  subadmin: {
    title: "Sub-admin access",
    points: ["Everything a paid member sees, for your assigned ventures", "Propose edits — they queue for admin approval", "Owner initials, but no contact numbers"],
    cta: "Your edits go live only after Krishna approves them.",
  },
  admin: {
    title: "Admin access",
    points: ["Full owner file, contact and registry reference", "Approve or reject every pending change", "Every reveal is written to the audit log"],
    cta: "You are the only role that can publish to the public page.",
  },
} as const;

export function VentureView({ venture: initialVenture }: { venture: Venture }) {
  const { role, ready: roleReady } = useRole();
  const hosted = useHostedVenture(initialVenture, role, roleReady);
  if (HOSTED_BETA && !hosted.ready) {
    return <div className="mx-auto flex min-h-[60vh] max-w-[1240px] items-center justify-center px-6 text-[13px] text-ink-soft">Loading the shared venture…</div>;
  }
  if (HOSTED_BETA && !hosted.venture) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-[680px] flex-col items-center justify-center px-6 text-center">
        <Lock size={24} className="mb-3 text-gold" />
        <h1 className="font-display text-2xl font-semibold text-ink">This venture is not available</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{hosted.error ?? "It may still be an Admin draft, or the shared catalogue is temporarily unavailable."}</p>
        <Link href="/" className="mt-5 rounded bg-forest px-4 py-2 text-[12px] font-semibold text-paper">Back to ventures</Link>
      </div>
    );
  }
  return <VentureViewContent venture={hosted.venture ?? initialVenture} />;
}

function VentureViewContent({ venture }: { venture: Venture }) {
  const { role, ready: roleReady } = useRole();
  const [floor, setFloor] = useState(1);
  // ?view=3d is a request, not a bypass: the shared geometry policy below
  // decides whether that request can be displayed.
  const [mode, setMode] = useState<ViewMode>("plan");
  const [emphasis, setEmphasis] = useState<PlotStatus | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [layoutDetailsOpen, setLayoutDetailsOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<"geometry" | "details">("geometry");
  const [quickToolsOpen, setQuickToolsOpen] = useState(true);
  const { geometry, ready: geometryReady, savePlot, savePlots, resetPlot, resetAll } = useOverlayGeometry(venture.slug, { staff: true });
  const { metadata, ready: metadataReady, saveMetadata, resetMetadata } = usePlotMetadata(venture.slug, { staff: true });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (v === "3d" && venture.kind === "land") setMode("3d");
    if (params.get("edit") === "overlay" && venture.sheetImage && role === "admin") {
      setMode("plan");
      setEditorOpen(true);
    }
  }, [venture.kind, venture.sheetImage, role]);

  const visible = useMemo(() => {
    const base = getFloorPlots(venture, floor);
    // Hosted visitor DTOs already contain the published geometry/metadata.
    // Only the Admin working-copy hook may overlay a newer shared draft.
    if (HOSTED_BETA && (role !== "admin" || !geometryReady || !metadataReady)) return base;
    return withOverlayGeometry(
      withPlotMetadata(base, metadata),
      geometry,
      requiresManualOverlay(venture),
    );
  }, [venture, floor, geometry, metadata, geometryReady, metadataReady, role]);

  // In production this projection happens on the server, before the payload
  // leaves the database. Running it here keeps the prototype honest: the UI
  // can only render fields that survived the ladder.
  const projected = useMemo(
    () => visible.map((p) => projectPlot(p, role)),
    [visible, role],
  );

  const counts = countByStatus(visible);
  const total = visible.length;
  const selected = projected.find((p) => p.id === selectedId) ?? null;
  const copy = ROLE_COPY[role];
  const manualOnly = requiresManualOverlay(venture);
  const access = get3DAccess(venture, projected, role === "admin");
  // A requested 3D URL is only honoured when the shared policy permits it.
  // Empty/partial states deliberately fall back to Plan with an explanation.
  const activeMode: ViewMode = mode === "3d" && !access.can3D ? "plan" : mode;
  const overlayEditor = useOverlayEditor({
    venture,
    plots: projected,
    onSavePlot: savePlot,
    onResetPlot: resetPlot,
    onResetAll: resetAll,
  });
  const selectedMetadataPlot = visible.find((p) => p.id === overlayEditor.selectedId) ?? null;
  const originalMetadataPlot = getFloorPlots(venture, floor).find((p) => p.id === overlayEditor.selectedId) ?? null;
  const openDetails = (plotId?: string) => {
    if (plotId) overlayEditor.choosePlot(plotId);
    setEditorTab("details");
    setEditorOpen(true);
    setMode("plan");
    setSelectedId(null);
  };

  useEffect(() => {
    if (!roleReady) return;
    if (role !== "admin") {
      setEditorOpen(false);
      setQuickToolsOpen(false);
    } else {
      setQuickToolsOpen(true);
    }
  }, [role, roleReady]);

  const openPlots = projected.filter((p) => p.status === "available");

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-16 pt-6 sm:px-6">
      {/* breadcrumb */}
      <Link
        href="/ventures"
        className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-forest"
      >
        <ArrowLeft size={13} /> All ventures
      </Link>

      {/* header */}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-sm border border-line bg-paper-2 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-soft">
              {venture.kind === "apartment" ? "Apartment" : venture.kind === "mixed" ? "Mixed use" : "Plotted layout"}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">
              updated {venture.updatedDaysAgo}d ago
            </span>
          </div>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[40px]">
            {venture.name}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] text-ink-soft">
            <MapPin size={13} className="text-gold" />
            {venture.location}, {venture.city}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          {role === "admin" && (
            <button data-testid="edit-layout-details" type="button" onClick={() => setLayoutDetailsOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-[11.5px] font-semibold text-forest shadow-sm hover:bg-forest-3/40">
              <Settings2 size={13} /> Layout details
            </button>
          )}
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-[11.5px]">
            <Meta k="Survey" v={venture.surveyNo} />
            <Meta k="Approval" v={venture.approval} />
            <Meta k="Extent" v={venture.totalArea} />
          </div>
        </div>
      </div>

      <HostedReleaseControls slug={venture.slug} />

      {/* stat strip */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <button
          onClick={() => setEmphasis(null)}
          className={`min-w-[92px] shrink-0 rounded-lg border px-3 py-2.5 text-left transition-colors ${
            emphasis === null ? "border-forest/40 bg-forest-3/60" : "border-line bg-paper hover:bg-paper-2"
          }`}
        >
          <div className="font-display text-[22px] font-semibold leading-none text-ink">{total}</div>
          <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">
            {venture.kind === "apartment" ? "Units" : "Plots"}
          </div>
        </button>

        {STATUS_ORDER.filter((s) => (counts.get(s) ?? 0) > 0).map((s) => {
          const meta = STATUS_META[s];
          const active = emphasis === s;
          return (
            <button
              key={s}
              onClick={() => setEmphasis(active ? null : s)}
              className={`min-w-[92px] shrink-0 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                active ? "border-forest/40 bg-forest-3/60" : "border-line bg-paper hover:bg-paper-2"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                <span className="font-display text-[22px] font-semibold leading-none text-ink">
                  {counts.get(s)}
                </span>
              </div>
              <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">
                {meta.short}
              </div>
            </button>
          );
        })}
      </div>

      {/* main */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_312px]">
        {/* map card */}
        <section className="min-w-0 rounded-xl border border-line bg-paper/60 p-2.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
              <Layers size={13} className="text-ink-faint" />
              {venture.kind === "apartment" ? `Typical floor plate · Floor ${floor}` : "Layout plan"}
              {Object.keys(geometry).length > 0 && !editorOpen && (
                <span className="rounded-full bg-gold-soft px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#7d5f22]">
                  {HOSTED_BETA ? "Shared Admin draft" : "Local geometry · this device"}
                </span>
              )}
              {Object.keys(metadata).length > 0 && !editorOpen && (
                <span className="rounded-full bg-forest-3 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-forest">
                  {HOSTED_BETA ? "Shared details draft" : "Local details · this device"}
                </span>
              )}
              {emphasis && (
                <button
                  onClick={() => setEmphasis(null)}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-0.5 text-[10.5px] text-ink-soft hover:bg-ink/10"
                >
                  {STATUS_META[emphasis].short} only <X size={10} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {venture.floors && (
                <div className="flex rounded-md border border-line bg-paper p-0.5">
                  {Array.from({ length: venture.floors }, (_, i) => i + 1).map((f) => (
                    <button
                      key={f}
                      onClick={() => { setFloor(f); setSelectedId(null); }}
                      className={`rounded px-2 py-1 font-mono text-[11px] transition-colors ${
                        floor === f ? "bg-forest text-paper" : "text-ink-soft hover:bg-paper-2"
                      }`}
                    >
                      F{f}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {role === "admin" && venture.sheetImage && (
                  <button
                    onClick={() => {
                      setEditorTab("geometry");
                      setEditorOpen((open) => !open);
                      setQuickToolsOpen(true);
                      setMode("plan");
                      setSelectedId(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${editorOpen && editorTab === "geometry" ? "border-forest bg-forest text-paper" : "border-forest/25 bg-forest-3/50 text-forest hover:bg-forest-3"}`}
                    title="Manually trace plot boundaries on the original sheet"
                  >
                    <PencilRuler size={12} /> {editorOpen && editorTab === "geometry" ? "Editing" : "Draw overlay"}
                  </button>
                )}
                {role === "admin" && (
                  <button
                    type="button"
                    onClick={() => openDetails()}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${editorOpen && editorTab === "details" ? "border-forest bg-forest text-paper" : "border-line bg-paper text-ink-soft hover:bg-paper-2"}`}
                    title="Edit plot names, numbers, dimensions and display details — Actual stays unchanged"
                  >
                    <FileText size={12} /> Edit plot
                  </button>
                )}
                <span className="hidden font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-faint sm:inline">
                  view
                </span>
                <ViewToggle
                  mode={activeMode}
                  onChange={setMode}
                  show3d={access.supported}
                  disable3d={!access.can3D}
                  disabled3dReason={access.reason}
                />
              </div>
            </div>
          </div>

          {activeMode !== "actual" && !editorOpen && (
            <GeometryNotice
              totalPlots={total}
              tracedPlots={access.progress.traced}
              manualOnly={manualOnly}
              onShowActual={() => setMode("actual")}
            />
          )}

          {role === "admin" && venture.sheetImage && !editorOpen && activeMode !== "actual" && quickToolsOpen && (
            <OverlayQuickTools
              editor={overlayEditor}
              onOpenFullEditor={() => {
                setEditorTab("geometry");
                setEditorOpen(true);
                setMode("plan");
                setSelectedId(null);
              }}
              onOpenDetails={() => {
                setEditorTab("details");
                setEditorOpen(true);
                setMode("plan");
                setSelectedId(null);
              }}
              onClose={() => setQuickToolsOpen(false)}
              onEnterPlan={() => {
                setMode("plan");
                setSelectedId(null);
              }}
            />
          )}

          {role === "admin" && venture.sheetImage && !editorOpen && activeMode !== "actual" && !quickToolsOpen && (
            <button
              type="button"
              onClick={() => setQuickToolsOpen(true)}
              aria-label="Show editing tools"
              className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-forest/25 bg-forest-3/50 px-2.5 py-1.5 text-[11px] font-semibold text-forest hover:bg-forest-3"
              title="Show the plot editing tools beside this view"
            >
              <PencilRuler size={13} /> Show editing tools
            </button>
          )}

          {editorOpen && role === "admin" ? (
            <OverlayEditor
              venture={venture}
              controller={overlayEditor}
              savedCount={Object.keys(geometry).length}
              onClose={() => setEditorOpen(false)}
              activeTab={editorTab}
              onTabChange={setEditorTab}
              metadataPlot={selectedMetadataPlot}
              originalMetadataPlot={originalMetadataPlot}
              onSaveMetadata={(draft) => saveMetadata(overlayEditor.selectedId, draft)}
              onResetMetadata={() => resetMetadata(overlayEditor.selectedId)}
              onSaveSuggestions={savePlots}
            />
          ) : activeMode === "actual" ? (
            <ActualPlan venture={venture} />
          ) : activeMode === "3d" ? (
            <PlotScene3D
              venture={venture}
              plots={projected.filter(hasPlotOutline)}
              selectedId={selectedId}
              onSelect={setSelectedId}
              overlayLabel={manualOnly
                ? role === "admin"
                  ? `${access.progress.traced}/${total} working Plan outlines${access.partial ? " · partial preview" : ""}`
                  : `${access.progress.traced}/${total} interactive plots`
                : undefined}
            />
          ) : (
            <PlanMap
              venture={venture}
              plots={projected}
              selectedId={selectedId}
              onSelect={overlayEditor.drawing ? () => {} : setSelectedId}
              emphasis={emphasis}
              editing={role === "admin" && venture.sheetImage && quickToolsOpen ? {
                selectedId: overlayEditor.selectedId,
                draft: overlayEditor.draft,
                drawing: overlayEditor.drawing,
                hasChanges: overlayEditor.hasChanges,
                tool: overlayEditor.tool,
                curveAnchors: overlayEditor.curveAnchors,
                curveHandles: overlayEditor.curveHandles,
                onAddPoint: overlayEditor.addPoint,
                onMovePoint: overlayEditor.movePoint,
                onMoveCurveAnchor: overlayEditor.moveCurveAnchor,
                onMoveCurveControl: overlayEditor.moveCurveControl,
                onBeginShape: overlayEditor.beginShape,
                onUpdateShape: overlayEditor.updateShape,
                onFinishShape: overlayEditor.finishShape,
              } : null}
            />
          )}

          {activeMode === "plan" && !editorOpen && venture.plots.length > 1 && (
            <PlotSchedule plots={projected} manualOnly={manualOnly} />
          )}

          {openPlots.length > 0 && (
            <div className="mt-2.5 flex items-center gap-2 px-1">
              <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">
                Open now
              </span>
              <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
                {openPlots.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className="shrink-0 rounded-full border border-available/30 bg-available/10 px-2.5 py-1 font-mono text-[11px] font-medium text-available transition-colors hover:bg-available/20"
                  >
                    {p.unitKind === "flat" ? "" : "Plot "}
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* sidebar */}
        <aside className="space-y-3">
          {/* legend */}
          <div className="rounded-xl border border-line bg-paper p-3.5">
            <h2 className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
              Legend
            </h2>
            <ul className="mt-2.5 space-y-1.5">
              {STATUS_ORDER.filter((s) => (counts.get(s) ?? 0) > 0).map((s) => {
                const meta = STATUS_META[s];
                return (
                  <li key={s}>
                    <button
                      onClick={() => setEmphasis(emphasis === s ? null : s)}
                      className="group flex w-full items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-paper-2"
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-[2px] border"
                        style={{ background: meta.fill, borderColor: meta.color }}
                      />
                      <span className="flex-1 text-[12.5px] text-ink-soft group-hover:text-ink">
                        {meta.label}
                      </span>
                      <span className="font-mono text-[11px] text-ink-faint">{counts.get(s)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2.5 border-t border-line-soft pt-2 text-[10.5px] leading-snug text-ink-faint">
              Click a status to isolate it on the plan. Numbers reflect Krishna's last
              verification.
            </p>
          </div>

          {/* access card */}
          <div className="rounded-xl border border-forest/15 bg-forest-3/40 p-3.5">
            <div className="flex items-center gap-1.5">
              {role === "admin" ? (
                <ShieldCheck size={13} className="text-forest" />
              ) : (
                <Lock size={13} className="text-forest" />
              )}
              <h2 className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-forest">
                {copy.title}
              </h2>
            </div>
            <ul className="mt-2 space-y-1.5">
              {copy.points.map((p) => (
                <li key={p} className="flex gap-1.5 text-[11.5px] leading-snug text-forest/90">
                  <Check size={11} className="mt-0.5 shrink-0 text-available" />
                  {p}
                </li>
              ))}
            </ul>
            <p className="mt-2 border-t border-forest/10 pt-2 text-[10.5px] leading-snug text-forest/70">
              {copy.cta}
            </p>
            {role === "admin" && (
              <Link
                href="/admin"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
              >
                Open admin console <ChevronRight size={11} />
              </Link>
            )}
          </div>

          {/* CTA */}
          <div className="rounded-xl border border-line bg-paper p-3.5">
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Not sure which plot?
            </h2>
            <p className="mt-1 text-[11.5px] leading-snug text-ink-soft">
              Send Krishna your budget and requirement — he shortlists from every venture
              he handles.
            </p>
            <ContactDialog
              label="Contact Krishna"
              context={{
                ventureSlug: venture.slug,
                ventureName: venture.name,
                message: `Hi Krishna, please help me shortlist a plot at ${venture.name} or another suitable layout.`,
              }}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-forest px-3 py-2 text-[12px] font-semibold text-paper hover:bg-forest-2"
            />
            <p className="mt-2 text-center font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-faint">
              Replies within a day · Pune
            </p>
          </div>
        </aside>
      </div>

      {layoutDetailsOpen && role === "admin" && (
        <LayoutDetailsEditor
          slug={venture.slug}
          onClose={() => setLayoutDetailsOpen(false)}
          onSaved={() => {
            window.dispatchEvent(new CustomEvent("kp-hosted-release-change", { detail: { slug: venture.slug } }));
            setLayoutDetailsOpen(false);
          }}
        />
      )}

      <PlotDrawer
        plot={selected}
        venture={venture}
        role={role}
        onClose={() => setSelectedId(null)}
        onEdit={() => { if (selected) openDetails(selected.id); }}
      />
    </div>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink-faint">{k}</div>
      <div className="mt-0.5 text-[11.5px] text-ink-soft">{v}</div>
    </div>
  );
}
