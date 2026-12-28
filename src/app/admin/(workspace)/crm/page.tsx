import { AdminShell } from "@/components/admin/AdminShell";
import { CRMClient } from "@/components/admin/os/CRMClient";
import { getAdminCRMContacts } from "@/lib/admin-os-server";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  await requireAdmin();
  return (
    <AdminShell title="Clients">
      <CRMClient contacts={await getAdminCRMContacts()} />
    </AdminShell>
  );
}
