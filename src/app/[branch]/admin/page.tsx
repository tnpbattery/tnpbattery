import { notFound, redirect } from "next/navigation";
import { BranchAdminDashboard } from "@/components/admin/BranchAdminDashboard";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { isValidBranchSlug } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BranchAdminPage({
  params,
}: {
  params: Promise<{ branch: string }>;
}) {
  const { branch } = await params;
  if (!isValidBranchSlug(branch)) {
    notFound();
  }

  const session = await getAdminSession();
  if (!canAccessBranch(session, branch)) {
    redirect(`/${branch}/login`);
  }

  return <BranchAdminDashboard branchSlug={branch} />;
}

