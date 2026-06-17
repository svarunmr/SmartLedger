from datetime import date

from django.db.models import Sum

from core.constants import (
    INCOME_CATEGORIES,
    INVESTMENT_CATEGORIES,
    INVESTMENT_RETURN_CATEGORIES,
    SAVINGS_CATEGORIES,
    SPENDING_CATEGORIES,
    TAX_CATEGORIES,
    TRANSFER_CATEGORIES,
)
from core.models import Portfolio, PortfolioSale, SIPPlan, Transaction
from core.services.portfolio_lifecycle import (
    calculate_unrealized_gain,
)


def _sum_amount(queryset, categories):
    value = queryset.filter(category__in=categories).aggregate(
        total=Sum('amount')
    )['total']

    return float(value or 0)


def _round(value, places=2):
    return round(float(value or 0), places)


class FinancialSnapshotService:
    """Build deterministic monthly finance facts from user-owned data.

    Formula notes:
    - spending is consumption only, excluding investments, savings, tax,
      transfers, and investment returns.
    - net cash flow = income + investment returns - all outflows.
    - investable surplus = income left after spending, tax, transfers, and
      active SIP commitments; existing investment transactions are not counted
      as consumption spend.
    """

    def __init__(self, user):
        self.user = user

    def build(self, month=None, year=None):
        today = date.today()
        month = int(month or today.month)
        year = int(year or today.year)

        transactions = Transaction.objects.filter(
            user=self.user,
            date__year=year,
            date__month=month
        )

        income = _sum_amount(transactions, INCOME_CATEGORIES)
        spending = _sum_amount(transactions, SPENDING_CATEGORIES)
        spending_by_category = self._sum_by_category(
            transactions,
            SPENDING_CATEGORIES
        )
        investments = _sum_amount(
            transactions,
            INVESTMENT_CATEGORIES
        )
        investment_returns = _sum_amount(
            transactions,
            INVESTMENT_RETURN_CATEGORIES
        )
        savings = _sum_amount(transactions, SAVINGS_CATEGORIES)
        tax = _sum_amount(transactions, TAX_CATEGORIES)
        transfers = _sum_amount(transactions, TRANSFER_CATEGORIES)
        active_sip_amount = self._active_sip_amount()

        net_cash_flow = (
            income
            + investment_returns
            - spending
            - investments
            - savings
            - tax
            - transfers
        )
        investable_surplus = max(
            income -
            spending -
            tax -
            transfers -
            active_sip_amount,
            0
        )
        savings_rate = (
            ((savings + investments + max(net_cash_flow, 0)) / income) * 100
            if income
            else 0
        )

        portfolio = self._portfolio_summary()
        realized = self._realized_gain_summary()

        cash_flow = {
            'income': _round(income),
            'spending': _round(spending),
            'investments': _round(investments),
            'investment_returns': _round(investment_returns),
            'savings': _round(savings),
            'tax': _round(tax),
            'transfers': _round(transfers),
            'net_cash_flow': _round(net_cash_flow),
            'investable_surplus': _round(investable_surplus),
            'savings_rate': _round(savings_rate),
            'active_sip_amount': _round(active_sip_amount),
            'spending_by_category': spending_by_category,
        }

        return {
            'period': {
                'month': month,
                'year': year,
            },
            'cash_flow': cash_flow,
            'portfolio': portfolio,
            'realized_gains': realized,
            'financial_health': self._health(
                cash_flow,
                portfolio,
                transactions.exists()
            ),
            'next_best_actions': self._actions(
                cash_flow,
                portfolio,
                transactions.exists()
            ),
        }

    def _sum_by_category(self, queryset, categories):
        rows = (
            queryset
            .filter(category__in=categories)
            .values('category')
            .annotate(total=Sum('amount'))
            .order_by('-total')
        )

        return [
            {
                'category': row['category'],
                'amount': _round(row['total']),
            }
            for row in rows
        ]

    def _portfolio_summary(self):
        holdings = Portfolio.objects.filter(user=self.user)
        totals = holdings.aggregate(
            invested=Sum('invested_amount'),
            current=Sum('current_value')
        )

        invested = float(totals['invested'] or 0)
        current = float(totals['current'] or 0)
        gain_data = calculate_unrealized_gain(
            invested,
            current
        )

        return {
            'invested_amount': _round(invested),
            'current_value': _round(current),
            'unrealized_gain':
                _round(gain_data['unrealized_gain']),
            'unrealized_gain_percent':
                _round(gain_data['unrealized_gain_percent']),
            'holdings_count': holdings.count(),
        }

    def _active_sip_amount(self):
        total = SIPPlan.objects.filter(
            user=self.user,
            status=SIPPlan.STATUS_ACTIVE
        ).aggregate(total=Sum('monthly_amount'))['total']

        return float(total or 0)

    def _realized_gain_summary(self):
        sales = PortfolioSale.objects.filter(user=self.user)
        totals = sales.aggregate(
            sale_value=Sum('sale_value'),
            cost_basis=Sum('cost_basis'),
            realized_gain=Sum('realized_gain')
        )

        return {
            'sale_value': _round(totals['sale_value']),
            'cost_basis': _round(totals['cost_basis']),
            'realized_gain': _round(totals['realized_gain']),
            'sales_count': sales.count(),
        }

    def _health(self, cash_flow, portfolio, has_transactions):
        score = 20 if has_transactions else 0
        risk_flags = []
        positive_signals = []

        income = cash_flow['income']
        spending = cash_flow['spending']
        investments = cash_flow['investments']
        savings = cash_flow['savings']

        spending_ratio = spending / income if income else 0
        investment_rate = investments / income if income else 0

        if cash_flow['savings_rate'] >= 20:
            score += 25
            positive_signals.append('Healthy savings rate')
        elif income:
            risk_flags.append('Savings rate is below 20%')

        if income and spending_ratio <= 0.6:
            score += 20
            positive_signals.append('Spending is controlled')
        elif income and spending_ratio > 0.8:
            risk_flags.append('Spending is above 80% of income')

        if investment_rate >= 0.1:
            score += 15
            positive_signals.append('Consistent investment activity')
        elif income and not investments:
            risk_flags.append('No investments recorded this month')

        if portfolio['holdings_count']:
            score += 10
            positive_signals.append('Portfolio is being tracked')
            if portfolio['unrealized_gain_percent'] > 0:
                score += 10
                positive_signals.append('Portfolio has unrealized gains')
        else:
            risk_flags.append('No portfolio holdings tracked')

        if income and savings == 0:
            risk_flags.append('No dedicated savings recorded')

        score = min(100, max(0, score))
        if not has_transactions:
            status = 'Needs data'
        elif score >= 75:
            status = 'Strong'
        elif score >= 50:
            status = 'Stable'
        else:
            status = 'Needs attention'

        return {
            'score': score,
            'status': status,
            'risk_flags': risk_flags,
            'positive_signals': positive_signals,
        }

    def _actions(self, cash_flow, portfolio, has_transactions):
        actions = []

        if not has_transactions:
            actions.append(
                'Add salary or income and a few expenses to unlock your financial brief.'
            )

        if cash_flow['income'] and cash_flow['savings_rate'] < 20:
            actions.append(
                'Move part of your monthly surplus into savings or investments.'
            )

        if (
            cash_flow['investable_surplus'] > 0 and
            not cash_flow['active_sip_amount']
        ):
            actions.append(
                'Save a SIP plan from your investable surplus to make investing consistent.'
            )

        if not portfolio['holdings_count']:
            actions.append(
                'Add portfolio holdings so gains, tax, and recommendations connect.'
            )

        if cash_flow['tax'] == 0 and has_transactions:
            actions.append(
                'Review tax-saving investments before the end of the financial year.'
            )

        return actions[:5]
