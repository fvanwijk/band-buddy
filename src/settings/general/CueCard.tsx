import { useGetCueOffsetBeats, useSetCueOffsetBeats } from '../../api/useSettings';
import { cueOffsetOptions } from '../../song-events/cueOffsetOptions';
import { SelectField } from '../../ui/form/SelectField';
import { GridCell } from '../GridCell';

export function CueCard() {
  const cueOffsetBeats = useGetCueOffsetBeats();
  const setCueOffsetBeats = useSetCueOffsetBeats();

  return (
    <GridCell>
      <h2 className="text-lg font-semibold text-slate-100">Cues</h2>
      <p className="mt-2 text-sm text-slate-400">
        Spoken cues are played earlier, so you have time to react. With -2, a cue configured on
        measure 8 beat 1 is played on measure 7 beat 3 (in 4/4). A song can override this in its own
        settings.
      </p>

      <div className="mt-6">
        <SelectField
          label="Cue offset"
          onChange={(event) => setCueOffsetBeats(Number(event.target.value))}
          options={cueOffsetOptions}
          value={String(cueOffsetBeats)}
        />
      </div>
    </GridCell>
  );
}
