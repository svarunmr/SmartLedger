from .services.gemini_client import analyze_receipt_image


def image_to_transaction(image_bytes, api_key=None, mime_type="image/jpeg"):
    # api_key is accepted for backward compatibility; Gemini configuration is
    # now centralized through Django settings.
    result = analyze_receipt_image(
        image_bytes,
        mime_type=mime_type,
        timeout_seconds=8,
        retries=0,
    )

    if result.get("fallback_used"):
        return result

    return result.get("transactions", [])
