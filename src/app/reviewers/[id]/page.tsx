import { ReviewerScreen } from "@/features/reviewers/reviewer-screen";
export default async function Page({ params }: PageProps<"/reviewers/[id]">) {
  const { id } = await params;
  return <ReviewerScreen reviewerId={id} />;
}
