import { QuizScreen } from "@/features/quiz/quiz-screen";
export default async function Page({ params }: PageProps<"/quiz/[id]">) {
  const { id } = await params;
  return <QuizScreen attemptId={id} />;
}
