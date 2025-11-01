"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { AnimationType, DetectionPayload } from "@/lib/types";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
 
type InspectorTab = "log" | "tech";

type HistoryEntry = {
  id: string;
  text: string;
  timestamp: number;
  payload: DetectionPayload;
};

const MAX_HISTORY = 6;

const detectionProfiles: Record<AnimationType, {
  label: string;
  accent: string;
  description: string;
  amplitude: number;
  frequency: number;
  noise: number;
  baseline: number;
}> = {
  idle: {
    label: "Idle",
    accent: "from-slate-600 to-slate-800",
    description: "Awaiting signal sample",
    amplitude: 2,
    frequency: 0.6,
    noise: 0.4,
    baseline: 42,
  },
  logical: {
    label: "Logical",
    accent: "from-violet-500 to-indigo-600",
    description: "Structural reasoning signature detected",
    amplitude: 12,
    frequency: 2.2,
    noise: 1.2,
    baseline: 64,
  },
  factual: {
    label: "Factual",
    accent: "from-sky-500 to-cyan-400",
    description: "Evidence-backed pulse",
    amplitude: 8,
    frequency: 3.2,
    noise: 0.6,
    baseline: 58,
  },
  semantic: {
    label: "Semantic",
    accent: "from-emerald-500 to-lime-400",
    description: "Contextual resonance",
    amplitude: 10,
    frequency: 1.6,
    noise: 0.8,
    baseline: 67,
  },
  substitution: {
    label: "Substitution",
    accent: "from-amber-500 to-rose-500",
    description: "Entity replacement perturbation",
    amplitude: 11,
    frequency: 2.8,
    noise: 1.0,
    baseline: 60,
  },
};

type SignatureKey = Exclude<AnimationType, "idle">;

type KnowledgeCard = {
  key: SignatureKey;
  title: string;
  subtitle: string;
  gradient: string;
  highlights: string[];
  prompt: string;
};

const knowledgeCards: KnowledgeCard[] = [
  {
    key: "logical",
    title: "Logical Signature",
    subtitle: "Tracks chained deductions and crisp causal flow.",
    gradient: "from-violet-600/70 via-indigo-500/60 to-slate-900/80",
    highlights: [
      "High structural cohesion across consecutive sentences",
      "Explicit connectives (therefore, because) dominate transitions",
      "Minimal contradictory assertions within the same segment",
    ],
    prompt: "Audit whether each claim traces back to an earlier premise.",
  },
  {
    key: "factual",
    title: "Factual Signature",
    subtitle: "Measures evidence density and citation fidelity.",
    gradient: "from-sky-500/70 via-cyan-400/60 to-slate-900/80",
    highlights: [
      "Fact-bearing nouns cluster with verifiable entities",
      "Citation-like tokens appear alongside statistics",
      "Low hallucination risk when named sources align",
    ],
    prompt: "Cross-check cited data against the original reference list.",
  },
  {
    key: "semantic",
    title: "Semantic Signature",
    subtitle: "Evaluates context stitching and topical resonance.",
    gradient: "from-emerald-500/70 via-lime-400/60 to-slate-900/80",
    highlights: [
      "Topic vocabulary mirrors the source collection",
      "Metaphoric drift stays within expected domain",
      "Pronoun coreference resolves with minimal ambiguity",
    ],
    prompt: "Scan for sudden topic shifts that could mask retrieval errors.",
  },
  {
    key: "substitution",
    title: "Substitution Signature",
    subtitle: "Flags entity swaps or inconsistent naming schemes.",
    gradient: "from-amber-500/70 via-rose-500/60 to-slate-900/80",
    highlights: [
      "Entity synonyms repeat without supporting context",
      "Terminology toggles between incompatible taxonomies",
      "Temporal markers misalign with surrounding facts",
    ],
    prompt: "Validate renamed entities against prior mentions and metadata.",
  },
];

const inspectorTabs: { key: InspectorTab; label: string }[] = [
  { key: "log", label: "Signal Log" },
  { key: "tech", label: "Technology" },
];

type ChartDatum = {
  frame: number;
  value: number;
};

function createSeries(type: AnimationType): ChartDatum[] {
  const profile = detectionProfiles[type];
  const frames = 36;
  const series: ChartDatum[] = [];

  for (let frame = 0; frame < frames; frame += 1) {
    const phase = (frame / frames) * Math.PI * profile.frequency;
    const waveform = Math.sin(phase) * profile.amplitude;
    const jitter = (Math.random() - 0.5) * profile.noise;
    series.push({
      frame,
      value: Math.round(profile.baseline + waveform + jitter),
    });
  }

  return series;
}

function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

type MonitorFrameProps = {
  title: string;
  accent: string;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
};

function MonitorFrame({ title, accent, badge, footer, children }: MonitorFrameProps) {
  return (
    <motion.section
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 shadow-[0_0_0_1px_rgba(148,163,184,0.1)] backdrop-blur"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 140, damping: 20 }}
    >
      <div className={`relative flex items-center justify-between border-b border-white/10 bg-gradient-to-r px-6 py-4 ${accent}`}>
        <div>
          <p className="font-semibold tracking-wide text-white">{title}</p>
          <p className="text-xs uppercase tracking-[0.3em] text-white/70">Monitor</p>
        </div>
        {badge}
        <motion.span
          className="absolute inset-0 opacity-0 group-hover:opacity-20"
          initial={false}
          animate={{ opacity: 0.2 }}
          transition={{ duration: 0.6 }}
        />
      </div>
      <div className="flex flex-1 flex-col gap-6 px-6 py-6 text-slate-100">
        {children}
      </div>
      {footer ? (
        <div className="border-t border-white/10 bg-slate-900/80 px-6 py-4 text-xs text-slate-400">
          {footer}
        </div>
      ) : null}
    </motion.section>
  );
}

type AnimatedLineProps = {
  points?: { x: number; y: number }[];
  stroke?: string;
  strokeWidth?: number;
};

function AnimatedLine({ points, stroke = "#a855f7", strokeWidth = 3 }: AnimatedLineProps) {
  const path = useMemo(() => {
    if (!points || points.length === 0) return "";
    return points
      .map((point: { x: number; y: number }, index: number) =>
        `${index === 0 ? "M" : "L"}${point.x},${point.y}`
      )
      .join(" ");
  }, [points]);

  return (
    <motion.path
      d={path}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      initial={{ pathLength: 0, opacity: 0.4 }}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{ duration: 1.4, ease: "easeInOut" }}
    />
  );
}

const renderAnimatedLine = (props: AnimatedLineProps) => (
  <AnimatedLine {...props} stroke="#c4b5fd" strokeWidth={3} />
);

export default function Home() {
  const [inputText, setInputText] = useState("");
  const [animationType, setAnimationType] = useState<AnimationType>("idle");
  const [pending, setPending] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [systemMessage, setSystemMessage] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("log");
  const [cardIndex, setCardIndex] = useState(0);

  const profile = detectionProfiles[animationType];
  const deckSize = knowledgeCards.length;
  const safeIndex = deckSize > 0 ? ((cardIndex % deckSize) + deckSize) % deckSize : 0;
  const activeCard = deckSize > 0 ? knowledgeCards[safeIndex] : null;
  const series = useMemo(() => createSeries(animationType), [animationType]);

  const showNextCard = () => {
    if (deckSize > 0) {
      setCardIndex((previous) => (previous + 1) % deckSize);
    }
  };

  const showPreviousCard = () => {
    if (deckSize > 0) {
      setCardIndex((previous) => (previous - 1 + deckSize) % deckSize);
    }
  };

  const jumpToCard = (index: number) => {
    if (deckSize > 0) {
      setCardIndex(((index % deckSize) + deckSize) % deckSize);
    }
  };

  async function runDetection() {
    const normalized = inputText.trim();
    if (!normalized) {
      setSystemMessage("Enter a sample signal before running detection.");
      return;
    }

    setPending(true);
    setSystemMessage(null);

    try {
      const response = await fetch("/api/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: normalized }),
      });

      const payload = (await response.json()) as DetectionPayload & {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(payload.message ?? "Detection failed");
      }

      setAnimationType(payload.type);
      const entry: HistoryEntry = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        text: normalized,
        timestamp: Date.now(),
        payload,
      };

      setHistory((previous) => [entry, ...previous].slice(0, MAX_HISTORY));
    } catch (error) {
      console.error(error);
      setSystemMessage(
        error instanceof Error ? error.message : "Unexpected detection error."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 lg:py-16">
        <header className="flex flex-col gap-2 border-b border-white/10 pb-6">
          <p className="text-xs font-mono uppercase tracking-[0.45em] text-emerald-300">
            Product of chandan_ai_labs
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Integrity Navigator for AI Authorship Detection
          </h1>
          <p className="max-w-2xl text-sm text-slate-400 md:text-base">
            Stream sample passages through the simulator, watch spectral waveforms pulse in real time, and rotate through high-level flashcards to brief teammates fast.
          </p>
        </header>

        {systemMessage ? (
          <motion.div
            className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {systemMessage}
          </motion.div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <MonitorFrame
              title="Signal Simulator"
              accent="from-emerald-500/40 to-cyan-500/40"
              badge={
                <span className="rounded-full border border-white/30 bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-200">
                  {profile.label}
                </span>
              }
              footer="Run live signal checks and sync findings with the knowledge deck."
            >
              <div className="flex flex-col gap-4">
                <label className="text-xs uppercase tracking-[0.3em] text-slate-400">
                  Input sample
                </label>
                <textarea
                  className="h-32 w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  value={inputText}
                  onChange={(event) => setInputText(event.target.value)}
                  placeholder="Drop a text fragment to classify its reasoning signature..."
                />
                <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono">
                    Score: {history[0]?.payload.score ?? "--"}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono">
                    Keywords: {history[0]?.payload.keywords.join(", ") || "n/a"}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono">
                    Mode: {profile.label}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono">
                    Log depth: {history.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={runDetection}
                  disabled={pending}
                  className="flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-700/60"
                >
                  {pending ? "Analyzing..." : "Run detection"}
                </button>
              </div>
              <div className="mt-2 space-y-2 text-sm text-slate-300">
                <p className="font-semibold text-slate-100">{profile.description}</p>
                <p className="text-slate-400">
                  {history[0]?.payload.reason ?? "Feed the detector with a signal sample to retrieve live telemetry."}
                </p>
              </div>
            </MonitorFrame>
          </div>

          <div className="lg:col-span-6">
            <MonitorFrame
              title="Spectral Visualization"
              accent="from-cyan-500/40 to-violet-500/40"
              badge={
                <span className="rounded-full border border-white/30 bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-cyan-200">
                  Waveform
                </span>
              }
              footer={`Rendering ${series.length} frames with ${profile.label} dynamics.`}
            >
              <div className="flex flex-1 flex-col">
                <div className="aspect-[5/3] w-full min-h-[220px] min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      key={animationType}
                      data={series}
                      margin={{ top: 16, right: 24, left: 16, bottom: 12 }}
                    >
                      <defs>
                        <linearGradient id="waveGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#c4b5fd" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 8" stroke="rgba(148, 163, 184, 0.2)" />
                      <XAxis dataKey="frame" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip
                        cursor={{ stroke: "rgba(148, 163, 184, 0.4)", strokeWidth: 1 }}
                        contentStyle={{
                          backgroundColor: "rgba(15, 23, 42, 0.9)",
                          borderRadius: 16,
                          border: "1px solid rgba(148, 163, 184, 0.2)",
                          color: "#e2e8f0",
                        }}
                        labelFormatter={(frame: number) => `Frame ${frame}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#c4b5fd"
                        strokeWidth={3}
                        dot={false}
                        isAnimationActive={false}
                        // @ts-expect-error Recharts' type definition omits the runtime-supported shape prop.
                        shape={renderAnimatedLine}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-slate-400">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="font-semibold text-slate-100">Amplitude</p>
                    <p className="mt-1 font-mono text-lg">{profile.amplitude.toFixed(1)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="font-semibold text-slate-100">Frequency</p>
                    <p className="mt-1 font-mono text-lg">{profile.frequency.toFixed(1)}π</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="font-semibold text-slate-100">Baseline</p>
                    <p className="mt-1 font-mono text-lg">{profile.baseline}</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                    <p className="font-semibold text-slate-100">Noise</p>
                    <p className="mt-1 font-mono text-lg">±{profile.noise.toFixed(1)}</p>
                  </div>
                </div>
              </div>
            </MonitorFrame>
          </div>

          <div className="lg:col-span-12">
            <MonitorFrame
              title="Intelligence Console"
              accent="from-amber-500/40 to-rose-500/40"
              badge={
                <span className="rounded-full border border-white/30 bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-200">
                  Analyst
                </span>
              }
            >
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1 text-xs text-slate-300">
                {inspectorTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setInspectorTab(tab.key)}
                    className={`flex-1 rounded-full px-3 py-1 font-semibold transition ${
                      inspectorTab === tab.key
                        ? "bg-amber-400 text-amber-950"
                        : "text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {inspectorTab === "log" ? (
                <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="text-sm text-slate-400">
                      No captured signals yet. Run the simulator to populate the log.
                    </p>
                  ) : (
                    history.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm"
                      >
                        <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                          <span className="font-mono text-emerald-200">
                            {entry.payload.type.toUpperCase()}
                          </span>
                          <span>{formatTimestamp(entry.timestamp)}</span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-slate-100">{entry.text}</p>
                        <p className="mt-2 text-xs text-slate-400">{entry.payload.reason}</p>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-4 overflow-y-auto pr-1 text-sm text-slate-300">
                  <p className="text-slate-200">
                    Integrity Navigator now spotlights two streamlined surfaces:
                  </p>
                  <ul className="list-decimal space-y-3 pl-5">
                    <li>
                      <span className="font-semibold text-slate-100">Signal simulation</span> maps text inputs to logical, factual, semantic, and substitution signatures using rule-driven feature extraction inspired by graph signal processing.
                    </li>
                    <li>
                      <span className="font-semibold text-slate-100">Knowledge flashcards</span> translate telemetry into briefing-ready visuals so reviewers can align on heuristics before diving into raw text.
                    </li>
                    <li>
                      <span className="font-semibold text-slate-100">Telemetry logging</span> captures each probe in a rotating ledger for trend analysis without external dependencies.
                    </li>
                  </ul>
                  <p className="text-xs text-slate-400">
                    The result is a compact analyst cockpit designed for quick signal verification and shared situational awareness.
                  </p>
                </div>
              )}
            </MonitorFrame>
          </div>

          <div className="lg:col-span-12">
            <MonitorFrame
              title="Knowledge Deck"
              accent="from-violet-500/40 to-indigo-500/40"
              badge={
                <span className="rounded-full border border-white/30 bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-violet-200">
                  Flashcards
                </span>
              }
              footer="Traverse signature cards to align reviewers on the evidence trail."
            >
              {activeCard ? (
                <div className="flex flex-1 flex-col gap-6">
                  <motion.div
                    key={activeCard.key}
                    className="relative flex flex-col gap-6 overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60 p-6"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  >
                    <div
                      className={`relative flex h-48 w-full items-end overflow-hidden rounded-2xl bg-gradient-to-br ${activeCard.gradient} p-6`}
                    >
                      <motion.span
                        className="absolute -top-24 -right-12 h-56 w-56 rounded-full bg-white/10"
                        initial={{ rotate: 0 }}
                        animate={{ rotate: 360 }}
                        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
                      />
                      <div className="relative z-10 space-y-2">
                        <p className="text-xs uppercase tracking-[0.4em] text-white/70">Signature</p>
                        <p className="text-3xl font-semibold text-white">{activeCard.title}</p>
                        <p className="max-w-lg text-base text-white/80">{activeCard.subtitle}</p>
                      </div>
                    </div>
                    <ul className="space-y-3 text-sm text-slate-200">
                      {activeCard.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-3">
                          <span className="mt-1 h-2 w-2 rounded-full bg-emerald-300" />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-slate-300">
                      {activeCard.prompt}
                    </p>
                  </motion.div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={showPreviousCard}
                      className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/40 hover:text-white"
                    >
                      Previous
                    </button>
                    <span className="text-xs uppercase tracking-[0.3em] text-slate-500">
                      Card {safeIndex + 1} of {deckSize}
                    </span>
                    <button
                      type="button"
                      onClick={showNextCard}
                      className="rounded-full bg-violet-400 px-5 py-3 text-sm font-semibold text-violet-950 transition hover:bg-violet-300"
                    >
                      Next
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {knowledgeCards.map((card, index) => {
                      const isActive = index === safeIndex;
                      return (
                        <button
                          key={card.key}
                          type="button"
                          onClick={() => jumpToCard(index)}
                          className={`min-w-[200px] flex-1 rounded-2xl border px-4 py-3 text-left text-sm transition ${
                            isActive
                              ? "border-violet-400 bg-violet-500/20 text-violet-100"
                              : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20"
                          }`}
                          aria-pressed={isActive}
                        >
                          <p className="font-semibold text-slate-100">{detectionProfiles[card.key].label}</p>
                          <p className="text-xs text-slate-400">{card.subtitle}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  Deck unavailable. Populate knowledge cards to unlock the briefing view.
                </p>
              )}
            </MonitorFrame>
          </div>
        </div>
      </div>
    </div>
  );
}
