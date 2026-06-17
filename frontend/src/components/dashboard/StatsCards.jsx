import React from "react";

import {
  Wallet,
  TrendingDown,
  TrendingUp,
  PiggyBank,
  Landmark,
} from "lucide-react";

import StatCard from "./StatCard";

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

const StatsCards = ({
  totals,
  portfolioSummary,
}) => {

  const income =
    totals?.total_income || 0;

  const expenses =
    totals?.total_spending ?? totals?.total_expenses ?? 0;

  const balance =
    totals?.net_cash_flow ?? totals?.net_amount ?? 0;

  const savings =
    totals?.total_savings || 0;

  const savingsRate =
    income > 0
      ? (
          (savings / income) * 100
        ).toFixed(1)
      : 0;

  const portfolioValue =
    portfolioSummary?.current || 0;

  const netWorth =
    balance + portfolioValue;

  const stats = [

    {
      title: "Net Worth",
      value: formatCurrency(netWorth),
      icon: (
        <Wallet size={22} />
      ),
      change: "Ledger + portfolio",
      positive:
        balance >= 0,
    },

    {
      title: "Cash Balance",
      value: formatCurrency(balance),
      icon: (
        <PiggyBank size={22} />
      ),
      change:
        balance >= 0
          ? "Available"
          : "Deficit",
      positive:
        balance >= 0,
    },

    {
      title: "Income",
      value: formatCurrency(income),
      icon: (
        <TrendingUp size={22} />
      ),
      change: income ? "Recorded" : "Add income",
      positive: true,
    },

    {
      title: "Consumption Spending",
      value: formatCurrency(expenses),
      icon: (
        <TrendingDown size={22} />
      ),
      change: expenses ? "This period" : "No spending",
      positive: false,
    },

    {
      title: "Savings Rate",
      value: `${savingsRate}%`,
      icon: (
        <Landmark size={22} />
      ),
      change:
        savingsRate >= 20
          ? "Healthy"
          : "Low",
      positive:
        savingsRate >= 20,
    },
  ];

  return (

    <div
      className="
        grid
        grid-cols-1
        md:grid-cols-2
        xl:grid-cols-5
        gap-4
      "
    >

      {stats.map((stat) => (

        <StatCard
          key={stat.title}
          title={stat.title}
          value={stat.value}
          icon={stat.icon}
          change={stat.change}
          positive={stat.positive}
        />

      ))}

    </div>
  );
};

export default StatsCards;
