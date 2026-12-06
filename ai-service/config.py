"""Centralized configuration for the Hyundai AI Service."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_embedding_model: str = "gemini-embedding-001"
    gemini_timeout_seconds: int = 60

    ai_service_host: str = "0.0.0.0"
    ai_service_port: int = 8000

    chroma_persist_dir: str = "./chroma_db"
    chroma_collection_name: str = "hyundai_brochures"

    chunk_size: int = 1000
    chunk_overlap: int = 200
    top_k_results: int = 6

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
