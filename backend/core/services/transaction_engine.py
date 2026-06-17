from django.db.models import Q, Sum


def sum_amount_for_categories(queryset, categories):
    """Return the decimal amount sum for a category group.

    The ledger keeps backward-compatible totals while newer views prefer
    domain groups such as consumption spending, wealth building, and returns.
    """

    return queryset.aggregate(
        total=Sum(
            'amount',
            filter=Q(category__in=categories)
        )
    )['total'] or 0
