import json
import logging
import random
import re
import time
from concurrent.futures import ThreadPoolExecutor, TimeoutError

from django.conf import settings

logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
RETRYABLE_ERROR_TYPES = {
    "rate_limit",
    "server_error",
    "service_unavailable",
    "deadline_exceeded",
    "timeout",
    "network_error",
}


class GeminiConfigurationError(Exception):
    pass


class GeminiSDKImportError(Exception):
    pass


class GeminiJSONError(Exception):
    pass


def _redact(message):
    raw = str(message or "")[:500]
    key = getattr(settings, "GEMINI_API_KEY", "")
    if key:
        raw = raw.replace(key, "[REDACTED_GEMINI_API_KEY]")
    return raw


def _get_api_key():
    return str(getattr(settings, "GEMINI_API_KEY", "") or "").strip()


def is_gemini_configured():
    key = _get_api_key()
    return bool(key and key != "dummy-key")


def get_configured_model():
    model = str(
        getattr(settings, "GEMINI_MODEL", "") or DEFAULT_GEMINI_MODEL
    ).strip()
    return model or DEFAULT_GEMINI_MODEL


def import_genai_sdk():
    try:
        from google import genai  # noqa: WPS433
        from google.genai import types  # noqa: WPS433
    except Exception as exc:
        raise GeminiSDKImportError(
            f"google-genai SDK import failed: {_redact(exc)}"
        ) from exc

    return genai, types


def get_client():
    if not is_gemini_configured():
        raise GeminiConfigurationError("GEMINI_API_KEY is not configured.")

    genai, _ = import_genai_sdk()
    return genai.Client(api_key=_get_api_key())


def _classify_error(exc):
    message = _redact(exc)
    lowered = message.lower()
    status_code = getattr(exc, "status_code", None) or getattr(
        exc, "code", None
    )

    if isinstance(exc, GeminiConfigurationError):
        return "configuration", message, False
    if isinstance(exc, GeminiSDKImportError):
        return "sdk_import", message, False
    if isinstance(exc, TimeoutError):
        return "timeout", "Gemini request timed out.", True
    if isinstance(exc, GeminiJSONError):
        return "json_parse_error", message, False
    if isinstance(exc, (ConnectionError, TimeoutError)):
        return "network_error", message, True

    if status_code in [400]:
        return "invalid_request", message, False
    if status_code in [401, 403]:
        return "permission_denied", message, False
    if status_code == 404 or "404" in lowered or "not found" in lowered:
        return "model_not_found", message, False
    if status_code == 429 or "429" in lowered or "resource_exhausted" in lowered:
        return "rate_limit", message, True
    if status_code == 500 or "500" in lowered or "internal" in lowered:
        return "server_error", message, True
    if status_code == 503 or "503" in lowered or "unavailable" in lowered:
        return "service_unavailable", message, True
    if (
        status_code == 504 or
        "504" in lowered or
        "deadline_exceeded" in lowered
    ):
        return "deadline_exceeded", message, True
    if "invalid argument" in lowered or "api key not valid" in lowered:
        return "invalid_request", message, False
    if "quota" in lowered or "rate limit" in lowered:
        return "rate_limit", message, True
    if "blocked" in lowered or "safety" in lowered:
        return "blocked_response", message, False
    if "network" in lowered or "connection" in lowered:
        return "network_error", message, True

    return exc.__class__.__name__, message, False


def _fallback_payload(message, exc=None, *, model=None, extra=None):
    if exc:
        error_type, error_message, _ = _classify_error(exc)
    else:
        error_type, error_message = "unavailable", _redact(message)

    payload = {
        "success": False,
        "text": None,
        "json": None,
        "ai_available": False,
        "fallback_used": True,
        "message": message,
        "content": "",
        "model": model or get_configured_model(),
        "error_type": error_type,
        "error_message": error_message,
    }
    if extra:
        payload.update(extra)
    return payload


def _success_payload(*, text, model, parsed_json=None):
    return {
        "success": True,
        "text": text,
        "json": parsed_json,
        "ai_available": True,
        "fallback_used": False,
        "message": "",
        "content": text,
        "model": model,
        "error_type": None,
        "error_message": None,
    }


def _run_with_timeout(fn, timeout_seconds):
    executor = ThreadPoolExecutor(max_workers=1)
    future = executor.submit(fn)

    try:
        return future.result(timeout=timeout_seconds)
    except TimeoutError:
        future.cancel()
        raise
    finally:
        # Do not wait for a stuck network call. Waiting here defeats the API
        # timeout and leaves receipt uploads spinning in the UI.
        executor.shutdown(wait=False, cancel_futures=True)


def _response_text(response):
    text = getattr(response, "text", None)
    if text:
        return str(text).strip()

    candidates = getattr(response, "candidates", None)
    if candidates:
        candidate = candidates[0]
        finish_reason = str(getattr(candidate, "finish_reason", "") or "")
        if "SAFETY" in finish_reason.upper() or "BLOCK" in finish_reason.upper():
            raise ValueError("Gemini response was blocked by safety filters.")

        content = getattr(candidate, "content", None)
        parts = getattr(content, "parts", None) if content else None
        if parts:
            joined = "\n".join(
                str(getattr(part, "text", "") or "")
                for part in parts
                if getattr(part, "text", None)
            ).strip()
            if joined:
                return joined

        fallback = str(candidate).strip()
        if fallback:
            return fallback

    fallback = str(response or "").strip()
    if not fallback:
        raise ValueError("Gemini returned an empty response.")
    return fallback


def _strip_fences(text):
    raw = str(text or "").strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?", "", raw, flags=re.IGNORECASE).strip()
        raw = re.sub(r"```$", "", raw).strip()
    return raw


def _json_candidates(text):
    raw = _strip_fences(text)
    yield raw

    starts = [
        idx for idx, char in enumerate(raw)
        if char in ["{", "["]
    ]
    for start in starts:
        decoder = json.JSONDecoder()
        try:
            parsed, _ = decoder.raw_decode(raw[start:])
        except json.JSONDecodeError:
            continue
        yield json.dumps(parsed)


def extract_json_payload(text):
    for candidate in _json_candidates(text):
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            continue

    preview = _redact(str(text or "")[:300])
    logger.warning("Gemini JSON parse failed", extra={"preview": preview})
    raise GeminiJSONError("Gemini response did not contain valid JSON.")


def extract_json_safely(text):
    try:
        return {
            "ok": True,
            "json": extract_json_payload(text),
            "error": None,
        }
    except Exception as exc:
        return {
            "ok": False,
            "json": None,
            "error": _redact(exc),
        }


def _sleep_before_retry(attempt):
    delay = min(0.35 * (2 ** attempt), 2.0)
    time.sleep(delay + random.uniform(0, 0.15))


def safe_generate_content(
    prompt,
    *,
    expected_json=False,
    fallback=None,
    feature_name="unknown",
    timeout_seconds=20,
    retries=2,
    model=None,
    contents=None,
):
    selected_model = model or get_configured_model()
    fallback_payload = fallback or {}
    attempts = max(1, int(retries or 0) + 1)
    last_error = None

    for attempt in range(attempts):
        try:
            logger.info(
                "Gemini request started",
                extra={
                    "feature": feature_name,
                    "attempt": attempt + 1,
                    "model": selected_model,
                },
            )
            client = get_client()

            def _call():
                return client.models.generate_content(
                    model=selected_model,
                    contents=contents if contents is not None else prompt,
                )

            response = _run_with_timeout(_call, timeout_seconds)
            text = _response_text(response)
            parsed = None
            if expected_json:
                parsed = extract_json_payload(text)

            return _success_payload(
                text=text,
                model=selected_model,
                parsed_json=parsed,
            )
        except Exception as exc:
            last_error = exc
            error_type, error_message, retryable = _classify_error(exc)
            logger.warning(
                "Gemini request failed",
                extra={
                    "feature": feature_name,
                    "attempt": attempt + 1,
                    "model": selected_model,
                    "error_type": error_type,
                    "error": error_message,
                    "retryable": retryable,
                },
            )
            if retryable and attempt < attempts - 1:
                _sleep_before_retry(attempt)
                continue
            break

    return _fallback_payload(
        "Gemini unavailable. Showing deterministic output.",
        last_error,
        model=selected_model,
        extra=fallback_payload,
    )


def generate_text(prompt, *, model=None, timeout_seconds=20, retries=1):
    return safe_generate_content(
        prompt,
        expected_json=False,
        feature_name="text",
        timeout_seconds=timeout_seconds,
        retries=retries,
        model=model,
    )


def generate_json(
    prompt,
    *,
    model=None,
    fallback=None,
    timeout_seconds=20,
    retries=1,
):
    result = safe_generate_content(
        prompt,
        expected_json=True,
        fallback=fallback,
        feature_name="json",
        timeout_seconds=timeout_seconds,
        retries=retries,
        model=model,
    )

    if result.get("fallback_used"):
        return result

    parsed = result.get("json")
    if not isinstance(parsed, dict):
        return _fallback_payload(
            "Gemini returned invalid JSON. Showing deterministic output.",
            GeminiJSONError("Expected a JSON object."),
            model=result.get("model"),
            extra=fallback or {},
        )

    return {
        **result,
        **parsed,
    }


def analyze_image(image_file, prompt, *, model=None, timeout_seconds=25, retries=1):
    selected_model = model or get_configured_model()
    fallback = {
        "transactions": [],
        "deterministic_insights": [
            "Receipt extraction could not be completed automatically."
        ],
    }

    try:
        image_bytes = (
            image_file.read()
            if hasattr(image_file, "read")
            else image_file
        )
        mime_type = getattr(image_file, "content_type", None) or "image/jpeg"
        _, types = import_genai_sdk()
        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=mime_type,
        )
    except Exception as exc:
        return _fallback_payload(
            "Receipt AI unavailable",
            exc,
            model=selected_model,
            extra=fallback,
        )

    result = safe_generate_content(
        prompt,
        expected_json=True,
        fallback=fallback,
        feature_name="receipt",
        timeout_seconds=timeout_seconds,
        retries=retries,
        model=selected_model,
        contents=[prompt, image_part],
    )

    if result.get("fallback_used"):
        result["message"] = (
            result.get("message") or "Receipt AI unavailable"
        )
        return result

    parsed = result.get("json")
    transactions = (
        parsed
        if isinstance(parsed, list)
        else parsed.get("transactions", [])
        if isinstance(parsed, dict)
        else []
    )
    if not isinstance(transactions, list):
        return _fallback_payload(
            "Receipt AI returned invalid JSON. Showing deterministic output.",
            GeminiJSONError("Receipt JSON did not contain transaction rows."),
            model=selected_model,
            extra=fallback,
        )

    return {
        **result,
        "transactions": transactions,
    }


def analyze_receipt_image(
    image_bytes,
    *,
    mime_type="image/jpeg",
    timeout_seconds=25,
    retries=1,
):
    prompt = """
Extract individual PURCHASE transactions from this receipt.

Rules:
- Ignore subtotal, tax, total lines.
- Only include actual purchased items.
- Amount must be a positive number.
- Use today's date if receipt date is not visible.
- Category must be one of:
  food, transport, utilities, entertainment, health, education,
  clothing, housing, savings, investment, tax, miscellaneous.

Return strict JSON object:
{
  "transactions": [
    {
      "date": "YYYY-MM-DD",
      "description": "Store - Item Name",
      "amount": 100,
      "category": "food"
    }
  ]
}
"""

    class ImageBytes:
        content_type = mime_type

        def read(self):
            return image_bytes

    return analyze_image(
        ImageBytes(),
        prompt,
        timeout_seconds=timeout_seconds,
        retries=retries,
    )


def list_available_models(*, limit=10, timeout_seconds=8):
    try:
        client = get_client()

        def _call():
            return client.models.list()

        models = _run_with_timeout(_call, timeout_seconds)
        names = []
        for item in models:
            name = getattr(item, "name", None) or str(item)
            names.append(name)
            if len(names) >= limit:
                break
        return {
            "ok": True,
            "models": names,
            "error_type": None,
            "error_message": None,
        }
    except Exception as exc:
        error_type, error_message, _ = _classify_error(exc)
        logger.warning(
            "Gemini model list failed",
            extra={"error_type": error_type, "error": error_message},
        )
        return {
            "ok": False,
            "models": [],
            "error_type": error_type,
            "error_message": error_message,
        }


def gemini_status_probe(*, include_generation=False):
    configured = is_gemini_configured()
    sdk_import_ok = True
    error_type = None
    error_message = None

    try:
        import_genai_sdk()
    except Exception as exc:
        sdk_import_ok = False
        error_type, error_message, _ = _classify_error(exc)

    result = {
        "configured": configured,
        "model": get_configured_model(),
        "sdk": "google-genai",
        "sdk_import_ok": sdk_import_ok,
        "text_generation_ok": False,
        "available_models_sample": [],
        "error_type": error_type,
        "error_message": error_message,
    }

    if not configured:
        result["error_type"] = "configuration"
        result["error_message"] = "GEMINI_API_KEY is not configured."
        return result

    if not sdk_import_ok:
        return result

    model_result = list_available_models(limit=10)
    result["available_models_sample"] = model_result.get("models", [])
    if not model_result.get("ok"):
        result["error_type"] = model_result.get("error_type")
        result["error_message"] = model_result.get("error_message")

    if include_generation:
        text_result = generate_text(
            "Reply with the single word: ok",
            timeout_seconds=8,
            retries=0,
        )
        result["text_generation_ok"] = (
            text_result.get("ai_available") and
            not text_result.get("fallback_used")
        )
        if not result["text_generation_ok"]:
            result["error_type"] = text_result.get("error_type")
            result["error_message"] = (
                text_result.get("error_message") or
                text_result.get("message")
            )

    return result


# Backward-compatible names used by existing services/tests.
generate_gemini_text = generate_text
generate_gemini_json = generate_json
