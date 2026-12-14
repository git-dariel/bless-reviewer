import { Suspense } from "react";
import { RouteScreenSkeleton } from "@/components/shared/page-primitives";
import { ReviewerScreen } from "@/features/reviewers/reviewer-screen";

async function Reviewer({ params }: Pick<PageProps<"/reviewers/[id]">, "params">) {
  const { id } = await params;
  return <ReviewerScreen reviewerId={id} />;
}

export default function Page({ params }: PageProps<"/reviewers/[id]">) {
  return (
    <Suspense fallback={<RouteScreenSkeleton label="Loading reviewer" />}>
      <Reviewer params={params} />
    </Suspense>
  );
}
