import math

import numpy as np
import pandas as pd


def calculate_user_risk_score(
    user_age,
    monthly_income,
    monthly_expenses,
    investment_horizon,
    investment_goal,
):
    score = 0

    if user_age < 30:
        score += 2
    elif user_age < 45:
        score += 1

    savings = monthly_income - monthly_expenses
    if savings > 50000:
        score += 2
    elif savings > 20000:
        score += 1

    if investment_horizon >= 10:
        score += 2
    elif investment_horizon >= 5:
        score += 1

    if investment_goal in ["Wealth Creation", "Retirement"]:
        score += 1

    if score >= 6:
        return 5
    if score >= 4:
        return 4
    if score >= 2:
        return 3
    return 2


def _norm(series, inverse=False):
    values = pd.to_numeric(series, errors="coerce").fillna(0).astype(float)
    low = values.min()
    high = values.max()
    if math.isclose(float(high), float(low)):
        normalized = pd.Series([0.5] * len(values), index=values.index)
    else:
        normalized = (values - low) / (high - low)
    return 1 - normalized if inverse else normalized


def _safe_name(row):
    for key in ["scheme_name", "fund_name", "scheme"]:
        value = row.get(key)
        if value and not pd.isna(value) and str(value).strip():
            return str(value).strip()
    return "Unnamed Fund"


def _fallback_reason(fund, risk_level, horizon, investment_type):
    name = fund.get("scheme_name", "This fund")
    risk = fund.get("risk_level", 3)
    returns = fund.get("returns_3yr", 0)
    volatility = fund.get("sd", 0)
    expense = fund.get("expense_ratio", 0)
    category = fund.get("category", "Unknown")

    fit = "matches" if abs(float(risk) - risk_level) <= 1 else "balances"
    return (
        f"{name} {fit} the profile with risk level {risk}, "
        f"{returns:.1f}% 3Y return, volatility {volatility:.1f}, "
        f"expense ratio {expense:.2f}%, and {category} exposure for a "
        f"{horizon}-year {investment_type} plan."
    )


class RecommendationService:
    @staticmethod
    def recommend_funds(
        df,
        risk_level,
        investment_horizon,
        investment_goal,
        investment_type,
        user_age=30,
    ):
        try:
            data = df.copy()
            if data.empty:
                return []

            data["scheme_name"] = data.apply(_safe_name, axis=1)
            data = data[data["scheme_name"].str.strip() != ""].copy()
            data = data.drop_duplicates(
                subset=["scheme_name"],
                keep="first",
            )

            numeric_defaults = {
                "risk_level": 3,
                "rating": 3,
                "returns_1yr": 0,
                "returns_3yr": 0,
                "returns_5yr": 0,
                "sharpe": 0,
                "sd": 1,
                "expense_ratio": 1.0,
                "min_sip": 500,
            }
            for field, default in numeric_defaults.items():
                if field not in data.columns:
                    data[field] = default
                data[field] = pd.to_numeric(
                    data[field],
                    errors="coerce",
                ).fillna(default)

            for field in ["category", "sub_category", "amc"]:
                if field not in data.columns:
                    data[field] = "Unknown"
                data[field] = data[field].fillna("Unknown")

            if investment_horizon <= 1:
                data = data[data["risk_level"] <= 2]
            elif investment_horizon <= 3:
                data = data[data["risk_level"] <= 3]
            elif investment_horizon <= 7:
                data = data[data["risk_level"] <= 4]

            if data.empty:
                data = df.copy()
                data["scheme_name"] = data.apply(_safe_name, axis=1)

            if investment_goal == "Tax Saving":
                tax_funds = data[
                    data["sub_category"].str.contains(
                        "ELSS|Tax",
                        case=False,
                        na=False,
                    )
                ]
                if len(tax_funds) >= 3:
                    data = tax_funds

            if investment_type == "SIP":
                data = data[data["min_sip"] <= max(data["min_sip"].median(), 1000)]
                if data.empty:
                    data = df.copy()
                    data["scheme_name"] = data.apply(_safe_name, axis=1)

            risk_fit = 1 - (
                (data["risk_level"] - risk_level).abs() / 4
            ).clip(0, 1)

            horizon_return = (
                data["returns_1yr"]
                if investment_horizon <= 3
                else data["returns_5yr"].where(
                    data["returns_5yr"].notna(),
                    data["returns_3yr"],
                )
            )

            # Score combines suitability and fund quality:
            # return rewards performance, risk_fit keeps user profile central,
            # volatility and expense are penalties, and rating/sharpe improve quality.
            data["final_score"] = (
                _norm(horizon_return) * 0.28
                + risk_fit * 0.24
                + _norm(data["sharpe"]) * 0.18
                + _norm(data["rating"]) * 0.12
                + _norm(data["expense_ratio"], inverse=True) * 0.10
                + _norm(data["sd"], inverse=True) * 0.08
            )

            data = data.sort_values(
                by=[
                    "final_score",
                    "returns_3yr",
                    "rating",
                    "scheme_name",
                ],
                ascending=[False, False, False, True],
            )

            selected = []
            category_counts = {}
            for _, row in data.iterrows():
                category = str(row.get("sub_category") or row.get("category"))
                if category_counts.get(category, 0) >= 2 and len(data) > 5:
                    continue
                selected.append(row)
                category_counts[category] = category_counts.get(category, 0) + 1
                if len(selected) >= 5:
                    break

            if len(selected) < 5:
                selected_names = {row["scheme_name"] for row in selected}
                for _, row in data.iterrows():
                    if row["scheme_name"] in selected_names:
                        continue
                    selected.append(row)
                    if len(selected) >= 5:
                        break

            recommendations = []
            for row in selected:
                fund = row.to_dict()
                fund["scheme_name"] = _safe_name(fund)
                fund["fund_name"] = fund["scheme_name"]
                fund["risk"] = fund.get("risk_level", 3)
                fund["volatility"] = fund.get("sd", 0)
                fund["expected_return"] = fund.get("returns_3yr", 0)
                fund["recommendation_reason"] = _fallback_reason(
                    fund,
                    risk_level,
                    investment_horizon,
                    investment_type,
                )
                recommendations.append(fund)

            return recommendations
        except Exception as exc:
            return {"error": str(exc)}


def recommend_funds(
    df,
    risk_level,
    investment_horizon,
    investment_goal,
    investment_type,
    user_age=30,
):
    return RecommendationService.recommend_funds(
        df=df,
        risk_level=risk_level,
        investment_horizon=investment_horizon,
        investment_goal=investment_goal,
        investment_type=investment_type,
        user_age=user_age,
    )
