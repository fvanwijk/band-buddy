import type { FC } from 'react';

import type { MixerChannel } from '../../../schemas';
import { Dialog } from '../../../ui/Dialog';
import { MixerChannelSlider } from '../mixer-channel-slider/MixerChannelSlider';
import { MixerSampleButton } from '../mixer-sample-button/MixerSampleButton';
import { SettingHeading } from '../setting-heading/SettingHeading';

type MixerDialogProps = {
  onClose: () => void;
  open: boolean;
};

const GROUPS: { channels: MixerChannel[]; title: string }[] = [
  { channels: ['cue', 'cueCount'], title: 'Cues' },
  { channels: ['announcement', 'songCount', 'metronome'], title: 'Song' },
  { channels: ['spotify', 'youtube'], title: 'Music' },
];

export const MixerDialog: FC<MixerDialogProps> = ({ onClose, open }) => (
  <Dialog contentClassName="max-w-4xl" onClose={onClose} open={open} title="Mixer">
    <p className="mb-4 text-sm text-slate-400">
      Keep the levels low and turn up the volume of this device, so the cues stand out above the
      band.
    </p>
    <div className="mx-auto flex w-fit max-w-full gap-x-3 overflow-x-auto pb-2 sm:gap-x-6">
      {GROUPS.map(({ channels, title }) => (
        <div className="flex shrink-0 flex-col items-center" key={title}>
          <SettingHeading>{title}</SettingHeading>
          <div className="mt-2 flex">
            {channels.map((channel) => (
              <MixerChannelSlider channel={channel} key={channel} />
            ))}
          </div>
        </div>
      ))}
    </div>
    <div className="mt-6 flex justify-center">
      <MixerSampleButton />
    </div>
  </Dialog>
);
