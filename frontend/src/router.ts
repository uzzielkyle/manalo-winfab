import { lazy } from "solid-js";
import { createRouter } from "@solidjs/router";

export const Router = createRouter({
  routes: [
    { path: "/login", component: lazy(() => import("./pages/Login")) },
    { path: "/", component: lazy(() => import("./pages/Dashboard")) },
    { path: "/customers", component: lazy(() => import("./pages/customers/CustomersPage")) },
    { path: "/projects", component: lazy(() => import("./pages/projects/ProjectsPage")) },
    { path: "/projects/new", component: lazy(() => import("./pages/projects/ProjectEditorPage")) },
    { path: "/projects/:id", component: lazy(() => import("./pages/projects/ProjectEditorPage")) },
    { path: "/projects/:id/print", component: lazy(() => import("./pages/projects/QuotationPrintPage")) },
    { path: "/calculator", component: lazy(() => import("./pages/calculator/CalculatorPage")) },
    { path: "/materials", component: lazy(() => import("./pages/materials/MaterialsPage")) },
    { path: "/frame-types", component: lazy(() => import("./pages/frames/FrameTypesPage")) },
    { path: "/frame-types/new", component: lazy(() => import("./pages/frames/FrameTypeEditorPage")) },
    { path: "/frame-types/:id", component: lazy(() => import("./pages/frames/FrameTypeEditorPage")) },
    { path: "/layouts", component: lazy(() => import("./pages/layouts/LayoutsPage")) },
    { path: "/layouts/new", component: lazy(() => import("./pages/layouts/LayoutEditorPage")) },
    { path: "/layouts/:id", component: lazy(() => import("./pages/layouts/LayoutEditorPage")) },
    { path: "/settings", component: lazy(() => import("./pages/settings/SettingsPage")) },
    { path: "*404", component: lazy(() => import("./pages/NotFound")) },
  ],
});

export const { paths } = Router;
