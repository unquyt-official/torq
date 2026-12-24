import { PortalShell } from "@/components/portal-shell";

export default function TrainerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PortalShell
      portalName="Trainer"
      nav={[{ href: "/trainer", label: "My clients" }]}
    >
      {children}
    </PortalShell>
  );
}
