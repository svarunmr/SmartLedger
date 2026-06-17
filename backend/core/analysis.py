from core.services.llm_integration import generate_gemini_response


def transaction_analysis(api_key, current_transactions, previous_transactions=None):
    if not current_transactions:
        return {
            "ai_available": False,
            "fallback_used": True,
            "error": "No transactions found for selected month.",
            "suggestion": "Try selecting a different month.",
            "deterministic_insights": [],
        }

    comparison_context = ""
    if previous_transactions:
        comparison_context = f"\nPREVIOUS MONTH TRANSACTIONS:\n{previous_transactions}"

    fallback = {
        "overview": "Gemini unavailable. Showing deterministic financial analytics.",
        "financial_score": {
            "score": 0,
            "status": "Needs data",
        },
        "quick_tips": [],
        "warnings": [],
        "good_habits": [],
        "deterministic_insights": [],
    }

    prompt = f"""
Return ONLY valid JSON.
You are a financial advisor for an Indian personal finance app.

Rules:
- Keep text short and practical.
- Currency is INR.
- Separate consumption spending from savings and investments.
- Give actionable recommendations.

CURRENT MONTH TRANSACTIONS:
{current_transactions}
{comparison_context}

JSON structure:
{{
  "overview": "Short summary of spending and cash flow",
  "financial_score": {{"score": 75, "status": "Excellent | Good | Average | Poor"}},
  "quick_tips": ["specific action"],
  "warnings": ["specific warning"],
  "good_habits": ["specific positive signal"]
}}
"""

    return generate_gemini_response(
        prompt,
        api_key=api_key,
        fallback=fallback,
        timeout_seconds=20,
        retries=1,
    )
