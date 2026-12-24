import { PortalShell } from "@/components/portal-shell";

export default function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalShell
      portalName="Owner"
      nav={[{ href: "/owner", label: "Overview" }]}
    >
      {children}
    </PortalShell>
  );
}
