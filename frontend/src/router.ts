import { lazy } from "solid-js";
import { createRouter } from "@solidjs/router";

export const Router = createRouter({
  routes: [
    { path: "/", component: lazy(() => import("./pages/Dashboard")) },
    { path: "/login", component: lazy(() => import("./pages/Login")) },
    { path: "/materials", component: lazy(() => import("./pages/Materials")) },
    { path: "/frame-types", component: lazy(() => import("./pages/FrameTypes")) },
    { path: "/customers", component: lazy(() => import("./pages/Customers")) },
    { path: "/projects", component: lazy(() => import("./pages/Projects")) },
    { path: "*404", component: lazy(() => import("./pages/NotFound")) },
  ],
});

export const { paths } = Router;
