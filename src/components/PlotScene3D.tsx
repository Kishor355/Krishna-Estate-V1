"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STATUS_META } from "@/lib/status";
import { hasPlotOutline } from "@/lib/geometryPolicy";
import type { ProjectedPlot } from "@/lib/disclosure";
import type { PlotStatus, Venture } from "@/lib/types";

/**
 * ============================================================================
 *  3D SITE VIEW
 * ============================================================================
 *
 *  A real orbit-able 3D model of the layout, built entirely from the polygons
 *  we already traced. No extra data entry per venture — that is the whole
 *  point of storing layouts as geometry rather than pictures.
 *
 *  What gets built:
 *    · the layout sheet as a ground texture, so roads, road widths and the
 *      surveyor's printed dimensions stay readable between the plots
 *    · every plot as a raised parcel of land with a kerbed edge
 *    · status colour on the parcel surface, matching the flat plan exactly
 *    · trees scattered only in the gaps between plots (never on a plot)
 *    · a low compound wall framing the site
 *
 *  Deliberately NOT built: houses on sold plots. That needs per-layout 3D
 *  modelling and does not scale past venture #3. Tracked in the BRD as a
 *  Phase 4 option.
 *
 *  This module is dynamically imported (see VentureView) so the ~600 kB
 *  three.js bundle only downloads when someone actually taps 3D.
 * ============================================================================
 */

const SCALE = 0.1; // sheet pixels -> world units
const SLAB = 1.6; // parcel height
const WALL_H = 0.9;

type Props = {
  venture: Venture;
  plots: ProjectedPlot[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /**
   * Card-sized variant for the ventures grid. Matches the plan's aspect ratio
   * so the card does not jump when the viewer switches, and drops the trees
   * and half the shadow resolution — several of these can be on screen at once.
   */
  compact?: boolean;
  /** Visible provenance/progress label for Admin-only geometry. */
  overlayLabel?: string;
};

/* ---------------------------------------------------------------- helpers */

/** Deterministic PRNG so trees land in the same place on every render. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPoly(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Sheet-normalised coords (0..1) -> centred world coords.
 * Z is negated because the extruded shape is built in XY then rotated flat.
 */
function toWorld(nx: number, ny: number, W: number, H: number) {
  return { x: nx * W - W / 2, z: ny * H - H / 2 };
}

function shapeFromPoly(poly: [number, number][], W: number, H: number) {
  const shape = new THREE.Shape();
  poly.forEach(([nx, ny], i) => {
    const { x, z } = toWorld(nx, ny, W, H);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function labelTexture(text: string, ring: string) {
  const label = text.trim() || "?";
  // Numeric plot numbers keep the familiar circular badge. Longer Admin
  // display names get a fitted rounded label instead of being clipped by the
  // fixed-size canvas. This is presentation only; the plot record is unchanged.
  const wide = label.length > 4;
  const W = wide ? 512 : 160;
  const H = 160;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,0.94)";
  g.strokeStyle = ring;
  g.lineWidth = wide ? 8 : 10;
  g.beginPath();
  if (wide) {
    const x = 6, y = 22, w = W - 12, h = H - 44, r = 28;
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
  } else {
    g.arc(W / 2, H / 2, 54, 0, Math.PI * 2);
  }
  g.closePath();
  g.fill();
  g.stroke();
  const maxWidth = wide ? W - 42 : 116;
  let fontSize = wide ? 58 : 76;
  g.font = `bold ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (g.measureText(label).width > maxWidth && fontSize > 18) {
    fontSize -= 2;
    g.font = `bold ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  g.fillStyle = "#16201b";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label, W / 2, H / 2 + 4, maxWidth);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { texture: tex, aspect: W / H };
}

function darker(hex: string, f: number) {
  return new THREE.Color(hex).multiplyScalar(f);
}

/* ---------------------------------------------------------------- scene */

export default function PlotScene3D({
  venture,
  plots,
  selectedId,
  onSelect,
  compact = false,
  overlayLabel,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const drawablePlots = useMemo(() => plots.filter(hasPlotOutline), [plots]);

  // Keep the latest callback without tearing down the scene on every render.
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || drawablePlots.length === 0) {
      setReady(true);
      setFailed(false);
      return;
    }

    setReady(false);
    setFailed(false);
    let disposed = false;
    const W = venture.planW * SCALE;
    const H = venture.planH * SCALE;
    const cx = W / 2;
    const cz = H / 2;

    /* ---- renderer ---- */
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e9e3d4");
    scene.fog = new THREE.Fog("#e9e3d4", 420, 720);

    const camera = new THREE.PerspectiveCamera(
      42,
      mount.clientWidth / mount.clientHeight,
      0.5,
      2000,
    );
    // The card is a tall, narrow viewport, so it needs a longer lens-to-subject
    // distance than the wide page version or the corner plots fall outside.
    camera.position.set(compact ? 132 : 96, compact ? 186 : 132, compact ? 228 : 168);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 70;
    controls.maxDistance = 460;
    controls.maxPolarAngle = Math.PI * 0.47; // never go below ground
    controls.target.set(0, 0, 0);

    /* ---- lights ---- */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb6ae9a, 1.15));

    const sun = new THREE.DirectionalLight(0xfff6e4, 2.1);
    sun.position.set(-130, 210, 130);
    sun.castShadow = true;
    sun.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
    const sc = sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -170;
    sc.right = 170;
    sc.top = 170;
    sc.bottom = -170;
    sc.near = 1;
    sc.far = 520;
    sun.shadow.bias = -0.0009;
    sun.shadow.normalBias = 0.5;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdfe9ff, 0.35);
    fill.position.set(120, 60, -80);
    scene.add(fill);

    /* ---- surrounding terrain ---- */
    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({ color: 0xc9d2b4, roughness: 1 }),
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.35;
    terrain.receiveShadow = true;
    scene.add(terrain);

    /* ---- the layout sheet as ground ---- */
    const sheetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(W, H), sheetMat);
    sheet.rotation.x = -Math.PI / 2;
    sheet.receiveShadow = true;
    scene.add(sheet);

    if (venture.sheetImage) {
      new THREE.TextureLoader().load(venture.sheetImage, (tex) => {
        if (disposed) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        sheetMat.map = tex;
        sheetMat.color.set(0xffffff);
        sheetMat.needsUpdate = true;
      });
    } else {
      sheetMat.color.set(0xf3ecdd);
    }

    /* ---- compound wall framing the site ---- */
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x8d8270,
      roughness: 0.9,
    });
    const t = 0.8;
    const walls: [number, number, number, number][] = [
      [0, -cz, W + t * 2, t],
      [0, cz, W + t * 2, t],
      [-cx, 0, t, H + t * 2],
      [cx, 0, t, H + t * 2],
    ];
    for (const [x, z, sx, sz] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, WALL_H, sz), wallMat);
      m.position.set(x, WALL_H / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    }

    /* ---- plots ---- */
    const pickables: THREE.Mesh[] = [];
    const slabRefs = new Map<string, THREE.Mesh>();

    for (const p of drawablePlots) {
      const poly = p.poly as [number, number][];
      const meta = STATUS_META[p.status];

      const shape = shapeFromPoly(poly, W, H);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: SLAB,
        bevelEnabled: false,
      });
      geo.rotateX(-Math.PI / 2);

      const top = new THREE.MeshStandardMaterial({
        color: new THREE.Color(meta.color),
        roughness: 0.72,
        metalness: 0.02,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(meta.color),
        emissiveIntensity: 0.06,
      });
      const side = new THREE.MeshStandardMaterial({
        color: darker(meta.color, 0.62),
        roughness: 0.9,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geo, [top, side]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.plotId = p.id;
      mesh.userData.status = p.status;
      scene.add(mesh);
      pickables.push(mesh);
      slabRefs.set(p.id, mesh);

      // kerb: a crisp line around the parcel so plots read as surveyed land
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 25),
        new THREE.LineBasicMaterial({
          color: new THREE.Color(meta.color).multiplyScalar(0.55),
          transparent: true,
          opacity: 0.9,
        }),
      );
      edges.renderOrder = 2;
      scene.add(edges);

      // floating number badge, sized to the plot so a dense layout does not
      // turn into a wall of overlapping circles
      const xs = poly.map((v) => v[0] * W);
      const zs = poly.map((v) => v[1] * H);
      const span = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      if (span >= 7) {
        const label = labelTexture(p.label, meta.color);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: label.texture,
            depthTest: false,
            transparent: true,
          }),
        );
        let labelHeight = Math.min(11, Math.max(3.4, span * 0.5));
        let labelWidth = labelHeight * label.aspect;
        if (labelWidth > 30) {
          labelWidth = 30;
          labelHeight = labelWidth / label.aspect;
        }
        sprite.scale.set(labelWidth, labelHeight, 1);
        const cxNorm = poly.reduce((sum, v) => sum + v[0], 0) / poly.length;
        const cyNorm = poly.reduce((sum, v) => sum + v[1], 0) / poly.length;
        const centre = toWorld(cxNorm, cyNorm, W, H);
        sprite.position.set(centre.x, SLAB + 5, centre.z);
        sprite.renderOrder = 10;
        scene.add(sprite);
      }
    }

    /* ---- trees, only in the gaps ---- */
    const rand = mulberry32(venture.slug.length * 7919 + drawablePlots.length);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 1 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f7f43, roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x5e8f4d, roughness: 1 }),
      new THREE.MeshStandardMaterial({ color: 0x436f3a, roughness: 1 }),
    ];
    let placed = 0;
    let guard = 0;
    const treeBudget = compact ? 0 : 26;
    while (placed < treeBudget && guard < 900) {
      guard++;
      const nx = rand();
      const ny = rand();
      if (drawablePlots.some((p) => pointInPoly(nx, ny, p.poly as [number, number][]))) {
        continue;
      }
      // keep off the very edge so trees do not sit inside the wall
      if (nx < 0.04 || nx > 0.96 || ny < 0.03 || ny > 0.97) continue;

      const { x: wx, z: wz } = toWorld(nx, ny, W, H);
      const s = 0.75 + rand() * 0.6;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 2.1 * s, 6),
        trunkMat,
      );
      trunk.position.set(wx, 1.05 * s, wz);
      trunk.castShadow = true;
      scene.add(trunk);

      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.55 * s, 0),
        leafMats[Math.floor(rand() * leafMats.length)],
      );
      leaf.position.set(wx, 3.0 * s, wz);
      leaf.scale.y = 0.85;
      leaf.castShadow = true;
      scene.add(leaf);
      placed++;
    }

    /* ---- interaction ---- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let hovered: THREE.Mesh | null = null;
    let downAt = { x: 0, y: 0, t: 0 };

    const setNdc = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const pick = (e: PointerEvent) => {
      setNdc(e);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(pickables, false);
      return hits.length ? (hits[0].object as THREE.Mesh) : null;
    };

    const onDown = (e: PointerEvent) => {
      downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    };

    const onUp = (e: PointerEvent) => {
      // ignore the release at the end of an orbit drag
      const moved =
        Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) > 6;
      const slow = performance.now() - downAt.t > 600;
      if (moved || slow) return;
      const hit = pick(e);
      selectRef.current(hit ? (hit.userData.plotId as string) : null);
    };

    const onMove = (e: PointerEvent) => {
      const hit = pick(e);
      if (hit === hovered) return;
      if (hovered) {
        const m = hovered.material as THREE.MeshStandardMaterial[];
        m[0].emissiveIntensity = 0.06;
      }
      hovered = hit;
      if (hovered) {
        const m = hovered.material as THREE.MeshStandardMaterial[];
        m[0].emissiveIntensity = 0.42;
        renderer.domElement.style.cursor = "pointer";
      } else {
        renderer.domElement.style.cursor = "grab";
      }
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);

    /* ---- resize ---- */
    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    /* ---- loop ---- */
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();
    setReady(true);

    /* ---- teardown ---- */
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) (mat as THREE.Material).dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // Rebuild when the geometry changes (including an Admin overlay save),
    // but not when the selected plot or hover state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venture.slug, drawablePlots, compact]);

  /* emphasise the selected plot by lifting it slightly */
  useEffect(() => {
    // no-op placeholder: selection is reflected in the drawer, not the scene,
    // to avoid rebuilding geometry on click.
  }, [selectedId]);

  if (drawablePlots.length === 0) {
    return (
      <div
        data-testid="3d-empty-state"
        className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-line bg-paper-2/50 px-6 py-10 text-center"
        style={compact ? { aspectRatio: `${venture.planW} / ${venture.planH}` } : { minHeight: 460 }}
      >
        <p className="font-display text-[18px] font-semibold text-ink">3D is waiting for interactive plots</p>
        <p className="mt-2 max-w-[42ch] text-[12px] leading-relaxed text-ink-soft">
          No valid plot boundaries are available for this view yet. Explore the Plan or check the original source while the 3D experience is being prepared.
        </p>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-line bg-paper-2/60 px-6 text-center">
        <p className="text-[13px] leading-relaxed text-ink-soft">
          This device or browser can&apos;t render 3D. The flat plan has exactly
          the same information — switch back to Plan view.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={mountRef}
        className="w-full overflow-hidden rounded-lg border border-line bg-[#e9e3d4]"
        style={
          compact
            ? { aspectRatio: `${venture.planW} / ${venture.planH}` }
            : { aspectRatio: "4 / 3", minHeight: 460 }
        }
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-paper/80">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-faint">
            building site…
          </span>
        </div>
      )}
      {overlayLabel && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 rounded border border-line/70 bg-paper/90 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-soft">
          {overlayLabel}
        </div>
      )}
      {!compact && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded border border-line/70 bg-paper/85 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-faint">
          drag to orbit · scroll to zoom · click a plot
        </div>
      )}
    </div>
  );
}
