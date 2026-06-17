import React from "react";

import {
  ArrowUpRight,
  ArrowDownRight,
  Utensils,
  Car,
  Wallet,
  Home,
  Film,
  Receipt,
  ChevronRight,
  Zap,
  HeartPulse,
  GraduationCap,
  Shirt,
  Landmark,
  PiggyBank,
  TrendingUp,
  CircleDollarSign,
  Ellipsis,
  Repeat2,
} from "lucide-react";
import { getTransactionVisualMeta } from "../../utils/helpers";

const categoryMeta = {

  income: {
    icon: Wallet,
    label: "Income",
    amountPrefix: "+",
    amountColor: "text-emerald-400",
    actionIcon: ArrowUpRight,
    actionStyle: "bg-emerald-500/10 text-emerald-300",
    categoryStyle:
      "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  },

  food: {
    icon: Utensils,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  transport: {
    icon: Car,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  utilities: {
    icon: Zap,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  entertainment: {
    icon: Film,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  health: {
    icon: HeartPulse,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  education: {
    icon: GraduationCap,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  clothing: {
    icon: Shirt,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  housing: {
    icon: Home,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },

  savings: {
    icon: PiggyBank,
    label: "Savings",
    amountPrefix: "-",
    amountColor: "text-teal-300",
    actionIcon: PiggyBank,
    actionStyle: "bg-teal-500/10 text-teal-300",
  },

  investment: {
    icon: TrendingUp,
    label: "Investment",
    amountPrefix: "-",
    amountColor: "text-lime-300",
    actionIcon: TrendingUp,
    actionStyle: "bg-lime-500/10 text-lime-300",
  },

  investment_return: {
    icon: TrendingUp,
    label: "Investment Return",
    amountPrefix: "+",
    amountColor: "text-emerald-300",
    actionIcon: ArrowUpRight,
    actionStyle: "bg-emerald-500/10 text-emerald-300",
  },

  tax: {
    icon: Landmark,
    label: "Tax",
    amountPrefix: "-",
    amountColor: "text-amber-300",
    actionIcon: Landmark,
    actionStyle: "bg-amber-500/10 text-amber-300",
  },

  transfer: {
    icon: Repeat2,
    label: "Transfer",
    amountPrefix: "-",
    amountColor: "text-violet-300",
    actionIcon: Repeat2,
    actionStyle: "bg-violet-500/10 text-violet-300",
  },

  miscellaneous: {
    icon: Ellipsis,
    label: "Spending",
    amountPrefix: "-",
    amountColor: "text-rose-400",
  },
};

const categoryColors = {

  income:
    "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",

  food:
    "bg-orange-500/10 text-orange-300 border-orange-500/20",

  transport:
    "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",

  entertainment:
    "bg-pink-500/10 text-pink-300 border-pink-500/20",

  utilities:
    "bg-sky-500/10 text-sky-300 border-sky-500/20",

  health:
    "bg-rose-500/10 text-rose-300 border-rose-500/20",

  education:
    "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",

  clothing:
    "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/20",

  housing:
    "bg-yellow-500/10 text-yellow-300 border-yellow-500/20",

  savings:
    "bg-teal-500/10 text-teal-300 border-teal-500/20",

  investment:
    "bg-lime-500/10 text-lime-300 border-lime-500/20",

  investment_return:
    "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",

  tax:
    "bg-amber-500/10 text-amber-300 border-amber-500/20",

  transfer:
    "bg-violet-500/10 text-violet-300 border-violet-500/20",

  miscellaneous:
    "bg-zinc-800 text-zinc-300 border-zinc-700",
};

const defaultCategoryMeta = {
  icon: CircleDollarSign,
  label: "Transaction",
  amountPrefix: "-",
  amountColor: "text-rose-400",
  actionIcon: ArrowDownRight,
  actionStyle: "bg-rose-500/10 text-rose-300",
};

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

const formatDate = (date) => {

  return new Date(date)
    .toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      }
    );
};

const TransactionTable = ({

  transactions,

  loading,

  onTransactionClick,
}) => {

  /* LOADING */

  if (loading) {

    return (

      <div
        className="
          flex
          items-center
          justify-center
          rounded-xl
          border
          border-zinc-800
          bg-zinc-950/40
          p-10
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

          <p
            className="
              mt-5
              text-zinc-500
            "
          >

            Loading transactions...

          </p>

        </div>

      </div>

    );
  }

  /* EMPTY */

  if (
    !transactions ||
    transactions.length === 0
  ) {

    return (

      <div
        className="
          flex
          flex-col
          items-center
          justify-center
          rounded-xl
          border
          border-dashed
          border-zinc-800
          bg-zinc-950/30
          p-10
          text-center
        "
      >

        <div
          className="
            flex
            items-center
            justify-center
            w-20
            h-20
            rounded-xl
            bg-zinc-900
            text-zinc-500
          "
        >

          <Receipt
            className="
              w-10
              h-10
            "
          />

        </div>

        <h2
          className="
            mt-6
            text-2xl
            font-semibold
            text-white
          "
        >

          No Transactions Found

        </h2>

        <p
          className="
            mt-3
            max-w-md
            text-zinc-500
            leading-relaxed
          "
        >

          Try adjusting filters or
          start adding transactions
          to track your financial
          activity.

        </p>

      </div>

    );
  }

  return (

    <div className="space-y-4">

      {transactions.map(
        (tx, index) => {

          const category =
            tx.category?.toLowerCase();

          const meta = {
            ...defaultCategoryMeta,
            ...(categoryMeta[category] || {}),
          };
          const visual = getTransactionVisualMeta(tx);
          meta.amountPrefix = visual.sign;
          meta.amountColor = visual.amountColor;
          meta.label = visual.label;

          const Icon = meta.icon;

          const ActionIcon =
            meta.actionIcon ||
            ArrowDownRight;

          const categoryStyle =
            categoryColors[
              category
            ] ||
            meta.categoryStyle ||
            "bg-zinc-800 text-zinc-300 border-zinc-700";

          return (

            <div

              key={tx.id || index}

              onClick={() =>
                onTransactionClick?.(
                  tx
                )
              }

              className="
                group
                relative
                overflow-hidden
                rounded-3xl
                border
                border-zinc-800
                bg-zinc-950/40
                backdrop-blur-xl
                p-4
                transition-all
                duration-300
                hover:border-cyan-500/20
                hover:bg-white/[0.03]
                hover:-translate-y-1
                cursor-pointer
              "
            >

              {/* Glow */}

              <div
                className="
                  absolute
                  inset-0
                  opacity-0
                  transition-opacity
                  duration-300
                  group-hover:opacity-100
                  bg-gradient-to-r
                  from-cyan-500/[0.03]
                  to-transparent
                "
              />

              <div
                className="
                  relative
                  z-10
                  flex
                  flex-col
                  xl:flex-row
                  xl:items-center
                  xl:justify-between
                  gap-4
                "
              >

                {/* LEFT */}

                <div
                  className="
                    flex
                    items-start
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
                      w-11
                      h-11
                      rounded-xl
                      border
                      shrink-0
                      ${categoryStyle}
                    `}
                  >

                    <Icon
                      className="
                        w-5
                        h-5
                      "
                    />

                  </div>

                  {/* INFO */}

                  <div className="min-w-0">

                    <h3
                      className="
                        text-sm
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
                        className={`
                          rounded-md
                          border
                          px-2
                          py-1
                          text-xs
                          font-medium
                          capitalize
                          ${categoryStyle}
                        `}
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
                  className="
                    flex
                    items-center
                    justify-between
                    xl:justify-end
                    gap-5
                  "
                >

                  {/* AMOUNT */}

                  <div className="text-right">

                    <div
                      className={`
                        text-lg
                        font-semibold
                        tracking-tight
                        ${meta.amountColor}
                      `}
                    >

                      {meta.amountPrefix}

                      {formatCurrency(
                        tx.amount
                      )}

                    </div>

                    <p
                      className="
                        mt-1
                        text-xs
                        text-zinc-500
                      "
                    >

                      {meta.label}

                    </p>

                  </div>

                  {/* ACTION */}

                  <div
                    className={`
                      flex
                      items-center
                      justify-center
                      w-10
                      h-10
                      rounded-xl
                      transition-all
                      duration-300
                      ${meta.actionStyle}
                    `}
                  >

                    <ActionIcon
                      className="
                        w-5
                        h-5
                      "
                    />

                  </div>

                  {/* CHEVRON */}

                  <ChevronRight
                    className="
                      hidden
                      xl:block
                      w-5
                      h-5
                      text-zinc-600
                      transition-all
                      duration-300
                      group-hover:text-cyan-400
                      group-hover:translate-x-1
                    "
                  />

                </div>

              </div>

            </div>

          );
        }
      )}

    </div>
  );
};

export default TransactionTable;
