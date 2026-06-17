import React from "react";

import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

import DashboardCard from "../common/DashboardCard";

const normalizeInsight = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(normalizeInsight).filter(Boolean).join("\n");
  }
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key.replace(/_/g, " ")}: ${normalizeInsight(item)}`)
      .filter(Boolean)
      .join("\n");
  }
  return String(value);
};

const normalizeInsightList = (value) => {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.map(normalizeInsight).filter(Boolean);
};

const AIInsights = ({
  analysis,
}) => {

  const quickTips =
    normalizeInsightList(analysis?.quick_tips);

  const warnings =
    normalizeInsightList(analysis?.warnings);

  const habits =
    normalizeInsightList(analysis?.good_habits);

  const overview =
    normalizeInsight(
      analysis?.overview ||
      analysis?.summary ||
      analysis?.detailed_analysis
    );

  const hasInsights =
    Boolean(overview) ||
    quickTips.length > 0 ||
    warnings.length > 0 ||
    habits.length > 0;

  return (

    <DashboardCard
      title="AI Financial Insights"
      subtitle="
        Smart analysis of your
        financial activity and
        spending behavior.
      "
      className="h-full"
    >

      {!hasInsights ? (

        <div
          className="
            flex
            items-center
            justify-center
            h-[320px]
            text-zinc-500
            text-sm
          "
        >

          No AI insights available yet.

        </div>

      ) : (

        <div className="space-y-5">

          {overview && (

            <div
              className="
                rounded-2xl
                border
                border-cyan-500/20
                bg-cyan-500/10
                p-5
              "
            >

              <div className="flex gap-4">

                <div
                  className="
                    flex
                    items-center
                    justify-center
                    w-11
                    h-11
                    rounded-2xl
                    bg-cyan-500/10
                    text-cyan-400
                    shrink-0
                  "
                >

                  <Sparkles size={20} />

                </div>

                <div>

                  <h4
                    className="
                      text-sm
                      font-semibold
                      text-cyan-300
                    "
                  >

                    AI Overview

                  </h4>

                  <p
                    className="
                      mt-1
                      text-sm
                      leading-relaxed
                      whitespace-pre-line
                      text-cyan-100
                    "
                  >

                    {overview}

                  </p>

                </div>

              </div>

            </div>

          )}

          {/* WARNINGS */}

          {warnings.map((warning) => (

            <div
              key={warning}
              className="
                rounded-2xl
                border
                border-rose-500/20
                bg-rose-500/10
                p-5
              "
            >

              <div className="flex gap-4">

                <div
                  className="
                    flex
                    items-center
                    justify-center
                    w-11
                    h-11
                    rounded-2xl
                    bg-rose-500/10
                    text-rose-400
                    shrink-0
                  "
                >

                  <AlertTriangle
                    size={20}
                  />

                </div>

                <div>

                  <h4
                    className="
                      text-sm
                      font-semibold
                      text-rose-300
                    "
                  >

                    Warning

                  </h4>

                  <p
                    className="
                      mt-1
                      text-sm
                      leading-relaxed
                      text-rose-200
                    "
                  >

                    {warning}

                  </p>

                </div>

              </div>

            </div>

          ))}

          {/* AI TIPS */}

          {quickTips.map((tip) => (

            <div
              key={tip}
              className="
                rounded-2xl
                border
                border-cyan-500/20
                bg-cyan-500/10
                p-5
              "
            >

              <div className="flex gap-4">

                <div
                  className="
                    flex
                    items-center
                    justify-center
                    w-11
                    h-11
                    rounded-2xl
                    bg-cyan-500/10
                    text-cyan-400
                    shrink-0
                  "
                >

                  <Brain size={20} />

                </div>

                <div>

                  <h4
                    className="
                      text-sm
                      font-semibold
                      text-cyan-300
                    "
                  >

                    AI Recommendation

                  </h4>

                  <p
                    className="
                      mt-1
                      text-sm
                      leading-relaxed
                      text-cyan-100
                    "
                  >

                    {tip}

                  </p>

                </div>

              </div>

            </div>

          ))}

          {/* GOOD HABITS */}

          {habits.map((habit) => (

            <div
              key={habit}
              className="
                rounded-2xl
                border
                border-emerald-500/20
                bg-emerald-500/10
                p-5
              "
            >

              <div className="flex gap-4">

                <div
                  className="
                    flex
                    items-center
                    justify-center
                    w-11
                    h-11
                    rounded-2xl
                    bg-emerald-500/10
                    text-emerald-400
                    shrink-0
                  "
                >

                  <CheckCircle2
                    size={20}
                  />

                </div>

                <div>

                  <h4
                    className="
                      text-sm
                      font-semibold
                      text-emerald-300
                    "
                  >

                    Positive Habit

                  </h4>

                  <p
                    className="
                      mt-1
                      text-sm
                      leading-relaxed
                      text-emerald-100
                    "
                  >

                    {habit}

                  </p>

                </div>

              </div>

            </div>

          ))}

          {/* FOOTER */}

          <div
            className="
              flex
              items-center
              gap-2
              pt-2
              text-xs
              text-zinc-500
            "
          >

            <Sparkles size={14} />

            AI-generated financial intelligence.

          </div>

        </div>

      )}

    </DashboardCard>
  );
};

export default AIInsights;
