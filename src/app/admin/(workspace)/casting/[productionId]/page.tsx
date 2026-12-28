import { notFound } from "next/navigation";
import { BoardClient } from "@/components/admin/casting/BoardClient";
import { requireAdmin } from "@/lib/auth";
import { getBoard, getProfileChoices } from "@/lib/casting-server";

export const dynamic = "force-dynamic";

export default async function CastingBoardPage({ params }: { params: Promise<{ productionId: string }> }) {
  await requireAdmin();
  const [board, profiles] = await Promise.all([getBoard((await params).productionId), getProfileChoices()]);
  if (!board) notFound();
  const { id, title, published, casting } = board.production;
  return <BoardClient production={{ id, title, published, roles: casting.roles }} candidates={board.candidates} profiles={profiles} />;
}
