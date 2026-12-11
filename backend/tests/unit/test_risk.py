import pytest
from src.schemas.survey import RiskLevel
from src.services.questionnaire import questions_for
from src.services.risk import calculate_baseline_risk


def low_answers() -> dict[str, int]:
    return {question.key: 0 for question in questions_for("baseline", "patient")}


def block_level(answers: dict[str, int], key: str) -> RiskLevel:
    risk = calculate_baseline_risk(answers, {})
    return next(block.level for block in risk.blocks if block.key == key)


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (0, RiskLevel.low),
        (1, RiskLevel.low),
        (2, RiskLevel.medium),
        (3, RiskLevel.high),
        (4, RiskLevel.high),
    ],
)
def test_symptom_scale_levels(value: int, expected: RiskLevel) -> None:
    answers = low_answers()
    answers["q01"] = value
    assert block_level(answers, "symptoms") == expected


@pytest.mark.parametrize("key", [f"q{number}" for number in range(12, 17)])
@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (0, RiskLevel.low),
        (1, RiskLevel.low),
        (2, RiskLevel.medium),
        (3, RiskLevel.high),
    ],
)
def test_eating_choice_levels(key: str, value: int, expected: RiskLevel) -> None:
    answers = low_answers()
    answers[key] = value
    assert block_level(answers, "eating") == expected


def test_food_avoidance_is_a_medium_factor() -> None:
    answers = low_answers()
    answers["q17"] = 1
    assert block_level(answers, "eating") == RiskLevel.medium


@pytest.mark.parametrize(
    ("key", "values"),
    [
        ("q18", [RiskLevel.low, RiskLevel.medium, RiskLevel.insufficient]),
        (
            "q19",
            [RiskLevel.low, RiskLevel.medium, RiskLevel.medium, RiskLevel.insufficient],
        ),
        ("q20", [RiskLevel.low, RiskLevel.medium, RiskLevel.high, RiskLevel.high]),
        ("q21", [RiskLevel.low, RiskLevel.high]),
        ("q22", [RiskLevel.low, RiskLevel.low, RiskLevel.medium, RiskLevel.high]),
    ],
)
def test_weight_and_nutrition_levels(key: str, values: list[RiskLevel]) -> None:
    for value, expected in enumerate(values):
        answers = low_answers()
        answers[key] = value
        assert block_level(answers, "weight") == expected


def test_unknown_weight_answer_does_not_hide_known_factors() -> None:
    answers = low_answers()
    answers["q18"] = 2
    assert calculate_baseline_risk(answers, {}).level == RiskLevel.insufficient

    answers["q20"] = 1
    assert calculate_baseline_risk(answers, {}).level == RiskLevel.medium

    answers["q21"] = 1
    assert calculate_baseline_risk(answers, {}).level == RiskLevel.high


def test_daily_life_preserves_individual_answers_and_uses_maximum() -> None:
    answers = low_answers()
    answers["q23"] = 1
    answers["q24"] = 2
    assert block_level(answers, "daily_life") == RiskLevel.medium

    answers["q24"] = 4
    risk = calculate_baseline_risk(answers, {})
    assert next(block for block in risk.blocks if block.key == "daily_life").level == RiskLevel.high
    assert risk.level == RiskLevel.high
    assert answers["q23"] == 1
    assert answers["q24"] == 4


def test_red_flags_stay_separate_from_risk_level() -> None:
    answers = low_answers()
    answers["q25"] = 1
    answers["q31"] = 1
    risk = calculate_baseline_risk(answers, {})
    assert risk.level == RiskLevel.low
    assert all(block.level == RiskLevel.low for block in risk.blocks)


def test_missing_answer_produces_insufficient_data() -> None:
    answers = low_answers()
    del answers["q07"]
    assert calculate_baseline_risk(answers, {}).level == RiskLevel.insufficient


def test_notices_include_patient_explanations() -> None:
    answers = low_answers()
    answers.update({"q17": 1, "q18": 1, "q21": 1})
    details = {
        "q17": "Молочные продукты",
        "q18": "Снизилась на 5 кг за 3 месяца",
        "q21": "Из-за тошноты",
    }
    risk = calculate_baseline_risk(answers, details)

    assert risk.level == RiskLevel.high
    assert [notice.question_key for notice in risk.notices] == ["q17", "q18", "q21"]
    assert [notice.detail for notice in risk.notices] == [
        "Молочные продукты",
        "Снизилась на 5 кг за 3 месяца",
        "Из-за тошноты",
    ]
    assert risk.notices[1].message == (
        "Сообщается о непреднамеренном снижении массы тела. " "Требуется уточнение величины и динамики."
    )
