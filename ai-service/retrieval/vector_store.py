"""ChromaDB persistent vector store for Hyundai brochure chunks."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import chromadb

from config import get_settings
from embeddings.embedder import embed_documents, embed_query
from ingestion.chunker import DocumentChunk


@dataclass(frozen=True)
class RetrievedChunk:
    """A chunk returned from semantic search with its similarity score and metadata."""

    chunk_id: str
    text: str
    document_id: str
    owner_id: str
    file_name: str
    vehicle_model: str
    page_number: int
    score: float


class VectorStore:
    """Manages ChromaDB collection operations with owner and vehicle filtering."""

    def __init__(self) -> None:
        settings = get_settings()
        self._client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
        self._collection = self._client.get_or_create_collection(
            name=settings.chroma_collection_name,
            metadata={"hnsw:space": "cosine"},
        )

    def add_chunks(self, chunks: list[DocumentChunk]) -> int:
        """Embed and upsert document chunks into ChromaDB."""
        if not chunks:
            return 0

        texts = [c.text for c in chunks]
        embeddings = embed_documents(texts)

        ids = [c.chunk_id for c in chunks]
        metadatas: list[dict[str, Any]] = [
            {
                "document_id": c.document_id,
                "owner_id": c.owner_id,
                "file_name": c.file_name,
                "vehicle_model": c.vehicle_model,
                "page_number": c.page_number,
                "chunk_index": c.chunk_index,
            }
            for c in chunks
        ]

        self._collection.upsert(
            ids=ids,
            documents=texts,
            embeddings=embeddings,
            metadatas=metadatas,
        )
        return len(chunks)

    def delete_document(self, document_id: str) -> None:
        """Remove all chunks belonging to a specific document ID."""
        self._collection.delete(where={"document_id": document_id})

    def search(
        self,
        query: str,
        owner_id: str,
        top_k: int | None = None,
        vehicle_models: list[str] | None = None,
    ) -> list[RetrievedChunk]:
        """Run semantic search scoped to the user's documents and optional vehicle models."""
        settings = get_settings()
        k = top_k or settings.top_k_results

        where_filter: dict[str, Any] = {"owner_id": owner_id}
        if vehicle_models:
            cleaned_models = [m.strip() for m in vehicle_models if m and m.strip()]
            if len(cleaned_models) == 1:
                where_filter = {
                    "$and": [
                        {"owner_id": owner_id},
                        {"vehicle_model": cleaned_models[0]},
                    ]
                }
            elif len(cleaned_models) > 1:
                where_filter = {
                    "$and": [
                        {"owner_id": owner_id},
                        {"vehicle_model": {"$in": cleaned_models}},
                    ]
                }

        query_vector = embed_query(query)
        results = self._collection.query(
            query_embeddings=[query_vector],
            n_results=k,
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )

        ids_list = (results.get("ids") or [[]])[0]
        docs_list = (results.get("documents") or [[]])[0]
        metas_list = (results.get("metadatas") or [[]])[0]
        dists_list = (results.get("distances") or [[]])[0]

        retrieved: list[RetrievedChunk] = []
        for idx, chunk_id in enumerate(ids_list):
            meta = metas_list[idx] or {}
            distance = float(dists_list[idx]) if idx < len(dists_list) else 1.0
            similarity = max(0.0, round(1.0 - distance, 4))
            retrieved.append(
                RetrievedChunk(
                    chunk_id=chunk_id,
                    text=docs_list[idx] or "",
                    document_id=str(meta.get("document_id", "")),
                    owner_id=str(meta.get("owner_id", "")),
                    file_name=str(meta.get("file_name", "Unknown Brochure")),
                    vehicle_model=str(meta.get("vehicle_model", "Hyundai")),
                    page_number=int(meta.get("page_number", 1)),
                    score=similarity,
                )
            )
        return retrieved

    def list_owner_vehicle_models(self, owner_id: str) -> list[str]:
        """Return distinct vehicle_model values indexed for an owner."""
        results = self._collection.get(
            where={"owner_id": owner_id},
            include=["metadatas"],
        )
        metas = results.get("metadatas") or []
        models = sorted({str(m.get("vehicle_model", "")).strip() for m in metas if m and m.get("vehicle_model")})
        return models


vector_store = VectorStore()
