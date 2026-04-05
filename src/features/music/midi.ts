import type { MusicSequence } from "./types";

export async function downloadMidi(sequence: MusicSequence) {
  const { Midi } = await import("@tonejs/midi");
  const midi = new Midi();
  midi.header.setTempo(sequence.bpm);
  const track = midi.addTrack();

  sequence.events.forEach((event) => {
    event.notes.forEach((note) => {
      track.addNote({
        name: note,
        time: (event.timeBeats * 60) / sequence.bpm,
        duration: (event.durationBeats * 60) / sequence.bpm,
        velocity: event.velocity,
      });
    });
  });

  const bytes = Uint8Array.from(midi.toArray());
  const blob = new Blob([bytes], { type: "audio/midi" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `mandelmusic-${Date.now()}.mid`;
  anchor.click();
  URL.revokeObjectURL(url);
}
