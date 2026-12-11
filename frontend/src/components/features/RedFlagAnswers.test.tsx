import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SurveyDetail, SurveyQuestion } from "@/types/api";
import { RedFlagAnswers } from "./RedFlagAnswers";

const yesNoOptions = [
  { value: 0, label: "Нет" },
  { value: 1, label: "Да" },
];

function question(key: string, title: string): SurveyQuestion {
  return {
    key,
    section: "Red flags",
    title,
    kind: "boolean",
    options: yesNoOptions,
    detail_label: null,
    respondent: "patient",
    required: true,
  };
}

const survey: SurveyDetail = {
  id: "survey-1",
  patient_public_id: "P-000001",
  kind: "baseline",
  status: "completed",
  due_date: null,
  baseline_weight_kg: 80,
  questions: [
    question(
      "q25",
      "За последние 7 дней были ли эпизоды рвоты или невозможность удерживать обычное количество жидкости?",
    ),
    question(
      "q26",
      "Были ли эпизоды, когда вы не могли нормально есть или пить из-за выраженных симптомов со стороны ЖКТ?",
    ),
    question("q01", "Тошнота"),
  ],
  answers: [
    { question_key: "q25", value: 1, text_value: "" },
    { question_key: "q26", value: 1, text_value: "Не могла пить в течение дня" },
    { question_key: "q01", value: 1, text_value: "" },
  ],
  red_flags: ["q25", "q26"],
  risk: null,
};

describe("RedFlagAnswers", () => {
  it("shows flagged questions and patient answers instead of question keys", () => {
    render(<RedFlagAnswers survey={survey} />);

    expect(screen.getByRole("list", { name: "Вопросы с red flags" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "За последние 7 дней были ли эпизоды рвоты или невозможность удерживать обычное количество жидкости?",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Были ли эпизоды, когда вы не могли нормально есть или пить из-за выраженных симптомов со стороны ЖКТ?",
      ),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Ответ пациента:/)).toHaveLength(2);
    expect(screen.getAllByText("Да")).toHaveLength(2);
    expect(screen.getByText("Не могла пить в течение дня")).toBeInTheDocument();
    expect(screen.queryByText("q25")).not.toBeInTheDocument();
    expect(screen.queryByText("q26")).not.toBeInTheDocument();
    expect(screen.queryByText("Тошнота")).not.toBeInTheDocument();
  });
});
