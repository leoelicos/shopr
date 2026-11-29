import { Icon } from './Icon';
import './QuantityStepper.css';

type Props = {
  value: number;
  max: number;
  min?: number;
  label: string;
  onChange: (next: number) => void;
};

/** Accessible −/+ stepper: real buttons, a labelled group and a visible value. */
export function QuantityStepper({ value, max, min = 1, label, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={`Quantity for ${label}`}>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${label}`}
      >
        <Icon name="minus" size={16} />
      </button>
      {/* Plain text (not <output>): changes are announced once, by the app-wide live region. */}
      <span className="stepper-value mono">{value}</span>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${label}`}
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
