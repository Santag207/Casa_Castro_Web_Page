import { Minus, Plus } from "lucide-react";

type Props = {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max: number;
  onChange: (v: number) => void;
};

export function Counter({ label, hint, value, min = 0, max, onChange }: Props) {
  return (
    <div className="counter">
      <div>
        <strong>{label}</strong>
        {hint && <span>{hint}</span>}
      </div>
      <div className="counter__controls">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={`Menos ${label.toLowerCase()}`}
        >
          <Minus size={16} />
        </button>
        <output aria-live="polite">{value}</output>
        <button
          type="button"
          className="icon-btn"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`Más ${label.toLowerCase()}`}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
