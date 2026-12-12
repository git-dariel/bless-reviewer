import { ResultsScreen } from "@/features/results/results-screen";
export default async function Page({ params }: PageProps<"/results/[id]">) {
  const { id } = await params;
  return <ResultsScreen resultId={id} />;
}
