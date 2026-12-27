import base64
import hashlib
import hmac
import json
import time
import unittest

from fastapi import HTTPException

from auth import verify_supabase_jwt


def _make_hs256_jwt(payload: dict, secret: str = "test-secret", alg: str = "HS256") -> str:
    def _enc(obj: dict) -> str:
        raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
        return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")

    header_b64 = _enc({"alg": alg, "typ": "JWT"})
    payload_b64 = _enc(payload)
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).rstrip(b"=").decode("ascii")
    return f"{header_b64}.{payload_b64}.{sig_b64}"


class TestSupabaseAuth(unittest.TestCase):
    def _base_payload(self, **overrides):
        data = {
            "sub": "11111111-1111-1111-1111-111111111111",
            "email": "scholar@example.com",
            "role": "authenticated",
            "iss": "https://proj.supabase.co/auth/v1",
            "aud": "authenticated",
            "exp": int(time.time()) + 300,
        }
        data.update(overrides)
        return data

    def test_valid_token_returns_user(self):
        tok = _make_hs256_jwt(self._base_payload())
        user = verify_supabase_jwt(
            tok,
            jwt_secret="test-secret",
            expected_issuer="https://proj.supabase.co/auth/v1",
            expected_audience="authenticated",
        )
        self.assertEqual(user.user_id, "11111111-1111-1111-1111-111111111111")
        self.assertEqual(user.email, "scholar@example.com")

    def test_invalid_signature_rejected(self):
        tok = _make_hs256_jwt(self._base_payload(), secret="wrong-secret")
        with self.assertRaises(HTTPException) as ctx:
            verify_supabase_jwt(tok, jwt_secret="test-secret")
        self.assertEqual(ctx.exception.status_code, 401)
        self.assertNotIn(tok, str(ctx.exception.detail))

    def test_expired_token_rejected(self):
        tok = _make_hs256_jwt(self._base_payload(exp=int(time.time()) - 10))
        with self.assertRaises(HTTPException) as ctx:
            verify_supabase_jwt(tok, jwt_secret="test-secret")
        self.assertEqual(ctx.exception.status_code, 401)

    def test_invalid_issuer_and_audience_rejected(self):
        tok = _make_hs256_jwt(self._base_payload(iss="https://evil.example.com"))
        with self.assertRaises(HTTPException) as ctx:
            verify_supabase_jwt(
                tok,
                jwt_secret="test-secret",
                expected_issuer="https://proj.supabase.co/auth/v1",
            )
        self.assertEqual(ctx.exception.status_code, 401)

        tok_bad_aud = _make_hs256_jwt(self._base_payload(aud="other"))
        with self.assertRaises(HTTPException) as ctx2:
            verify_supabase_jwt(
                tok_bad_aud,
                jwt_secret="test-secret",
                expected_audience="authenticated",
            )
        self.assertEqual(ctx2.exception.status_code, 401)

    def test_malformed_token_rejected(self):
        with self.assertRaises(HTTPException) as ctx:
            verify_supabase_jwt("not.a.valid.jwt", jwt_secret="test-secret")
        self.assertEqual(ctx.exception.status_code, 401)

    def test_missing_server_secret_returns_503(self):
        tok = _make_hs256_jwt(self._base_payload())
        with self.assertRaises(HTTPException) as ctx:
            verify_supabase_jwt(tok, jwt_secret="")
        self.assertEqual(ctx.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
