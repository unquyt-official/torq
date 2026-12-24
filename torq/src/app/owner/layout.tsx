import { PortalShell, type NavItem } from "@/components/portal-shell";

const NAV: NavItem[] = [
  { href: "/owner", label: "Overview", icon: "home" },
  { href: "/owner/members", label: "Members", icon: "members" },
  { href: "/owner/trainers", label: "Trainers", icon: "trainers" },
  { href: "/owner/plans", label: "Plans", icon: "plans" },
];

export default function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalShell portalName="Owner" nav={NAV}>
      {children}
    </PortalShell>
  );
}
