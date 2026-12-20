import { LYRICS_ZOOM_RANGE } from '../../../schemas';
import { ZoomSetting } from '../zoom-setting/ZoomSetting';

type LyricsZoomPanelProps = {
  onZoomChange: (zoom: number) => void;
  zoom: number;
};

export function LyricsZoomPanel({ onZoomChange, zoom }: LyricsZoomPanelProps) {
  return (
    <ZoomSetting
      ariaLabel="Zoom"
      heading="Zoom lyrics"
      max={LYRICS_ZOOM_RANGE.max}
      min={LYRICS_ZOOM_RANGE.min}
      onZoomChange={onZoomChange}
      resetTitle="Reset zoom to 1×"
      zoom={zoom}
    />
  );
}
