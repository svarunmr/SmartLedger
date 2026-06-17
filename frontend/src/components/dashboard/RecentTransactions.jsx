import React from "react";

import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Receipt,
} from "lucide-react";

import DashboardCard from "../common/DashboardCard";
import { getTransactionVisualMeta } from "../../utils/helpers";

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

const formatDate = (date) => {

  return new Date(date)
    .toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
      }
    );
};

const toneStyles = {
  positive: "bg-emerald-500/10 text-emerald-400",
  negative: "bg-rose-500/10 text-rose-400",
  wealth: "bg-cyan-500/10 text-cyan-300",
  tax: "bg-amber-500/10 text-amber-300",
  neutral: "bg-zinc-800 text-zinc-300",
};

const RecentTransactions = ({
  transactions = [],
}) => {

  const recentTransactions =
    transactions.slice(0, 5);

  return (

    <DashboardCard
      title="Recent Transactions"
      subtitle="
        Latest financial activity
        and spending updates.
      "
      className="h-full"
    >

      <div className="space-y-4">

        {recentTransactions.length === 0 && (

          <div
            className="
              flex
              flex-col
              items-center
              justify-center
              py-16
              text-center
            "
          >

            <div
              className="
                flex
                items-center
                justify-center
                w-16
                h-16
                rounded-3xl
                bg-zinc-800
                text-zinc-500
              "
            >

              <Receipt size={28} />

            </div>

            <p
              className="
                mt-5
                text-sm
                text-zinc-500
              "
            >

              No recent transactions found.

            </p>

          </div>

        )}

        {recentTransactions.map((tx) => {

          const visual = getTransactionVisualMeta(tx);
          const isPositive = visual.tone === "positive";
          const isOutflow =
            visual.tone === "negative" ||
            visual.tone === "tax";
          const ToneIcon = isPositive
            ? ArrowDownRight
            : isOutflow
              ? ArrowUpRight
              : Minus;

          return (

            <div
              key={tx.id}
              className="
                flex
                items-center
                justify-between
                gap-4
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-950/50
                p-5
                transition-all
                duration-200
                hover:bg-white/[0.03]
              "
            >

              {/* LEFT */}

              <div
                className="
                  flex
                  items-center
                  gap-4
                  min-w-0
                "
              >

                {/* ICON */}

                <div
                  className={`
                    flex
                    items-center
                    justify-center
                    w-12
                    h-12
                    rounded-2xl
                    shrink-0
                    ${toneStyles[visual.tone] || toneStyles.neutral}
                  `}
                >

                  <ToneIcon size={22} />

                </div>

                {/* INFO */}

                <div className="min-w-0">

                  <h3
                    className="
                      font-semibold
                      text-white
                      truncate
                    "
                  >

                    {tx.description}

                  </h3>

                  <div
                    className="
                      flex
                      flex-wrap
                      items-center
                      gap-3
                      mt-2
                    "
                  >

                    {/* CATEGORY */}

                    <span
                      className="
                        rounded-full
                        bg-zinc-800
                        px-3
                        py-1
                        text-xs
                        text-zinc-300
                      "
                    >

                      {tx.category}

                    </span>

                    {/* DATE */}

                    <span
                      className="
                        text-xs
                        text-zinc-500
                      "
                    >

                      {formatDate(
                        tx.date
                      )}

                    </span>

                  </div>

                </div>

              </div>

              {/* RIGHT */}

              <div
                className={`
                  text-lg
                  font-bold
                  shrink-0
                  ${visual.amountColor}
                `}
              >

                {visual.sign}

                {formatCurrency(
                  tx.amount
                )}

              </div>

            </div>

          );
        })}

      </div>

    </DashboardCard>
  );
};

export default RecentTransactions;
