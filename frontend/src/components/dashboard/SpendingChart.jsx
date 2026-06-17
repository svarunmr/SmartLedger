import React from "react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import DashboardCard from "../common/DashboardCard";

const SpendingChart = ({
  chartData = [],
}) => {

  const hasData =
    chartData &&
    chartData.length > 0;

  return (

    <DashboardCard
      title="Spending Trends"
      subtitle="
        Analyze your monthly
        spending patterns and
        financial activity.
      "
      className="h-[460px]"
    >

      {!hasData ? (

        <div
          className="
            flex
            items-center
            justify-center
            h-[340px]
            text-zinc-500
            text-sm
          "
        >

          No analytics data available.

        </div>

      ) : (

        <ResponsiveContainer
          width="100%"
          height={340}
        >

          <AreaChart
            data={chartData}
            margin={{
              top: 10,
              right: 10,
              left: -20,
              bottom: 0,
            }}
          >

            {/* GRADIENT */}

            <defs>

              <linearGradient
                id="expenseGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >

                <stop
                  offset="0%"
                  stopColor="#06B6D4"
                  stopOpacity={0.45}
                />

                <stop
                  offset="100%"
                  stopColor="#06B6D4"
                  stopOpacity={0}
                />

              </linearGradient>

            </defs>

            {/* GRID */}

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#27272a"
              vertical={false}
            />

            {/* X AXIS */}

            <XAxis
              dataKey="month"
              stroke="#71717a"
              tickLine={false}
              axisLine={false}
            />

            {/* Y AXIS */}

            <YAxis
              stroke="#71717a"
              tickLine={false}
              axisLine={false}
            />

            {/* TOOLTIP */}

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

            {/* AREA */}

            <Area
              type="monotone"
              dataKey="expenses"
              stroke="#06B6D4"
              fill="url(#expenseGradient)"
              strokeWidth={3}
            />

          </AreaChart>

        </ResponsiveContainer>

      )}

    </DashboardCard>
  );
};

export default SpendingChart;