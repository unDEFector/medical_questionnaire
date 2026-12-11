from collections.abc import Iterable, Mapping

from src.models.survey import Survey, SurveyKind, SurveyStatus
from src.schemas.survey import RiskAssessment, RiskBlock, RiskLevel, RiskNotice

AnswerValue = int | str | None
Answers = Mapping[str, AnswerValue]

STANDARD_CHOICE_LEVELS = {
    0: RiskLevel.low,
    1: RiskLevel.low,
    2: RiskLevel.medium,
    3: RiskLevel.high,
}
WEIGHT_CHANGE_LEVELS = {
    0: RiskLevel.low,
    1: RiskLevel.medium,
    2: RiskLevel.insufficient,
}
APPETITE_CHANGE_LEVELS = {
    0: RiskLevel.low,
    1: RiskLevel.medium,
    2: RiskLevel.medium,
    3: RiskLevel.insufficient,
}
MEAL_COUNT_LEVELS = {
    0: RiskLevel.low,
    1: RiskLevel.medium,
    2: RiskLevel.high,
    3: RiskLevel.high,
}
BINARY_LEVELS = {0: RiskLevel.low, 1: RiskLevel.high}
AVOIDANCE_LEVELS = {0: RiskLevel.low, 1: RiskLevel.medium}


def _answer_value(answers: Answers, key: str) -> int | None:
    value = answers.get(key)
    return value if isinstance(value, int) and not isinstance(value, bool) else None


def _scale_level(value: int | None) -> RiskLevel:
    if value is None or not 0 <= value <= 4:
        return RiskLevel.insufficient
    if value <= 1:
        return RiskLevel.low
    if value == 2:
        return RiskLevel.medium
    return RiskLevel.high


def _choice_level(value: int | None, levels: Mapping[int, RiskLevel]) -> RiskLevel:
    if value is None:
        return RiskLevel.insufficient
    return levels.get(value, RiskLevel.insufficient)


def _combine(levels: Iterable[RiskLevel]) -> RiskLevel:
    result = tuple(levels)
    if RiskLevel.high in result:
        return RiskLevel.high
    if RiskLevel.medium in result:
        return RiskLevel.medium
    if not result or RiskLevel.insufficient in result:
        return RiskLevel.insufficient
    return RiskLevel.low


def calculate_baseline_risk(answers: Answers, details: Mapping[str, str]) -> RiskAssessment:
    symptoms = _combine(_scale_level(_answer_value(answers, f"q{number:02}")) for number in range(1, 12))
    eating = _combine(
        [
            *(
                _choice_level(_answer_value(answers, f"q{number}"), STANDARD_CHOICE_LEVELS)
                for number in range(12, 17)
            ),
            _choice_level(_answer_value(answers, "q17"), AVOIDANCE_LEVELS),
        ]
    )
    weight = _combine(
        [
            _choice_level(_answer_value(answers, "q18"), WEIGHT_CHANGE_LEVELS),
            _choice_level(_answer_value(answers, "q19"), APPETITE_CHANGE_LEVELS),
            _choice_level(_answer_value(answers, "q20"), MEAL_COUNT_LEVELS),
            _choice_level(_answer_value(answers, "q21"), BINARY_LEVELS),
            _choice_level(_answer_value(answers, "q22"), STANDARD_CHOICE_LEVELS),
        ]
    )
    daily_life = _combine(_scale_level(_answer_value(answers, f"q{number}")) for number in range(23, 25))
    blocks = [
        RiskBlock(key="symptoms", title="Симптомы ЖКТ и аппетит", level=symptoms),
        RiskBlock(key="eating", title="Пищевое поведение и изменения рациона", level=eating),
        RiskBlock(key="weight", title="Изменения массы тела и питания", level=weight),
        RiskBlock(key="daily_life", title="Влияние симптомов на повседневную жизнь", level=daily_life),
    ]
    notices = []
    if _answer_value(answers, "q17") == 1:
        notices.append(
            RiskNotice(
                question_key="q17",
                message="Пациент сообщает об избегании отдельных продуктов.",
                detail_label="Какие продукты?",
                detail=details.get("q17", "").strip(),
            )
        )
    if _answer_value(answers, "q18") == 1:
        notices.append(
            RiskNotice(
                question_key="q18",
                message=(
                    "Сообщается о непреднамеренном снижении массы тела. "
                    "Требуется уточнение величины и динамики."
                ),
                detail_label="На сколько кг снизилась масса тела?",
                detail=details.get("q18", "").strip(),
            )
        )
    if _answer_value(answers, "q21") == 1:
        notices.append(
            RiskNotice(
                question_key="q21",
                message=(
                    "Сообщается о периодах почти полного отсутствия питания "
                    "или невозможности нормально питаться более 24 часов."
                ),
                detail_label="По какой причине?",
                detail=details.get("q21", "").strip(),
            )
        )
    return RiskAssessment(
        level=_combine(block.level for block in blocks),
        blocks=blocks,
        notices=notices,
    )


def survey_risk(survey: Survey) -> RiskAssessment | None:
    if survey.kind != SurveyKind.baseline or survey.status != SurveyStatus.completed:
        return None
    answers = {answer.question_key: answer.value for answer in survey.answers}
    details = {answer.question_key: answer.text_value for answer in survey.answers}
    return calculate_baseline_risk(answers, details)
