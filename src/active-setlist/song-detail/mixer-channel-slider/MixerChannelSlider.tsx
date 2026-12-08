import * as Slider from '@radix-ui/react-slider';
import { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';

import { useGetMixerVolume, useSetMixerVolume } from '../../../api/useSettings';
import { MIXER_CHANNELS } from '../../../config/mixer';
import type { MixerChannel } from '../../../schemas';
import { cn } from '../../../utils/cn';

type MixerChannelSliderProps = {
  channel: MixerChannel;
};

// Every change is saved with the whole store and renders everything that uses the level, which
// can make the metronome stumble while dragging. So the saved level follows the thumb at most
// this often, the thumb itself follows right away.
const SAVE_INTERVAL_MS = 100;

const SCALE_TICKS = Array.from({ length: 11 }, (_, index) => index * 10);

export const MixerChannelSlider: FC<MixerChannelSliderProps> = ({ channel }) => {
  const { defaultVolume, label, shortLabel } = MIXER_CHANNELS[channel];
  const savedVolume = useGetMixerVolume(channel);
  const saveVolume = useSetMixerVolume(channel);
  const [draftVolume, setDraftVolume] = useState<number | null>(null);
  const lastSaveRef = useRef(0);
  const pendingVolumeRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const volume = draftVolume ?? savedVolume;

  const save = (nextVolume: number) => {
    window.clearTimeout(timeoutRef.current);
    timeoutRef.current = undefined;
    pendingVolumeRef.current = null;
    lastSaveRef.current = performance.now();
    saveVolume(nextVolume);
  };

  const handleChange = (nextVolume: number) => {
    setDraftVolume(nextVolume);
    const wait = SAVE_INTERVAL_MS - (performance.now() - lastSaveRef.current);
    if (wait <= 0) {
      save(nextVolume);
      return;
    }

    pendingVolumeRef.current = nextVolume;
    timeoutRef.current ??= window.setTimeout(() => {
      if (pendingVolumeRef.current !== null) {
        save(pendingVolumeRef.current);
      }
    }, wait);
  };

  const handleCommit = (nextVolume: number) => {
    save(nextVolume);
    setDraftVolume(null);
  };

  const handleReset = () => {
    save(defaultVolume);
    setDraftVolume(null);
  };

  // A level that is still waiting to be saved is saved when the mixer closes
  useEffect(
    () => () => {
      window.clearTimeout(timeoutRef.current);
      if (pendingVolumeRef.current !== null) {
        saveVolume(pendingVolumeRef.current);
      }
    },
    [saveVolume],
  );

  return (
    <div className="flex shrink-0 flex-col items-center gap-2 px-0.5 sm:px-2">
      <span className="text-xs font-semibold text-brand-200">
        {volume > 0 ? `${Math.round(volume)}%` : 'Off'}
      </span>
      <div className="flex h-52">
        {/* The scale is inset by half the height of the thumb, as the center of the thumb is
            what marks the volume */}
        <div aria-hidden className="relative w-6 shrink-0 sm:w-7">
          <div className="absolute inset-y-4.5 right-0 left-0">
            {[...new Set([...SCALE_TICKS, defaultVolume])].map((tick) => (
              <div
                className="absolute right-0 flex translate-y-1/2 items-center gap-0.5"
                key={tick}
                style={{ bottom: `${tick}%` }}
              >
                {tick % 50 === 0 && (
                  <span className="text-[10px] leading-none text-slate-400 tabular-nums">
                    {tick}
                  </span>
                )}
                <span
                  className={cn(
                    'bg-slate-500',
                    tick === defaultVolume ? 'h-0.5 w-2 bg-brand-300 sm:w-3' : 'h-px',
                    tick !== defaultVolume && (tick % 50 === 0 ? 'w-1 sm:w-2' : 'w-0.5 sm:w-1'),
                  )}
                />
              </div>
            ))}
          </div>
        </div>
        {/* The root is what catches the pointer, so the thin track is as easy to hit as the thumb */}
        <Slider.Root
          className="relative flex h-full w-6 shrink-0 touch-none items-center justify-center rounded-sm bg-slate-800/40 select-none sm:w-9"
          max={100}
          min={0}
          onDoubleClick={handleReset}
          onValueChange={([value]) => handleChange(value)}
          onValueCommit={([value]) => handleCommit(value)}
          orientation="vertical"
          step={1}
          value={[volume]}
        >
          <Slider.Track className="relative h-full w-0.5 bg-slate-600">
            <Slider.Range className="absolute w-full bg-brand-400" />
          </Slider.Track>
          <Slider.Thumb
            aria-label={`${label} volume`}
            className="flex h-9 w-5 items-center justify-center rounded-sm border border-slate-950 bg-linear-to-b from-slate-300 to-slate-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_3px_6px_rgba(0,0,0,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 sm:w-7"
          >
            <span className="h-0.5 w-full bg-slate-900" />
          </Slider.Thumb>
        </Slider.Root>
      </div>
      <span className="text-center text-[11px] leading-tight whitespace-nowrap text-slate-300 sm:text-xs">
        {shortLabel}
      </span>
    </div>
  );
};
