import { noteNameToMidi } from "../music/scales";
import type { MusicSequence } from "../music/types";

interface PianoKeyboardProps {
  minOctave: number;
  maxOctave: number;
  activeNotes: Set<string>;
  sequence: MusicSequence | null;
  onTrigger?: (note: string) => void;
}

const WHITE_KEYS = new Set([0, 2, 4, 5, 7, 9, 11]);
const KEY_LABELS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function PianoKeyboard({
  minOctave,
  maxOctave,
  activeNotes,
  sequence,
  onTrigger,
}: PianoKeyboardProps) {
  const minMidi = (minOctave + 1) * 12;
  const maxMidi = (maxOctave + 1) * 12 + 11;
  const keys = Array.from({ length: maxMidi - minMidi + 1 }, (_, index) => minMidi + index);

  const noteUsage = new Map<number, number>();
  sequence?.events.forEach((event) => {
    event.notes.forEach((note) => {
      const midi = noteNameToMidi(note);
      noteUsage.set(midi, (noteUsage.get(midi) ?? 0) + event.velocity);
    });
  });

  const maxUsage = Math.max(...noteUsage.values(), 0.001);

  return (
    <div className="piano">
      {keys.map((midi) => {
        const pitchClass = ((midi % 12) + 12) % 12;
        const octave = Math.floor(midi / 12) - 1;
        const note = `${KEY_LABELS[pitchClass]}${octave}`;
        const isWhite = WHITE_KEYS.has(pitchClass);
        const isActive = activeNotes.has(note);
        const usage = (noteUsage.get(midi) ?? 0) / maxUsage;

        return (
          <button
            key={midi}
            className={`piano__key ${isWhite ? "piano__key--white" : "piano__key--black"} ${
              isActive ? "is-active" : ""
            }`}
            style={
              {
                "--usage": usage.toFixed(3),
              } as React.CSSProperties
            }
            onMouseDown={() => onTrigger?.(note)}
            type="button"
          >
            {pitchClass === 0 ? <span>{note}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
