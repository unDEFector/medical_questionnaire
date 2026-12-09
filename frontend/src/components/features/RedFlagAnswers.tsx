import type { SurveyDetail } from "@/types/api";

export function RedFlagAnswers({ survey }: { survey: SurveyDetail }) {
  const questions = new Map(survey.questions.map((question) => [question.key, question]));
  const answers = new Map(survey.answers.map((answer) => [answer.question_key, answer]));

  return (
    <ul className="space-y-3" aria-label="Вопросы с red flags">
      {survey.red_flags.map((key) => {
        const question = questions.get(key);
        const answer = answers.get(key);
        const option = question?.options.find((item) => item.value === answer?.value);

        return (
          <li key={key} className="rounded-xl border border-red-100 bg-white/80 p-4">
            <p className="text-sm font-medium leading-6 text-red-950">
              {question?.title ?? "Формулировка вопроса недоступна"}
            </p>
            <p className="mt-2 text-sm leading-6 text-red-800">
              <span className="text-red-600">Ответ пациента: </span>
              <strong>{option?.label ?? "—"}</strong>
            </p>
            {answer?.text_value && (
              <p className="mt-1 text-sm leading-6 text-red-800">
                <span className="text-red-600">Уточнение пациента: </span>
                {answer.text_value}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
