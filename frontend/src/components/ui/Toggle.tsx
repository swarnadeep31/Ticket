import { useState } from 'react';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

/** An on/off switch whose thumb travels with a small overshoot (Transitions.dev toggle). */
export function Toggle({ checked, onChange, label }: ToggleProps) {
  // Only animate after the first interaction, so the initial state doesn't play a transition.
  const [touched, setTouched] = useState(false);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-on={checked}
      onClick={() => {
        setTouched(true);
        onChange(!checked);
      }}
      className={`t-toggle relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${
        touched ? 'is-init' : ''
      } ${checked ? 'bg-mint' : 'bg-ink/20'}`}
    >
      <span className="t-toggle-thumb block h-5 w-5 rounded-full bg-white shadow" />
    </button>
  );
}
