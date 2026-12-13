import { useCallback, useEffect, useRef, useState } from 'react';
import type { MessageEvent } from 'webmidi';

import { useMidiDevices } from './useMidiDevices';

export type MidiLearnCandidate = { deviceId: string } & (
  | { controller: number; type: 'controlChange'; value: number }
  | { programChange: number; type: 'programChange' }
);

type MidiLearnStatus = 'choosing' | 'idle' | 'listening';

type UseMidiLearnParams = {
  // Ids of the WebMIDI inputs that receive the messages sent by the instruments.
  deviceIds: string[];
  onSelect: (candidate: MidiLearnCandidate) => void;
};

// Events arriving within this window after the first one are treated as one button press.
export const MIDI_LEARN_COLLECT_WINDOW_MS = 400;

const isSameCandidate = (a: MidiLearnCandidate, b: MidiLearnCandidate) =>
  a.deviceId === b.deviceId &&
  a.type === b.type &&
  (a.type === 'programChange'
    ? a.programChange === (b as typeof a).programChange
    : a.controller === (b as typeof a).controller && a.value === (b as typeof a).value);

export function useMidiLearn({ deviceIds, onSelect }: UseMidiLearnParams) {
  const { inputs, isReady } = useMidiDevices();
  const deviceIdsKey = deviceIds.join('|');
  const [candidates, setCandidates] = useState<MidiLearnCandidate[]>([]);
  const [status, setStatus] = useState<MidiLearnStatus>('idle');
  const collectedRef = useRef<MidiLearnCandidate[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const clearTimer = useCallback(() => {
    clearTimeout(timerRef.current);
    timerRef.current = undefined;
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    collectedRef.current = [];
    setCandidates([]);
    setStatus('idle');
  }, [clearTimer]);

  const finishCollecting = useCallback(() => {
    timerRef.current = undefined;
    const collected = collectedRef.current;

    if (collected.length === 1) {
      reset();
      onSelectRef.current(collected[0]);
      return;
    }

    setCandidates(collected);
    setStatus('choosing');
  }, [reset]);

  const addCandidate = useCallback(
    (candidate: MidiLearnCandidate) => {
      if (!collectedRef.current.some((existing) => isSameCandidate(existing, candidate))) {
        collectedRef.current = [...collectedRef.current, candidate];
      }

      timerRef.current ??= setTimeout(finishCollecting, MIDI_LEARN_COLLECT_WINDOW_MS);
    },
    [finishCollecting],
  );

  useEffect(() => {
    if (status !== 'listening' || !isReady) {
      return;
    }

    const watchedIds = deviceIdsKey.split('|');
    const cleanups = inputs
      .filter((input) => watchedIds.includes(input.id))
      .map((input) => {
        const handleProgramChange = (e: MessageEvent) => {
          addCandidate({ deviceId: input.id, programChange: e.rawData[1], type: 'programChange' });
        };
        const handleControlChange = (e: MessageEvent) => {
          addCandidate({
            controller: e.rawData[1],
            deviceId: input.id,
            type: 'controlChange',
            value: e.rawData[2],
          });
        };

        input.addListener('controlchange', handleControlChange);
        input.addListener('programchange', handleProgramChange);

        return () => {
          input.removeListener('controlchange', handleControlChange);
          input.removeListener('programchange', handleProgramChange);
        };
      });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [addCandidate, deviceIdsKey, inputs, isReady, status]);

  useEffect(() => clearTimer, [clearTimer]);

  // Capture phase, so Escape cancels learning before an enclosing dialog can close itself.
  useEffect(() => {
    if (status === 'idle') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        reset();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [reset, status]);

  const select = useCallback(
    (candidate: MidiLearnCandidate) => {
      reset();
      onSelectRef.current(candidate);
    },
    [reset],
  );

  const start = useCallback(() => {
    reset();
    setStatus('listening');
  }, [reset]);

  return {
    cancel: reset,
    candidates,
    select,
    start,
    status,
  };
}
