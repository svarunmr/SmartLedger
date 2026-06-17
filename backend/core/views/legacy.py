from datetime import date as dt
import logging
from django.http import HttpResponse
from django.db.models import Count
from django.db import transaction as db_transaction
from django.conf import settings

from ..constants import (
    catagory_choices,
    INCOME_CATEGORIES,
    INVESTMENT_CATEGORIES,
    INVESTMENT_RETURN_CATEGORIES,
    SAVINGS_CATEGORIES,
    SPENDING_CATEGORIES,
    TAX_CATEGORIES,
    TRANSFER_CATEGORIES,
)

import pandas as pd

from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.response import Response
from rest_framework.decorators import (
    action,
    api_view,
    permission_classes,
)

from django_filters.rest_framework import DjangoFilterBackend

from ..models import (
    Transaction,
    TransactionImage,
    MutualFund,
    Portfolio,
    PortfolioSale,
    SIPPlan,
    RecommendationSession
)

from ..serializers import (
    TransactionViewSerializer,
    TransactionCreateSerializer,
    TransactionUpdateSerializer,
    TransactionImageSerializer,
    CustomUserUpdateSerializer,
    MutualFundSerializer,
    PortfolioSerializer,
    PortfolioCreateSerializer,
    PortfolioPurchaseSerializer,
    PortfolioSaleSerializer,
    PortfolioSellSerializer,
    SIPPlanSerializer,
    RecommendationSessionSerializer
)
from ..serializers import (
    RecommendationRequestSerializer,
    PortfolioOptimizationRequestSerializer,
    SIPRecommendationRequestSerializer,
    CapitalGainsRequestSerializer,
)

from ..filters import TransactionFilters
from ..pagination import DefaultPagination

from ..image_to_transaction import image_to_transaction
from ..analysis import transaction_analysis
from ..transaction_to_pdf import create_transaction_pdf

from ..services.data_processor import (
    load_and_process_data
)

from ..services.recommendation_engine import (
    recommend_funds,
    calculate_user_risk_score
)

from ..services.portfolio_optimizer import (
    optimize_portfolio
)

from ..services.llm_integration import (
    get_sip_recommendation,
    get_portfolio_optimization,
    explain_recommendations_with_gemini,
)

from ..services.tax import (
    TaxPlanner
)

from ..services.financial_snapshot import (
    FinancialSnapshotService
)
from ..services.portfolio_lifecycle import (
    calculate_sale_gain
)
from ..services.receipt_engine import (
    validate_uploaded_image
)
from ..services.transaction_engine import (
    sum_amount_for_categories
)

logger = logging.getLogger(__name__)


def _sum_for(queryset, categories):

    return sum_amount_for_categories(queryset, categories)


# ======================================
# TRANSACTION VIEWSET
# ======================================

class TransactionViewSet(viewsets.ModelViewSet):

    http_method_names = [
        'get',
        'post',
        'patch',
        'delete'
    ]

    permission_classes = [
        IsAuthenticated
    ]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter
    ]

    search_fields = [
        'description'
    ]

    ordering_fields = [
        'amount',
        'date'
    ]

    filterset_class = TransactionFilters

    pagination_class = DefaultPagination

    def get_serializer_class(self):

        if self.request.method == 'POST':

            return TransactionCreateSerializer

        elif self.request.method == 'PATCH':

            return TransactionUpdateSerializer

        return TransactionViewSerializer

    def get_queryset(self):

        # Financial ledger data must stay scoped to the authenticated user.
        # Staff/admin users can use Django admin for cross-user inspection; API
        # totals power dashboards and planners, so widening here makes income
        # and spending appear shared across accounts.
        return Transaction.objects.filter(
            user=self.request.user
        )

    def list(
        self,
        request,
        *args,
        **kwargs
    ):

        queryset = self.filter_queryset(
            self.get_queryset()
        )

        totals = queryset.aggregate(
            transaction_count=Count('id')
        )

        total_income = _sum_for(
            queryset,
            INCOME_CATEGORIES
        )
        total_spending = _sum_for(
            queryset,
            SPENDING_CATEGORIES
        )
        total_investments = _sum_for(
            queryset,
            INVESTMENT_CATEGORIES
        )
        total_investment_returns = _sum_for(
            queryset,
            INVESTMENT_RETURN_CATEGORIES
        )
        total_savings = _sum_for(
            queryset,
            SAVINGS_CATEGORIES
        )
        total_transfers = _sum_for(
            queryset,
            TRANSFER_CATEGORIES
        )
        total_tax = _sum_for(
            queryset,
            TAX_CATEGORIES
        )
        total_expenses = (
            total_spending +
            total_investments +
            total_savings +
            total_transfers +
            total_tax
        )
        wealth_building_amount = (
            total_investments +
            total_savings
        )
        net_cash_flow = (
            total_income +
            total_investment_returns -
            total_spending -
            total_investments -
            total_savings -
            total_tax -
            total_transfers
        )

        page = self.paginate_queryset(queryset)

        serializer = self.get_serializer(
            page or queryset,
            many=True
        )

        if page is not None:

            response = self.get_paginated_response(
                serializer.data
            )

        else:

            response = Response(serializer.data)

        response.data['totals'] = {

            'total_income': float(total_income),

            'total_expenses': float(total_expenses),

            'net_amount': float(total_income - total_expenses),

            'total_transactions':
                totals['transaction_count'],

            'total_spending': float(total_spending),

            'total_investments': float(total_investments),

            'total_investment_returns':
                float(total_investment_returns),

            'total_savings': float(total_savings),

            'total_transfers': float(total_transfers),

            'total_tax': float(total_tax),

            'wealth_building_amount':
                float(wealth_building_amount),

            'net_cash_flow': float(net_cash_flow),
        }

        return response

    def destroy(
        self,
        request,
        *args,
        **kwargs
    ):

        transaction = self.get_object()

        # Portfolio purchases use the ledger transaction as their audit link.
        # Deleting it from the ledger would leave portfolio and tax views stale.
        if transaction.portfolio_purchases.exists():
            logger.info(
                "Blocked linked transaction delete",
                extra={
                    'user_id': request.user.id,
                    'transaction_id': transaction.id,
                }
            )
            return Response(
                {
                    "error": (
                        "This transaction is linked to a portfolio holding. "
                        "Delete or sell the holding first."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return super().destroy(
            request,
            *args,
            **kwargs
        )

# ======================================
# IMAGE TO TRANSACTION VIEWSET
# ======================================
# ======================================
# IMAGE TO TRANSACTION VIEWSET
# ======================================

class ImageToTransactionViewSet(
    viewsets.ModelViewSet
):

    http_method_names = [
        'post'
    ]

    queryset = TransactionImage.objects.all()

    serializer_class = (
        TransactionImageSerializer
    )

    permission_classes = [
        IsAuthenticated
    ]

    def _validate_image(self, request):

        image_file = (
            request.FILES.get('image') or
            request.FILES.get('file') or
            request.FILES.get('receipt') or
            request.FILES.get('receipt_image')
        )
        validation_error = validate_uploaded_image(image_file)

        if validation_error:
            return None, Response(
                {
                    "error": validation_error,
                    "accepted_fields": [
                        "image",
                        "file",
                        "receipt",
                        "receipt_image",
                    ],
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return image_file, None

    def _extract_drafts(self, image_file):
        valid_categories = [
            choice[0]
            for choice in catagory_choices
        ]

        image_bytes = image_file.read()

        # Resolve through core.views for backward-compatible test/extension
        # patch points after views.py became a package.
        from core import views as views_package

        transactions_data = views_package.image_to_transaction(
            image_bytes=image_bytes,
            api_key=getattr(settings, "GEMINI_API_KEY", ""),
            mime_type=image_file.content_type
        )

        if isinstance(transactions_data, dict):
            if transactions_data.get("fallback_used"):
                return [], transactions_data
            transactions_data = transactions_data.get("transactions", [])

        drafts = []

        for item in transactions_data or []:
            try:
                amount = float(item.get("amount", 0))
                if amount <= 0:
                    continue

                category = item.get(
                    "category",
                    "miscellaneous"
                )
                if category not in valid_categories:
                    category = "miscellaneous"

                drafts.append({
                    "description": item.get(
                        "description",
                        "Unknown Transaction"
                    ),
                    "amount": amount,
                    "date": item.get("date") or dt.today().isoformat(),
                    "category": category,
                    "is_recurring": False,
                })
            except Exception:
                continue

        return drafts, {
            "ai_available": True,
            "fallback_used": False,
            "message": "",
        }

    def _save_drafts(self, request, drafts):

        serializer = TransactionCreateSerializer(
            data=drafts,
            many=True,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        transactions = [
            Transaction(
                user=request.user,
                **item
            )
            for item in serializer.validated_data
        ]

        saved = Transaction.objects.bulk_create(
            transactions
        )

        logger.info(
            "Receipt commit saved transactions",
            extra={
                'user_id': request.user.id,
                'transaction_count': len(saved),
            }
        )

        return TransactionViewSerializer(
            saved,
            many=True
        ).data

    @action(
        detail=False,
        methods=['post'],
        url_path='preview'
    )
    def preview(self, request):

        image_file, error_response = self._validate_image(request)

        if error_response:
            return error_response

        try:
            drafts, ai_meta = self._extract_drafts(image_file)
        except ValueError as exc:
            return Response(
                {
                    "success": False,
                    "ai_available": False,
                    "fallback_used": True,
                    "message": str(exc),
                    "drafts": [],
                    "transactions": [],
                },
                status=status.HTTP_200_OK
            )
        except Exception as exc:
            logger.warning(
                "Receipt preview failed",
                extra={
                    'user_id': request.user.id,
                    'error': str(exc)[:300],
                }
            )
            return Response(
                {
                    "success": False,
                    "ai_available": False,
                    "fallback_used": True,
                    "message": "Unable to process image.",
                    "drafts": [],
                    "transactions": [],
                },
                status=status.HTTP_200_OK
            )

        if not drafts:
            return Response(
                {
                    "success": False,
                    "ai_available": ai_meta.get("ai_available", False),
                    "fallback_used": ai_meta.get("fallback_used", True),
                    "message": (
                        ai_meta.get("message") or
                        "No transactions extracted."
                    ),
                    "drafts": [],
                    "transactions": [],
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "success": True,
                **ai_meta,
                "count": len(drafts),
                "drafts": drafts,
                "transactions": drafts,
            },
            status=status.HTTP_200_OK
        )

    @action(
        detail=False,
        methods=['post'],
        url_path='commit'
    )
    @db_transaction.atomic
    def commit(self, request):

        drafts = (
            request.data.get('transactions') or
            request.data.get('drafts') or
            []
        )

        if not isinstance(drafts, list) or not drafts:
            return Response(
                {"error": "No transaction drafts provided."},
                status=status.HTTP_400_BAD_REQUEST
            )

        saved = self._save_drafts(request, drafts)

        return Response(
            {
                "success": True,
                "count": len(saved),
                "transactions": saved,
            },
            status=status.HTTP_201_CREATED
        )

    def create(
        self,
        request,
        *args,
        **kwargs
    ):

        image_file = request.FILES.get(
            'image'
        )

        # ==================================
        # IMAGE VALIDATION
        # ==================================

        if not image_file:

            return Response(

                {
                    "error":
                        "No image file provided."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # MIME TYPE VALIDATION
        # ==================================

        allowed_types = [
            "image/jpeg",
            "image/png",
            "image/jpg",
            "image/webp"
        ]

        if (
            image_file.content_type
            not in allowed_types
        ):

            return Response(

                {
                    "error":
                        "Unsupported image format."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # FILE SIZE VALIDATION
        # ==================================

        if image_file.size > 5 * 1024 * 1024:

            return Response(

                {
                    "error":
                        "Image file exceeds 5MB limit."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # VALID CATEGORIES
        # ==================================

        valid_categories = [

            choice[0]

            for choice in catagory_choices
        ]

        # ==================================
        # GEMINI EXTRACTION
        # ==================================

        try:

            image_bytes = image_file.read()

            from core import views as views_package

            transactions_data = (
                views_package.image_to_transaction(

                    image_bytes=image_bytes,

                    api_key=getattr(settings, "GEMINI_API_KEY", ""),

                    mime_type=image_file.content_type
                )
            )

            if isinstance(transactions_data, dict):
                if transactions_data.get("fallback_used"):
                    return Response(
                        {
                            "success": False,
                            "ai_available": transactions_data.get(
                                "ai_available",
                                False
                            ),
                            "fallback_used": True,
                            "message": transactions_data.get(
                                "message",
                                "Unable to process image."
                            ),
                            "error_type": transactions_data.get("error_type"),
                            "error_message": transactions_data.get(
                                "error_message"
                            ),
                            "transactions": [],
                        },
                        status=status.HTTP_200_OK
                    )
                transactions_data = transactions_data.get("transactions", [])

        except Exception as e:

            logger.warning(
                "Receipt legacy extraction failed",
                extra={
                    'user_id': request.user.id,
                    'error': str(e)[:300],
                }
            )

            return Response(

                {
                    "error":
                        "Unable to process image."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # EMPTY EXTRACTION
        # ==================================

        if not transactions_data:

            return Response(

                {
                    "error":
                        "No transactions extracted."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        transactions = []

        # ==================================
        # BUILD TRANSACTIONS
        # ==================================

        for item in transactions_data:

            try:

                # ------------------------------
                # AMOUNT VALIDATION
                # ------------------------------

                try:

                    amount = float(

                        item.get(
                            "amount",
                            0
                        )
                    )

                    if amount <= 0:

                        continue

                except Exception:

                    continue

                # ------------------------------
                # CATEGORY VALIDATION
                # ------------------------------

                category = item.get(
                    "category",
                    "miscellaneous"
                )

                if (
                    category
                    not in valid_categories
                ):

                    category = (
                        "miscellaneous"
                    )

                # ------------------------------
                # DATE VALIDATION
                # ------------------------------

                transaction_date = item.get(
                    "date",
                    dt.today()
                )

                if not transaction_date:

                    transaction_date = (
                        dt.today()
                    )

                # ------------------------------
                # DESCRIPTION
                # ------------------------------

                description = item.get(
                    "description",
                    "Unknown Transaction"
                )

                # ------------------------------
                # CREATE TRANSACTION OBJECT
                # ------------------------------

                transaction = Transaction(

                    user=request.user,

                    description=description,

                    amount=amount,

                    date=transaction_date,

                    category=category,
                )

                transactions.append(
                    transaction
                )

            except Exception as err:

                print(

                    "Transaction build error:",

                    err
                )

                continue

        # ==================================
        # NO VALID TRANSACTIONS
        # ==================================

        if not transactions:

            return Response(

                {
                    "error":
                        "No valid transactions extracted."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # SAVE TRANSACTIONS
        # ==================================

        Transaction.objects.bulk_create(
            transactions
        )

        # ==================================
        # FETCH SAVED TRANSACTIONS
        # ==================================

        saved_transactions = (
            Transaction.objects.filter(

                user=request.user

            ).order_by(
                '-id'
            )[:len(transactions)]
        )

        # ==================================
        # SERIALIZE RESPONSE
        # ==================================

        serializer = (
            TransactionViewSerializer(

                saved_transactions,

                many=True
            )
        )

        return Response(

            {
                "success": True,

                "count":
                    len(saved_transactions),

                "transactions":
                    serializer.data
            },

            status=status.HTTP_200_OK
        )
 # ======================================
# ANALYSIS VIEW
# ======================================

class AnalysisView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def _normalize_ai_analysis(self, result):
        if not isinstance(result, dict):
            return result

        quick_tips = result.get("quick_tips")
        warnings = result.get("warnings")
        good_habits = result.get("good_habits")

        if isinstance(quick_tips, str):
            quick_tips_text = quick_tips
        elif isinstance(quick_tips, list):
            quick_tips_text = "\n".join(str(item) for item in quick_tips)
        else:
            quick_tips_text = ""

        if isinstance(warnings, str):
            warnings_text = warnings
        elif isinstance(warnings, list):
            warnings_text = "\n".join(str(item) for item in warnings)
        else:
            warnings_text = ""

        if isinstance(good_habits, str):
            good_habits_text = good_habits
        elif isinstance(good_habits, list):
            good_habits_text = "\n".join(str(item) for item in good_habits)
        else:
            good_habits_text = ""

        result.setdefault(
            "summary",
            result.get("overview") or result.get("detailed_analysis") or ""
        )
        result.setdefault("suggestion", quick_tips_text)
        result.setdefault(
            "detailed_analysis",
            "\n".join(
                item for item in [
                    result.get("overview", ""),
                    warnings_text and f"Warnings:\n{warnings_text}",
                    good_habits_text and f"Good habits:\n{good_habits_text}",
                ]
                if item
            )
        )

        return result

    def _fallback_analysis(self, current_transactions):
        income = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in INCOME_CATEGORIES
        )
        spending = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in SPENDING_CATEGORIES
        )
        investments = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in INVESTMENT_CATEGORIES
        )
        savings = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in SAVINGS_CATEGORIES
        )
        investment_returns = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in INVESTMENT_RETURN_CATEGORIES
        )
        tax = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in TAX_CATEGORIES
        )
        transfers = sum(
            float(item['amount'])
            for item in current_transactions
            if item['category'] in TRANSFER_CATEGORIES
        )
        spending_by_category = {}
        for item in current_transactions:
            category = item['category']
            if category in SPENDING_CATEGORIES:
                spending_by_category[category] = (
                    spending_by_category.get(category, 0) +
                    float(item['amount'])
                )
        top_category = (
            max(
                spending_by_category.items(),
                key=lambda entry: entry[1]
            )
            if spending_by_category else None
        )

        net_cash_flow = (
            income +
            investment_returns -
            spending -
            investments -
            savings -
            tax -
            transfers
        )
        spending_ratio = spending / income if income else 0
        savings_rate = (
            ((savings + investments + max(net_cash_flow, 0)) / income) * 100
            if income else 0
        )
        investment_ratio = (
            (investments / income) * 100
            if income else 0
        )
        score = 60
        warnings = []
        quick_tips = []
        good_habits = []

        if income and spending_ratio > 0.75:
            score -= 15
            warnings.append(
                "Consumption spending is high compared with income."
            )
        elif income:
            score += 10
            good_habits.append(
                "Consumption spending is separated from investments and savings."
            )

        if investments or savings:
            score += 10
            good_habits.append(
                "Wealth-building transactions are recorded this month."
            )
        elif income:
            quick_tips.append(
                "Consider moving part of surplus cash into savings or investments."
            )

        if net_cash_flow < 0:
            warnings.append(
                "Net cash flow is negative for the selected period."
            )
        else:
            quick_tips.append(
                "Review tax and investment plans while cash flow is positive."
            )

        score = max(0, min(100, score))
        deterministic_insights = [
            f"Income: INR {income:,.0f}",
            f"Consumption spending: INR {spending:,.0f}",
            f"Savings rate: {savings_rate:.1f}%",
            f"Investment ratio: {investment_ratio:.1f}%",
            f"Net cash flow: INR {net_cash_flow:,.0f}",
        ]

        if top_category:
            deterministic_insights.append(
                f"Top spending category: {top_category[0]} "
                f"(INR {top_category[1]:,.0f})"
            )
        insights = [
            {
                "label": "Income",
                "value": round(income, 2),
                "detail": "Total income recorded for the selected month.",
            },
            {
                "label": "Consumption spending",
                "value": round(spending, 2),
                "detail": "Excludes investments, savings, tax, and transfers.",
            },
            {
                "label": "Savings rate",
                "value": round(savings_rate, 2),
                "detail": "Includes savings, investments, and positive cash flow.",
            },
            {
                "label": "Investment ratio",
                "value": round(investment_ratio, 2),
                "detail": "Investment transactions as a share of income.",
            },
        ]

        return {
            "ai_available": False,
            "fallback_used": True,
            "message": (
                "AI provider unavailable. Showing deterministic financial analytics."
            ),
            "deterministic_insights": deterministic_insights,
            "insights": insights,
            "summary": (
                f"Income INR {income:,.0f}, consumption spending INR "
                f"{spending:,.0f}, investments INR {investments:,.0f}, "
                f"savings INR {savings:,.0f}."
            ),
            "overview": (
                f"Net cash flow is INR {net_cash_flow:,.0f}. "
                f"Savings rate is {savings_rate:.1f}% and investment "
                f"ratio is {investment_ratio:.1f}% for this period."
            ),
            "suggestion": "AI analysis is unavailable, so this deterministic summary uses ledger categories.",
            "detailed_analysis": (
                f"Net cash flow is INR {net_cash_flow:,.0f}. "
                "Investment and savings categories are not treated as normal spending."
            ),
            "financial_score": {
                "score": score,
                "status": (
                    "Stable" if score >= 60 else "Needs attention"
                ),
            },
            "quick_tips": quick_tips,
            "warnings": warnings,
            "good_habits": good_habits,
        }

    def get(
        self,
        request,
        *args,
        **kwargs
    ):

        # ==================================
        # VALIDATE MONTH/YEAR
        # ==================================

        try:

            month = int(

                request.GET.get(
                    'month',
                    dt.today().month
                )
            )

            year = int(

                request.GET.get(
                    'year',
                    dt.today().year
                )
            )

        except ValueError:

            return Response(

                {
                    "error":
                        "Month and year must be integers."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # MONTH RANGE VALIDATION
        # ==================================

        if month < 1 or month > 12:

            return Response(

                {
                    "error":
                        "Month must be between 1 and 12."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # YEAR VALIDATION
        # ==================================

        if year < 2000 or year > dt.today().year:

            return Response(

                {
                    "error":
                        "Invalid year provided."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # CURRENT MONTH TRANSACTIONS
        # ==================================

        current_qs = (

            request.user.transactions.filter(

                date__year=year,

                date__month=month
            )
        )

        # ==================================
        # PREVIOUS MONTH TRANSACTIONS
        # ==================================

        previous_qs = (

            request.user.transactions.filter(

                date__year=(

                    year
                    if month > 1
                    else year - 1
                ),

                date__month=(

                    month - 1
                    if month > 1
                    else 12
                )
            )
        )

        current_transactions = list(

            current_qs.values(

                'date',
                'description',
                'amount',
                'category'
            )
        )

        previous_transactions = list(

            previous_qs.values(

                'date',
                'description',
                'amount',
                'category'
            )
        )

        # ==================================
        # FORMAT DATES
        # ==================================

        for t in (

            current_transactions +
            previous_transactions
        ):

            t['date'] = (

                t['date']
                .strftime('%Y-%m-%d')
            )

        # ==================================
        # EMPTY TRANSACTION CHECK
        # ==================================

        if not current_transactions:

            return Response(

                {
                    "ai_available": False,
                    "fallback_used": True,
                    "message": "No transactions found for this month.",
                    "overview": (
                        "Add income and expense transactions to generate "
                        "financial analytics for this period."
                    ),
                    "deterministic_insights": [],
                    "current_transactions": [],
                    "previous_transactions": [],
                    "quick_tips": [
                        "Add salary or income transactions first.",
                        "Add regular expenses so spending trends can be calculated."
                    ],
                    "warnings": [],
                    "good_habits": [],
                    "financial_score": {
                        "score": 0,
                        "status": "Needs data",
                    },
                },

                status=status.HTTP_200_OK
            )

        # ==================================
        # GEMINI API KEY CHECK
        # ==================================

        api_key = settings.GEMINI_API_KEY

        if not api_key:

            return Response(
                self._fallback_analysis(current_transactions),
                status=status.HTTP_200_OK
            )

        # ==================================
        # AI ANALYSIS
        # ==================================

        try:

            result = transaction_analysis(

                api_key,

                current_transactions,

                previous_transactions
            )
            if isinstance(result, dict) and result.get('error'):
                raise ValueError(result.get('error'))
            if isinstance(result, dict):
                result.setdefault("ai_available", True)
                result.setdefault("fallback_used", False)
                result = self._normalize_ai_analysis(result)

        except Exception as e:

            logger.info(
                "Falling back to deterministic analysis",
                extra={
                    'user_id': request.user.id,
                    'month': month,
                    'year': year,
                }
            )

            return Response(
                self._fallback_analysis(current_transactions),
                status=status.HTTP_200_OK
            )

        return Response(

            result,

            status=status.HTTP_200_OK
        )

# ======================================
# USER UPDATE
# ======================================

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])

def user_update(request):

    serializer = (
        CustomUserUpdateSerializer(

            request.user,

            data=request.data,

            partial=True
        )
    )

    if serializer.is_valid():

        serializer.save()

        return Response(serializer.data)

    return Response(

        serializer.errors,

        status=status.HTTP_400_BAD_REQUEST
    )

# ======================================
# PDF DOWNLOAD
# ======================================

class TransactionPDFView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(
        self,
        request,
        *args,
        **kwargs
    ):

        # ==================================
        # VALIDATE MONTH/YEAR
        # ==================================

        try:

            month = int(

                request.GET.get(
                    'month',
                    dt.today().month
                )
            )

            year = int(

                request.GET.get(
                    'year',
                    dt.today().year
                )
            )

        except ValueError:

            return Response(

                {
                    "error":
                        "Month and year must be integers."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # MONTH VALIDATION
        # ==================================

        if month < 1 or month > 12:

            return Response(

                {
                    "error":
                        "Month must be between 1 and 12."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        # ==================================
        # YEAR VALIDATION
        # ==================================

        if year < 2000 or year > dt.today().year:

            return Response(

                {
                    "error":
                        "Invalid year provided."
                },

                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            # ==================================
            # FETCH TRANSACTIONS
            # ==================================

            transactions_qs = (

                request.user.transactions.filter(

                    date__year=year,

                    date__month=month

                ).order_by(
                    'date'
                )
            )

            transactions = list(

                transactions_qs.values(

                    'date',
                    'description',
                    'amount',
                    'category'
                )
            )

            # ==================================
            # EMPTY DATA CHECK
            # ==================================

            if not transactions:

                return Response(

                    {
                        "error":
                            "No transactions found."
                    },

                    status=status.HTTP_404_NOT_FOUND
                )

            # ==================================
            # FORMAT DATES
            # ==================================

            for t in transactions:

                t['date'] = (

                    t['date']
                    .strftime('%Y-%m-%d')
                )

            # ==================================
            # GENERATE PDF
            # ==================================

            pdf_data = (
                create_transaction_pdf(
                    transactions
                )
            )

            # ==================================
            # PDF VALIDATION
            # ==================================

            if not pdf_data:

                return Response(

                    {
                        "error":
                            "Failed to generate PDF."
                    },

                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            # ==================================
            # PDF RESPONSE
            # ==================================

            response = HttpResponse(

                pdf_data,

                content_type='application/pdf'
            )

            response[
                'Content-Disposition'
            ] = (

                f'attachment; '

                f'filename="transactions_'

                f'{year}_{month:02d}.pdf"'
            )

            return response

        except Exception as e:

            print(
                "PDF Generation Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "PDF generation failed."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

# ======================================
# MUTUAL FUND RECOMMENDATION API
# ======================================

class RecommendationAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = RecommendationRequestSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            validated_data = serializer.validated_data

            risk_level = calculate_user_risk_score(

                user_age=validated_data[
                    "user_age"
                ],

                monthly_income=validated_data[
                    "monthly_income"
                ],

                monthly_expenses=validated_data[
                    "monthly_expenses"
                ],

                investment_horizon=validated_data[
                    "investment_horizon"
                ],

                investment_goal=validated_data[
                    "investment_goal"
                ]
            )

            df = load_and_process_data()

            recommendations = recommend_funds(

                df=df,

                risk_level=risk_level,

                investment_horizon=validated_data[
                    "investment_horizon"
                ],

                investment_goal=validated_data[
                    "investment_goal"
                ],

                investment_type=validated_data[
                    "investment_type"
                ],

                user_age=validated_data[
                    "user_age"
                ]
            )

            if isinstance(recommendations, dict) and recommendations.get("error"):
                raise ValueError(recommendations["error"])

            explanation_result = explain_recommendations_with_gemini(
                recommendations,
                {
                    "risk_level": risk_level,
                    "investment_horizon": validated_data["investment_horizon"],
                    "investment_goal": validated_data["investment_goal"],
                    "investment_type": validated_data["investment_type"],
                    "user_age": validated_data["user_age"],
                }
            )
            explanation_map = {
                item.get("scheme_name"): item.get("explanation")
                for item in explanation_result.get("explanations", [])
                if isinstance(item, dict)
            }

            cleaned_recommendations = []

            for rec in recommendations:

                cleaned_rec = {}

                for key, value in rec.items():

                    if pd.isna(value):

                        cleaned_rec[key] = None

                    else:

                        cleaned_rec[key] = value

                scheme_name = (
                    cleaned_rec.get("scheme_name") or
                    cleaned_rec.get("fund_name") or
                    "Unnamed Fund"
                )
                cleaned_rec["scheme_name"] = scheme_name
                cleaned_rec["fund_name"] = scheme_name
                cleaned_rec["ai_available"] = explanation_result.get(
                    "ai_available",
                    False
                )
                cleaned_rec["fallback_used"] = explanation_result.get(
                    "fallback_used",
                    True
                )
                cleaned_rec["ai_explanation"] = (
                    explanation_map.get(scheme_name) or
                    cleaned_rec.get("recommendation_reason")
                )

                cleaned_recommendations.append(
                    cleaned_rec
                )

            return Response(
                cleaned_recommendations,
                status=status.HTTP_200_OK
            )

        except Exception as e:

            print(
                "Recommendation API Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "Unable to generate recommendations."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ======================================
# PORTFOLIO OPTIMIZATION API
# ======================================

class PortfolioOptimizationAPIView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        serializer = (
            PortfolioOptimizationRequestSerializer(
                data=request.data
            )
        )

        if not serializer.is_valid():

            return Response(

                serializer.errors,

                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            validated_data = (
                serializer.validated_data
            )

            recommended_funds = (
                validated_data[
                    "recommended_funds"
                ]
            )

            result = optimize_portfolio(
                recommended_funds
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as e:

            print(
                "Portfolio Optimization Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "Unable to optimize portfolio."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
# ======================================
# SIP RECOMMENDATION API
# ======================================

class SIPRecommendationAPIView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]

    def _fallback_recommendation(self, validated_data):
        income = float(validated_data["monthly_income"])
        expenses = float(validated_data["monthly_expenses"])
        surplus = max(income - expenses, 0)
        suggested = max(0, round((surplus * 0.3) / 500) * 500)

        return {
            "ai_available": False,
            "fallback_used": True,
            "message": (
                "AI provider unavailable. Showing deterministic SIP guidance."
            ),
            "amount": suggested,
            "reasoning": (
                "This fallback uses 30% of monthly surplus after expenses. "
                "Paused or completed SIP plans are handled by the financial snapshot."
            ),
            "fund_suggestions": (
                "Generate mutual fund recommendations from the Investment Planner "
                "before choosing specific funds."
            ),
            "risk_assessment": (
                f"Risk tolerance recorded as {validated_data['risk_tolerance']} "
                f"with a {validated_data['investment_horizon']}-year horizon."
            ),
        }

    def post(self, request):

        serializer = (
            SIPRecommendationRequestSerializer(
                data=request.data
            )
        )

        if not serializer.is_valid():

            return Response(

                serializer.errors,

                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            validated_data = (
                serializer.validated_data
            )

            result = get_sip_recommendation(

                age=validated_data[
                    "age"
                ],

                profession=validated_data[
                    "profession"
                ],

                monthly_income=validated_data[
                    "monthly_income"
                ],

                monthly_expenses=validated_data[
                    "monthly_expenses"
                ],

                risk_tolerance=validated_data[
                    "risk_tolerance"
                ],

                investment_horizon=validated_data[
                    "investment_horizon"
                ],

                investment_goal=validated_data[
                    "investment_goal"
                ]
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as e:

            logger.info(
                "Falling back to deterministic SIP recommendation",
                extra={
                    'user_id': request.user.id,
                }
            )

            return Response(
                self._fallback_recommendation(serializer.validated_data),
                status=status.HTTP_200_OK
            )

# ======================================
# CAPITAL GAINS API
# ======================================

class CapitalGainsAPIView(
    APIView
):

    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):

        serializer = (
            CapitalGainsRequestSerializer(
                data=request.data
            )
        )

        if not serializer.is_valid():

            return Response(

                serializer.errors,

                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            validated_data = (
                serializer.validated_data
            )

            tax_service = TaxPlanner()

            result = (
                tax_service
                .calculate_capital_gains(

                    purchase_price=validated_data[
                        "purchase_price"
                    ],

                    current_price=validated_data[
                        "current_price"
                    ],

                    units=validated_data[
                        "units"
                    ],

                    purchase_date=validated_data[
                        "purchase_date"
                    ],

                    asset_type=validated_data[
                        "asset_type"
                    ],

                    income_tax_rate=validated_data[
                        "income_tax_rate"
                    ]
                )
            )

            return Response(
                result,
                status=status.HTTP_200_OK
            )

        except Exception as e:

            print(
                "Capital Gains Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "Unable to calculate capital gains."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# ======================================
# PORTFOLIO CRUD API
# ======================================

class PortfolioAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    # ==================================
    # GET PORTFOLIO
    # ==================================

    def get(self, request):

        try:

            portfolios = (
                Portfolio.objects.filter(
                    user=request.user
                )
            )

            if not portfolios.exists():

                return Response(

                    {
                        "message":
                            "No portfolio entries found.",
                        "data": []
                    },

                    status=status.HTTP_200_OK
                )

            serializer = (
                PortfolioSerializer(

                    portfolios,

                    many=True
                )
            )

            return Response(

                serializer.data,

                status=status.HTTP_200_OK
            )

        except Exception as e:

            print(
                "Portfolio Fetch Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "Unable to fetch portfolio."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    # ==================================
    # ADD PORTFOLIO ENTRY
    # ==================================

    def post(self, request):

        serializer = (
            PortfolioCreateSerializer(

                data=request.data,

                context={
                    'request': request
                }
            )
        )

        if not serializer.is_valid():

            return Response(

                serializer.errors,

                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            serializer.save()

            return Response(

                serializer.data,

                status=status.HTTP_201_CREATED
            )

        except Exception as e:

            print(
                "Portfolio Create Error:",
                str(e)
            )

            return Response(

                {
                    "error":
                        "Unable to create portfolio entry."
                },

                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def patch(self, request, pk):

        try:

            portfolio = Portfolio.objects.get(
                pk=pk,
                user=request.user
            )

        except Portfolio.DoesNotExist:

            return Response(
                {
                    "error":
                        "Portfolio entry not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PortfolioCreateSerializer(
            portfolio,
            data=request.data,
            partial=True,
            context={
                'request': request
            }
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    @db_transaction.atomic
    def delete(self, request, pk):

        try:

            portfolio = Portfolio.objects.get(
                pk=pk,
                user=request.user
            )

        except Portfolio.DoesNotExist:

            return Response(
                {
                    "error":
                        "Portfolio entry not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        raw_delete_linked = request.query_params.get(
            'delete_linked_transaction',
            request.data.get(
                'delete_linked_transaction',
                False
            )
        )

        if isinstance(raw_delete_linked, bool):
            delete_linked = raw_delete_linked
        else:
            normalized_delete_linked = str(raw_delete_linked).lower()
            if normalized_delete_linked not in [
                '0',
                '1',
                'false',
                'true',
                'no',
                'yes',
            ]:
                return Response(
                    {
                        "error": (
                            "delete_linked_transaction must be true or false."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            delete_linked = normalized_delete_linked in ['1', 'true', 'yes']

        linked_transaction = portfolio.purchase_transaction
        portfolio.delete()

        if delete_linked and linked_transaction:
            linked_transaction.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


class PortfolioSaleListAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        sales = PortfolioSale.objects.filter(
            user=request.user
        )

        serializer = PortfolioSaleSerializer(
            sales,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class PortfolioSellAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    @db_transaction.atomic
    def post(self, request, pk):

        try:
            portfolio = Portfolio.objects.select_for_update().get(
                pk=pk,
                user=request.user
            )
        except Portfolio.DoesNotExist:
            return Response(
                {
                    "error":
                        "Portfolio entry not found."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PortfolioSellSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data
        sell_units = float(data['sell_units'])
        sell_price = float(data['sell_price'])

        if sell_units > float(portfolio.units):
            return Response(
                {
                    "error":
                        "Sell units cannot exceed current holding units."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        original_units = float(portfolio.units)
        original_invested = float(portfolio.invested_amount)
        original_current = float(portfolio.current_value)

        gain_data = calculate_sale_gain(
            original_units,
            original_invested,
            sell_units,
            sell_price
        )
        cost_basis = gain_data['cost_basis']
        sale_value = gain_data['sale_value']
        realized_gain = gain_data['realized_gain']
        realized_gain_percent = gain_data['realized_gain_percent']

        linked_transaction = None

        if data.get('create_transaction'):
            linked_transaction = Transaction.objects.create(
                user=request.user,
                description=(
                    f"Sale: {portfolio.fund.scheme_name}"
                ),
                amount=sale_value,
                date=data['sell_date'],
                category='investment_return',
                is_recurring=False
            )

        sale = PortfolioSale.objects.create(
            user=request.user,
            portfolio=portfolio,
            sell_units=sell_units,
            sell_price=sell_price,
            sale_value=sale_value,
            cost_basis=cost_basis,
            realized_gain=realized_gain,
            sell_date=data['sell_date'],
            linked_transaction=linked_transaction
        )

        remaining_units = original_units - sell_units
        holding_closed = remaining_units <= 0.0000001

        if holding_closed:
            portfolio.delete()
            updated_holding = None
        else:
            remaining_ratio = remaining_units / original_units
            portfolio.units = remaining_units
            portfolio.invested_amount = (
                original_invested - cost_basis
            )
            portfolio.current_value = (
                original_current * remaining_ratio
            )
            portfolio.save(
                update_fields=[
                    'units',
                    'invested_amount',
                    'current_value',
                ]
            )
            updated_holding = PortfolioSerializer(
                portfolio
            ).data

        logger.info(
            "Portfolio sale recorded",
            extra={
                'user_id': request.user.id,
                'sale_id': sale.id,
                'portfolio_id': pk,
                'transaction_id': (
                    linked_transaction.id
                    if linked_transaction
                    else None
                ),
                'holding_closed': holding_closed,
            }
        )

        return Response(
            {
                "holding": updated_holding,
                "holding_closed": holding_closed,
                "sale": PortfolioSaleSerializer(sale).data,
                "realized_gain_summary": {
                    "cost_basis_for_sold_units":
                        round(cost_basis, 2),
                    "sale_value": round(sale_value, 2),
                    "realized_gain": round(realized_gain, 2),
                    "realized_gain_percent":
                        round(realized_gain_percent, 2),
                }
            },
            status=status.HTTP_200_OK
        )


class FinancialSnapshotAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        try:
            month = int(
                request.GET.get(
                    'month',
                    dt.today().month
                )
            )
            year = int(
                request.GET.get(
                    'year',
                    dt.today().year
                )
            )
        except ValueError:
            return Response(
                {
                    "error":
                        "Month and year must be integers."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if month < 1 or month > 12:
            return Response(
                {"error": "Month must be between 1 and 12."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if year < 2000 or year > dt.today().year:
            return Response(
                {"error": "Invalid year provided."},
                status=status.HTTP_400_BAD_REQUEST
            )

        snapshot = FinancialSnapshotService(
            request.user
        ).build(
            month=month,
            year=year
        )

        return Response(
            snapshot,
            status=status.HTTP_200_OK
        )


class PortfolioPurchaseAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    @db_transaction.atomic
    def post(self, request):

        serializer = PortfolioPurchaseSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        data = serializer.validated_data

        fund = data.get('fund')

        if not fund:
            fund, _ = MutualFund.objects.get_or_create(
                scheme_name=data['scheme_name'],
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

        purchase_transaction = None

        if data.get('create_transaction'):
            purchase_transaction = Transaction.objects.create(
                user=request.user,
                description=(
                    f"Investment: {fund.scheme_name}"
                ),
                amount=data['invested_amount'],
                date=data['purchase_date'],
                category='investment',
                is_recurring=False
            )

        portfolio = Portfolio.objects.create(
            user=request.user,
            fund=fund,
            invested_amount=data['invested_amount'],
            units=data['units'],
            current_value=data.get(
                'current_value',
                data['invested_amount']
            ),
            purchase_date=data['purchase_date'],
            purchase_transaction=purchase_transaction
        )

        logger.info(
            "Portfolio purchase recorded",
            extra={
                'user_id': request.user.id,
                'portfolio_id': portfolio.id,
                'transaction_id': (
                    purchase_transaction.id
                    if purchase_transaction
                    else None
                ),
            }
        )

        return Response(
            PortfolioSerializer(portfolio).data,
            status=status.HTTP_201_CREATED
        )


class SIPPlanAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def _create_ledger_transaction(self, request, plan):
        return Transaction.objects.create(
            user=request.user,
            date=plan.start_date,
            description=f"SIP - {plan.goal}",
            amount=plan.monthly_amount,
            category='investment',
            is_recurring=True,
        )

    def get(self, request, pk=None):

        queryset = SIPPlan.objects.filter(
            user=request.user
        )

        serializer = SIPPlanSerializer(
            queryset,
            many=True
        )

        return Response(serializer.data)

    @db_transaction.atomic
    def post(self, request):

        serializer = SIPPlanSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()
        self._create_ledger_transaction(
            request,
            serializer.instance
        )

        logger.info(
            "SIP plan saved",
            extra={
                'user_id': request.user.id,
                'sip_plan_id': serializer.instance.id,
            }
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    def patch(self, request, pk):

        try:
            plan = SIPPlan.objects.get(
                pk=pk,
                user=request.user
            )
        except SIPPlan.DoesNotExist:
            return Response(
                {"error": "SIP plan not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = SIPPlanSerializer(
            plan,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        return Response(serializer.data)

    def delete(self, request, pk):

        try:
            plan = SIPPlan.objects.get(
                pk=pk,
                user=request.user
            )
        except SIPPlan.DoesNotExist:
            return Response(
                {"error": "SIP plan not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        plan.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


class RecommendationSessionAPIView(APIView):

    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request, pk=None):

        queryset = RecommendationSession.objects.filter(
            user=request.user
        )

        if pk:
            try:
                session = queryset.get(pk=pk)
            except RecommendationSession.DoesNotExist:
                return Response(
                    {"error": "Recommendation session not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            return Response(
                RecommendationSessionSerializer(session).data
            )

        return Response(
            RecommendationSessionSerializer(
                queryset,
                many=True
            ).data
        )

    def post(self, request):

        serializer = RecommendationSessionSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        logger.info(
            "Recommendation session saved",
            extra={
                'user_id': request.user.id,
                'session_id': serializer.instance.id,
            }
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    def delete(self, request, pk):

        try:
            session = RecommendationSession.objects.get(
                pk=pk,
                user=request.user
            )
        except RecommendationSession.DoesNotExist:
            return Response(
                {"error": "Recommendation session not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        session.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )

# ======================================
# MUTUAL FUND RECOMMENDATION FUNCTION API
# ======================================

from pathlib import Path
import pandas as pd


@api_view(['POST'])
@permission_classes([IsAuthenticated])

def recommend_funds_view(request):

    try:

        csv_path = (
            Path(__file__).resolve().parent
            .parent
            / 'data'
            / 'mutual_fund_performance.csv'
        )

        df = pd.read_csv(csv_path)

        recommendations = recommend_funds(

            df=df,

            risk_level=int(
                request.data.get(
                    'risk_level',
                    3
                )
            ),

            investment_horizon=int(
                request.data.get(
                    'investment_horizon',
                    5
                )
            ),

            investment_goal=request.data.get(
                'investment_goal',
                'Wealth Creation'
            ),

            investment_type=request.data.get(
                'investment_type',
                'SIP'
            ),

            user_age=int(
                request.data.get(
                    'user_age',
                    25
                )
            )
        )

        return Response(
            recommendations,
            status=status.HTTP_200_OK
        )

    except Exception as e:

        return Response(

            {
                "error": str(e)
            },

            status=status.HTTP_400_BAD_REQUEST
        )

