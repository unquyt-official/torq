import { PortalShell } from "@/components/portal-shell";

const NAV = [
  { href: "/owner", label: "Overview" },
  { href: "/owner/members", label: "Members" },
  { href: "/owner/trainers", label: "Trainers" },
  { href: "/owner/plans", label: "Plans" },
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
