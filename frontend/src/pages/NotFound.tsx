import PagePlaceholder from "../components/PagePlaceholder";

export default function NotFound() {
  return (
    <PagePlaceholder title="Page not found">
      <a href="/" class="btn btn-primary">
        Back to dashboard
      </a>
    </PagePlaceholder>
  );
}
