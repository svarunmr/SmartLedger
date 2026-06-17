# AI Pipeline Flow

## Provider

The AI provider is Gemini through `google-genai`. Configuration is centralized in:

- `GEMINI_API_KEY`
- `GEMINI_MODEL`, default `gemini-2.5-flash`
- `backend/core/services/gemini_client.py`

## Shared Gemini Call Flow

```text
service builds prompt
  -> generate_text()
  -> get_client()
  -> client.models.generate_content()
  -> timeout wrapper
  -> response text extraction
  -> optional JSON parsing
  -> fallback payload on any failure
```

Timeouts use `ThreadPoolExecutor.result(timeout=...)`. Failures are returned as structured payloads with:

- `ai_available: false`
- `fallback_used: true`
- `message`
- `model`
- `error_type`
- `error_message`

## JSON Recovery

`extract_json_payload()` handles:

- raw JSON
- fenced Markdown JSON
- embedded object substring
- embedded array substring

If parsing still fails, `generate_json()` returns deterministic fallback data rather than raising to the UI.

## Receipt Parsing

```text
frontend image upload
  -> /api/image-to-transaction/preview/
  -> validate type and size
  -> image_to_transaction()
  -> analyze_receipt_image()
  -> Gemini image prompt
  -> draft transaction rows
  -> user reviews drafts
  -> /api/image-to-transaction/commit/
  -> atomic transaction create
```

Receipt rules ask Gemini to ignore subtotal/tax/total lines and return purchased items only. Backend normalizes unknown categories to `miscellaneous` during extraction and commit validation enforces transaction schema.

## Analysis Flow

```text
GET /api/analysis/?month=&year=
  -> current and previous month transaction rows
  -> transaction_analysis()
  -> Gemini JSON prompt
  -> deterministic fallback if no key, no data, invalid JSON, or provider failure
```

Fallback analysis calculates income, spending, investments, savings, tax, transfers, net cash flow, savings rate, investment ratio, warnings, tips, and score.

## Recommendation Explanation Flow

```text
POST /api/recommendations/
  -> validate profile
  -> calculate_user_risk_score()
  -> load_and_process_data()
  -> deterministic fund scoring
  -> Gemini explains selected funds
  -> fallback explanation uses deterministic recommendation_reason
```

Fund selection does not depend on Gemini. Gemini only improves the explanation text.

## SIP Recommendation Flow

`get_sip_recommendation()` builds a deterministic amount first, then asks Gemini for a JSON response. If Gemini is unavailable or malformed, the deterministic amount and text are returned.

Fallback amount in `llm_integration.py` starts from surplus and adjusts by age, risk tolerance, and horizon. The API class also has a 30% surplus fallback if the service call itself raises.

## Metadata Diagnostics

`GET /api/meta/gemini-status/` checks:

- configured API key
- SDK import
- available model list sample
- a short text generation request

Use this endpoint before debugging higher-level AI flows.

## Known Gemini Limitations

- Model names can drift; missing models are reported as `model_not_found`.
- JSON output may be malformed; the system recovers to fallback payloads.
- Receipt extraction quality depends on image clarity and provider availability.
- Timeout handling prevents hanging requests but does not cancel provider-side work beyond the local timeout wrapper.
