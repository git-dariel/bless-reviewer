import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { ReviewerScreen } from "@/features/reviewers/reviewer-screen";

export default function Page() {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading reviewer" />}>
      <ReviewerScreen />
    </Suspense>
  );
}
