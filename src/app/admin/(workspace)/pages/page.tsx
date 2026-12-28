import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { WorkspaceChrome } from "@/components/admin/os/WorkspaceFrame";
import { ADMIN_PAGE_EDITORS } from "@/config/admin-nav";

export default function AdminPagesPage() {
  return (
    <AdminShell title="Pages">
      <WorkspaceChrome title="Pages" description="Pick a page to change its words and pictures.">
        <ul className="border-t border-cream">
          {ADMIN_PAGE_EDITORS.map((page) => (
            <li key={page.href} className="flex items-center gap-6 border-b border-stone">
              <Link href={page.href} className="group grid min-w-0 flex-1 gap-1 py-5 sm:grid-cols-[18rem_1fr] sm:items-baseline">
                <span className="font-display text-2xl group-hover:underline group-hover:underline-offset-4 md:text-3xl">
                  {page.label}
                </span>
                <span className="text-sm text-fog">{page.desc}</span>
              </Link>
              {page.view ? (
                <a href={page.view} target="_blank" rel="noreferrer" className="shrink-0 text-sm underline underline-offset-4">
                  See it
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </WorkspaceChrome>
    </AdminShell>
  );
}
