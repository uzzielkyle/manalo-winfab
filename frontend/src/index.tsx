import { render } from "@solidjs/web";
import { Router } from "./router";
import AppShell from "./components/shell/AppShell";
import "./index.css";

render(
  () => <Router>{(props) => <AppShell>{props.children}</AppShell>}</Router>,
  document.getElementById("root")!,
);
