import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { ResultsScreen } from "@/features/results/results-screen";

async function Result({ params }: Pick<PageProps<"/results/[id]">, "params">) {
  const { id } = await params;
  return <ResultsScreen resultId={id} />;
}

export default function Page({ params }: PageProps<"/results/[id]">) {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading quiz result" />}>
      <Result params={params} />
    </Suspense>
  );
}
