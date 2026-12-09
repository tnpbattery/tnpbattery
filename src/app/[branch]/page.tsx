import { notFound } from "next/navigation";
import { BranchExperience } from "@/components/branch/BranchExperience";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getBranchBySlug, listBatteries, toPublicBranch } from "@/lib/db";
import { isValidBranchSlug } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>;
}) {
  const { branch } = await params;
  if (!isValidBranchSlug(branch)) {
    return { title: "ไม่พบสาขา | ธนพัฒน์แบตเตอรี่" };
  }
  const record = getBranchBySlug(branch);
  if (!record) return { title: "ธนพัฒน์แบตเตอรี่" };
  return {
    title: `${record.name_th} — จองคิวเปลี่ยนแบตเตอรี่ออนไลน์`,
    description: record.tagline,
  };
}

export default async function BranchPage({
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

  const publicBranch = toPublicBranch(record);
  const batteries = listBatteries(branch, false);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader currentBranch={branch} />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <BranchExperience branch={publicBranch} batteries={batteries} />
      </main>
      <SiteFooter />
    </div>
  );
}

