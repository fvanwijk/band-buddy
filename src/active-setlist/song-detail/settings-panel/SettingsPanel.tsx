import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { IconSettings } from '@tabler/icons-react';
import { useState } from 'react';
import { usePopper } from 'react-popper';

import {
  useGetHideEmptyTabs,
  useGetShowDrawingTools,
  useSetHideEmptyTabs,
  useSetShowDrawingTools,
} from '../../../api/useSettings';
import { useUpdateSong } from '../../../api/useSong';
import { Grid } from '../../../settings/Grid';
import { GridCell } from '../../../settings/GridCell';
import { defaultTabOptions } from '../../../songs/form/settings/SettingsTab';
import type { Song } from '../../../types';
import { Button } from '../../../ui/Button';
import { Checkbox } from '../../../ui/Checkbox';
import { SelectField } from '../../../ui/form/SelectField';
import { LyricsZoomPanel } from '../lyrics-zoom-panel/LyricsZoomPanel';
import { SheetMusicZoomPanel } from '../sheet-music-zoom-panel/SheetMusicZoomPanel';

export type SettingsPanelProps = {
  isSheetMusicTabActive?: boolean;
  onSheetMusicZoomChange?: (zoom: number) => void;
  onZoomChange: (zoom: number) => void;
  sheetMusicZoom?: number;
  song: Song;
  zoom: number;
};

type SongDefaultTab = NonNullable<Song['defaultTab']>;

export function SettingsPanel({
  isSheetMusicTabActive = false,
  onSheetMusicZoomChange,
  onZoomChange,
  sheetMusicZoom = 1,
  song,
  zoom,
}: SettingsPanelProps) {
  const updateSong = useUpdateSong(song.id);
  const hideEmptyTabs = useGetHideEmptyTabs();
  const setHideEmptyTabs = useSetHideEmptyTabs();
  const showDrawingTools = useGetShowDrawingTools();
  const setShowDrawingTools = useSetShowDrawingTools();
  const [referenceElement, setReferenceElement] = useState<HTMLButtonElement | null>(null);
  const [popperElement, setPopperElement] = useState<HTMLElement | null>(null);
  const { styles, attributes } = usePopper(referenceElement, popperElement, {
    modifiers: [{ name: 'offset', options: { offset: [0, 8] } }],
    placement: 'bottom-end',
  });

  const handleDefaultTabChange = (defaultTab: SongDefaultTab) => {
    updateSong({
      ...song,
      defaultTab,
    });
  };

  return (
    <Popover>
      <PopoverButton
        as={Button}
        color="primary"
        isIcon
        ref={setReferenceElement}
        title="Settings"
        type="button"
        variant="outlined"
      >
        <IconSettings className="h-4 w-4" />
      </PopoverButton>
      <PopoverPanel
        ref={setPopperElement}
        style={styles.popper}
        {...attributes.popper}
        className="z-20 shadow-lg"
      >
        <Grid className="divide-slate-800 border-slate-800 bg-slate-900">
          {song.lyrics && <LyricsZoomPanel onZoomChange={onZoomChange} zoom={zoom} />}
          {isSheetMusicTabActive && onSheetMusicZoomChange && (
            <SheetMusicZoomPanel onZoomChange={onSheetMusicZoomChange} zoom={sheetMusicZoom} />
          )}
          <GridCell className="p-3">
            <Checkbox
              checked={showDrawingTools}
              label="Show drawing tools"
              onChange={(event) => setShowDrawingTools(event.target.checked)}
            />
          </GridCell>
          <GridCell className="p-3">
            <SelectField
              label="Default tab"
              onChange={(event) => handleDefaultTabChange(event.target.value as SongDefaultTab)}
              options={defaultTabOptions}
              value={song.defaultTab || 'auto'}
            />
            <Checkbox
              checked={hideEmptyTabs}
              className="mt-3"
              label="Hide empty tabs"
              onChange={(event) => setHideEmptyTabs(event.target.checked)}
            />
          </GridCell>
        </Grid>
      </PopoverPanel>
    </Popover>
  );
}
