import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RiskAssessment } from "@/types/api";
import { RiskAssessmentView } from "./RiskAssessmentView";

const risk: RiskAssessment = {
  level: "high",
  blocks: [
    { key: "symptoms", title: "Симптомы ЖКТ и аппетит", level: "low" },
    {
      key: "eating",
      title: "Пищевое поведение и изменения рациона",
      level: "medium",
    },
    { key: "weight", title: "Изменения массы тела и питания", level: "high" },
    {
      key: "daily_life",
      title: "Влияние симптомов на повседневную жизнь",
      level: "insufficient",
    },
  ],
  notices: [
    {
      question_key: "q18",
      message:
        "Сообщается о непреднамеренном снижении массы тела. Требуется уточнение величины и динамики.",
      detail_label: "На сколько кг снизилась масса тела?",
      detail: "На 5 кг",
    },
    {
      question_key: "q21",
      message: "Сообщается о периодах почти полного отсутствия питания более 24 часов.",
      detail_label: "По какой причине?",
      detail: "Из-за тошноты",
    },
  ],
};

describe("RiskAssessmentView", () => {
  it("shows overall risk, traffic-light blocks and patient explanations", () => {
    render(<RiskAssessmentView risk={risk} />);

    expect(
      screen.getByRole("heading", { name: "Предварительный уровень риска" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Уровни риска по блокам" })).toBeInTheDocument();
    expect(screen.getByText("Симптомы ЖКТ и аппетит")).toBeInTheDocument();
    expect(screen.getByText("Недостаточно данных для оценки")).toBeInTheDocument();
    expect(screen.getAllByText("Высокий риск")).toHaveLength(2);
    expect(screen.getByText("Средний риск")).toBeInTheDocument();
    expect(screen.getByText("Низкий риск")).toBeInTheDocument();
    expect(screen.getByText("На 5 кг")).toBeInTheDocument();
    expect(screen.getByText("Из-за тошноты")).toBeInTheDocument();
    expect(screen.getByText(/Красные флаги не изменяют эту категорию/)).toBeInTheDocument();
  });

  it("shows when a required explanation was not provided", () => {
    render(
      <RiskAssessmentView risk={{ ...risk, notices: [{ ...risk.notices[1], detail: "" }] }} />,
    );

    expect(screen.getByText("Не указано")).toBeInTheDocument();
  });
});
