import { IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';

import { useGetCueOffsetBeats, useGetMixerVolume, useGetTtsVoice } from '../../../api/useSettings';
import { speakText } from '../../../hooks/speakText';
import { useSequencerTransport } from '../../../hooks/useSequencerTransport';
import { type SpokenPart, useSpokenParts } from '../../../hooks/useSpokenParts';
import type { SongEvent } from '../../../types';
import { Button } from '../../../ui/Button';

// A slow 6/8, so the clicks of the beats, the compound beats and their lower volume are audible.
// The second cue is counted in according to the cue offset of the settings, and the sample stops
// a measure after it.
const SAMPLE_BPM = 60;
const SAMPLE_SONG_CUE = 'Pre-song cue';
const SAMPLE_SONG_TITLE = 'Song title';
const SAMPLE_END_MEASURE = 5;
const SAMPLE_EVENTS: SongEvent[] = [
  { beat: 1, id: 'sample-song-cue', measure: 1, text: SAMPLE_SONG_CUE, type: 'cue' },
  { beat: 1, id: 'sample-cue', measure: 4, preCount: true, text: 'Cue', type: 'cue' },
];

export const MixerSampleButton: FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const announcementVolume = useGetMixerVolume('announcement');
  const cueCountVolume = useGetMixerVolume('cueCount');
  const cueVolume = useGetMixerVolume('cue');
  const metronomeVolume = useGetMixerVolume('metronome');
  const songCountVolume = useGetMixerVolume('songCount');
  const cueOffsetBeats = useGetCueOffsetBeats();
  const voiceURI = useGetTtsVoice('en');
  const { cancel: cancelSpeech, speak } = useSpokenParts();
  const cancelCueRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelCueRef.current?.(), []);

  const stop = () => {
    cancelSpeech();
    cancelCueRef.current?.();
    setIsSpeaking(false);
    setIsPlaying(false);
  };

  useSequencerTransport({
    bpm: SAMPLE_BPM,
    cueCountVolume,
    cueOffsetBeats,
    cueVolume,
    events: SAMPLE_EVENTS,
    isRunning: isPlaying,
    metronomeVolume,
    onBeatChange: (beat, measure) => {
      if (measure >= SAMPLE_END_MEASURE && beat === 1) {
        setIsPlaying(false);
      }
    },
    onCue: (text) => {
      cancelCueRef.current = speakText(text, {
        language: 'en',
        onDone: () => {},
        voiceURI,
        volume: cueVolume,
      });
    },
    songCountVolume,
    timeSignature: '6/8',
  });

  const handleClick = () => {
    if (isPlaying || isSpeaking) {
      stop();
      return;
    }

    // Like a song, the title and the cue on the first beat are spoken before the pre count
    const parts: SpokenPart[] =
      announcementVolume > 0
        ? [SAMPLE_SONG_TITLE, SAMPLE_SONG_CUE].map((text) => ({
            language: 'en',
            text,
            voiceURI,
            volume: announcementVolume,
          }))
        : [];
    setIsSpeaking(true);
    speak(parts, () => {
      setIsSpeaking(false);
      setIsPlaying(true);
    });
  };

  const isActive = isPlaying || isSpeaking;

  return (
    <Button
      color="primary"
      iconStart={
        isActive ? (
          <IconPlayerStopFilled className="h-4 w-4" />
        ) : (
          <IconPlayerPlayFilled className="h-4 w-4" />
        )
      }
      onClick={handleClick}
      type="button"
      variant="outlined"
    >
      {isActive ? 'Stop sample' : 'Play sample'}
    </Button>
  );
};
