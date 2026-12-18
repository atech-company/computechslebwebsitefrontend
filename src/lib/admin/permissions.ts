export const ADMIN_ROLES = ["owner", "manager", "editor", "fulfillment", "marketing", "developer"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const WORKSPACES = [
  "home",
  "orders",
  "products",
  "categories",
  "brands",
  "collections",
  "inventory",
  "customers",
  "discounts",
  "content",
  "theme",
  "code",
  "marketing",
  "channels",
  "analytics",
  "staff",
  "settings",
  "activity",
] as const;
export type Workspace = (typeof WORKSPACES)[number];

const access: Record<Workspace, readonly AdminRole[]> = {
  home: ADMIN_ROLES,
  orders: ["owner", "manager", "fulfillment"],
  products: ["owner", "manager"],
  categories: ["owner", "manager"],
  brands: ["owner", "manager"],
  collections: ["owner", "manager"],
  inventory: ["owner", "manager"],
  customers: ["owner", "manager", "fulfillment"],
  discounts: ["owner", "manager", "marketing"],
  content: ["owner", "editor", "developer"],
  theme: ["owner", "editor", "developer"],
  code: ["owner"],
  marketing: ["owner", "marketing"],
  channels: ["owner", "marketing"],
  analytics: ["owner", "manager", "marketing"],
  staff: ["owner"],
  settings: ["owner"],
  activity: ["owner", "manager"],
};

export function canAccess(role: AdminRole, workspace: Workspace) {
  return access[workspace].includes(role);
}

export function roleLabel(role: AdminRole) {
  const labels: Record<AdminRole, string> = {
    owner: "Owner",
    manager: "Manager",
    editor: "Content editor",
    fulfillment: "Fulfillment",
    marketing: "Marketing",
    developer: "Developer",
  };
  return labels[role];
}

export const ASSIGNABLE_ROLES = ["manager", "editor", "fulfillment", "marketing", "developer"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function isAssignableRole(role: string): role is AssignableRole {
  return (ASSIGNABLE_ROLES as readonly string[]).includes(role);
}
