import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { AnswerReviewScreen } from "@/features/results/answer-review-screen";

async function AnswerReview({ params }: Pick<PageProps<"/results/[id]/review">, "params">) {
  const { id } = await params;
  return <AnswerReviewScreen resultId={id} />;
}

export default function Page({ params }: PageProps<"/results/[id]/review">) {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading answer review" />}>
      <AnswerReview params={params} />
    </Suspense>
  );
}
