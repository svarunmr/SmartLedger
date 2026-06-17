catagory_choices = [
    ('income', 'Income'),
    ('food', 'Food'),
    ('transport', 'Transport'),
    ('utilities', 'Utilities'),
    ('entertainment', 'Entertainment'),
    ('health', 'Health'),
    ('education', 'Education'),
    ('clothing', 'Clothing'),
    ('housing', 'Housing'),
    ('savings', 'Savings'),
    ('investment', 'Investment'),
    ('investment_return', 'Investment Return'),
    ('miscellaneous', 'Miscellaneous'),
    ('tax', 'Tax'),
    ('transfer', 'Transfer'),
]

TRANSACTION_CATEGORY_META = [
    {
        'value': value,
        'label': label,
        'group': group,
    }
    for value, label, group in [
        ('income', 'Income', 'income'),
        ('food', 'Food', 'spending'),
        ('transport', 'Transport', 'spending'),
        ('utilities', 'Utilities', 'spending'),
        ('entertainment', 'Entertainment', 'spending'),
        ('health', 'Health', 'spending'),
        ('education', 'Education', 'spending'),
        ('clothing', 'Clothing', 'spending'),
        ('housing', 'Housing', 'spending'),
        ('savings', 'Savings', 'wealth_building'),
        ('investment', 'Investment', 'wealth_building'),
        ('investment_return', 'Investment Return', 'investment_return'),
        ('miscellaneous', 'Miscellaneous', 'spending'),
        ('tax', 'Tax', 'tax'),
        ('transfer', 'Transfer', 'transfer'),
    ]
]

INCOME_CATEGORIES = {'income'}

INVESTMENT_CATEGORIES = {'investment'}

INVESTMENT_RETURN_CATEGORIES = {'investment_return'}

SAVINGS_CATEGORIES = {'savings'}

TAX_CATEGORIES = {'tax'}

TRANSFER_CATEGORIES = {'transfer'}

SPENDING_CATEGORIES = {
    'food',
    'transport',
    'utilities',
    'entertainment',
    'health',
    'education',
    'clothing',
    'housing',
    'miscellaneous',
}

WEALTH_BUILDING_CATEGORIES = (
    INVESTMENT_CATEGORIES | SAVINGS_CATEGORIES
)
