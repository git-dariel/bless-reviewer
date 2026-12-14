import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { AnswerReviewScreen } from "@/features/results/answer-review-screen";

export default function Page() {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading answer review" />}>
      <AnswerReviewScreen />
    </Suspense>
  );
}
