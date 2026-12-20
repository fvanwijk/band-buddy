import { GridCell } from '../../../settings/GridCell';
import { Slider } from '../../../ui/Slider';
import { ResetButton } from '../reset-button/ResetButton';
import { SettingHeading } from '../setting-heading/SettingHeading';

type ZoomSettingProps = {
  ariaLabel: string;
  heading: string;
  max: number;
  min: number;
  onZoomChange: (zoom: number) => void;
  resetTitle: string;
  zoom: number;
};

export function ZoomSetting({
  ariaLabel,
  heading,
  max,
  min,
  onZoomChange,
  resetTitle,
  zoom,
}: ZoomSettingProps) {
  return (
    <GridCell className="p-3">
      <SettingHeading
        resetButton={
          zoom !== 1 && <ResetButton onClick={() => onZoomChange(1)} title={resetTitle} />
        }
      >
        {heading}
      </SettingHeading>
      <Slider
        ariaLabel={ariaLabel}
        defaultValue={1}
        max={max}
        maxLabel={`${max}×`}
        min={min}
        minLabel={`${min}×`}
        onChange={(e) => onZoomChange(parseFloat(e.target.value))}
        step={0.05}
        value={zoom}
      />
      <p className="mt-2 text-center text-xs font-semibold text-brand-200">{zoom.toFixed(2)}×</p>
    </GridCell>
  );
}
