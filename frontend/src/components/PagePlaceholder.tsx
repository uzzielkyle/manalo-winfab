import type { JSX } from "@solidjs/web";

export default function PagePlaceholder(props: { title: string; children?: JSX.Element }) {
  return (
    <section class="space-y-4">
      <h1 class="text-2xl font-semibold">{props.title}</h1>
      <div class="card bg-base-100 border border-base-300">
        <div class="card-body text-base-content/70">{props.children ?? "Coming soon."}</div>
      </div>
    </section>
  );
}
