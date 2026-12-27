"""Supabase JWT verification dependency for FastAPI (stdlib HS256, zero extra deps).

Tokens are verified cryptographically using HMAC-SHA256 against SUPABASE_JWT_SECRET,
checking algorithm, signature, expiry (exp), issuer (iss), and audience (aud).
Raw tokens are never logged or echoed in error messages.
"""

import base64
from dataclasses import dataclass
import hashlib
import hmac
import json
import time
from typing import Optional

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from config import settings


_bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: Optional[str] = None
    role: str = "authenticated"


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def verify_supabase_jwt(
    token: str,
    jwt_secret: Optional[str] = None,
    expected_issuer: Optional[str] = None,
    expected_audience: Optional[str] = None,
) -> AuthenticatedUser:
    """Verify an HS256 Supabase access token and return the AuthenticatedUser."""
    secret = jwt_secret if jwt_secret is not None else settings.supabase_jwt_secret
    if not secret:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured on this server.",
        )

    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Invalid authentication token.")

    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64).decode("utf-8"))
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        provided_sig = _b64url_decode(sig_b64)
    except Exception as exc:
        raise HTTPException(
            status_code=401, detail="Invalid authentication token."
        ) from exc

    if header.get("alg") != "HS256":
        raise HTTPException(status_code=401, detail="Unsupported token algorithm.")

    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(
        secret.encode("utf-8"), signing_input, hashlib.sha256
    ).digest()

    if not hmac.compare_digest(provided_sig, expected_sig):
        raise HTTPException(status_code=401, detail="Invalid token signature.")

    now = int(time.time())
    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or exp <= now:
        raise HTTPException(status_code=401, detail="Authentication token has expired.")

    iss = expected_issuer if expected_issuer is not None else settings.supabase_jwt_issuer
    if iss and payload.get("iss") != iss:
        raise HTTPException(status_code=401, detail="Invalid token issuer.")

    aud = expected_audience if expected_audience is not None else settings.supabase_jwt_audience
    token_aud = payload.get("aud")
    if aud:
        aud_ok = token_aud == aud or (isinstance(token_aud, list) and aud in token_aud)
        if not aud_ok:
            raise HTTPException(status_code=401, detail="Invalid token audience.")

    sub = payload.get("sub")
    if not isinstance(sub, str) or not sub.strip():
        raise HTTPException(status_code=401, detail="Token missing subject claim.")

    return AuthenticatedUser(
        user_id=sub,
        email=payload.get("email") if isinstance(payload.get("email"), str) else None,
        role=payload.get("role") if isinstance(payload.get("role"), str) else "authenticated",
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer),
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required.")
    return verify_supabase_jwt(credentials.credentials)
