"""FastAPI entry point for the Hyundai AI Automotive Service."""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from agents.automotive_agent import compare_vehicles, recommend_vehicle
from config import get_settings
from gemini_client import GeminiServiceError, gemini_client
from ingestion.chunker import chunk_pages
from ingestion.pdf_extractor import PDFExtractionError, extract_pdf_pages
from rag.pipeline import answer_question
from retrieval.vector_store import vector_store

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

settings = get_settings()

app = FastAPI(
    title="Hyundai AI Automotive Service",
    description="RAG & Google Gemini AI microservice for Hyundai brochure intelligence.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class IngestRequest(BaseModel):
    document_id: str = Field(..., min_length=1)
    owner_id: str = Field(..., min_length=1)
    file_name: str = Field(..., min_length=1)
    vehicle_model: str = Field(..., min_length=1)
    file_path: str = Field(..., min_length=1)


class ChatMessageItem(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1)
    owner_id: str = Field(..., min_length=1)
    vehicle_filter: str | None = None
    conversation_history: list[ChatMessageItem] = Field(default_factory=list)


class CompareRequest(BaseModel):
    vehicle1: str = Field(..., min_length=1)
    vehicle2: str = Field(..., min_length=1)
    owner_id: str = Field(..., min_length=1)


class RecommendRequest(BaseModel):
    owner_id: str = Field(..., min_length=1)
    budget: str = ""
    dailyUsage: str = ""
    familySize: str = ""
    fuelPreference: str = ""
    comfortPriorities: str = ""
    safetyPriorities: str = ""
    performanceExpectations: str = ""
    additionalNotes: str = ""


@app.get("/health")
def health_check() -> dict[str, Any]:
    """Return service health and Gemini configuration status."""
    return {
        "status": "ok",
        "geminiConfigured": gemini_client.is_configured(),
        "geminiModel": settings.gemini_model,
        "embeddingModel": settings.gemini_embedding_model,
    }


@app.post("/ingest")
def ingest_document(payload: IngestRequest) -> dict[str, Any]:
    """Extract PDF text with PyMuPDF, chunk, embed via Gemini, and store in ChromaDB."""
    try:
        pages = extract_pdf_pages(payload.file_path)
        chunks = chunk_pages(
            pages=pages,
            document_id=payload.document_id,
            owner_id=payload.owner_id,
            file_name=payload.file_name,
            vehicle_model=payload.vehicle_model,
        )
        if not chunks:
            raise PDFExtractionError("PDF yielded zero text chunks after splitting.")

        total_indexed = vector_store.add_chunks(chunks)
        return {
            "status": "completed",
            "documentId": payload.document_id,
            "totalPages": len(pages),
            "totalChunks": total_indexed,
        }
    except PDFExtractionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except Exception as exc:
        logger.exception("Ingestion failed for document %s", payload.document_id)
        raise HTTPException(status_code=500, detail=f"Document ingestion failed: {exc}") from exc


@app.delete("/documents/{document_id}")
def delete_document_vectors(document_id: str) -> dict[str, str]:
    """Remove all indexed chunks for a document from ChromaDB."""
    try:
        vector_store.delete_document(document_id)
        return {"status": "deleted", "documentId": document_id}
    except Exception as exc:
        logger.exception("Failed to delete vectors for document %s", document_id)
        raise HTTPException(status_code=500, detail=f"Failed to delete document vectors: {exc}") from exc


@app.post("/chat")
def chat_endpoint(payload: ChatRequest) -> dict[str, Any]:
    """Answer a user question grounded in uploaded Hyundai brochures."""
    try:
        history = [{"role": m.role, "content": m.content} for m in payload.conversation_history]
        return answer_question(
            question=payload.question,
            owner_id=payload.owner_id,
            conversation_history=history,
            vehicle_filter=payload.vehicle_filter,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except Exception as exc:
        logger.exception("Chat RAG failure")
        raise HTTPException(status_code=500, detail=f"AI service error: {exc}") from exc


@app.post("/compare")
def compare_endpoint(payload: CompareRequest) -> dict[str, Any]:
    """Compare two Hyundai vehicles or variants using RAG and structured Gemini output."""
    try:
        return compare_vehicles(
            vehicle_1=payload.vehicle1,
            vehicle_2=payload.vehicle2,
            owner_id=payload.owner_id,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except Exception as exc:
        logger.exception("Comparison failure")
        raise HTTPException(status_code=500, detail=f"Vehicle comparison failed: {exc}") from exc


@app.post("/recommend")
def recommend_endpoint(payload: RecommendRequest) -> dict[str, Any]:
    """Recommend a Hyundai vehicle based on customer requirements and brochure RAG."""
    try:
        requirements = payload.model_dump(exclude={"owner_id"})
        return recommend_vehicle(
            requirements=requirements,
            owner_id=payload.owner_id,
        )
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except Exception as exc:
        logger.exception("Recommendation failure")
        raise HTTPException(status_code=500, detail=f"Vehicle recommendation failed: {exc}") from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.ai_service_host,
        port=settings.ai_service_port,
        reload=True,
    )
