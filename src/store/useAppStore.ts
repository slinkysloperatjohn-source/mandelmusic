import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_VIEW } from "../features/mandelbrot/palettes";
import type { FractalView, PaletteName } from "../features/mandelbrot/types";
import type { MusicMode, MusicSettings, RootNote, ScaleName } from "../features/music/types";

export interface Snapshot {
  id: string;
  title: string;
  createdAt: number;
  view: FractalView;
  iterations: number;
  palette: PaletteName;
  previewUrl: string;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: number;
  view: FractalView;
  iterations: number;
  palette: PaletteName;
  music: MusicSettings;
}

interface AppState {
  view: FractalView;
  iterations: number;
  palette: PaletteName;
  music: MusicSettings;
  snapshots: Snapshot[];
  savedPresets: SavedPreset[];
  setView: (patch: Partial<FractalView>) => void;
  setIterations: (iterations: number) => void;
  setPalette: (palette: PaletteName) => void;
  setMusic: (patch: Partial<MusicSettings>) => void;
  resetView: () => void;
  zoom: (factor: number, anchor?: { x: number; y: number }) => void;
  pan: (deltaX: number, deltaY: number) => void;
  randomExplore: () => void;
  addSnapshot: (snapshot: Snapshot) => void;
  removeSnapshot: (id: string) => void;
  loadSnapshot: (snapshot: Snapshot) => void;
  savePreset: (name: string) => void;
  loadPreset: (presetId: string) => void;
  removePreset: (presetId: string) => void;
}

const INTERESTING_POINTS: FractalView[] = [
  { centerX: -0.743643887037151, centerY: 0.13182590420533, span: 0.0045 },
  { centerX: -0.1011, centerY: 0.9563, span: 0.08 },
  { centerX: -1.25066, centerY: 0.02012, span: 0.11 },
  { centerX: -0.77568377, centerY: 0.13646737, span: 0.012 },
  { centerX: 0.274, centerY: 0.482, span: 0.22 },
  { centerX: -0.53115, centerY: 0.65837, span: 0.04 },
];

const DEFAULT_MUSIC: MusicSettings = {
  mode: "melody",
  instrument: "glass-synth",
  root: "C",
  scale: "dorian",
  bpm: 102,
  quantization: 16,
  noteLength: 1.15,
  density: 0.58,
  minOctave: 2,
  maxOctave: 6,
  loop: true,
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      view: DEFAULT_VIEW,
      iterations: 220,
      palette: "ember",
      music: DEFAULT_MUSIC,
      snapshots: [],
      savedPresets: [],
      setView: (patch) =>
        set((state) => ({
          view: { ...state.view, ...patch },
        })),
      setIterations: (iterations) => set({ iterations }),
      setPalette: (palette) => set({ palette }),
      setMusic: (patch) =>
        set((state) => ({
          music: { ...state.music, ...patch },
        })),
      resetView: () => set({ view: DEFAULT_VIEW }),
      zoom: (factor, anchor) =>
        set((state) => {
          const nextSpan = clamp(state.view.span * factor, 0.00000008, 4.2);
          if (!anchor) {
            return {
              view: {
                ...state.view,
                span: nextSpan,
              },
            };
          }

          const ratio = nextSpan / state.view.span;
          return {
            view: {
              centerX: anchor.x + (state.view.centerX - anchor.x) * ratio,
              centerY: anchor.y + (state.view.centerY - anchor.y) * ratio,
              span: nextSpan,
            },
          };
        }),
      pan: (deltaX, deltaY) =>
        set((state) => ({
          view: {
            ...state.view,
            centerX: state.view.centerX + deltaX,
            centerY: state.view.centerY + deltaY,
          },
        })),
      randomExplore: () =>
        set(() => ({
          view: INTERESTING_POINTS[Math.floor(Math.random() * INTERESTING_POINTS.length)],
        })),
      addSnapshot: (snapshot) =>
        set((state) => ({
          snapshots: [snapshot, ...state.snapshots].slice(0, 8),
        })),
      removeSnapshot: (id) =>
        set((state) => ({
          snapshots: state.snapshots.filter((snapshot) => snapshot.id !== id),
        })),
      loadSnapshot: (snapshot) =>
        set({
          view: snapshot.view,
          iterations: snapshot.iterations,
          palette: snapshot.palette,
        }),
      savePreset: (name) =>
        set((state) => ({
          savedPresets: [
            {
              id: randomId(),
              name,
              createdAt: Date.now(),
              view: state.view,
              iterations: state.iterations,
              palette: state.palette,
              music: state.music,
            },
            ...state.savedPresets,
          ].slice(0, 12),
        })),
      loadPreset: (presetId) =>
        set((state) => {
          const preset = state.savedPresets.find((entry) => entry.id === presetId);
          return preset
            ? {
                view: preset.view,
                iterations: preset.iterations,
                palette: preset.palette,
                music: preset.music,
              }
            : state;
        }),
      removePreset: (presetId) =>
        set((state) => ({
          savedPresets: state.savedPresets.filter((preset) => preset.id !== presetId),
        })),
    }),
    {
      name: "mandelmusic-store",
      partialize: (state) => ({
        view: state.view,
        iterations: state.iterations,
        palette: state.palette,
        music: state.music,
        savedPresets: state.savedPresets,
      }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState as Partial<AppState>),
        snapshots: [],
      }),
    },
  ),
);

export function createSnapshotTitle(mode: MusicMode, palette: PaletteName) {
  return `${mode[0].toUpperCase()}${mode.slice(1)} / ${palette[0].toUpperCase()}${palette.slice(1)}`;
}

export function derivePresetName(root: RootNote, scale: ScaleName, mode: MusicMode) {
  return `${root} ${scale} ${mode}`;
}
