def calculate_net_gain_after_tax(realized_gain, estimated_tax):
    """Calculate net realized gain after tax.

    Realized gains come from completed portfolio sales. Unrealized gains remain
    portfolio valuation data and should not be treated as taxable sale gains.
    """

    return float(realized_gain or 0) - float(estimated_tax or 0)
