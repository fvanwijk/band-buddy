import type { FC } from 'react';

import { useGetSkipMidiOnSongChange, useSetSkipMidiOnSongChange } from '../../../api/useSettings';
import { useMidiEventLogContext } from '../../../contexts/MidiEventLogContext';
import { Checkbox } from '../../../ui/Checkbox';

export const MidiSettings: FC = () => {
  const { isOpen: isMidiEventLogOpen, setIsOpen: setIsMidiEventLogOpen } = useMidiEventLogContext();
  const skipMidiOnSongChange = useGetSkipMidiOnSongChange();
  const setSkipMidiOnSongChange = useSetSkipMidiOnSongChange();

  return (
    <div className="flex flex-col gap-2">
      <Checkbox
        checked={skipMidiOnSongChange}
        label="Skip MIDI on song change"
        onChange={(event) => setSkipMidiOnSongChange(event.target.checked)}
      />
      <Checkbox
        checked={isMidiEventLogOpen}
        label="Show MIDI event log"
        onChange={(event) => setIsMidiEventLogOpen(event.target.checked)}
      />
    </div>
  );
};
