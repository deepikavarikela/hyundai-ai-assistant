"""Centralized Google Gemini API client using the official google-genai SDK."""

from __future__ import annotations

import json
import logging
from typing import Any, Type, TypeVar

from google import genai
from google.genai import errors, types
from pydantic import BaseModel

from config import Settings, get_settings

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)

HYUNDAI_SYSTEM_INSTRUCTION = (
    "You are a professional Hyundai automotive consultant. Answer customer questions "
    "using only the information contained in the retrieved Hyundai brochures. Never invent "
    "or assume vehicle specifications, prices, safety ratings, or features. When comparing "
    "vehicles, retrieve information from all relevant brochures. If information is missing, "
    "explicitly state that it is unavailable in the uploaded documents. Include source "
    "references for factual claims."
)


class GeminiServiceError(Exception):
    """Base exception for Gemini API failures."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiConfigurationError(GeminiServiceError):
    """Raised when Gemini API credentials or configuration are missing/invalid."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


class GeminiRateLimitError(GeminiServiceError):
    """Raised when Gemini API quota or rate limits are exceeded."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=429)


class GeminiClient:
    """Centralized wrapper around Google Gen AI SDK for generation and embeddings."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self._client: genai.Client | None = None

    def _ensure_client(self) -> genai.Client:
        api_key = (self.settings.gemini_api_key or "").strip()
        if not api_key or api_key == "your_gemini_api_key":
            raise GeminiConfigurationError(
                "Gemini API key is missing or unconfigured. Set GEMINI_API_KEY in ai-service/.env."
            )

        if self._client is None:
            timeout_ms = max(self.settings.gemini_timeout_seconds, 5) * 1000
            self._client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(timeout=timeout_ms),
            )
        return self._client

    def is_configured(self) -> bool:
        api_key = (self.settings.gemini_api_key or "").strip()
        return bool(api_key and api_key != "your_gemini_api_key")

    def _handle_api_error(self, exc: Exception, operation: str) -> GeminiServiceError:
        if isinstance(exc, GeminiServiceError):
            return exc

        if isinstance(exc, errors.APIError):
            code = getattr(exc, "code", None) or 502
            msg = getattr(exc, "message", None) or str(exc)
            logger.error("Gemini API error during %s (code=%s): %s", operation, code, msg)

            if code == 429:
                return GeminiRateLimitError(
                    "Gemini API quota or rate limit exceeded. Please wait a moment and try again."
                )
            if code in (401, 403):
                return GeminiConfigurationError(
                    "Gemini API authentication failed. Verify GEMINI_API_KEY in ai-service/.env."
                )
            if code == 404:
                return GeminiServiceError(
                    f"Configured Gemini model '{self.settings.gemini_model}' or embedding model "
                    f"'{self.settings.gemini_embedding_model}' is unavailable ({msg}).",
                    status_code=503,
                )
            if code in (408, 504):
                return GeminiServiceError(
                    "Gemini API request timed out. Please try again.",
                    status_code=504,
                )
            if code >= 500:
                return GeminiServiceError(
                    "Gemini API service is temporarily unavailable. Please try again shortly.",
                    status_code=503,
                )
            return GeminiServiceError(f"Gemini API error during {operation}: {msg}", status_code=502)

        if isinstance(exc, TimeoutError):
            logger.error("Gemini request timed out during %s", operation)
            return GeminiServiceError("Gemini API request timed out.", status_code=504)

        logger.exception("Unexpected error during Gemini %s", operation)
        return GeminiServiceError(f"Unexpected Gemini service error during {operation}: {exc}", status_code=500)

    def generate_text(
        self,
        prompt: str,
        system_instruction: str = HYUNDAI_SYSTEM_INSTRUCTION,
        temperature: float = 0.2,
    ) -> str:
        """Generate a text response from Gemini using the configured model."""
        client = self._ensure_client()
        try:
            response = client.models.generate_content(
                model=self.settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=temperature,
                ),
            )
            text = (response.text or "").strip()
            if not text:
                raise GeminiServiceError("Gemini returned an empty response.", status_code=502)
            return text
        except Exception as exc:
            raise self._handle_api_error(exc, "generate_text") from exc

    def generate_structured(
        self,
        prompt: str,
        response_schema: Type[T],
        system_instruction: str = HYUNDAI_SYSTEM_INSTRUCTION,
        temperature: float = 0.1,
    ) -> T:
        """Generate a structured JSON response validated against a Pydantic schema."""
        client = self._ensure_client()
        try:
            response = client.models.generate_content(
                model=self.settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=temperature,
                    response_mime_type="application/json",
                    response_schema=response_schema,
                ),
            )
            raw_text = (response.text or "").strip()
            if not raw_text:
                raise GeminiServiceError("Gemini returned an empty structured response.", status_code=502)
            data: Any = json.loads(raw_text)
            return response_schema.model_validate(data)
        except json.JSONDecodeError as exc:
            logger.error("Failed to parse Gemini JSON output: %s", exc)
            raise GeminiServiceError("Gemini returned invalid JSON output.", status_code=502) from exc
        except Exception as exc:
            raise self._handle_api_error(exc, "generate_structured") from exc

    def embed_texts(
        self,
        texts: list[str],
        task_type: str = "RETRIEVAL_DOCUMENT",
    ) -> list[list[float]]:
        """Generate embeddings for a batch of texts using the configured Gemini embedding model."""
        if not texts:
            return []

        client = self._ensure_client()
        embeddings: list[list[float]] = []
        batch_size = 50

        try:
            for start in range(0, len(texts), batch_size):
                batch = texts[start : start + batch_size]
                response = client.models.embed_content(
                    model=self.settings.gemini_embedding_model,
                    contents=batch,
                    config=types.EmbedContentConfig(task_type=task_type),
                )
                if not response.embeddings:
                    raise GeminiServiceError("Gemini embedding API returned no vectors.", status_code=502)
                for item in response.embeddings:
                    embeddings.append(list(item.values))
            return embeddings
        except Exception as exc:
            raise self._handle_api_error(exc, "embed_texts") from exc

    def embed_query(self, query: str) -> list[float]:
        """Generate an embedding vector for a user search query."""
        vectors = self.embed_texts([query], task_type="RETRIEVAL_QUERY")
        if not vectors:
            raise GeminiServiceError("Failed to generate query embedding.", status_code=502)
        return vectors[0]


gemini_client = GeminiClient()
