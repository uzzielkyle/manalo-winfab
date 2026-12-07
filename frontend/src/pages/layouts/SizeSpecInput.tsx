import { Show } from "solid-js";
import type { SizeSpec } from "../../types";
import UnitInput from "../../components/ui/UnitInput";

/** Fixed value or "remaining space". */
export default function SizeSpecInput(props: { value: SizeSpec; label: string; onChange: (s: SizeSpec) => void }) {
  return (
    <div class="flex flex-wrap items-center gap-2">
      <select
        class="select w-40"
        aria-label={`${props.label} mode`}
        value={props.value.mode}
        onChange={(e) => props.onChange(e.currentTarget.value === "fixed" ? { mode: "fixed", mm: 600 } : { mode: "remaining" })}
      >
        <option value="remaining">Remaining space</option>
        <option value="fixed">Fixed size</option>
      </select>
      <Show when={props.value.mode === "fixed" ? props.value : null}>
        {(v) => (
          <div class="w-36">
            <UnitInput label={props.label} value={v().mm} min={1} onChange={(mm) => props.onChange({ mode: "fixed", mm })} />
          </div>
        )}
      </Show>
    </div>
  );
}
