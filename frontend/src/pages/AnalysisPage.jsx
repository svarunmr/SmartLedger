import React, {
  useState,
} from "react";

import PageLayout from "../layouts/PageLayout";

import { useAuth } from "../AuthContext";

import {
  getFinancialAnalysis,
}
from "../services/analyticsService";

const normalizeText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean).join("\n");
  }
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key.replace(/_/g, " ")}: ${normalizeText(item)}`)
      .filter(Boolean)
      .join("\n");
  }
  return String(value);
};

const normalizeList = (value) => {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map(normalizeText).filter(Boolean);
};

const AnalysisPage = () => {

  const { isAuthenticated } =
    useAuth();

  const [analysis, setAnalysis] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [selectedYear, setSelectedYear] =
    useState(new Date().getFullYear());

  const [selectedMonth, setSelectedMonth] =
    useState(new Date().getMonth() + 1);

  const months = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];

  const years = Array.from(
    { length: 5 },
    (_, i) =>
      new Date().getFullYear() - i
  );

  const warnings = normalizeList(analysis?.warnings);
  const quickTips = normalizeList(analysis?.quick_tips);
  const goodHabits = normalizeList(analysis?.good_habits);
  const deterministicInsights = normalizeList(
    analysis?.deterministic_insights
  );

  const handleAnalyzeClick =
    async () => {

      if (!isAuthenticated) return;

      setLoading(true);
      setError(null);

      try {

        const data =
          await getFinancialAnalysis(
            selectedMonth,
            selectedYear
          );

        setAnalysis(data);

      } catch (err) {

        const message =
          err.response?.data?.error ||
          err.response?.data?.suggestion ||
          err.message ||
          "Failed to fetch analysis";

        setError(message);

        setAnalysis({
          ai_available: false,
          fallback_used: true,
          message:
            "AI provider unavailable. Showing deterministic financial analytics.",
          overview: message,
          deterministic_insights: [],
          quick_tips: [
            "Try again after confirming the backend is running.",
            "Add income and expense transactions so deterministic analytics can be calculated.",
          ],
          warnings: [],
          good_habits: [],
          financial_score: {
            score: 0,
            status: "Needs data",
          },
        });

      } finally {

        setLoading(false);
      }
    };

  if (!isAuthenticated) {

    return (

      <PageLayout
        title="Financial Analysis"
        subtitle="Please login to access analytics."
      >

        <div
          className="
            rounded-2xl
            border
            border-zinc-800
            bg-zinc-900/60
            p-8
            text-zinc-300
          "
        >

          Please log in to view your
          financial analysis.

        </div>

      </PageLayout>
    );
  }

  return (

    <PageLayout
      title="Financial Analytics"
      subtitle="
        Analyze spending patterns,
        trends, and AI-powered insights.
      "
    >

      {/* CONTROLS */}

      <div
        className="
          rounded-2xl
          border
          border-zinc-800
          bg-zinc-900/60
          p-6
        "
      >

        <div
          className="
            flex
            flex-col
            lg:flex-row
            gap-4
            lg:items-end
          "
        >

          {/* YEAR */}

          <div className="flex flex-col gap-2">

            <label className="text-sm text-zinc-400">

              Year

            </label>

            <select
              value={selectedYear}
              onChange={(e) =>
                setSelectedYear(
                  parseInt(e.target.value)
                )
              }
              className="
                bg-zinc-950
                border
                border-zinc-700
                rounded-xl
                px-4
                py-3
                text-white
                outline-none
              "
            >

              {years.map((year) => (

                <option
                  key={year}
                  value={year}
                >
                  {year}
                </option>

              ))}

            </select>

          </div>

          {/* MONTH */}

          <div className="flex flex-col gap-2">

            <label className="text-sm text-zinc-400">

              Month

            </label>

            <select
              value={selectedMonth}
              onChange={(e) =>
                setSelectedMonth(
                  parseInt(e.target.value)
                )
              }
              className="
                bg-zinc-950
                border
                border-zinc-700
                rounded-xl
                px-4
                py-3
                text-white
                outline-none
              "
            >

              {months.map((month) => (

                <option
                  key={month.value}
                  value={month.value}
                >
                  {month.label}
                </option>

              ))}

            </select>

          </div>

          {/* BUTTON */}

          <button
            onClick={handleAnalyzeClick}
            disabled={loading}
            className="
              rounded-xl
              bg-cyan-500
              hover:bg-cyan-400
              transition-all
              px-6
              py-3
              font-medium
              text-black
              disabled:opacity-50
            "
          >

            {loading
              ? "Analyzing..."
              : "Analyze"}

          </button>

        </div>

      </div>

      {/* ERROR */}

      {error && (

        <div
          className="
            rounded-2xl
            border
            border-rose-500/20
            bg-rose-500/10
            p-6
            text-rose-300
          "
        >

          {error}

        </div>

      )}

      {/* LOADING */}

      {loading && (

        <div
          className="
            flex
            items-center
            justify-center
            py-20
          "
        >

          <div className="text-center">

            <div
              className="
                w-12
                h-12
                border-4
                border-cyan-500/20
                border-t-cyan-400
                rounded-full
                animate-spin
                mx-auto
              "
            />

            <p className="mt-4 text-zinc-400">

              Generating AI insights...

            </p>

          </div>

        </div>

      )}

      {/* RESULTS */}

      {analysis && !loading && (

        <div className="space-y-6">

          {!analysis.fallback_used && analysis.ai_available && (
            <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-5 text-cyan-100">
              Powered by Gemini
            </div>
          )}

          {analysis.fallback_used && (
            <div
              className="
                rounded-2xl
                border
                border-amber-500/20
                bg-amber-500/10
                p-5
                text-amber-100
              "
            >
              Gemini unavailable: {normalizeText(analysis.message) ||
                "AI provider unavailable"}. Showing deterministic financial analytics.
            </div>
          )}

          {/* SCORE */}

          {analysis.financial_score && (

            <div
              className="
                rounded-3xl
                border
                border-zinc-800
                bg-gradient-to-br
                from-cyan-500/10
                to-emerald-500/10
                p-8
              "
            >

              <div
                className="
                  flex
                  flex-col
                  lg:flex-row
                  items-center
                  gap-8
                "
              >

                <div
                  className="
                    w-44
                    h-44
                    rounded-full
                    border-8
                    border-cyan-500/20
                    flex
                    items-center
                    justify-center
                  "
                >

                  <div className="text-center">

                    <div
                      className="
                        text-5xl
                        font-bold
                        text-white
                      "
                    >

                      {
                        analysis
                          .financial_score
                          .score
                      }

                    </div>

                    <div
                      className="
                        text-zinc-400
                        mt-1
                      "
                    >

                      /100

                    </div>

                  </div>

                </div>

                <div>

                  <h2
                    className="
                      text-3xl
                      font-bold
                      text-white
                    "
                  >

                    Financial Health

                  </h2>

                  <p
                    className="
                      mt-3
                      text-zinc-300
                    "
                  >

                    {
                    normalizeText(
                      analysis
                        .financial_score
                        .status
                    )
                    }

                  </p>

                </div>

              </div>

            </div>

          )}

          {/* OVERVIEW */}

          {analysis.overview && (

            <div
              className="
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-900/60
                p-6
              "
            >

              <h3
                className="
                  text-xl
                  font-semibold
                  text-white
                "
              >

                Overview

              </h3>

              <p
                className="
                  mt-4
                  text-zinc-300
                  leading-relaxed
                "
              >

                {normalizeText(analysis.overview)}

              </p>

            </div>

          )}

          {analysis.summary && (
            <div
              className="
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-900/60
                p-6
              "
            >
              <h3 className="text-xl font-semibold text-white">
                Cash-Flow Summary
              </h3>
              <p className="mt-4 text-zinc-300 leading-relaxed">
                {normalizeText(analysis.summary)}
              </p>
            </div>
          )}

          {deterministicInsights.length > 0 && (
            <div
              className="
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-900/60
                p-6
              "
            >
              <h3 className="text-xl font-semibold text-white">
                Deterministic Insights
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {deterministicInsights.map((item) => (
                  <div
                    key={item}
                    className="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-300"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(warnings.length > 0 ||
            quickTips.length > 0 ||
            goodHabits.length > 0) && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-5">
                <h3 className="font-semibold text-rose-100">Warnings</h3>
                {warnings.length ? (
                  <ul className="mt-3 space-y-2 text-sm text-rose-100">
                    {warnings.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-rose-100/70">
                    No warnings from available data.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/10 p-5">
                <h3 className="font-semibold text-cyan-100">Actions</h3>
                {quickTips.length ? (
                  <ul className="mt-3 space-y-2 text-sm text-cyan-100">
                    {quickTips.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-cyan-100/70">
                    Add more transactions to receive actions.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-5">
                <h3 className="font-semibold text-emerald-100">Strengths</h3>
                {goodHabits.length ? (
                  <ul className="mt-3 space-y-2 text-sm text-emerald-100">
                    {goodHabits.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-emerald-100/70">
                    Positive signals will appear after enough ledger data is available.
                  </p>
                )}
              </div>
            </div>
          )}

          {analysis.detailed_analysis && (
            <div
              className="
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-900/60
                p-6
              "
            >
              <h3 className="text-xl font-semibold text-white">
                Detailed Analysis
              </h3>
              <p className="mt-4 whitespace-pre-wrap text-zinc-300 leading-relaxed">
                {normalizeText(analysis.detailed_analysis)}
              </p>
            </div>
          )}

        </div>

      )}

      {!analysis && !loading && !error && (
        <div className="rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-900/30 p-8 text-center text-zinc-500">
          Select a period and run analysis. If AI is unavailable, SmartLedgerAI will still show deterministic analytics from your ledger.
        </div>
      )}

    </PageLayout>
  );
};

export default AnalysisPage;
