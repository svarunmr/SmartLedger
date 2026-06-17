import React from "react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import DashboardCard from "../common/DashboardCard";
import { SPENDING_CATEGORIES } from "../../utils/helpers";

const COLORS = [
  "#06B6D4",
  "#10B981",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#3B82F6",
  "#EC4899",
];

const formatCurrency = (amount) => {

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }
  ).format(amount || 0);
};

const ExpenseBreakdown = ({
  transactions = [],
}) => {

  const categoryMap = {};

  transactions.forEach((tx) => {

    const category = tx.category?.toLowerCase();

    if (!SPENDING_CATEGORIES.has(category)) {
      return;
    }

    if (!categoryMap[category]) {
      categoryMap[category] = 0;
    }

    categoryMap[category] +=
      Number(tx.amount || 0);
  });

  const data =
    Object.entries(categoryMap)
      .map(([name, value]) => ({
        name,
        value,
      }))
      .sort(
        (a, b) =>
          b.value - a.value
      );

  const totalExpenses =
    data.reduce(
      (acc, item) =>
        acc + item.value,
      0
    );

  return (

    <DashboardCard
      title="Expense Breakdown"
      subtitle="
        Analyze category-wise
        spending behavior and
        financial trends.
      "
      className="h-full"
    >

      {data.length === 0 ? (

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

          No expense data available.

        </div>

      ) : (

        <div className="space-y-8">

          {/* CHART */}

          <div className="h-[280px]">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <PieChart>

                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={75}
                  outerRadius={110}
                  paddingAngle={4}
                >

                  {data.map(
                    (entry, index) => (

                      <Cell
                        key={entry.name}
                        fill={
                          COLORS[
                            index %
                              COLORS.length
                          ]
                        }
                      />

                    )
                  )}

                </Pie>

                <Tooltip
                  contentStyle={{
                    background:
                      "#09090b",
                    border:
                      "1px solid #27272a",
                    borderRadius:
                      "16px",
                    color: "#fff",
                  }}
                />

              </PieChart>

            </ResponsiveContainer>

          </div>

          {/* CATEGORY LIST */}

          <div className="space-y-4">

            {data.map(
              (item, index) => {

                const percentage =
                  (
                    (item.value /
                      totalExpenses) *
                    100
                  ).toFixed(1);

                return (

                  <div
                    key={item.name}
                    className="
                      rounded-2xl
                      border
                      border-zinc-800
                      bg-zinc-950/50
                      p-4
                    "
                  >

                    {/* TOP */}

                    <div
                      className="
                        flex
                        items-center
                        justify-between
                        gap-4
                      "
                    >

                      <div
                        className="
                          flex
                          items-center
                          gap-3
                          min-w-0
                        "
                      >

                        {/* DOT */}

                        <div
                          className="
                            w-3
                            h-3
                            rounded-full
                            shrink-0
                          "
                          style={{
                            background:
                              COLORS[
                                index %
                                  COLORS.length
                              ],
                          }}
                        />

                        {/* NAME */}

                        <div
                          className="
                            min-w-0
                          "
                        >

                          <h4
                            className="
                              text-sm
                              font-medium
                              text-white
                              truncate
                            "
                          >

                            {item.name}

                          </h4>

                          <p
                            className="
                              text-xs
                              text-zinc-500
                              mt-1
                            "
                          >

                            {percentage}%
                            of expenses

                          </p>

                        </div>

                      </div>

                      {/* VALUE */}

                      <div
                        className="
                          text-sm
                          font-semibold
                          text-white
                          shrink-0
                        "
                      >

                        {formatCurrency(
                          item.value
                        )}

                      </div>

                    </div>

                    {/* PROGRESS BAR */}

                    <div
                      className="
                        mt-4
                        h-2
                        rounded-full
                        bg-zinc-800
                        overflow-hidden
                      "
                    >

                      <div
                        className="
                          h-full
                          rounded-full
                          transition-all
                          duration-500
                        "
                        style={{
                          width:
                            `${percentage}%`,
                          background:
                            COLORS[
                              index %
                                COLORS.length
                            ],
                        }}
                      />

                    </div>

                  </div>

                );
              }
            )}

          </div>

        </div>

      )}

    </DashboardCard>
  );
};

export default ExpenseBreakdown;
