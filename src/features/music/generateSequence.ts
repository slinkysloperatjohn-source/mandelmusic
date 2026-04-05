import { buildChord, buildScalePool, clamp01, sampleNote } from "./scales";
import type { FrameAnalysis, MusicSequence, MusicSettings, SequenceEvent } from "./types";

function resampleValues(values: number[], count: number) {
  return Array.from({ length: count }, (_, index) => {
    const position = (index / Math.max(1, count - 1)) * Math.max(values.length - 1, 0);
    const left = Math.floor(position);
    const right = Math.min(values.length - 1, left + 1);
    const mix = position - left;
    return values[left] * (1 - mix) + values[right] * mix;
  });
}

function pushEvent(events: SequenceEvent[], event: SequenceEvent | null) {
  if (!event || event.notes.length === 0) {
    return;
  }
  events.push(event);
}

export function generateSequence(
  analysis: FrameAnalysis,
  settings: MusicSettings,
): MusicSequence {
  const phraseBeats = 8;
  const stepBeats = phraseBeats / settings.quantization;
  const contour = resampleValues(
    analysis.columns.map((column) => column.mean * 0.68 + column.energy * 0.32),
    settings.quantization,
  );
  const dynamics = resampleValues(
    analysis.columns.map((column) => column.variance * 1.4 + column.energy * 0.9),
    settings.quantization,
  );
  const densityProfile = resampleValues(
    analysis.columns.map((column) => column.density),
    settings.quantization,
  );
  const rowMood = analysis.rows.map((row) => row.mean * 0.5 + row.energy * 0.5);
  const pool = buildScalePool(
    settings.root,
    settings.scale,
    settings.minOctave,
    settings.maxOctave,
  );
  const events: SequenceEvent[] = [];

  const sustain = stepBeats * settings.noteLength;
  const baseVelocity = clamp01(0.36 + analysis.contrast * 0.8);

  switch (settings.mode) {
    case "melody":
      contour.forEach((value, index) => {
        const activity = clamp01(densityProfile[index] * 0.65 + dynamics[index] * 1.8) * settings.density;
        if (activity < 0.12) {
          return;
        }

        const note = sampleNote(pool, clamp01(value + analysis.brightness * 0.18));
        pushEvent(events, {
          timeBeats: index * stepBeats,
          durationBeats: sustain * (activity > 0.72 ? 1.25 : 0.9),
          notes: [note],
          velocity: clamp01(baseVelocity + dynamics[index] * 1.6),
          emphasis: activity,
        });
      });
      break;
    case "chord":
      for (let index = 0; index < contour.length; index += 2) {
        const position = (contour[index] + contour[index + 1]) * 0.5;
        const width = Math.round(analysis.symmetry > 0.8 ? 1 : 2);
        const chord = buildChord(pool, position, width, analysis.complexity > 0.12 ? 1 : 2);
        pushEvent(events, {
          timeBeats: index * stepBeats,
          durationBeats: sustain * 2.4,
          notes: chord,
          velocity: clamp01(baseVelocity + dynamics[index] * 1.2),
          emphasis: clamp01((densityProfile[index] + densityProfile[index + 1]) * 0.6),
        });
      }
      break;
    case "ambient":
      for (let section = 0; section < 4; section += 1) {
        const focus = rowMood[(section * 3) % rowMood.length] ?? analysis.brightness;
        const chord = buildChord(pool, clamp01(focus + section * 0.08), 2, 3);
        pushEvent(events, {
          timeBeats: section * 2,
          durationBeats: 2.8 + analysis.symmetry,
          notes: chord,
          velocity: clamp01(0.28 + analysis.contrast * 0.9),
          emphasis: 0.42,
        });
      }
      contour.forEach((value, index) => {
        if (index % 3 !== 1) {
          return;
        }
        pushEvent(events, {
          timeBeats: index * stepBeats,
          durationBeats: sustain * 1.8,
          notes: [sampleNote(pool, clamp01(value * 0.8 + analysis.symmetry * 0.25))],
          velocity: clamp01(0.24 + dynamics[index] * 0.8),
          emphasis: 0.18 + densityProfile[index] * 0.2,
        });
      });
      break;
    case "arpeggio":
      contour.forEach((value, index) => {
        const triad = buildChord(pool, clamp01(value + analysis.brightness * 0.1), 1, 1);
        const note = triad[index % triad.length];
        pushEvent(events, {
          timeBeats: index * stepBeats,
          durationBeats: sustain * (0.9 + densityProfile[index]),
          notes: [note],
          velocity: clamp01(0.3 + dynamics[index] * 1.3),
          emphasis: densityProfile[index],
        });
      });
      break;
    case "experimental":
      contour.forEach((value, index) => {
        const stepDensity = clamp01(densityProfile[index] * 0.7 + analysis.complexity * 1.8);
        if (stepDensity < 0.08) {
          return;
        }
        const chord = analysis.complexity > 0.16 && index % 4 === 0
          ? buildChord(pool, clamp01(value + analysis.complexity), 0, 1)
          : [sampleNote(pool, clamp01(value + dynamics[index] * 0.22))];
        pushEvent(events, {
          timeBeats: index * stepBeats,
          durationBeats: sustain * (index % 5 === 0 ? 1.7 : 0.8),
          notes: chord,
          velocity: clamp01(0.22 + stepDensity * 0.82),
          emphasis: stepDensity,
        });
      });
      break;
  }

  return {
    mode: settings.mode,
    bpm: settings.bpm,
    totalBeats: phraseBeats,
    events,
    sourceMetrics: {
      brightness: analysis.brightness,
      contrast: analysis.contrast,
      complexity: analysis.complexity,
      symmetry: analysis.symmetry,
      density: analysis.density,
    },
  };
}
