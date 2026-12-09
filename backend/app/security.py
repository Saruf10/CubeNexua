"""Tokens, ownership checks and in-process rate limiting."""

from __future__ import annotations

import hashlib
import hmac
import time
from dataclasses import dataclass, field
from typing import Iterable

import jwt

from .config import settings


def _signature(payload: str) -> str:
    return hmac.new(
        settings.download_secret.encode("utf-8"),
        payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:40]


def issue_download_token(job_id: str, expires_at_epoch: int) -> str:
    payload = f"{job_id}:{expires_at_epoch}"
    return f"{payload}:{_signature(payload)}"


def verify_download_token(job_id: str, token: str) -> bool:
    if not token:
        return False
    try:
        token_job, exp_raw, signature = token.rsplit(":", 2)
        expiry = int(exp_raw)
    except (ValueError, AttributeError):
        return False
    if token_job != job_id:
        return False
    if expiry < int(time.time()):
        return False
    expected = _signature(f"{token_job}:{expiry}")
    return hmac.compare_digest(signature, expected)


def admin_authorized(provided: str | None) -> bool:
    if not provided:
        return False
    return hmac.compare_digest(provided, settings.admin_api_key)


_jwks_client = None


def _jwks() -> "object | None":
    global _jwks_client
    if not settings.supabase_url:
        return None
    if _jwks_client is None:
        from jwt import PyJWKClient

        base = settings.supabase_url.rstrip("/")
        _jwks_client = PyJWKClient(f"{base}/auth/v1/.well-known/jwks.json", cache_keys=True)
    return _jwks_client


def decode_access_token(token: str) -> dict | None:
    """Decode a Supabase access token.

    Supports the legacy shared-secret (HS256) mode via
    ``SUPABASE_JWT_SECRET`` and the current asymmetric keys published at the
    project's JWKS endpoint when ``SUPABASE_URL`` is set. When neither is
    configured, requests are treated as anonymous.
    """
    if settings.supabase_jwt_secret:
        try:
            return jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
                options={"verify_aud": True},
            )
        except jwt.PyJWTError:
            pass

    client = _jwks()
    if client is None:
        return None
    try:
        signing_key = client.get_signing_key_from_jwt(token)  # type: ignore[attr-defined]
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256", "ES256", "EdDSA"],
            audience="authenticated",
            options={"verify_aud": True},
        )
    except (jwt.PyJWTError, ValueError, OSError):
        return None


def bearer_token(header_value: str | None) -> str | None:
    if not header_value:
        return None
    scheme, _, token = header_value.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        return None
    return token.strip()


@dataclass
class _Bucket:
    window_start: float
    count: int = 0


@dataclass
class RateLimiter:
    """Simple fixed-window limiter scoped to one API process."""

    limit: int = 60
    window_seconds: int = 60
    buckets: dict[str, _Bucket] = field(default_factory=dict)

    def hit(self, key: str) -> tuple[bool, int]:
        now = time.time()
        bucket = self.buckets.get(key)
        if bucket is None or now - bucket.window_start >= self.window_seconds:
            self.buckets[key] = _Bucket(window_start=now, count=1)
            self._sweep(now)
            return True, self.limit - 1
        bucket.count += 1
        remaining = max(0, self.limit - bucket.count)
        return bucket.count <= self.limit, remaining

    def _sweep(self, now: float) -> None:
        if len(self.buckets) < 2048:
            return
        stale = [
            key
            for key, bucket in self.buckets.items()
            if now - bucket.window_start >= self.window_seconds
        ]
        for key in stale:
            self.buckets.pop(key, None)


def client_identifier(headers: dict, remote_addr: str | None, trust_proxy: bool) -> str:
    if trust_proxy:
        forwarded = headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        real_ip = headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()
    return remote_addr or "unknown"


def allowed_signatures(extensions: Iterable[str]) -> set[str]:
    return {f".{ext.lstrip('.').lower()}" for ext in extensions}
