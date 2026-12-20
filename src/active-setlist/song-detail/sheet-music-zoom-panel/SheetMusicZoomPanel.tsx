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
      max={1.5}
      min={0.25}
      onZoomChange={onZoomChange}
      resetTitle="Reset sheet music zoom to 1×"
      zoom={zoom}
    />
  );
}
