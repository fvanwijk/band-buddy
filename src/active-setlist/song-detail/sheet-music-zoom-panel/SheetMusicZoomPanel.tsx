import { SHEET_MUSIC_ZOOM_RANGE } from '../../../schemas';
import { ZoomSetting } from '../zoom-setting/ZoomSetting';

type SheetMusicZoomPanelProps = {
  onZoomChange: (zoom: number) => void;
  zoom: number;
};

export function SheetMusicZoomPanel({ onZoomChange, zoom }: SheetMusicZoomPanelProps) {
  return (
    <ZoomSetting
      ariaLabel="Sheet music zoom"
      heading="Zoom sheet music"
      max={SHEET_MUSIC_ZOOM_RANGE.max}
      min={SHEET_MUSIC_ZOOM_RANGE.min}
      onZoomChange={onZoomChange}
      resetTitle="Reset sheet music zoom to 1×"
      zoom={zoom}
    />
  );
}
