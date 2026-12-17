import { formatCriticalityPinLabel } from '../../../lib/twin/twinMessage';
import type { CriticalityPin } from '../../../types/twin';
import { CriticalityPill } from '../CriticalityPill';

type TwinCriticalityPinsProps = {
  pins: CriticalityPin[];
  layerRef: (element: HTMLElement | null) => void;
  onPick: (pin: CriticalityPin) => void;
};

export function TwinCriticalityPins({ pins, layerRef, onPick }: TwinCriticalityPinsProps) {
  return (
    <div
      ref={layerRef}
      data-twin-criticality-pins
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {pins.map((pin) => (
        <button
          key={pin.key}
          type="button"
          data-criticality-pin={pin.key}
          aria-label={formatCriticalityPinLabel(pin.name, pin.criticality)}
          className="criticality-pin invisible"
          onClick={() => onPick(pin)}
        >
          <span className="criticality-pin__label">
            <span className="criticality-pin__name">{pin.name}</span>
            <CriticalityPill criticality={pin.criticality} />
          </span>
          <span aria-hidden className="criticality-pin__leader" />
          <span aria-hidden className="criticality-pin__dot" />
        </button>
      ))}
    </div>
  );
}
