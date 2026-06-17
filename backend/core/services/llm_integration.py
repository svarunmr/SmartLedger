import json
import re

from .gemini_client import generate_gemini_json, get_configured_model


def generate_gemini_response(
    prompt,
    *,
    api_key=None,
    expect_json=True,
    fallback=None,
    timeout_seconds=20,
    retries=1,
):
    # api_key is kept for backward-compatible callers; Gemini config is
    # centralized through Django settings.
    if api_key == "":
        return {
            "success": False,
            "text": None,
            "json": None,
            "ai_available": False,
            "fallback_used": True,
            "message": "Gemini API key is not configured.",
            "content": "",
            "model": get_configured_model(),
            "error_type": "configuration",
            "error_message": "GEMINI_API_KEY is not configured.",
            **(fallback or {}),
        }

    if expect_json:
        result = generate_gemini_json(
            prompt,
            fallback=fallback,
            timeout_seconds=timeout_seconds,
            retries=retries,
        )
        for key, value in (fallback or {}).items():
            result.setdefault(key, value)
        return result

    from .gemini_client import generate_gemini_text

    result = generate_gemini_text(
        prompt,
        timeout_seconds=timeout_seconds,
        retries=retries,
    )
    for key, value in (fallback or {}).items():
        result.setdefault(key, value)
    return result


def _fallback_sip(age, monthly_income, monthly_expenses, risk_tolerance, horizon):
    surplus = max(float(monthly_income) - float(monthly_expenses), 0)
    multiplier = 0.2
    if age < 30:
        multiplier += 0.05
    if str(risk_tolerance).lower() == "high":
        multiplier += 0.05
    if horizon >= 10:
        multiplier += 0.05
    return max(0, round((surplus * multiplier) / 500) * 500)


def _extract_amount(value, fallback):
    if isinstance(value, (int, float)):
        return max(0, int(value))
    match = re.search(r"\d+(?:,\d+)*", str(value or ""))
    return int(match.group(0).replace(",", "")) if match else fallback


def get_sip_recommendation(
    age,
    profession,
    monthly_income,
    monthly_expenses,
    risk_tolerance,
    investment_horizon,
    investment_goal,
):
    amount = _fallback_sip(
        age,
        monthly_income,
        monthly_expenses,
        risk_tolerance,
        investment_horizon,
    )
    fallback = {
        "amount": amount,
        "reasoning": (
            f"Monthly surplus is INR {max(float(monthly_income) - float(monthly_expenses), 0):,.0f}. "
            f"The fallback SIP amount uses age, {risk_tolerance} risk tolerance, "
            f"and a {investment_horizon}-year horizon."
        ),
        "fund_suggestions": (
            "Use the Investment Planner recommendations to select funds for this SIP."
        ),
        "risk_assessment": (
            f"{risk_tolerance} risk profile for {investment_goal}."
        ),
        "deterministic_insights": [
            f"Suggested SIP: INR {amount:,.0f}",
            f"Goal: {investment_goal}",
            f"Horizon: {investment_horizon} years",
        ],
    }
    prompt = f"""
Return strict JSON for an Indian mutual fund SIP recommendation.
Keys: amount, reasoning, fund_suggestions, risk_assessment.
Profile:
- Age: {age}
- Profession: {profession}
- Monthly income INR: {monthly_income}
- Monthly expenses INR: {monthly_expenses}
- Risk tolerance: {risk_tolerance}
- Horizon years: {investment_horizon}
- Goal: {investment_goal}
Recommend an affordable SIP amount and explain the risk-return tradeoff.
"""
    result = generate_gemini_response(prompt, fallback=fallback)
    result["amount"] = _extract_amount(result.get("amount"), amount)
    for key, value in fallback.items():
        result.setdefault(key, value)
    return result


def explain_recommendations_with_gemini(recommendations, profile):
    fallback = {
        "explanations": [
            {
                "scheme_name": item.get("scheme_name") or "Unnamed Fund",
                "explanation": item.get("recommendation_reason", ""),
            }
            for item in recommendations
        ],
        "deterministic_insights": [
            "Recommendation explanations use return, volatility, expense ratio, and risk fit."
        ],
    }
    compact_funds = [
        {
            "scheme_name": item.get("scheme_name"),
            "category": item.get("category"),
            "risk_level": item.get("risk_level"),
            "returns_3yr": item.get("returns_3yr"),
            "returns_5yr": item.get("returns_5yr"),
            "sd": item.get("sd"),
            "expense_ratio": item.get("expense_ratio"),
            "rating": item.get("rating"),
        }
        for item in recommendations
    ]
    prompt = f"""
Return strict JSON with key "explanations".
"explanations" must be an array of objects:
{{"scheme_name": "...", "explanation": "specific one sentence"}}

User profile:
{json.dumps(profile, indent=2)}

Recommended funds:
{json.dumps(compact_funds, indent=2)}

Each explanation must mention why the fund fits the user's risk/horizon and
reference actual metrics such as return, volatility/sd, expense ratio, category,
or rating. Avoid generic text.
"""
    return generate_gemini_response(prompt, fallback=fallback)


def get_portfolio_optimization(
    recommended_funds,
    risk_tolerance,
    investment_horizon,
    investment_goal,
):
    return {
        "ai_available": False,
        "fallback_used": True,
        "allocation": [],
        "explanation": (
            "Portfolio optimization is handled by the deterministic optimizer."
        ),
        "expected_return": "0",
    }
