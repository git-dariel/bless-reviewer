import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { QuizScreen } from "@/features/quiz/quiz-screen";

async function Quiz({ params }: Pick<PageProps<"/quiz/[id]">, "params">) {
  const { id } = await params;
  return <QuizScreen attemptId={id} />;
}

export default function Page({ params }: PageProps<"/quiz/[id]">) {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading quiz" />}>
      <Quiz params={params} />
    </Suspense>
  );
}
