import React from "react";

import {
  PlusCircle,
  ScanLine,
  FileText,
  Wallet,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import DashboardCard from "../common/DashboardCard";
import { navigateTo } from "../../utils/helpers";
import { ROUTES } from "../../utils/constants";

const actions = [

  {
    title: "Add Transaction",
    description:
      "Record income and expenses.",
    icon: PlusCircle,
    accent:
      "text-cyan-400",
    bg:
      "bg-cyan-500/10",
    route: ROUTES.ADD_TRANSACTIONS,
  },

  {
    title: "Upload Receipt",
    description:
      "Extract transactions using AI OCR.",
    icon: ScanLine,
    accent:
      "text-emerald-400",
    bg:
      "bg-emerald-500/10",
    route: ROUTES.ADD_TRANSACTIONS,
  },

  {
    title: "Generate PDF",
    description:
      "Export financial transaction reports.",
    icon: FileText,
    accent:
      "text-violet-400",
    bg:
      "bg-violet-500/10",
    route: ROUTES.TRANSACTIONS,
  },

  {
    title: "Investment Planner",
    description:
      "Recommend funds from cash flow.",
    icon: Wallet,
    accent:
      "text-amber-400",
    bg:
      "bg-amber-500/10",
    route: ROUTES.INVESTMENTS,
  },

  {
    title: "AI Assistant",
    description:
      "Get personalized financial guidance.",
    icon: Sparkles,
    accent:
      "text-pink-400",
    bg:
      "bg-pink-500/10",
    route: ROUTES.ANALYSIS,
  },
];

const QuickActions = () => {

  return (

    <DashboardCard
      title="Quick Actions"
      subtitle="
        Access SmartLedgerAI
        features and workflows.
      "
    >

      <div
        className="
          grid
          grid-cols-1
          md:grid-cols-2
          xl:grid-cols-3
          gap-5
        "
      >

        {actions.map((action) => {

          const Icon =
            action.icon;

          return (

            <button
              key={action.title}
              onClick={() => navigateTo(action.route)}
              className="
                group
                relative
                overflow-hidden
                rounded-2xl
                border
                border-zinc-800
                bg-zinc-950/50
                p-5
                text-left
                transition-all
                duration-300
                hover:border-cyan-500/30
                hover:bg-white/[0.03]
                hover:-translate-y-1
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
                  bg-gradient-to-br
                  from-cyan-500/5
                  to-transparent
                "
              />

              <div className="relative z-10">

                {/* TOP */}

                <div
                  className="
                    flex
                    items-start
                    justify-between
                  "
                >

                  <div
                    className={`
                      flex
                      items-center
                      justify-center
                      w-12
                      h-12
                      rounded-2xl
                      ${action.bg}
                    `}
                  >

                    <Icon
                      className={`
                        w-6
                        h-6
                        ${action.accent}
                      `}
                    />

                  </div>

                  <ArrowRight
                    className="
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

                {/* CONTENT */}

                <div className="mt-5">

                  <h3
                    className="
                      text-lg
                      font-semibold
                      text-white
                    "
                  >

                    {action.title}

                  </h3>

                  <p
                    className="
                      mt-2
                      text-sm
                      leading-relaxed
                      text-zinc-400
                    "
                  >

                    {action.description}

                  </p>

                </div>

              </div>

            </button>

          );
        })}

      </div>

    </DashboardCard>
  );
};

export default QuickActions;
