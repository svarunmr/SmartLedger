from pathlib import Path
import logging
import re
import pandas as pd
import numpy as np


# =====================================
# BASE PATHS
# =====================================

BASE_DIR = Path(__file__).resolve().parent.parent.parent

DATA_DIR = BASE_DIR / "core" / "data"

PERFORMANCE_CSV = (
    DATA_DIR / "mutual_fund_performance.csv"
)

METADATA_CSV = (
    DATA_DIR / "mutual_fund_metadata.csv"
)
logger = logging.getLogger(__name__)


# =====================================
# CLEAN SCHEME NAMES
# =====================================

def clean_scheme_name(name):

    if pd.isna(name):
        return ""

    name = str(name).lower().strip()
    name = re.sub(r"[-_/()]+", " ", name)
    name = re.sub(r"\b(direct|regular|plan|growth|option|idcw)\b", " ", name)
    name = re.sub(r"\s+", " ", name)

    return name.strip()


# =====================================
# GENERATE RISK LEVEL
# =====================================

def generate_risk_level(category, sub_category):

    text = f"{category} {sub_category}".lower()

    if "small cap" in text:
        return 5

    elif "mid cap" in text:
        return 4

    elif (
        "large cap" in text
        or
        "index" in text
    ):
        return 3

    elif "hybrid" in text:
        return 2

    elif "debt" in text:
        return 1

    return 3


# =====================================
# LOAD + PROCESS DATA
# =====================================

def load_and_process_data():

    # =========================
    # LOAD DATASETS
    # =========================

    performance_df = pd.read_csv(
        PERFORMANCE_CSV
    )

    metadata_df = pd.read_csv(
        METADATA_CSV
    )

    # =========================
    # LOWERCASE COLUMNS
    # =========================

    performance_df.columns = [
        col.strip().lower()
        for col in performance_df.columns
    ]

    metadata_df.columns = [
        col.strip().lower()
        for col in metadata_df.columns
    ]

    # =========================
    # CLEAN SCHEME NAMES
    # =========================

    performance_df["clean_name"] = (
        performance_df["scheme_name"]
        .apply(clean_scheme_name)
    )

    metadata_df["clean_name"] = (
        metadata_df["scheme_name"]
        .apply(clean_scheme_name)
    )

    # =========================
    # MERGE DATASETS
    # =========================

    performance_count = len(performance_df)
    metadata_count = len(metadata_df)

    metadata_df = metadata_df.sort_values(
        by=['clean_name', 'average_aum_cr'],
        ascending=[True, False]
    ).drop_duplicates(
        subset=['clean_name'],
        keep='first'
    )

    df = pd.merge(

        performance_df,

        metadata_df,

        on="clean_name",

        how="left",

        suffixes=(
            "_perf",
            "_meta"
        )
    )

    df["scheme_name"] = (
        df.get("scheme_name_perf")
        .combine_first(df.get("scheme_name_meta"))
        if "scheme_name_perf" in df.columns
        else df.get("scheme_name", "")
    )

    if "scheme_nav_name" in df.columns:
        df["scheme_nav_name"] = df["scheme_nav_name"].fillna(
            df["scheme_name"]
        )

    if "scheme_category" in df.columns:
        df["metadata_category"] = df["scheme_category"]

    df["scheme_name"] = (
        df["scheme_name"]
        .fillna("")
        .astype(str)
        .str.strip()
    )

    missing_name_count = int((df["scheme_name"] == "").sum())
    if missing_name_count:
        df.loc[df["scheme_name"] == "", "scheme_name"] = "Unknown Fund"

    # =========================
    # NUMERIC COLUMNS
    # =========================

    numeric_cols = [

        "returns_1yr",
        "returns_3yr",
        "returns_5yr",

        "rating",

        "nav",

        "average_aum_cr",

        "scheme_min_amt"
    ]

    for col in numeric_cols:

        if col in df.columns:

            df[col] = pd.to_numeric(
                df[col],
                errors="coerce"
            )

    # =========================
    # HANDLE RETURNS NaNs
    # =========================

    return_cols = [

        "returns_1yr",
        "returns_3yr",
        "returns_5yr"
    ]

    for col in return_cols:

        df[col] = (
            df.groupby("category")[col]
            .transform(
                lambda x:
                x.fillna(x.median())
            )
        )

    # =========================
    # HANDLE OTHER NaNs
    # =========================

    for col in numeric_cols:

        if col in df.columns:

            df[col] = df[col].fillna(
                df[col].median()
            )

    # =========================
    # CATEGORICAL NaNs
    # =========================

    categorical_cols = [

        "category",
        "sub_category",
        "amc",
        "scheme_type",
        "metadata_category"
    ]

    for col in categorical_cols:

        if col in df.columns:

            df[col] = df[col].fillna(
                "Unknown"
            )

    # =========================
    # RISK LEVEL
    # =========================

    df["risk_level"] = (

        df.apply(

            lambda row:
            generate_risk_level(

                row.get(
                    "category",
                    ""
                ),

                row.get(
                    "sub_category",
                    ""
                )
            ),

            axis=1
        )
    )

    before_dedupe = len(df)
    df = df.drop_duplicates(
        subset=["scheme_name"],
        keep="first"
    )
    duplicate_removed = before_dedupe - len(df)

    # =========================
    # ENGINEERED FEATURES
    # =========================

    # Expense Ratio Placeholder
    df["expense_ratio"] = (
        0.5
        +
        df["risk_level"] * 0.2
    )

    # Standard Deviation Proxy
    df["sd"] = (
        df["risk_level"] * 3
    )

    # Sharpe Ratio
    sd_safe = df["sd"].replace(
        0,
        np.nan
    )

    df["sharpe"] = (
        df["returns_3yr"] / sd_safe
    )

    df["sharpe"] = (
        df["sharpe"]
        .replace(
            [np.inf, -np.inf],
            np.nan
        )
        .fillna(0)
    )

    # SIP suitability
    df["min_sip"] = (
        df["scheme_min_amt"]
        .fillna(500)
    )

    df["sip_suitable"] = (
        df["min_sip"] <= 1000
    )

    # Risk adjusted return
    df["risk_adjusted_return"] = (
        df["returns_3yr"] / sd_safe
    )

    df["risk_adjusted_return"] = (
        df["risk_adjusted_return"]
        .replace(
            [np.inf, -np.inf],
            np.nan
        )
        .fillna(0)
    )

    # Return consistency
    df["return_consistency"] = (

        1 -

        abs(
            df["returns_1yr"]
            -
            df["returns_3yr"]
        )

        /

        (
            df["returns_1yr"]
            +
            df["returns_3yr"]
            +
            1
        )
    )

    # Expense score
    max_expense = (
        df["expense_ratio"].max()
    )

    if max_expense == 0:

        df["expense_score"] = 1

    else:

        df["expense_score"] = (

            1 -

            (
                df["expense_ratio"]
                /
                max_expense
            )
        )

    # =========================
    # COMPOSITE SCORE
    # =========================

    df["composite_score"] = (

        df["rating"] * 0.25 +

        df["sharpe"] * 0.25 +

        df["return_consistency"] * 0.20 +

        df["expense_score"] * 0.10 +

        df["risk_adjusted_return"] * 0.20
    )

    # =========================
    # SORT
    # =========================

    df = df.sort_values(

        by="composite_score",

        ascending=False
    )

    df = df.reset_index(drop=True)

    logger.info(
        "Mutual fund datasets merged",
        extra={
            "performance_rows": performance_count,
            "metadata_rows": metadata_count,
            "merged_rows": len(df),
            "duplicate_removed": duplicate_removed,
            "missing_name_count": missing_name_count,
        }
    )

    return df
