export type NavigationItem = {
  href: string;
  label: string;
  exact?: boolean;
};

export type WorkspaceRole = "ADMIN" | "DONOR" | "RECIPIENT";

// Add public destinations only once the corresponding pages are functional.
export const publicNavigation: readonly NavigationItem[] = [
  { href: "/", label: "Home", exact: true },
  { href: "/requests", label: "Blood requests" },
  { href: "/about", label: "About", exact: true },
  { href: "/how-it-works", label: "How it works", exact: true },
];

export const roleNavigation: Record<WorkspaceRole, readonly NavigationItem[]> =
  {
    ADMIN: [
      { href: "/admin", label: "Overview", exact: true },
      { href: "/admin/users", label: "Users" },
      { href: "/admin/requests", label: "Blood requests" },
      { href: "/admin/audit-logs", label: "Audit logs" },
    ],
    DONOR: [
      { href: "/donor", label: "Overview", exact: true },
      { href: "/donor/history", label: "Donation history" },
      { href: "/donor/profile", label: "Profile & availability" },
    ],
    RECIPIENT: [
      { href: "/recipient", label: "Overview", exact: true },
      { href: "/recipient/requests", label: "My requests" },
      { href: "/recipient/payments", label: "Payments" },
      { href: "/recipient/profile", label: "Profile" },
    ],
  };

export const roleLabels: Record<WorkspaceRole, string> = {
  ADMIN: "Admin",
  DONOR: "Donor",
  RECIPIENT: "Recipient",
};

export function isNavigationActive(pathname: string, item: NavigationItem) {
  return (
    pathname === item.href ||
    (!item.exact && pathname.startsWith(`${item.href}/`))
  );
}
