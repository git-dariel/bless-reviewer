import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { QuizScreen } from "@/features/quiz/quiz-screen";

export default function Page() {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading quiz" />}>
      <QuizScreen />
    </Suspense>
  );
}
