import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Gauge,
  PiggyBank,
  Repeat2,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import LoadingState from '../ui/LoadingState';

const money = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });

const Metric = ({ icon: Icon, label, value, tone = 'text-white' }) => (
  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
    <div className="flex items-center gap-2 text-sm text-zinc-500">
      <Icon className="h-4 w-4" />
      {label}
    </div>
    <p className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</p>
  </div>
);

const FinancialBrief = ({ loading, snapshot }) => {
  if (loading) {
    return (
      <Card title="Financial Brief">
        <LoadingState message="Building your financial brief..." />
      </Card>
    );
  }

  const cash = snapshot?.cash_flow || {};
  const portfolio = snapshot?.portfolio || {};
  const realized = snapshot?.realized_gains || {};
  const health = snapshot?.financial_health || {};
  const actions = snapshot?.next_best_actions || [];
  const hasTransactions =
    cash.income ||
    cash.spending ||
    cash.investments ||
    cash.savings ||
    cash.investment_returns ||
    cash.tax;

  return (
    <Card
      title="Financial Brief"
      subtitle="A connected read on this month's cash flow, portfolio, and next moves."
    >
      {!hasTransactions && (
        <div className="mb-5">
          <EmptyState
            title="Start with your money story"
            message="Add salary or other income, then a few expenses. SmartLedgerAI will separate spending from savings, investments, tax, and transfers."
            action={
              <Button
                onClick={() => {
                  window.location.href = '/add-transactions';
                }}
              >
                Add transactions
              </Button>
            }
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Metric
          icon={ArrowUpRight}
          label="Income"
          value={`INR ${money(cash.income)}`}
          tone="text-emerald-300"
        />
        <Metric
          icon={ArrowDownRight}
          label="Consumption spending"
          value={`INR ${money(cash.spending)}`}
          tone="text-rose-200"
        />
        <Metric
          icon={TrendingUp}
          label="Investments"
          value={`INR ${money(cash.investments)}`}
          tone="text-cyan-200"
        />
        <Metric
          icon={PiggyBank}
          label="Savings"
          value={`INR ${money(cash.savings)}`}
          tone="text-blue-200"
        />
        <Metric
          icon={ArrowUpRight}
          label="Investment returns"
          value={`INR ${money(cash.investment_returns)}`}
          tone="text-emerald-200"
        />
        <Metric
          icon={Repeat2}
          label="Active SIP"
          value={`INR ${money(cash.active_sip_amount)}`}
          tone="text-violet-200"
        />
        <Metric
          icon={Wallet}
          label="Savings rate"
          value={`${money(cash.savings_rate)}%`}
          tone="text-cyan-200"
        />
        <Metric
          icon={Target}
          label="Investable surplus"
          value={`INR ${money(cash.investable_surplus)}`}
          tone="text-cyan-200"
        />
        <Metric
          icon={BriefcaseBusiness}
          label="Portfolio value"
          value={`INR ${money(portfolio.current_value)}`}
          tone="text-emerald-200"
        />
        <Metric
          icon={Gauge}
          label="Health score"
          value={`${health.score || 0}/100`}
          tone="text-white"
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
          <p className="text-sm font-semibold text-white">
            Status: {health.status || 'Needs data'}
          </p>
          <div className="mt-3 h-2 rounded-full bg-zinc-800">
            <div
              className="h-2 rounded-full bg-cyan-400"
              style={{
                width: `${Math.min(100, health.score || 0)}%`,
              }}
            />
          </div>
          {cash.active_sip_amount > 0 && (
            <p className="mt-3 text-sm text-cyan-200">
              Active SIP: INR {money(cash.active_sip_amount)} per month
            </p>
          )}
          <p className="mt-3 text-sm text-zinc-500">
            Unrealized gain: INR {money(portfolio.unrealized_gain)}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Realized gain: INR {money(realized.realized_gain)}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
          <p className="text-sm font-semibold text-white">Risk flags</p>
          {health.risk_flags?.length ? (
            <ul className="mt-3 space-y-2 text-sm text-rose-100">
              {health.risk_flags.slice(0, 3).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-zinc-500">
              No major risks detected from available data.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
          <p className="text-sm font-semibold text-white">
            Next best actions
          </p>
          {actions.length ? (
            <ul className="mt-3 space-y-2 text-sm text-zinc-300">
              {actions.slice(0, 3).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-zinc-500">
              Keep logging transactions and reviewing your portfolio.
            </p>
          )}
        </div>
      </div>

      {!portfolio.holdings_count && (
        <div className="mt-5 rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-4 text-sm text-cyan-100">
          No portfolio yet. Create an investment plan and add holdings so
          dashboard, tax, and SIP decisions stay connected.
        </div>
      )}

      <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-400">
        Financial Brief uses your ledger and portfolio data directly, so it
        keeps working even when the AI analysis key is not configured.
      </div>
    </Card>
  );
};

export default FinancialBrief;
