"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prepare, layout, layoutWithLines, prepareWithSegments } from "@chenglou/pretext";

// ─── Types ───────────────────────────────────────────────────────────────────

type FontFamily = "Georgia" | "Times New Roman" | "Helvetica Neue" | "Arial" | "Courier New" | "Palatino";

interface TextBlock {
  id: string;
  text: string;
  fontFamily: FontFamily;
  fontSize: number;
  lineHeight: number;
  width: number;
  x: number;
  y: number;
  color: string;
}

interface BlockMetrics {
  height: number;
  lineCount: number;
  prepareMs: number;
  layoutMs: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const FONT_OPTIONS: FontFamily[] = [
  "Georgia",
  "Times New Roman",
  "Helvetica Neue",
  "Arial",
  "Courier New",
  "Palatino",
];

const COLOR_OPTIONS = [
  "#f0ebe0",
  "#c8a84b",
  "#4a8fff",
  "#e05a4a",
  "#4ab870",
  "#b87aff",
];

const DEFAULT_TEXTS = [
  "Typography is the art and technique of arranging type to make written language legible, readable, and appealing when displayed.",
  "The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.",
  "Good typography is invisible. It does its work quietly, guiding the reader through the text without drawing attention to itself.",
];

let idCounter = 0;
function newId() {
  return `block-${++idCounter}`;
}

function makeBlock(overrides: Partial<TextBlock> = {}): TextBlock {
  return {
    id: newId(),
    text: DEFAULT_TEXTS[Math.floor(Math.random() * DEFAULT_TEXTS.length)],
    fontFamily: "Georgia",
    fontSize: 16,
    lineHeight: 1.6,
    width: 320,
    x: 60 + Math.random() * 200,
    y: 60 + Math.random() * 100,
    color: "#f0ebe0",
    ...overrides,
  };
}

// ─── Hook: compute metrics via pretext ───────────────────────────────────────

function useBlockMetrics(blocks: TextBlock[]): Map<string, BlockMetrics> {
  const [metricsMap, setMetricsMap] = useState<Map<string, BlockMetrics>>(new Map());

  useEffect(() => {
    const map = new Map<string, BlockMetrics>();

    for (const block of blocks) {
      const font = `${block.fontSize}px ${block.fontFamily}`;
      const lineHeightPx = block.fontSize * block.lineHeight;

      try {
        const t0 = performance.now();
        const prepared = prepareWithSegments(block.text, font);
        const prepareMs = performance.now() - t0;

        const t1 = performance.now();
        const result = layoutWithLines(prepared, block.width, lineHeightPx);
        const layoutMs = performance.now() - t1;

        map.set(block.id, {
          height: result.height,
          lineCount: result.lineCount,
          prepareMs,
          layoutMs,
        });
      } catch {
        map.set(block.id, { height: 0, lineCount: 0, prepareMs: 0, layoutMs: 0 });
      }
    }

    setMetricsMap(map);
  }, [blocks]);

  return metricsMap;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatBadge({ label, value, unit = "", highlight = false }: {
  label: string; value: string | number; unit?: string; highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span style={{ color: "var(--text-secondary)", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase" }}>
        {label}
      </span>
      <span style={{
        color: highlight ? "var(--accent)" : "var(--text-primary)",
        fontSize: 18,
        fontWeight: 600,
        letterSpacing: "-0.02em",
        lineHeight: 1,
      }}>
        {value}
        {unit && <span style={{ fontSize: 11, color: "var(--text-secondary)", marginLeft: 2 }}>{unit}</span>}
      </span>
    </div>
  );
}

function BlockCard({
  block,
  metrics,
  selected,
  onSelect,
  onUpdate,
  onDelete,
  onDragStart,
}: {
  block: TextBlock;
  metrics: BlockMetrics | undefined;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<TextBlock>) => void;
  onDelete: () => void;
  onDragStart: (e: React.MouseEvent) => void;
}) {
  const resizeRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    resizeRef.current = { startX: e.clientX, startWidth: block.width };

    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const delta = ev.clientX - resizeRef.current.startX;
      onUpdate({ width: Math.max(160, resizeRef.current.startWidth + delta) });
    };
    const onUp = () => {
      resizeRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const heightPx = metrics?.height ?? 0;

  return (
    <div
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onMouseDown={onDragStart}
      style={{
        position: "absolute",
        left: block.x,
        top: block.y,
        width: block.width,
        cursor: "grab",
        animation: "fadeIn 0.25s ease forwards",
      }}
    >
      {/* Header bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "4px 8px",
        background: selected ? "var(--accent-glow)" : "var(--bg-panel)",
        borderTop: `1px solid ${selected ? "var(--accent-dim)" : "var(--border)"}`,
        borderRight: `1px solid ${selected ? "var(--accent-dim)" : "var(--border)"}`,
        borderBottom: "none",
        borderLeft: `1px solid ${selected ? "var(--accent-dim)" : "var(--border)"}`,
        borderRadius: "4px 4px 0 0",
        userSelect: "none",
      }}>
        <span style={{ fontSize: 10, color: selected ? "var(--accent)" : "var(--text-secondary)", letterSpacing: "0.08em" }}>
          {block.fontFamily} · {block.fontSize}px · {metrics?.lineCount ?? "—"}L · {Math.round(heightPx)}px
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: 14, lineHeight: 1, padding: "0 2px" }}
          onMouseEnter={e => (e.currentTarget.style.color = "var(--red)")}
          onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
        >
          ×
        </button>
      </div>

      {/* Text content area */}
      <div style={{
        position: "relative",
        background: "var(--bg-card)",
        border: `1px solid ${selected ? "var(--accent-dim)" : "var(--border)"}`,
        borderRadius: "0 0 4px 4px",
        padding: "12px 14px",
        minHeight: 40,
      }}>
        {/* Measured height indicator */}
        {heightPx > 0 && (
          <div style={{
            position: "absolute",
            right: -28,
            top: 0,
            height: heightPx,
            width: 20,
            display: "flex",
            alignItems: "center",
            pointerEvents: "none",
          }}>
            <div style={{ width: 1, height: "100%", background: "var(--accent-dim)", marginRight: 4 }} />
            <span style={{
              fontSize: 9,
              color: "var(--accent-dim)",
              writingMode: "vertical-lr",
              transform: "rotate(180deg)",
              letterSpacing: "0.1em",
              whiteSpace: "nowrap",
            }}>
              {Math.round(heightPx)}px
            </span>
          </div>
        )}

        <div
          style={{
            fontFamily: block.fontFamily,
            fontSize: block.fontSize,
            lineHeight: block.lineHeight,
            color: block.color,
            wordBreak: "break-word",
            whiteSpace: "pre-wrap",
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          {block.text}
        </div>

        {/* Resize handle */}
        <div
          onMouseDown={handleResizeStart}
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            width: 16,
            height: 16,
            cursor: "ew-resize",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
            padding: 3,
          }}
          onClick={e => e.stopPropagation()}
        >
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M7 1L1 7M7 4L4 7" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}

function Sidebar({
  block,
  metrics,
  onUpdate,
}: {
  block: TextBlock | null;
  metrics: BlockMetrics | undefined;
  onUpdate: (patch: Partial<TextBlock>) => void;
}) {
  if (!block) {
    return (
      <div style={{
        width: 224,
        borderLeft: "1px solid var(--border)",
        background: "var(--bg-panel)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        color: "var(--text-muted)",
        fontSize: 12,
        letterSpacing: "0.05em",
        flexShrink: 0,
      }}>
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <rect x="6" y="8" width="20" height="2" rx="1" fill="currentColor" opacity="0.4" />
          <rect x="6" y="13" width="14" height="2" rx="1" fill="currentColor" opacity="0.3" />
          <rect x="6" y="18" width="18" height="2" rx="1" fill="currentColor" opacity="0.4" />
          <rect x="6" y="23" width="10" height="2" rx="1" fill="currentColor" opacity="0.2" />
        </svg>
        <span>click a block</span>
      </div>
    );
  }

  return (
    <div style={{
      width: 224,
      borderLeft: "1px solid var(--border)",
      background: "var(--bg-panel)",
      display: "flex",
      flexDirection: "column",
      flexShrink: 0,
      overflowY: "auto",
    }}>
      {/* Metrics */}
      <div style={{ padding: "16px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ fontSize: 10, color: "var(--text-secondary)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>
          Pretext Metrics
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <StatBadge label="Height" value={Math.round(metrics?.height ?? 0)} unit="px" highlight />
          <StatBadge label="Lines" value={metrics?.lineCount ?? "—"} />
          <StatBadge label="Prepare" value={(metrics?.prepareMs ?? 0).toFixed(2)} unit="ms" />
          <StatBadge label="Layout" value={(metrics?.layoutMs ?? 0).toFixed(3)} unit="ms" />
        </div>
        <div style={{
          marginTop: 12,
          padding: "6px 10px",
          background: "rgba(74, 184, 112, 0.08)",
          border: "1px solid rgba(74, 184, 112, 0.2)",
          borderRadius: 4,
          fontSize: 10,
          color: "var(--green)",
          letterSpacing: "0.06em",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}>
          <span style={{ fontSize: 14 }}>●</span>
          0 DOM REFLOWS
        </div>
      </div>

      {/* Controls */}
      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Text */}
        <label style={labelStyle}>
          <span style={labelTextStyle}>Text Content</span>
          <textarea
            value={block.text}
            onChange={e => onUpdate({ text: e.target.value })}
            rows={4}
            style={inputStyle as React.CSSProperties}
          />
        </label>

        {/* Font Family */}
        <label style={labelStyle}>
          <span style={labelTextStyle}>Font Family</span>
          <select
            value={block.fontFamily}
            onChange={e => onUpdate({ fontFamily: e.target.value as FontFamily })}
            style={inputStyle as React.CSSProperties}
          >
            {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>

        {/* Font Size */}
        <label style={labelStyle}>
          <span style={labelTextStyle}>Font Size — {block.fontSize}px</span>
          <input
            type="range" min={10} max={48} step={1}
            value={block.fontSize}
            onChange={e => onUpdate({ fontSize: Number(e.target.value) })}
            style={{ width: "100%", accentColor: "var(--accent)" }}
          />
        </label>

        {/* Line Height */}
        <label style={labelStyle}>
          <span style={labelTextStyle}>Line Height — {block.lineHeight.toFixed(1)}</span>
          <input
            type="range" min={1} max={3} step={0.1}
            value={block.lineHeight}
            onChange={e => onUpdate({ lineHeight: Number(e.target.value) })}
            style={{ width: "100%", accentColor: "var(--accent)" }}
          />
        </label>

        {/* Width */}
        <label style={labelStyle}>
          <span style={labelTextStyle}>Container Width — {Math.round(block.width)}px</span>
          <input
            type="range" min={120} max={600} step={4}
            value={block.width}
            onChange={e => onUpdate({ width: Number(e.target.value) })}
            style={{ width: "100%", accentColor: "var(--accent)" }}
          />
        </label>

        {/* Color */}
        <div style={labelStyle}>
          <span style={labelTextStyle}>Text Color</span>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {COLOR_OPTIONS.map(c => (
              <button
                key={c}
                onClick={() => onUpdate({ color: c })}
                style={{
                  width: 22, height: 22,
                  borderRadius: "50%",
                  background: c,
                  border: block.color === c ? "2px solid var(--text-primary)" : "2px solid transparent",
                  cursor: "pointer",
                  outline: block.color === c ? "1px solid var(--border-light)" : "none",
                  outlineOffset: 2,
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
};
const labelTextStyle: React.CSSProperties = {
  fontSize: 10,
  color: "var(--text-secondary)",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
};
const inputStyle = {
  background: "var(--bg-card)",
  border: "1px solid var(--border-light)",
  borderRadius: 4,
  color: "var(--text-primary)",
  fontSize: 12,
  fontFamily: "inherit",
  padding: "6px 8px",
  resize: "vertical" as const,
  outline: "none",
  width: "100%",
} as const;

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TypesetCanvas() {
  const [blocks, setBlocks] = useState<TextBlock[]>(() => [
    makeBlock({ x: 60, y: 80, fontFamily: "Georgia", fontSize: 18, lineHeight: 1.7, width: 340, text: "Typography is the art and technique of arranging type to make written language legible, readable, and appealing when displayed." }),
    makeBlock({ x: 460, y: 140, fontFamily: "Helvetica Neue", fontSize: 13, lineHeight: 1.5, width: 260, text: "Good typography is invisible. It does its work quietly, guiding the reader through the text without drawing attention to itself." }),
  ]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ blockId: string; startX: number; startY: number; blockX: number; blockY: number } | null>(null);

  const metrics = useBlockMetrics(blocks);

  const selectedBlock = blocks.find(b => b.id === selectedId) ?? null;
  const selectedMetrics = selectedId ? metrics.get(selectedId) : undefined;

  const updateBlock = useCallback((id: string, patch: Partial<TextBlock>) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, ...patch } : b));
  }, []);

  const deleteBlock = useCallback((id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
    setSelectedId(prev => prev === id ? null : prev);
  }, []);

  const addBlock = () => {
    const b = makeBlock({ x: 80 + Math.random() * 300, y: 80 + Math.random() * 200 });
    setBlocks(prev => [...prev, b]);
    setSelectedId(b.id);
  };

  const handleDragStart = (blockId: string) => (e: React.MouseEvent) => {
    const block = blocks.find(b => b.id === blockId);
    if (!block) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const blockX = block.x;
    const blockY = block.y;
    let dragging = false;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      // Only start drag after moving 5px (threshold prevents blocking clicks)
      if (!dragging && Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      dragging = true;
      setBlocks(prev => prev.map(b =>
        b.id === blockId
          ? { ...b, x: Math.max(0, blockX + dx), y: Math.max(0, blockY + dy) }
          : b
      ));
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Totals for header stats
  const totalLines = Array.from(metrics.values()).reduce((s, m) => s + m.lineCount, 0);
  const totalPrepareMs = Array.from(metrics.values()).reduce((s, m) => s + m.prepareMs, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "var(--bg)" }}>
      {/* Top bar */}
      <header style={{
        height: 48,
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-panel)",
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        gap: 24,
        flexShrink: 0,
        zIndex: 10,
      }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{
            fontFamily: "var(--font-display), Georgia, serif",
            fontSize: 20,
            fontWeight: 700,
            color: "var(--text-primary)",
            letterSpacing: "-0.03em",
          }}>
            Typeset
          </span>
          <span style={{ fontSize: 10, color: "var(--accent)", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 500 }}>
            beta
          </span>
        </div>

        <div style={{ width: 1, height: 20, background: "var(--border)" }} />

        {/* Global stats */}
        <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{blocks.length}</span> blocks
          </span>
          <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{totalLines}</span> lines
          </span>
          <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            prepare <span style={{ color: "var(--accent)", fontWeight: 500 }}>{totalPrepareMs.toFixed(1)}ms</span>
          </span>
          <div style={{
            padding: "2px 8px",
            background: "rgba(74, 184, 112, 0.1)",
            border: "1px solid rgba(74, 184, 112, 0.25)",
            borderRadius: 100,
            fontSize: 10,
            color: "var(--green)",
            letterSpacing: "0.06em",
          }}>
            0 DOM REFLOWS
          </div>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button
            onClick={addBlock}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "var(--accent)",
              color: "#0a0a0a",
              border: "none",
              borderRadius: 4,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: "inherit",
              cursor: "pointer",
              letterSpacing: "0.04em",
              transition: "opacity 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
            onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
            Add Block
          </button>
        </div>
      </header>

      {/* Body */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Canvas */}
        <div
          ref={canvasRef}
          className="dot-grid"
          style={{
            flex: 1,
            position: "relative",
            overflow: "auto",
            minWidth: 0,
          }}
          onClick={() => setSelectedId(null)}
        >
          {/* Canvas label */}
          <div style={{
            position: "absolute",
            top: 16,
            left: 20,
            fontSize: 10,
            color: "var(--text-muted)",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            pointerEvents: "none",
            userSelect: "none",
          }}>
            Canvas — drag blocks to rearrange · resize via corner handle
          </div>

          {blocks.map(block => (
            <BlockCard
              key={block.id}
              block={block}
              metrics={metrics.get(block.id)}
              selected={selectedId === block.id}
              onSelect={() => setSelectedId(block.id)}
              onUpdate={patch => updateBlock(block.id, patch)}
              onDelete={() => deleteBlock(block.id)}
              onDragStart={handleDragStart(block.id)}
            />
          ))}

          {blocks.length === 0 && (
            <div style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              color: "var(--text-muted)",
              pointerEvents: "none",
            }}>
              <span style={{ fontSize: 48 }}>Aa</span>
              <span style={{ fontSize: 12, letterSpacing: "0.08em" }}>click "Add Block" to start</span>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <Sidebar
          block={selectedBlock}
          metrics={selectedMetrics}
          onUpdate={patch => selectedId && updateBlock(selectedId, patch)}
        />
      </div>
    </div>
  );
}
