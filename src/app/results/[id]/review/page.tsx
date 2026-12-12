import { AnswerReviewScreen } from "@/features/results/answer-review-screen";
export default async function Page({ params }: PageProps<"/results/[id]/review">) {
  const { id } = await params;
  return <AnswerReviewScreen resultId={id} />;
}
