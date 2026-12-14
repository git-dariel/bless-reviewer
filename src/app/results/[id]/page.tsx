import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { ResultsScreen } from "@/features/results/results-screen";

export default function Page() {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading quiz result" />}>
      <ResultsScreen />
    </Suspense>
  );
}
