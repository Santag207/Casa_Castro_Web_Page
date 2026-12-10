import { motion } from "framer-motion";

type Props<T extends string> = {
  /** Único por grupo, para que el indicador no salte entre grupos. */
  id: string;
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
};

export function Tabs<T extends string>({ id, label, options, value, onChange }: Props<T>) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="tabs__btn"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          {value === o.id && (
            <motion.span
              layoutId={`tab-${id}`}
              className="tabs__pill"
              transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
            />
          )}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
