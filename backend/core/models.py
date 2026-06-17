from django.db import models
from django.contrib.auth.models import User
from datetime import date

from .constants import catagory_choices


class Transaction(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='transactions'
    )

    category = models.CharField(
        max_length=50,
        choices=catagory_choices
    )

    date = models.DateField()

    description = models.CharField(
        max_length=255
    )

    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    is_recurring = models.BooleanField(
        default=False
    )

    class Meta:
        ordering = ['-date']

    def __str__(self):

        return (
            f"{self.description} - ₹{self.amount}"
        )


class TransactionImage(models.Model):

    image = models.ImageField(
        upload_to='transaction_images/'
    )

class MutualFund(models.Model):

    scheme_name = models.CharField(
        max_length=255
    )

    category = models.CharField(
        max_length=100
    )

    sub_category = models.CharField(
        max_length=100
    )

    risk_level = models.IntegerField()

    returns_1yr = models.FloatField(
        default=0
    )

    returns_3yr = models.FloatField(
        default=0
    )

    returns_5yr = models.FloatField(
        default=0
    )

    expense_ratio = models.FloatField(
        default=0
    )

    sharpe = models.FloatField(
        default=0
    )

    alpha = models.FloatField(
        default=0
    )

    beta = models.FloatField(
        default=0
    )

    sd = models.FloatField(
        default=0
    )

    min_sip = models.FloatField(
        default=500
    )

    min_lumpsum = models.FloatField(
        default=5000
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):

        return self.scheme_name

class Portfolio(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='portfolios'
    )

    fund = models.ForeignKey(
        MutualFund,
        on_delete=models.CASCADE
    )

    purchase_transaction = models.ForeignKey(
        Transaction,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='portfolio_purchases'
    )

    invested_amount = models.FloatField()

    units = models.FloatField()

    current_value = models.FloatField()

    purchase_date = models.DateField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):

        return (
            f"{self.user.username} - "
            f"{self.fund.scheme_name}"
        )


class PortfolioSale(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='portfolio_sales'
    )

    portfolio = models.ForeignKey(
        Portfolio,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='sales'
    )

    sell_units = models.FloatField()

    sell_price = models.FloatField()

    sale_value = models.FloatField()

    cost_basis = models.FloatField()

    realized_gain = models.FloatField()

    sell_date = models.DateField()

    linked_transaction = models.ForeignKey(
        Transaction,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='portfolio_sales'
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ['-sell_date', '-created_at']

    def __str__(self):

        return (
            f"{self.user.username} sale - "
            f"{self.realized_gain}"
        )


class SIPPlan(models.Model):

    STATUS_ACTIVE = 'active'
    STATUS_PAUSED = 'paused'
    STATUS_COMPLETED = 'completed'

    STATUS_CHOICES = [
        (STATUS_ACTIVE, 'Active'),
        (STATUS_PAUSED, 'Paused'),
        (STATUS_COMPLETED, 'Completed'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sip_plans'
    )

    monthly_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    goal = models.CharField(
        max_length=120
    )

    risk_level = models.CharField(
        max_length=50,
        blank=True,
        default='Moderate'
    )

    investment_horizon = models.PositiveIntegerField()

    start_date = models.DateField(
        default=date.today
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_ACTIVE
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ['-created_at']

    def __str__(self):

        return (
            f"{self.user.username} - {self.goal} - "
            f"{self.monthly_amount}"
        )


class RecommendationSession(models.Model):

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='recommendation_sessions'
    )

    input_profile = models.JSONField()

    output_recommendations = models.JSONField()

    score_version = models.CharField(
        max_length=50,
        default='v1'
    )

    dataset_timestamp = models.DateTimeField(
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ['-created_at']

    def __str__(self):

        return (
            f"{self.user.username} recommendation "
            f"{self.created_at:%Y-%m-%d}"
        )
