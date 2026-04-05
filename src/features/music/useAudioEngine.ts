import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Filter, Part, Reverb } from "tone";
import { createInstrument, type PlayableInstrument } from "./createInstrument";
import type { MusicSequence } from "./types";

interface AudioEngineOptions {
  sequence: MusicSequence | null;
  loop: boolean;
  instrument: import("./types").InstrumentPreset;
}

export function useAudioEngine({ sequence, loop, instrument }: AudioEngineOptions) {
  const toneRef = useRef<typeof import("tone") | null>(null);
  const instrumentRef = useRef<PlayableInstrument | null>(null);
  const instrumentPresetRef = useRef<AudioEngineOptions["instrument"] | null>(null);
  const filterRef = useRef<Filter | null>(null);
  const reverbRef = useRef<Reverb | null>(null);
  const partRef = useRef<
    Part<{ time: number; notes: string[]; duration: number; velocity: number }> | null
  >(null);
  const stopEventRef = useRef<number | null>(null);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [transportState, setTransportState] = useState<"stopped" | "playing" | "paused">("stopped");

  useEffect(() => {
    return () => {
      partRef.current?.dispose();
      instrumentRef.current?.dispose();
      filterRef.current?.dispose();
      reverbRef.current?.dispose();
      toneRef.current?.Transport.stop();
      toneRef.current?.Transport.cancel();
    };
  }, []);

  const ensureInstrument = useCallback(async () => {
    const tone = toneRef.current ?? (await import("tone"));
    toneRef.current = tone;
    await tone.start();

    if (!filterRef.current) {
      filterRef.current = new tone.Filter({
        type: "lowpass",
        frequency: 3400,
        rolloff: -24,
      }).toDestination();

      reverbRef.current = new tone.Reverb({
        decay: 4.8,
        wet: 0.22,
        preDelay: 0.03,
      }).connect(filterRef.current);
    }

    if (
      !instrumentRef.current ||
      !instrumentPresetRef.current ||
      instrumentPresetRef.current !== instrument
    ) {
      instrumentRef.current?.dispose();
      instrumentRef.current = await createInstrument(
        tone,
        instrument,
        reverbRef.current!,
        filterRef.current,
      );
      instrumentPresetRef.current = instrument;
    }
  }, [instrument]);

  useEffect(() => {
    if (!toneRef.current) {
      return;
    }

    void ensureInstrument();
  }, [ensureInstrument]);

  const rebuildSequence = useCallback(() => {
    const tone = toneRef.current;
    partRef.current?.dispose();
    if (stopEventRef.current !== null) {
      tone?.Transport.clear(stopEventRef.current);
      stopEventRef.current = null;
    }

    if (!sequence || !tone) {
      return;
    }

    tone.Transport.bpm.value = sequence.bpm;
    const secondsPerBeat = 60 / sequence.bpm;
    const events = sequence.events.map((event) => ({
      time: event.timeBeats * secondsPerBeat,
      notes: event.notes,
      duration: Math.max(0.08, event.durationBeats * secondsPerBeat),
      velocity: event.velocity,
    }));

    partRef.current = new tone.Part((time, event) => {
      instrumentRef.current?.triggerAttackRelease(event.notes, event.duration, time, event.velocity);
      tone.Draw.schedule(() => {
        setActiveNotes(new Set(event.notes));
      }, time);
      tone.Draw.schedule(() => {
        setActiveNotes((current) => {
          const next = new Set(current);
          event.notes.forEach((note) => next.delete(note));
          return next;
        });
      }, time + event.duration * 0.9);
    }, events).start(0);

    if (!partRef.current) {
      return;
    }

    partRef.current.loop = loop;
    partRef.current.loopEnd = sequence.totalBeats * secondsPerBeat;

    if (!loop) {
      stopEventRef.current = tone.Transport.scheduleOnce(() => {
        tone.Transport.stop();
        tone.Transport.position = 0;
        tone.Draw.schedule(() => {
          setTransportState("stopped");
          setActiveNotes(new Set());
        }, tone.now());
      }, sequence.totalBeats * secondsPerBeat);
    }
  }, [loop, sequence]);

  useEffect(() => {
    const tone = toneRef.current;
    const wasPlaying = transportState === "playing" && !!tone;

    if (wasPlaying && tone) {
      tone.Transport.stop();
      tone.Transport.position = 0;
    }

    rebuildSequence();

    if (wasPlaying && tone && sequence) {
      tone.Transport.start();
    }
  }, [rebuildSequence, sequence, transportState]);

  const play = useCallback(async () => {
    if (!sequence) {
      return;
    }

    await ensureInstrument();
    rebuildSequence();
    toneRef.current?.Transport.start();
    setTransportState("playing");
  }, [ensureInstrument, rebuildSequence, sequence]);

  const pause = useCallback(() => {
    toneRef.current?.Transport.pause();
    setTransportState("paused");
  }, []);

  const stop = useCallback(() => {
    if (toneRef.current) {
      toneRef.current.Transport.stop();
      toneRef.current.Transport.position = 0;
    }
    instrumentRef.current?.releaseAll?.();
    setActiveNotes(new Set());
    setTransportState("stopped");
  }, []);

  const previewNote = useCallback(
    async (note: string) => {
      await ensureInstrument();
      const tone = toneRef.current;
      instrumentRef.current?.triggerAttackRelease(note, 0.6, tone?.now() ?? undefined, 0.7);
      setActiveNotes(new Set([note]));
      window.setTimeout(() => setActiveNotes(new Set()), 260);
    },
    [ensureInstrument],
  );

  return useMemo(
    () => ({
      activeNotes,
      transportState,
      play,
      pause,
      stop,
      previewNote,
    }),
    [activeNotes, pause, play, previewNote, stop, transportState],
  );
}
