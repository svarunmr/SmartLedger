from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (

    # Existing APIs
    TransactionViewSet,
    ImageToTransactionViewSet,
    AnalysisView,
    TransactionPDFView,
    user_update,

    # Mutual Fund APIs
    recommend_funds_view,
    RecommendationAPIView,
    PortfolioOptimizationAPIView,
    SIPRecommendationAPIView,
    CapitalGainsAPIView,
    PortfolioAPIView,
    FinancialSnapshotAPIView,
    PortfolioPurchaseAPIView,
    PortfolioSaleListAPIView,
    PortfolioSellAPIView,
    GeminiStatusAPIView,
    TransactionCategoryMetaAPIView,
    SIPPlanAPIView,
    RecommendationSessionAPIView,
)

# =====================================
# ROUTERS
# =====================================

router = DefaultRouter()

router.register(
    r'transactions',
    TransactionViewSet,
    basename='transaction'
)

router.register(
    r'image-to-transaction',
    ImageToTransactionViewSet,
    basename='image-to-transaction'
)

# =====================================
# URL PATTERNS
# =====================================

urlpatterns = [

    # ---------------------------------
    # Router URLs
    # ---------------------------------
    path('', include(router.urls)),

    # ---------------------------------
    # Analysis
    # ---------------------------------
    path(
        'analysis/',
        AnalysisView.as_view(),
        name='analysis'
    ),

    # ---------------------------------
    # User Update
    # ---------------------------------
    path(
        'user/update/',
        user_update,
        name='user-update'
    ),

    # ---------------------------------
    # PDF Download
    # ---------------------------------
    path(
        'transactions/pdf/download/',
        TransactionPDFView.as_view(),
        name='transaction-pdf'
    ),

    # =================================
    # MUTUAL FUND APIs
    # =================================

    # Fund Recommendation
    path(
        'mutual-funds/recommend/',
        recommend_funds_view,
        name='recommend-funds'
    ),

    # Advanced Recommendation API
    path(
        'recommendations/',
        RecommendationAPIView.as_view(),
        name='recommendations'
    ),

    # Portfolio Optimization
    path(
        'portfolio/optimize/',
        PortfolioOptimizationAPIView.as_view(),
        name='portfolio-optimize'
    ),

    path(
        'financial-snapshot/',
        FinancialSnapshotAPIView.as_view(),
        name='financial-snapshot'
    ),

    path(
        'meta/transaction-categories/',
        TransactionCategoryMetaAPIView.as_view(),
        name='transaction-categories-meta'
    ),

    path(
        'meta/gemini-status/',
        GeminiStatusAPIView.as_view(),
        name='gemini-status'
    ),

    # SIP Recommendation
    path(
        'sip/recommend/',
        SIPRecommendationAPIView.as_view(),
        name='sip-recommend'
    ),

    # Capital Gains Calculator
    path(
        'capital-gains/',
        CapitalGainsAPIView.as_view(),
        name='capital-gains'
    ),

    # Portfolio CRUD
    path(
        'portfolio/',
        PortfolioAPIView.as_view(),
        name='portfolio'
    ),

    path(
        'portfolio/purchase/',
        PortfolioPurchaseAPIView.as_view(),
        name='portfolio-purchase'
    ),

    path(
        'portfolio/sales/',
        PortfolioSaleListAPIView.as_view(),
        name='portfolio-sales'
    ),

    path(
        'portfolio/<int:pk>/sell/',
        PortfolioSellAPIView.as_view(),
        name='portfolio-sell'
    ),

    path(
        'portfolio/<int:pk>/',
        PortfolioAPIView.as_view(),
        name='portfolio-detail'
    ),

    path(
        'sip-plans/',
        SIPPlanAPIView.as_view(),
        name='sip-plans'
    ),

    path(
        'sip-plans/<int:pk>/',
        SIPPlanAPIView.as_view(),
        name='sip-plan-detail'
    ),

    path(
        'recommendation-sessions/',
        RecommendationSessionAPIView.as_view(),
        name='recommendation-sessions'
    ),

    path(
        'recommendation-sessions/<int:pk>/',
        RecommendationSessionAPIView.as_view(),
        name='recommendation-session-detail'
    ),
]
