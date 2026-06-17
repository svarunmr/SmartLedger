from rest_framework import serializers
from datetime import date
from decimal import Decimal
from .models import (
    Transaction,
    TransactionImage,
    MutualFund,
    Portfolio,
    PortfolioSale,
    SIPPlan,
    RecommendationSession
)

from djoser.serializers import (
    UserCreateSerializer,
    PasswordSerializer
)

from django.contrib.auth.models import User


# =========================
# AUTH SERIALIZERS
# =========================

class CustomUserCreateSerializer(
    UserCreateSerializer
):

    model = User

    class Meta(
        UserCreateSerializer.Meta
    ):

        fields = [
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name'
        ]


class CustomUserUpdateSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = User

        fields = [
            'email',
            'first_name',
            'last_name'
        ]

    def validate_email(
        self,
        value
    ):

        user = self.instance

        if User.objects.exclude(
            pk=user.pk
        ).filter(
            email=value
        ).exists():

            raise serializers.ValidationError(
                "A user with this email already exists."
            )

        return value

    def validate_first_name(
        self,
        value
    ):

        if (
            value is not None and
            value.strip() == ''
        ):

            raise serializers.ValidationError(
                "First name cannot be empty."
            )

        return value

    def validate_last_name(
        self,
        value
    ):

        if (
            value is not None and
            value.strip() == ''
        ):

            raise serializers.ValidationError(
                "Last name cannot be empty."
            )

        return value


class UserViewSerializer(
    serializers.Serializer
):

    id = serializers.IntegerField(
        read_only=True
    )

    username = serializers.CharField(
        max_length=150,
        read_only=True
    )

    email = serializers.EmailField(
        read_only=True
    )

    first_name = serializers.CharField(
        max_length=30,
        read_only=True
    )

    last_name = serializers.CharField(
        max_length=30,
        read_only=True
    )

    class Meta:

        model = User

        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name'
        ]


# =========================
# TRANSACTION SERIALIZERS
# =========================

class TransactionSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = Transaction

        fields = [
            'id',
            'user',
            'date',
            'description',
            'amount',
            'category',
            'is_recurring'
        ]


class TransactionViewSerializer(
    serializers.ModelSerializer
):

    user = UserViewSerializer(
        read_only=True
    )

    class Meta:

        model = Transaction

        fields = [
            'id',
            'user',
            'date',
            'description',
            'amount',
            'category',
            'is_recurring'
        ]


class TransactionCreateSerializer(
    serializers.ModelSerializer
):

    date = serializers.DateField()

    class Meta:

        model = Transaction

        fields = [
            'date',
            'description',
            'amount',
            'category',
            'is_recurring'
        ]

    def validate_amount(
        self,
        value
    ):

        if value <= 0:

            raise serializers.ValidationError(
                "Amount must be greater than zero."
            )

        return value

    def create(
        self,
        validated_data
    ):

        user = self.context[
            'request'
        ].user

        if isinstance(
            validated_data,
            list
        ):

            for item in validated_data:

                item['user'] = user

            return Transaction.objects.bulk_create(
                [
                    Transaction(**item)
                    for item in validated_data
                ]
            )

        else:

            validated_data['user'] = user

            return super().create(
                validated_data
            )


class TransactionUpdateSerializer(
    serializers.ModelSerializer
):

    date = serializers.DateField(
        required=False
    )

    class Meta:

        model = Transaction

        fields = [
            'date',
            'description',
            'amount',
            'category',
            'is_recurring'
        ]

    def validate_amount(
        self,
        value
    ):

        if (
            value is not None and
            value <= 0
        ):

            raise serializers.ValidationError(
                "Amount must be greater than zero."
            )

        return value


class TransactionImageSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = TransactionImage

        fields = [
            'id',
            'image'
        ]


# =========================
# INVESTMENT SERIALIZERS
# =========================

class MutualFundSerializer(
    serializers.ModelSerializer
):

    class Meta:

        model = MutualFund

        fields = "__all__"


class PortfolioSerializer(
    serializers.ModelSerializer
):

    fund = MutualFundSerializer(
        read_only=True
    )

    class Meta:

        model = Portfolio

        fields = "__all__"


class PortfolioCreateSerializer(
    serializers.ModelSerializer
):
    scheme_name = serializers.CharField(
        max_length=255,
        required=False,
        write_only=True
    )

    purchase_nav = serializers.FloatField(
        min_value=0.0001,
        required=False,
        write_only=True
    )

    class Meta:

        model = Portfolio

        fields = [
            'fund',
            'scheme_name',
            'invested_amount',
            'units',
            'current_value',
            'purchase_nav',
            'purchase_date'
        ]

        extra_kwargs = {
            'fund': {
                'required': False
            },
            'invested_amount': {
                'required': False
            },
            'current_value': {
                'required': False
            },
        }

    def validate(self, data):

        if not data.get('fund') and not data.get('scheme_name'):
            raise serializers.ValidationError(
                "Either fund or scheme_name is required."
            )

        if data.get('scheme_name') and not data.get('purchase_nav'):
            raise serializers.ValidationError(
                "purchase_nav is required when scheme_name is provided."
            )

        for field in ['invested_amount', 'units', 'current_value']:
            if (
                field in data and
                data[field] is not None and
                data[field] <= 0
            ):
                raise serializers.ValidationError(
                    f"{field} must be greater than zero."
                )

        if (
            data.get('purchase_date') and
            data['purchase_date'] > date.today()
        ):
            raise serializers.ValidationError(
                "Purchase date cannot be in the future."
            )

        return data

    def create(
        self,
        validated_data
    ):

        scheme_name = validated_data.pop(
            'scheme_name',
            None
        )

        purchase_nav = validated_data.pop(
            'purchase_nav',
            None
        )

        if scheme_name and not validated_data.get('fund'):
            fund, _ = MutualFund.objects.get_or_create(
                scheme_name=scheme_name,
                defaults={
                    'category': 'Custom',
                    'sub_category': 'User Portfolio',
                    'risk_level': 3,
                    'returns_1yr': 0,
                    'returns_3yr': 0,
                    'returns_5yr': 0,
                    'expense_ratio': 0,
                    'sharpe': 0,
                    'alpha': 0,
                    'beta': 0,
                    'sd': 1,
                    'min_sip': 500,
                    'min_lumpsum': 5000
                }
            )

            validated_data['fund'] = fund

        if purchase_nav is not None:
            units = validated_data.get('units', 0)

            validated_data.setdefault(
                'invested_amount',
                float(units) * float(purchase_nav)
            )

            validated_data.setdefault(
                'current_value',
                validated_data['invested_amount']
            )

        validated_data['user'] = (
            self.context['request']
            .user
        )

        return super().create(
            validated_data
        )


class PortfolioPurchaseSerializer(
    serializers.Serializer
):

    fund = serializers.PrimaryKeyRelatedField(
        queryset=MutualFund.objects.all(),
        required=False
    )

    scheme_name = serializers.CharField(
        max_length=255,
        required=False
    )

    invested_amount = serializers.FloatField(
        min_value=0.0001
    )

    units = serializers.FloatField(
        min_value=0.0001
    )

    purchase_date = serializers.DateField()

    current_value = serializers.FloatField(
        min_value=0.0001,
        required=False
    )

    create_transaction = serializers.BooleanField(
        default=True
    )

    def validate(self, data):

        if not data.get('fund') and not data.get('scheme_name'):
            raise serializers.ValidationError(
                "Either fund or scheme_name is required."
            )

        if (
            data.get('purchase_date') and
            data['purchase_date'] > date.today()
        ):
            raise serializers.ValidationError(
                "Purchase date cannot be in the future."
            )

        return data


class PortfolioSaleSerializer(serializers.ModelSerializer):

    fund_name = serializers.SerializerMethodField()

    realized_gain_percent = serializers.SerializerMethodField()

    class Meta:

        model = PortfolioSale

        fields = [
            'id',
            'portfolio',
            'fund_name',
            'sell_units',
            'sell_price',
            'sale_value',
            'cost_basis',
            'realized_gain',
            'realized_gain_percent',
            'sell_date',
            'linked_transaction',
            'created_at',
        ]

        read_only_fields = fields

    def get_realized_gain_percent(self, obj):

        if not obj.cost_basis:
            return 0

        return round(
            (obj.realized_gain / obj.cost_basis) * 100,
            2
        )

    def get_fund_name(self, obj):

        if obj.portfolio and obj.portfolio.fund:
            return obj.portfolio.fund.scheme_name

        return None


class PortfolioSellSerializer(serializers.Serializer):

    sell_units = serializers.FloatField(
        min_value=0.0001
    )

    sell_price = serializers.FloatField(
        min_value=0.0001
    )

    sell_date = serializers.DateField()

    create_transaction = serializers.BooleanField(
        default=True
    )

    def validate(self, data):

        if (
            data.get('sell_date') and
            data['sell_date'] > date.today()
        ):
            raise serializers.ValidationError(
                "Sell date cannot be in the future."
            )

        return data


class SIPPlanSerializer(
    serializers.ModelSerializer
):

    monthly_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0.01')
    )

    investment_horizon = serializers.IntegerField(
        min_value=1
    )

    start_date = serializers.DateField(
        required=False,
        default=date.today
    )

    status = serializers.ChoiceField(
        choices=SIPPlan.STATUS_CHOICES,
        default=SIPPlan.STATUS_ACTIVE
    )

    risk_level = serializers.CharField(
        max_length=50,
        required=False,
        allow_blank=True,
        default='Moderate'
    )

    class Meta:

        model = SIPPlan

        fields = [
            'id',
            'monthly_amount',
            'goal',
            'risk_level',
            'investment_horizon',
            'start_date',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

    def create(self, validated_data):

        validated_data['user'] = self.context['request'].user

        return super().create(validated_data)


class RecommendationSessionSerializer(
    serializers.ModelSerializer
):

    input_profile = serializers.JSONField(
        required=True
    )

    output_recommendations = serializers.JSONField(
        required=True
    )

    score_version = serializers.CharField(
        max_length=50,
        required=False,
        default='v1'
    )

    class Meta:

        model = RecommendationSession

        fields = [
            'id',
            'input_profile',
            'output_recommendations',
            'score_version',
            'dataset_timestamp',
            'created_at',
        ]

        read_only_fields = [
            'id',
            'created_at',
        ]

    def create(self, validated_data):

        validated_data['user'] = self.context['request'].user

        return super().create(validated_data)

    def validate(self, data):

        if data.get('input_profile') in [None, {}, []]:
            raise serializers.ValidationError(
                "input_profile is required and cannot be empty."
            )

        if data.get('output_recommendations') in [None, {}, []]:
            raise serializers.ValidationError(
                "output_recommendations is required and cannot be empty."
            )

        return data

# =========================
# REQUEST VALIDATION SERIALIZERS
# =========================

class RecommendationRequestSerializer(
    serializers.Serializer
):

    INVESTMENT_GOALS = [
        ("Wealth Creation", "Wealth Creation"),
        ("Retirement", "Retirement"),
        ("Tax Saving", "Tax Saving"),
        ("Child Education", "Child Education"),
    ]

    INVESTMENT_TYPES = [
        ("SIP", "SIP"),
        ("Lumpsum", "Lumpsum"),
    ]

    user_age = serializers.IntegerField(
        min_value=18,
        max_value=100
    )

    monthly_income = serializers.FloatField(
        min_value=0
    )

    monthly_expenses = serializers.FloatField(
        min_value=0
    )

    investment_horizon = serializers.IntegerField(
        min_value=1,
        max_value=50
    )

    investment_goal = serializers.ChoiceField(
        choices=INVESTMENT_GOALS
    )

    investment_type = serializers.ChoiceField(
        choices=INVESTMENT_TYPES
    )

    def validate(self, data):

        if (
            data["monthly_expenses"]
            >
            data["monthly_income"]
        ):

            raise serializers.ValidationError(
                "Monthly expenses cannot exceed monthly income."
            )

        return data


class PortfolioOptimizationRequestSerializer(
    serializers.Serializer
):

    recommended_funds = serializers.ListField(
        child=serializers.DictField(),
        allow_empty=False
    )

    def validate_recommended_funds(
        self,
        value
    ):

        required_fields = [
            "scheme_name",
            "returns_3yr",
            "sd"
        ]

        for fund in value:

            for field in required_fields:

                if field not in fund:

                    raise serializers.ValidationError(
                        f"Missing field: {field}"
                    )

            if float(fund["sd"]) <= 0:

                raise serializers.ValidationError(
                    "Standard deviation must be greater than zero."
                )

        return value


class SIPRecommendationRequestSerializer(
    serializers.Serializer
):

    RISK_CHOICES = [
        ("Low", "Low"),
        ("Moderate", "Moderate"),
        ("High", "High"),
    ]

    INVESTMENT_GOALS = [
        ("Wealth Creation", "Wealth Creation"),
        ("Retirement", "Retirement"),
        ("Tax Saving", "Tax Saving"),
        ("Child Education", "Child Education"),
    ]

    age = serializers.IntegerField(
        min_value=18,
        max_value=100
    )

    profession = serializers.CharField(
        max_length=100
    )

    monthly_income = serializers.FloatField(
        min_value=0
    )

    monthly_expenses = serializers.FloatField(
        min_value=0
    )

    risk_tolerance = serializers.ChoiceField(
        choices=RISK_CHOICES
    )

    investment_horizon = serializers.IntegerField(
        min_value=1,
        max_value=50
    )

    investment_goal = serializers.ChoiceField(
        choices=INVESTMENT_GOALS
    )

    def validate(self, data):

        if (
            data["monthly_expenses"]
            >
            data["monthly_income"]
        ):

            raise serializers.ValidationError(
                "Monthly expenses cannot exceed monthly income."
            )

        return data


class CapitalGainsRequestSerializer(
    serializers.Serializer
):

    ASSET_TYPES = [
        ("EQUITY", "EQUITY"),
        ("DEBT", "DEBT"),
    ]

    purchase_price = serializers.FloatField(
        min_value=0
    )

    current_price = serializers.FloatField(
        min_value=0
    )

    units = serializers.FloatField(
        min_value=0.0001
    )

    purchase_date = serializers.DateField()

    asset_type = serializers.ChoiceField(
        choices=ASSET_TYPES
    )

    income_tax_rate = serializers.FloatField(
        min_value=0,
        max_value=1,
        required=False,
        default=0.30
    )

    def validate(self, data):

        from datetime import date

        if data["purchase_date"] > date.today():

            raise serializers.ValidationError(
                "Purchase date cannot be in the future."
            )

        return data
