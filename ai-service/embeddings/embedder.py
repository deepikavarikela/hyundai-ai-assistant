"""Consistent document and query embedding generation via Google Gemini."""

from __future__ import annotations

from gemini_client import gemini_client


def embed_documents(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for document chunks during ingestion."""
    return gemini_client.embed_texts(texts, task_type="RETRIEVAL_DOCUMENT")


def embed_query(query: str) -> list[float]:
    """Generate an embedding for a user query during retrieval."""
    return gemini_client.embed_query(query)
