def calculate_unrealized_gain(invested_amount, current_value):
    """Return current-value gain for an active holding."""

    invested = float(invested_amount or 0)
    current = float(current_value or 0)
    gain = current - invested
    gain_percent = (gain / invested) * 100 if invested else 0

    return {
        'unrealized_gain': gain,
        'unrealized_gain_percent': gain_percent,
    }


def calculate_sale_gain(holding_units, invested_amount, sell_units, sell_price):
    """Calculate realized gain using proportional cost basis.

    cost basis for sold units = holding invested amount * sold units / total
    holding units. This keeps partial sells consistent with the remaining
    active holding.
    """

    units = float(holding_units or 0)
    invested = float(invested_amount or 0)
    sold_units = float(sell_units or 0)
    price = float(sell_price or 0)

    if units <= 0:
        raise ValueError('Holding units must be greater than zero.')

    sold_ratio = sold_units / units
    cost_basis = invested * sold_ratio
    sale_value = sold_units * price
    realized_gain = sale_value - cost_basis
    realized_gain_percent = (
        (realized_gain / cost_basis) * 100
        if cost_basis
        else 0
    )

    return {
        'cost_basis': cost_basis,
        'sale_value': sale_value,
        'realized_gain': realized_gain,
        'realized_gain_percent': realized_gain_percent,
    }
