import { notFound, redirect } from "next/navigation";
import { BranchLoginForm } from "@/components/admin/BranchLoginForm";
import { canAccessBranch, getAdminSession } from "@/lib/auth";
import { getBranchBySlug, toPublicBranch } from "@/lib/db";
import { isValidBranchSlug } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BranchLoginPage({
  params,
}: {
  params: Promise<{ branch: string }>;
}) {
  const { branch } = await params;
  if (!isValidBranchSlug(branch)) {
    notFound();
  }

  const record = getBranchBySlug(branch);
  if (!record) {
    notFound();
  }

  const session = await getAdminSession();
  if (canAccessBranch(session, branch)) {
    redirect(`/${branch}/admin`);
  }

  return <BranchLoginForm branch={toPublicBranch(record)} />;
}

