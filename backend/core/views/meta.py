from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.constants import TRANSACTION_CATEGORY_META
from core.services.gemini_client import (
    gemini_status_probe,
)


class TransactionCategoryMetaAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            'categories': TRANSACTION_CATEGORY_META,
        })


class GeminiStatusAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        status = gemini_status_probe(include_generation=True)

        return Response({
            "configured": status["configured"],
            "model": status["model"],
            "sdk": status["sdk"],
            "text_generation_ok": bool(status["text_generation_ok"]),
            "available_models_sample": status["available_models_sample"],
            "error_type": status["error_type"],
            "error_message": status["error_message"],
            # Kept for older diagnostics consumers.
            "sdk_import_ok": status["sdk_import_ok"],
            "simple_generation_ok": bool(status["text_generation_ok"]),
            "error": status["error_message"],
        })


__all__ = [
    'GeminiStatusAPIView',
    'TransactionCategoryMetaAPIView',
]
