import { prefs } from "../../stores/prefs";
import { formatValue, parseLength } from "../../lib/calc/units";

/**
 * Length input in the selected unit. Value in/out is always mm.
 * Commits on change (blur/enter); invalid text reverts.
 */
export default function UnitInput(props: {
  value: number;
  onChange: (mm: number) => void;
  min?: number;
  allowNegative?: boolean;
  class?: string;
  label?: string;
  required?: boolean;
}) {
  const shown = () => formatValue(props.value, prefs().unit, prefs().inch_format);
  return (
    <label class={["input w-full", props.class]}>
      <input
        type="text"
        inputmode="decimal"
        aria-label={props.label}
        required={props.required}
        value={shown()}
        onChange={(e) => {
          const mm = parseLength(e.currentTarget.value, prefs().unit);
          const ok = mm !== null && (props.allowNegative || mm >= (props.min ?? 0));
          if (ok) props.onChange(mm);
          e.currentTarget.value = ok ? formatValue(mm, prefs().unit, prefs().inch_format) : shown();
        }}
      />
      <span class="text-base-content/60">{prefs().unit}</span>
    </label>
  );
}
