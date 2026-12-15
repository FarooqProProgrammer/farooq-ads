import hashlib
import json
import time
from datetime import datetime, timedelta, timezone
from typing import Any
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.models.core import AIRequestLog, RecommendationType


class AICoreClient:
    """Integrates with Anthropic Claude or OpenAI with caching, rate limiting, and mock fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self._cache: dict[str, tuple[float, Any]] = {}
        self._rate_limits: dict[str, tuple[int, datetime]] = {}
        self._mock_mode = self.settings.AI_MOCK_MODE

    def _check_rate_limit(self, workspace_id: str | None) -> None:
        if not workspace_id:
            return
        now = datetime.now(timezone.utc)
        record = self._rate_limits.get(workspace_id)
        if record is None or now > record[1]:
            self._rate_limits[workspace_id] = (1, now + timedelta(hours=1))
            return
        count, reset_at = record
        if count >= self.settings.AI_MAX_REQUESTS_PER_HOUR:
            raise RuntimeError("AI rate limit exceeded for workspace")
        self._rate_limits[workspace_id] = (count + 1, reset_at)

    def _cache_key(self, payload: dict[str, Any]) -> str:
        raw = json.dumps(payload, sort_keys=True, default=str)
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def _get_cached(self, key: str) -> Any | None:
        entry = self._cache.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if time.time() > expires_at:
            self._cache.pop(key, None)
            return None
        return value

    def _set_cached(self, key: str, value: Any) -> None:
        ttl = max(1, self.settings.AI_CACHE_TTL_SECONDS)
        self._cache[key] = (time.time() + ttl, value)

    def _mock_recommendations(self, campaigns: list[dict[str, Any]]) -> list[dict[str, Any]]:
        recs: list[dict[str, Any]] = []
        for camp in campaigns[:3]:
            roas = float(camp.get("roas", 0))
            if roas < 1.5:
                recs.append(
                    {
                        "type": RecommendationType.PAUSE_CAMPAIGN.value,
                        "title": f"Pause low-ROAS campaign: {camp.get('name', 'Campaign')}",
                        "description": f"Current ROAS is {roas:.2f}x, below target threshold.",
                        "data": {"campaignId": camp.get("id"), "currentRoas": roas},
                        "priority": 1,
                    }
                )
            elif roas >= 3.0:
                recs.append(
                    {
                        "type": RecommendationType.SCALE_CAMPAIGN.value,
                        "title": f"Scale high-ROAS campaign: {camp.get('name', 'Campaign')}",
                        "description": f"Strong ROAS of {roas:.2f}x; consider +20% daily budget.",
                        "data": {"campaignId": camp.get("id"), "currentRoas": roas},
                        "priority": 2,
                    }
                )
        if not recs:
            recs.append(
                {
                    "type": RecommendationType.BUDGET_SHIFT.value,
                    "title": "Reallocate budget to top-performing channels",
                    "description": "Shift 15% spend from underperforming ad sets to highest ROAS campaigns.",
                    "data": {"suggestedShiftPercent": 15},
                    "priority": 2,
                }
            )
        return recs

    def generate_recommendations(
        self,
        campaigns: list[dict[str, Any]],
        products: list[dict[str, Any]],
        sales: list[dict[str, Any]],
        workspace_id: str | None = None,
        db: Session | None = None,
    ) -> list[dict[str, Any]]:
        self._check_rate_limit(workspace_id)
        cache_key = self._cache_key(
            {"campaigns": campaigns, "products": products, "sales": sales}
        )
        cached = self._get_cached(cache_key)
        if cached is not None:
            return cached

        start = time.perf_counter()
        provider = self.settings.AI_PROVIDER.lower()
        model = (
            self.settings.ANTHROPIC_MODEL
            if provider == "anthropic"
            else self.settings.OPENAI_MODEL
        )
        api_key = (
            self.settings.ANTHROPIC_API_KEY
            if provider == "anthropic"
            else self.settings.OPENAI_API_KEY
        )

        # Fallback cleanly to mock mode if enabled or if placeholder/missing API key
        if self._mock_mode or not api_key or "your-key-here" in api_key:
            result = self._mock_recommendations(campaigns)
            self._set_cached(cache_key, result)
            if db is not None:
                db.add(
                    AIRequestLog(
                        workspaceId=workspace_id,
                        provider="MOCK",
                        model="mock-v1",
                        tokensUsed=0,
                        latencyMs=int((time.perf_counter() - start) * 1000),
                        status="SUCCESS",
                    )
                )
                db.commit()
            return result

        prompt = (
            "Analyze these advertising campaigns, products, and sales metrics, and return a JSON "
            "array of recommendations with keys: type, title, description, data, priority.\n"
            f"Campaigns: {json.dumps(campaigns[:10], default=str)}\n"
            f"Products: {json.dumps(products[:10], default=str)}"
        )

        try:
            text_out = ""
            tokens_used = 0
            if provider == "anthropic":
                from anthropic import Anthropic

                client = Anthropic(api_key=api_key)
                resp = client.messages.create(
                    model=model,
                    max_tokens=1024,
                    messages=[{"role": "user", "content": prompt}],
                )
                text_out = resp.content[0].text if resp.content else "[]"
                tokens_used = (resp.usage.input_tokens or 0) + (resp.usage.output_tokens or 0)
            else:
                from openai import OpenAI

                client = OpenAI(api_key=api_key)
                resp = client.chat.completions.create(
                    model=model,
                    messages=[{"role": "user", "content": prompt}],
                )
                text_out = resp.choices[0].message.content or "[]"
                tokens_used = resp.usage.total_tokens if resp.usage else 0

            parsed = json.loads(text_out)
            if not isinstance(parsed, list):
                parsed = self._mock_recommendations(campaigns)

            self._set_cached(cache_key, parsed)
            if db is not None:
                db.add(
                    AIRequestLog(
                        workspaceId=workspace_id,
                        provider=provider.upper(),
                        model=model,
                        tokensUsed=tokens_used,
                        latencyMs=int((time.perf_counter() - start) * 1000),
                        status="SUCCESS",
                    )
                )
                db.commit()
            return parsed
        except Exception as exc:
            if db is not None:
                db.add(
                    AIRequestLog(
                        workspaceId=workspace_id,
                        provider=provider.upper(),
                        model=model,
                        tokensUsed=0,
                        latencyMs=int((time.perf_counter() - start) * 1000),
                        status="FAILED",
                        errorMessage=str(exc),
                    )
                )
                db.commit()
            fallback = self._mock_recommendations(campaigns)
            self._set_cached(cache_key, fallback)
            return fallback


ai_core_client = AICoreClient()
