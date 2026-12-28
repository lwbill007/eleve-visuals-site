import { Suspense } from "react";
import ApplicationsClient from "./ApplicationsClient";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";

export default function AdminApplicationsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton rows={8} />}>
      <ApplicationsClient />
    </Suspense>
  );
}
