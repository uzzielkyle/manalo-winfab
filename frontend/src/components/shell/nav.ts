import type { IconName } from "../ui/Icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  admin?: boolean;
  /** Shown as a bottom tab on mobile. */
  tab?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard", tab: true },
  { href: "/projects", label: "Projects", icon: "projects", tab: true },
  { href: "/customers", label: "Customers", icon: "customers", tab: true },
  { href: "/calculator", label: "Calculator", icon: "calculator", tab: true },
  { href: "/materials", label: "Materials", icon: "materials", admin: true },
  { href: "/frame-types", label: "Frame types", icon: "frames", admin: true },
  { href: "/layouts", label: "Layouts", icon: "layouts", admin: true },
  { href: "/settings", label: "Settings", icon: "settings" },
];
