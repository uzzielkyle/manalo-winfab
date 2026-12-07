import { createMemo, createSignal, For, onFlush, refresh, Show } from "solid-js";
import { resetDemoData } from "../../api/demo";
import { settingsApi } from "../../api/settings";
import type { AppSettings, Unit } from "../../types";
import { Card, Field, PageHeader } from "../../components/ui/Bits";
import { confirmAction, toast } from "../../components/ui/Feedback";
import { Async } from "../../components/ui/States";
import { UNITS } from "../../lib/calc/units";
import { errorMessage, len, money } from "../../lib/format";
import { prefs, setPrefs, type Prefs } from "../../stores/prefs";
import { isAdmin } from "../../stores/session";

function Choice<T extends string>(props: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div class="join flex-wrap" role="radiogroup" aria-label={props.label}>
      <For each={props.options}>
        {(o) => (
          <button
            type="button"
            role="radio"
            aria-checked={props.value === o.value ? "true" : "false"}
            class={["btn join-item", props.value === o.value ? "btn-primary" : "btn-outline"]}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        )}
      </For>
    </div>
  );
}

export default function SettingsPage() {
  const settings = createMemo(() => settingsApi.get());
  return (
    <>
      <PageHeader title="Settings" />
      <div class="space-y-6">
        <Card title="Display" actions={<span class="text-sm text-base-content/60">Saved in this browser</span>}>
          <div class="grid gap-6 lg:grid-cols-2">
            <Field label="Units" hint={`Example: 1500 mm shows as ${len(1500)}. All values are stored in mm.`}>
              <Choice label="Units" options={UNITS.map((u) => ({ value: u.value, label: u.label }))} value={prefs().unit} onChange={(unit: Unit) => setPrefs({ unit })} />
            </Field>
            <Show when={prefs().unit === "in"}>
              <Field label="Inch format">
                <Choice<Prefs["inch_format"]>
                  label="Inch format"
                  options={[
                    { value: "fraction", label: "Fraction (1/16)" },
                    { value: "decimal", label: "Decimal (0.01)" },
                  ]}
                  value={prefs().inch_format}
                  onChange={(inch_format) => setPrefs({ inch_format })}
                />
              </Field>
            </Show>
            <Field label="Currency display" hint={`Example: ${money(12500)}`}>
              <Choice<Prefs["currency_display"]>
                label="Currency display"
                options={[
                  { value: "symbol", label: "₱ symbol" },
                  { value: "code", label: "PHP code" },
                ]}
                value={prefs().currency_display}
                onChange={(currency_display) => setPrefs({ currency_display })}
              />
            </Field>
            <Field label="Theme">
              <Choice<Prefs["theme"]>
                label="Theme"
                options={[
                  { value: "winfab", label: "Light" },
                  { value: "winfab-dark", label: "Dark" },
                ]}
                value={prefs().theme}
                onChange={(theme) => setPrefs({ theme })}
              />
            </Field>
            <Field label="Navigation on desktop" hint="On phones, the bottom tabs are always used.">
              <Choice<Prefs["nav_mode"]>
                label="Navigation layout"
                options={[
                  { value: "sidebar", label: "Sidebar" },
                  { value: "topbar", label: "Top navbar" },
                ]}
                value={prefs().nav_mode}
                onChange={(nav_mode) => setPrefs({ nav_mode })}
              />
            </Field>
          </div>
        </Card>

        <Async label="Loading business info...">
          <BusinessInfo settings={settings()} onSaved={() => refresh(settings)} />
        </Async>

        <Card title="Demo data">
          <p class="text-base-content/70">Restores all sample customers, projects, materials, frame types and layouts. Your changes in this browser will be lost.</p>
          <div>
            <ResetButton />
          </div>
        </Card>
      </div>
    </>
  );
}

function BusinessInfo(props: { settings: AppSettings; onSaved: () => void }) {
  const [form, setForm] = createSignal(() => ({ ...props.settings }));
  const [busy, setBusy] = createSignal(false);
  const text = (key: "business_name" | "address" | "phone" | "email" | "prepared_by" | "quote_terms") => ({
    value: form()[key],
    disabled: !isAdmin(),
    onInput: (e: InputEvent & { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => setForm((f) => ({ ...f, [key]: e.currentTarget.value })),
  });

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await settingsApi.update(form());
      onFlush(() => toast("Business info saved"));
      props.onSaved();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <Card title="Business info for quotations" actions={<span class="badge badge-warning">Placeholders</span>}>
        <Show when={!isAdmin()}>
          <p class="text-sm text-base-content/70">Only the Admin can edit these.</p>
        </Show>
        <div class="grid gap-4 md:grid-cols-2">
          <Field label="Business name">
            <input class="input w-full" {...text("business_name")} />
          </Field>
          <Field label="Prepared by">
            <input class="input w-full" {...text("prepared_by")} />
          </Field>
          <Field label="Address" class="md:col-span-2">
            <input class="input w-full" {...text("address")} />
          </Field>
          <Field label="Phone">
            <input class="input w-full" {...text("phone")} />
          </Field>
          <Field label="Email">
            <input class="input w-full" {...text("email")} />
          </Field>
          <Field label="Quotation valid for (days)">
            <input
              class="input w-full"
              type="number"
              min="1"
              disabled={!isAdmin()}
              value={form().quote_validity_days}
              onChange={(e) => setForm((f) => ({ ...f, quote_validity_days: Math.max(1, Math.round(Number(e.currentTarget.value) || 1)) }))}
            />
          </Field>
          <Field label="Logo" hint="Uses the Manalo logo for now. Upload comes with the backend.">
            <img src="/logo.png" alt="Current logo" class="h-14 w-14 object-contain" />
          </Field>
          <Field label="Terms and conditions" class="md:col-span-2">
            <textarea class="textarea w-full" rows="3" {...text("quote_terms")} />
          </Field>
        </div>
        <Show when={isAdmin()}>
          <div>
            <button type="submit" class="btn btn-primary" disabled={busy()}>
              {busy() ? <span class="loading loading-spinner" /> : "Save business info"}
            </button>
          </div>
        </Show>
      </Card>
    </form>
  );
}

function ResetButton() {
  const [busy, setBusy] = createSignal(false);
  const reset = async () => {
    const ok = await confirmAction({ title: "Reset demo data?", message: "All data in this browser goes back to the sample data. This cannot be undone.", confirmLabel: "Reset data" });
    if (!ok) return;
    setBusy(true);
    await resetDemoData();
    // Reload so every screen reads the restored data.
    window.location.assign("/");
  };
  return (
    <button type="button" class="btn btn-error btn-outline" disabled={busy()} onClick={reset}>
      {busy() ? <span class="loading loading-spinner" /> : "Reset demo data"}
    </button>
  );
}
