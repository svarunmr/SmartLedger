import React from "react";

import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Activity,
} from "lucide-react";

const TotalsSummary = ({
  totals,
  loading,
}) => {

  const formatCurrency = (
    amount
  ) => {

    return new Intl.NumberFormat(
      "en-IN",
      {

        style: "currency",

        currency: "INR",

        maximumFractionDigits: 0,
      }
    ).format(amount || 0);
  };

  const cards = [

    {
      title: "Total Income",

      value:
        totals?.total_income || 0,

      icon: ArrowUpRight,

      color:
        "text-emerald-400",

      bg:
        "bg-emerald-500/10",

      border:
        "border-emerald-500/20",
    },

    {
      title: "Consumption Spending",

      value:
        totals?.total_spending ?? totals?.total_expenses ?? 0,

      icon: ArrowDownRight,

      color:
        "text-rose-400",

      bg:
        "bg-rose-500/10",

      border:
        "border-rose-500/20",
    },

    {
      title: "Net Balance",

      value:
        totals?.net_cash_flow ?? totals?.net_amount ?? 0,

      icon: Wallet,

      color:
        (totals?.net_cash_flow ?? totals?.net_amount ?? 0) >= 0
          ? "text-cyan-400"
          : "text-rose-400",

      bg:
        (totals?.net_cash_flow ?? totals?.net_amount ?? 0) >= 0
          ? "bg-cyan-500/10"
          : "bg-rose-500/10",

      border:
        (totals?.net_cash_flow ?? totals?.net_amount ?? 0) >= 0
          ? "border-cyan-500/20"
          : "border-rose-500/20",
    },

    {
      title: "Transactions",

      value:
        totals?.total_transactions || 0,

      icon: Activity,

      color:
        "text-violet-400",

      bg:
        "bg-violet-500/10",

      border:
        "border-violet-500/20",

      plain: true,
    },
  ];

  return (

    <div
      className="
        grid
        grid-cols-1
        sm:grid-cols-2
        xl:grid-cols-4
        gap-4
      "
    >

      {cards.map((card) => {

        const Icon = card.icon;

        return (

          <div

            key={card.title}

            className={`
              rounded-xl
              border
              ${card.border}
              ${card.bg}
              backdrop-blur-xl
              p-4
              transition-all
              duration-300
              hover:scale-[1.02]
            `}
          >

            <div
              className="
                flex
                items-start
                justify-between
              "
            >

              <div>

                <p
                  className="
                    text-slate-400
                    text-xs
                  "
                >
                  {card.title}
                </p>

                <h2
                  className={`
                    mt-3
                    text-xl
                    md:text-2xl
                    font-semibold
                    ${card.color}
                  `}
                >

                  {loading
                    ? "..."
                    : card.plain
                    ? card.value
                    : formatCurrency(
                        card.value
                      )}

                </h2>

              </div>

              <div
                className={`
                  rounded-xl
                  p-2.5
                  ${card.bg}
                `}
              >

                <Icon
                  className={`
                    w-5
                    h-5
                    ${card.color}
                  `}
                />

              </div>

            </div>

          </div>
        );
      })}

    </div>
  );
};

export default TotalsSummary;
