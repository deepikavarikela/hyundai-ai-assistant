"""Grounded Retrieval-Augmented Generation (RAG) pipeline for Hyundai brochures."""

from __future__ import annotations

import re
from typing import Any

from gemini_client import HYUNDAI_SYSTEM_INSTRUCTION, gemini_client
from retrieval.vector_store import RetrievedChunk, vector_store

KNOWN_HYUNDAI_MODELS = [
    "Alcazar",
    "Creta",
    "i20",
    "Aura",
    "Verna",
    "Venue",
    "Exter",
    "Tucson",
    "Ioniq 5",
    "Kona",
    "Grand i10 Nios",
    "Santro",
]


def detect_mentioned_models(query: str, available_models: list[str]) -> list[str]:
    """Match vehicle models mentioned in the query against the user's indexed models."""
    query_lower = query.lower()
    matched: list[str] = []

    for model in available_models:
        model_clean = model.strip()
        if not model_clean:
            continue
        pattern = re.escape(model_clean.lower())
        if re.search(rf"\b{pattern}\b", query_lower) or model_clean.lower() in query_lower:
            matched.append(model_clean)

    # Also check known model names in case stored vehicle_model includes prefixes like "Hyundai Alcazar"
    if not matched:
        for known in KNOWN_HYUNDAI_MODELS:
            if known.lower() in query_lower:
                for avail in available_models:
                    if known.lower() in avail.lower() and avail not in matched:
                        matched.append(avail)

    return matched


def build_context_block(chunks: list[RetrievedChunk]) -> str:
    """Format retrieved chunks with explicit source metadata for Gemini."""
    sections: list[str] = []
    for idx, chunk in enumerate(chunks, start=1):
        sections.append(
            f"[Source {idx}] File: {chunk.file_name} | Vehicle Model: {chunk.vehicle_model} | "
            f"Page: {chunk.page_number}\n{chunk.text}"
        )
    return "\n\n---\n\n".join(sections)


def format_citations(chunks: list[RetrievedChunk]) -> list[dict[str, Any]]:
    """Deduplicate and format retrieved chunks into citation objects for the frontend."""
    seen: set[tuple[str, int, str]] = set()
    citations: list[dict[str, Any]] = []

    for chunk in chunks:
        excerpt = chunk.text[:280].strip()
        if len(chunk.text) > 280:
            excerpt += "..."
        key = (chunk.file_name, chunk.page_number, excerpt[:80])
        if key in seen:
            continue
        seen.add(key)
        citations.append(
            {
                "documentId": chunk.document_id,
                "fileName": chunk.file_name,
                "vehicleModel": chunk.vehicle_model,
                "pageNumber": chunk.page_number,
                "excerpt": excerpt,
                "score": chunk.score,
            }
        )

    return citations


def retrieve_relevant_chunks(
    query: str,
    owner_id: str,
    vehicle_filter: str | None = None,
    top_k: int = 6,
) -> list[RetrievedChunk]:
    """Retrieve chunks, balancing across multiple models when comparing vehicles."""
    available_models = vector_store.list_owner_vehicle_models(owner_id)
    if not available_models:
        return []

    if vehicle_filter and vehicle_filter.strip():
        return vector_store.search(
            query=query,
            owner_id=owner_id,
            top_k=top_k,
            vehicle_models=[vehicle_filter.strip()],
        )

    mentioned = detect_mentioned_models(query, available_models)
    if len(mentioned) >= 2:
        per_model_k = max(3, top_k // len(mentioned) + 1)
        combined: list[RetrievedChunk] = []
        seen_ids: set[str] = set()
        for model in mentioned:
            model_chunks = vector_store.search(
                query=query,
                owner_id=owner_id,
                top_k=per_model_k,
                vehicle_models=[model],
            )
            for ch in model_chunks:
                if ch.chunk_id not in seen_ids:
                    seen_ids.add(ch.chunk_id)
                    combined.append(ch)
        return combined

    if len(mentioned) == 1:
        return vector_store.search(
            query=query,
            owner_id=owner_id,
            top_k=top_k,
            vehicle_models=mentioned,
        )

    return vector_store.search(
        query=query,
        owner_id=owner_id,
        top_k=top_k,
    )


def answer_question(
    question: str,
    owner_id: str,
    conversation_history: list[dict[str, str]] | None = None,
    vehicle_filter: str | None = None,
) -> dict[str, Any]:
    """Execute full RAG pipeline: retrieve brochure chunks and generate grounded Gemini answer."""
    chunks = retrieve_relevant_chunks(
        query=question,
        owner_id=owner_id,
        vehicle_filter=vehicle_filter,
        top_k=8,
    )

    if not chunks:
        return {
            "answer": (
                "No uploaded Hyundai brochure content was found for your account. "
                "Please upload relevant Hyundai PDF brochures in the Document Management section "
                "so I can answer your question with verified specifications and citations."
            ),
            "sources": [],
            "followUpQuestions": [
                "How do I upload a Hyundai PDF brochure?",
            ],
        }

    context_block = build_context_block(chunks)

    history_text = ""
    if conversation_history:
        recent = conversation_history[-6:]
        formatted_turns = [
            f"{'Customer' if msg.get('role') == 'user' else 'Consultant'}: {msg.get('content', '')}"
            for msg in recent
            if msg.get("content")
        ]
        if formatted_turns:
            history_text = "Conversation History:\n" + "\n".join(formatted_turns) + "\n\n"

    prompt = (
        f"{history_text}"
        f"Retrieved Hyundai Brochure Excerpts:\n{context_block}\n\n"
        f"Customer Question: {question}\n\n"
        "Instructions:\n"
        "1. Answer strictly and exclusively from the Retrieved Hyundai Brochure Excerpts above.\n"
        "2. If the customer asks for major features of a vehicle, organize clearly into: "
        "Engine, Safety, Comfort, Technology, and Performance (stating if any section is unavailable).\n"
        "3. If comparing two vehicles or variants, present a clear Markdown comparison table and "
        "highlight key differences. Mark any missing detail as 'Information not available in the uploaded brochures.'\n"
        "4. Cite the brochure file name and page number inline (e.g., [Hyundai_Alcazar.pdf, Page 4]) for factual claims.\n"
        "5. Never invent specifications, prices, mileage figures, or safety ratings not present in the excerpts.\n"
        "6. End with 2-3 concise, helpful follow-up questions the customer might ask next, "
        "under a '### Suggested Follow-ups' heading."
    )

    answer_text = gemini_client.generate_text(
        prompt=prompt,
        system_instruction=HYUNDAI_SYSTEM_INSTRUCTION,
        temperature=0.2,
    )

    return {
        "answer": answer_text,
        "sources": format_citations(chunks),
    }
