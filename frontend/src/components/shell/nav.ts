import type { IconName } from "../ui/Icon";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
}

export interface NavGroup {
  label: string;
  /** Only visible to Admin. */
  admin?: boolean;
  items: NavItem[];
}

/** Settings is not here: the sidebar adds it at the bottom; the topbar keeps it in the account menu only. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/", label: "Dashboard", icon: "dashboard" },
      { href: "/projects", label: "Projects", icon: "projects" },
      { href: "/customers", label: "Customers", icon: "customers" },
      { href: "/calculator", label: "Calculator", icon: "calculator" },
    ],
  },
  {
    label: "Catalog",
    admin: true,
    items: [
      { href: "/materials", label: "Materials", icon: "materials" },
      { href: "/frame-types", label: "Frame types", icon: "frames" },
      { href: "/layouts", label: "Layouts", icon: "layouts" },
    ],
  },
];

export const visibleGroups = (admin: boolean) => NAV_GROUPS.filter((g) => !g.admin || admin);
