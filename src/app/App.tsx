import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Panel } from "../components/Panel";
import { MandelbrotCanvas } from "../features/mandelbrot/MandelbrotCanvas";
import { PALETTE_LABELS } from "../features/mandelbrot/palettes";
import type { RenderFrame } from "../features/mandelbrot/types";
import { analyzeFrame } from "../features/music/analyzeFrame";
import {
  INSTRUMENT_DESCRIPTIONS,
  INSTRUMENT_LABELS,
  INSTRUMENT_PRESETS,
} from "../features/music/instruments";
import { generateSequence } from "../features/music/generateSequence";
import { downloadMidi } from "../features/music/midi";
import { ROOT_NOTES, SCALES } from "../features/music/scales";
import type { ScaleName } from "../features/music/types";
import { useAudioEngine } from "../features/music/useAudioEngine";
import { PianoKeyboard } from "../features/piano/PianoKeyboard";
import {
  createSnapshotTitle,
  derivePresetName,
  useAppStore,
} from "../store/useAppStore";

function formatCoordinate(value: number) {
  return value.toFixed(Math.abs(value) < 0.001 ? 8 : 5);
}

function formatMetric(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function App() {
  const {
    view,
    iterations,
    palette,
    music,
    snapshots,
    savedPresets,
    setView,
    setIterations,
    setPalette,
    setMusic,
    resetView,
    zoom,
    randomExplore,
    addSnapshot,
    removeSnapshot,
    loadSnapshot,
    savePreset,
    loadPreset,
    removePreset,
  } = useAppStore();

  const [liveFrame, setLiveFrame] = useState<RenderFrame | null>(null);
  const [frozenFrame, setFrozenFrame] = useState<RenderFrame | null>(null);
  const [freezeSource, setFreezeSource] = useState(false);
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);
  const [generationTick, setGenerationTick] = useState(0);

  useEffect(() => {
    if (freezeSource && liveFrame && !frozenFrame) {
      setFrozenFrame(liveFrame);
    }
  }, [freezeSource, frozenFrame, liveFrame]);

  const sourceFrame = freezeSource ? frozenFrame ?? liveFrame : liveFrame;
  const analysis = useMemo(() => {
    if (!sourceFrame) {
      return null;
    }
    return analyzeFrame(sourceFrame);
  }, [sourceFrame, generationTick]);

  const sequence = useMemo(() => {
    if (!analysis) {
      return null;
    }
    return generateSequence(analysis, music);
  }, [analysis, generationTick, music]);

  const { activeNotes, play, pause, stop, previewNote, transportState } = useAudioEngine({
    sequence,
    loop: music.loop,
    instrument: music.instrument,
  });

  const totalGeneratedNotes = sequence?.events.reduce(
    (total, event) => total + event.notes.length,
    0,
  );

  const insightCards = analysis
    ? [
        { label: "Brightness", value: formatMetric(analysis.brightness) },
        { label: "Contrast", value: formatMetric(analysis.contrast * 2.1) },
        { label: "Complexity", value: formatMetric(analysis.complexity * 2.8) },
        { label: "Symmetry", value: formatMetric(analysis.symmetry) },
      ]
    : [];

  const handleSnapshot = () => {
    if (!canvasElement) {
      return;
    }

    addSnapshot({
      id: Math.random().toString(36).slice(2, 10),
      title: createSnapshotTitle(music.mode, palette),
      createdAt: Date.now(),
      view,
      iterations,
      palette,
      previewUrl: canvasElement.toDataURL("image/png"),
    });
  };

  const scaleOptions = Object.keys(SCALES) as ScaleName[];

  return (
    <div className="app-shell">
      <div className="background-orb background-orb--left" />
      <div className="background-orb background-orb--right" />

      <header className="hero">
        <div>
          <p className="hero__kicker">Fractal Music Workstation</p>
          <h1>MandelMusic</h1>
          <p className="hero__copy">
            Explore the Mandelbrot set, freeze compelling regions, and translate
            visual structure into melodic, harmonic, and atmospheric patterns
            directly in the browser.
          </p>
        </div>
        <div className="hero__chips">
          <span>React + Vite</span>
          <span>Canvas Fractal Engine</span>
          <span>Tone.js Playback</span>
        </div>
      </header>

      <main className="layout">
        <section className="viewer-column">
          <Panel
            title="Fractal View"
            subtitle="Interactive Mandelbrot explorer"
            action={
              <div className="inline-actions">
                <button className="ghost-button" onClick={() => zoom(0.7)} type="button">
                  Zoom In
                </button>
                <button className="ghost-button" onClick={() => zoom(1.35)} type="button">
                  Zoom Out
                </button>
                <button className="ghost-button" onClick={resetView} type="button">
                  Reset
                </button>
              </div>
            }
          >
            <MandelbrotCanvas
              view={view}
              iterations={iterations}
              palette={palette}
              onChangeView={setView}
              onFrame={setLiveFrame}
              onCanvasReady={setCanvasElement}
            />
            <div className="viewer-hud">
              <div className="hud-card">
                <span>Center X</span>
                <strong>{formatCoordinate(view.centerX)}</strong>
              </div>
              <div className="hud-card">
                <span>Center Y</span>
                <strong>{formatCoordinate(view.centerY)}</strong>
              </div>
              <div className="hud-card">
                <span>Zoom</span>
                <strong>{(3.2 / view.span).toFixed(view.span < 0.001 ? 0 : 1)}x</strong>
              </div>
              <div className="hud-card">
                <span>Source</span>
                <strong>{freezeSource ? "Frozen" : "Live"}</strong>
              </div>
            </div>
          </Panel>

          <Panel title="Musical Fingerprint" subtitle="How the current view shapes the music">
            <div className="metrics-grid">
              {insightCards.map((card) => (
                <div key={card.label} className="metric-card">
                  <span>{card.label}</span>
                  <strong>{card.value}</strong>
                </div>
              ))}
            </div>
            <div className="sequence-overview">
              <div>
                <span>Mode</span>
                <strong>{music.mode}</strong>
              </div>
              <div>
                <span>Events</span>
                <strong>{sequence?.events.length ?? 0}</strong>
              </div>
              <div>
                <span>Notes</span>
                <strong>{totalGeneratedNotes ?? 0}</strong>
              </div>
              <div>
                <span>Instrument</span>
                <strong>{INSTRUMENT_LABELS[music.instrument]}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{transportState}</strong>
              </div>
            </div>
          </Panel>

          <Panel title="Keyboard" subtitle="Virtual piano with live note highlights">
            <PianoKeyboard
              minOctave={music.minOctave}
              maxOctave={music.maxOctave}
              activeNotes={activeNotes}
              sequence={sequence}
              onTrigger={previewNote}
            />
          </Panel>

          <Panel title="Snapshots" subtitle="Capture interesting fractal views">
            <div className="inline-actions">
              <button className="ghost-button" onClick={handleSnapshot} type="button">
                Save Snapshot
              </button>
              <button
                className="ghost-button"
                onClick={() =>
                  savePreset(derivePresetName(music.root, music.scale, music.mode))
                }
                type="button"
              >
                Save Preset
              </button>
            </div>
            <div className="snapshot-strip">
              {snapshots.length === 0 ? (
                <div className="empty-state">
                  <p>Saved snapshots will appear here as soon as you capture a view.</p>
                </div>
              ) : (
                snapshots.map((snapshot) => (
                  <article key={snapshot.id} className="snapshot-card">
                    <button
                      className="snapshot-card__preview"
                      onClick={() => loadSnapshot(snapshot)}
                      type="button"
                    >
                      <img alt={snapshot.title} src={snapshot.previewUrl} />
                    </button>
                    <div className="snapshot-card__meta">
                      <div>
                        <strong>{snapshot.title}</strong>
                        <span>{new Date(snapshot.createdAt).toLocaleTimeString("en-US")}</span>
                      </div>
                      <button
                        className="icon-button"
                        onClick={() => removeSnapshot(snapshot.id)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </Panel>
        </section>

        <aside className="control-column">
          <Panel title="Transport" subtitle="Generate, perform, and export">
            <div className="transport-grid">
              <button className="primary-button" onClick={play} type="button">
                Play
              </button>
              <button className="ghost-button" onClick={pause} type="button">
                Pause
              </button>
              <button className="ghost-button" onClick={stop} type="button">
                Stop
              </button>
              <button
                className="ghost-button"
                onClick={() => {
                  if (freezeSource && liveFrame) {
                    setFrozenFrame(liveFrame);
                  }
                  setGenerationTick((current) => current + 1);
                }}
                type="button"
              >
                Regenerate
              </button>
              <button
                className="ghost-button"
                onClick={() => sequence && void downloadMidi(sequence)}
                type="button"
              >
                Export MIDI
              </button>
              <button
                className={`ghost-button ${freezeSource ? "is-selected" : ""}`}
                onClick={() => {
                  if (freezeSource) {
                    setFreezeSource(false);
                    setFrozenFrame(null);
                  } else {
                    setFrozenFrame(liveFrame);
                    setFreezeSource(true);
                  }
                }}
                type="button"
              >
                {freezeSource ? "Unfreeze Source" : "Freeze Source"}
              </button>
            </div>
          </Panel>

          <Panel title="Visual Controls" subtitle="Color, depth, and navigation">
            <label className="control">
              <span>Iterations</span>
              <input
                max={720}
                min={80}
                onChange={(event) => setIterations(Number(event.target.value))}
                type="range"
                value={iterations}
              />
              <strong>{iterations}</strong>
            </label>

            <label className="control">
              <span>Palette</span>
              <select
                onChange={(event) => setPalette(event.target.value as keyof typeof PALETTE_LABELS)}
                value={palette}
              >
                {Object.entries(PALETTE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-actions">
              <button className="ghost-button" onClick={randomExplore} type="button">
                Random Explore
              </button>
              <button
                className="ghost-button"
                onClick={() => {
                  if (liveFrame) {
                    setFrozenFrame(liveFrame);
                    setFreezeSource(true);
                  }
                  handleSnapshot();
                }}
                type="button"
              >
                Freeze + Snapshot
              </button>
            </div>
          </Panel>

          <Panel title="Music Mapping" subtitle="How image values become music">
            <label className="control">
              <span>Instrument</span>
              <select
                onChange={(event) =>
                  setMusic({ instrument: event.target.value as typeof music.instrument })
                }
                value={music.instrument}
              >
                {INSTRUMENT_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {INSTRUMENT_LABELS[preset]}
                  </option>
                ))}
              </select>
              <small className="control__hint">
                {INSTRUMENT_DESCRIPTIONS[music.instrument]}
              </small>
            </label>

            <label className="control">
              <span>Mode</span>
              <select
                onChange={(event) => setMusic({ mode: event.target.value as typeof music.mode })}
                value={music.mode}
              >
                <option value="melody">Melody Mode</option>
                <option value="chord">Chord Mode</option>
                <option value="ambient">Ambient Mode</option>
                <option value="arpeggio">Arpeggio Mode</option>
                <option value="experimental">Experimental Mode</option>
              </select>
            </label>

            <div className="control-grid">
              <label className="control">
                <span>Root Note</span>
                <select
                  onChange={(event) => setMusic({ root: event.target.value as typeof music.root })}
                  value={music.root}
                >
                  {ROOT_NOTES.map((root) => (
                    <option key={root} value={root}>
                      {root}
                    </option>
                  ))}
                </select>
              </label>

              <label className="control">
                <span>Scale</span>
                <select
                  onChange={(event) =>
                    setMusic({ scale: event.target.value as typeof music.scale })
                  }
                  value={music.scale}
                >
                  {scaleOptions.map((scale) => (
                    <option key={scale} value={scale}>
                      {scale}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="control-grid">
              <label className="control">
                <span>BPM</span>
                <input
                  max={164}
                  min={52}
                  onChange={(event) => setMusic({ bpm: Number(event.target.value) })}
                  type="range"
                  value={music.bpm}
                />
                <strong>{music.bpm}</strong>
              </label>

              <label className="control">
                <span>Quantization</span>
                <select
                  onChange={(event) =>
                    setMusic({ quantization: Number(event.target.value) })
                  }
                  value={music.quantization}
                >
                  {[8, 12, 16, 24, 32].map((value) => (
                    <option key={value} value={value}>
                      {value} steps
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="control-grid">
              <label className="control">
                <span>Note Length</span>
                <input
                  max={2.4}
                  min={0.5}
                  onChange={(event) => setMusic({ noteLength: Number(event.target.value) })}
                  step={0.05}
                  type="range"
                  value={music.noteLength}
                />
                <strong>{music.noteLength.toFixed(2)}x</strong>
              </label>

              <label className="control">
                <span>Density</span>
                <input
                  max={1}
                  min={0.15}
                  onChange={(event) => setMusic({ density: Number(event.target.value) })}
                  step={0.01}
                  type="range"
                  value={music.density}
                />
                <strong>{formatMetric(music.density)}</strong>
              </label>
            </div>

            <div className="control-grid">
              <label className="control">
                <span>Lowest Octave</span>
                <input
                  max={4}
                  min={1}
                  onChange={(event) =>
                    setMusic({
                      minOctave: Math.min(Number(event.target.value), music.maxOctave - 1),
                    })
                  }
                  step={1}
                  type="range"
                  value={music.minOctave}
                />
                <strong>{music.minOctave}</strong>
              </label>

              <label className="control">
                <span>Highest Octave</span>
                <input
                  max={7}
                  min={3}
                  onChange={(event) =>
                    setMusic({
                      maxOctave: Math.max(Number(event.target.value), music.minOctave + 1),
                    })
                  }
                  step={1}
                  type="range"
                  value={music.maxOctave}
                />
                <strong>{music.maxOctave}</strong>
              </label>
            </div>

            <label className="toggle">
              <input
                checked={music.loop}
                onChange={(event) => setMusic({ loop: event.target.checked })}
                type="checkbox"
              />
              <span>Loop playback</span>
            </label>
          </Panel>

          <Panel title="Presets" subtitle="Saved combinations of image and music settings">
            <div className="preset-list">
              {savedPresets.length === 0 ? (
                <div className="empty-state">
                  <p>Saved presets will appear here and can be recalled instantly.</p>
                </div>
              ) : (
                savedPresets.map((preset) => (
                  <motion.div
                    key={preset.id}
                    className="preset-card"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <button className="preset-card__main" onClick={() => loadPreset(preset.id)} type="button">
                      <strong>{preset.name}</strong>
                      <span>
                        {preset.music.mode} / {preset.music.root} {preset.music.scale}
                      </span>
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => removePreset(preset.id)}
                      type="button"
                    >
                      Remove
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          </Panel>
        </aside>
      </main>
    </div>
  );
}
