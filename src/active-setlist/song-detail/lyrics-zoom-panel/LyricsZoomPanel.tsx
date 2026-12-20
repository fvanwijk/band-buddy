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
      max={2}
      min={0.75}
      onZoomChange={onZoomChange}
      resetTitle="Reset zoom to 1×"
      zoom={zoom}
    />
  );
}
