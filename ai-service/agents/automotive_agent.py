"""Specialized Hyundai Automotive Agents for Comparison and Recommendation."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field

from gemini_client import HYUNDAI_SYSTEM_INSTRUCTION, gemini_client
from rag.pipeline import build_context_block, format_citations
from retrieval.vector_store import RetrievedChunk, vector_store

COMPARISON_CATEGORIES = [
    "Engine specifications",
    "Transmission",
    "Performance",
    "Safety",
    "Comfort",
    "Technology",
    "Interior",
    "Exterior",
]

MISSING_TEXT = "Information not available in the uploaded brochures."


class ComparisonRow(BaseModel):
    category: str = Field(description="One of the 8 comparison categories.")
    vehicle1Value: str = Field(description="Specification for vehicle 1 or missing notice.")
    vehicle2Value: str = Field(description="Specification for vehicle 2 or missing notice.")
    notes: str = Field(default="", description="Brief consultant note or citation reference.")


class VehicleComparisonResponse(BaseModel):
    vehicle1: str
    vehicle2: str
    summary: str
    rows: list[ComparisonRow]
    missingInformation: list[str] = Field(default_factory=list)


class VehicleRecommendationResponse(BaseModel):
    recommendedVehicle: str
    summary: str
    reasons: list[str]
    relevantFeatures: list[str]
    missingInformation: list[str] = Field(default_factory=list)
    alternativeOption: str = ""


def compare_vehicles(
    vehicle_1: str,
    vehicle_2: str,
    owner_id: str,
) -> dict[str, Any]:
    """Compare two Hyundai models or variants using RAG across uploaded brochures."""
    available_models = vector_store.list_owner_vehicle_models(owner_id)
    if not available_models:
        return {
            "vehicle1": vehicle_1,
            "vehicle2": vehicle_2,
            "summary": "No uploaded brochures found. Upload Hyundai PDF brochures to compare vehicles.",
            "rows": [
                {
                    "category": cat,
                    "vehicle1Value": MISSING_TEXT,
                    "vehicle2Value": MISSING_TEXT,
                    "notes": "",
                }
                for cat in COMPARISON_CATEGORIES
            ],
            "missingInformation": ["No brochures indexed for your account."],
            "sources": [],
        }

    # Match vehicle_1 / vehicle_2 against indexed vehicle_model labels when possible
    def _match_model_filter(label: str) -> list[str] | None:
        matched = [m for m in available_models if m.lower() in label.lower() or label.lower() in m.lower()]
        return matched if matched else None

    v1_filter = _match_model_filter(vehicle_1)
    v2_filter = _match_model_filter(vehicle_2)

    chunks_v1 = vector_store.search(
        query=f"{vehicle_1} engine transmission performance safety comfort technology interior exterior specifications",
        owner_id=owner_id,
        top_k=6,
        vehicle_models=v1_filter,
    )
    chunks_v2 = vector_store.search(
        query=f"{vehicle_2} engine transmission performance safety comfort technology interior exterior specifications",
        owner_id=owner_id,
        top_k=6,
        vehicle_models=v2_filter,
    )

    combined: list[RetrievedChunk] = []
    seen_ids: set[str] = set()
    for ch in chunks_v1 + chunks_v2:
        if ch.chunk_id not in seen_ids:
            seen_ids.add(ch.chunk_id)
            combined.append(ch)

    if not combined:
        return {
            "vehicle1": vehicle_1,
            "vehicle2": vehicle_2,
            "summary": "No relevant brochure excerpts were found for the selected vehicles.",
            "rows": [
                {
                    "category": cat,
                    "vehicle1Value": MISSING_TEXT,
                    "vehicle2Value": MISSING_TEXT,
                    "notes": "",
                }
                for cat in COMPARISON_CATEGORIES
            ],
            "missingInformation": [f"No matching brochure data found for {vehicle_1} or {vehicle_2}."],
            "sources": [],
        }

    context_block = build_context_block(combined)
    categories_str = ", ".join(COMPARISON_CATEGORIES)

    prompt = (
        f"Compare '{vehicle_1}' and '{vehicle_2}' strictly using the retrieved Hyundai brochure excerpts below.\n\n"
        f"Retrieved Excerpts:\n{context_block}\n\n"
        "Requirements:\n"
        f"1. Produce exactly one row for each of these 8 categories: {categories_str}.\n"
        f"2. If a specification for either vehicle is not explicitly present in the excerpts, set its value to exact string: '{MISSING_TEXT}'.\n"
        "3. Include brochure file name and page number in the notes field when citing facts.\n"
        "4. Never fabricate or assume specifications, prices, or ratings."
    )

    structured = gemini_client.generate_structured(
        prompt=prompt,
        response_schema=VehicleComparisonResponse,
        system_instruction=HYUNDAI_SYSTEM_INSTRUCTION,
        temperature=0.1,
    )

    result = structured.model_dump()
    result["vehicle1"] = vehicle_1
    result["vehicle2"] = vehicle_2
    result["sources"] = format_citations(combined)
    return result


def recommend_vehicle(
    requirements: dict[str, Any],
    owner_id: str,
) -> dict[str, Any]:
    """Analyze customer requirements against uploaded Hyundai brochures and recommend a vehicle."""
    available_models = vector_store.list_owner_vehicle_models(owner_id)
    if not available_models:
        return {
            "recommendedVehicle": "Unavailable (No brochures uploaded)",
            "summary": "Please upload Hyundai PDF brochures first so I can recommend a vehicle based on verified data.",
            "reasons": [],
            "relevantFeatures": [],
            "missingInformation": ["No Hyundai PDF brochures have been uploaded and indexed yet."],
            "alternativeOption": "",
            "sources": [],
        }

    req_summary = (
        f"Budget: {requirements.get('budget', 'Not specified')}, "
        f"Daily usage: {requirements.get('dailyUsage', 'Not specified')}, "
        f"Family size: {requirements.get('familySize', 'Not specified')}, "
        f"Fuel preference: {requirements.get('fuelPreference', 'Not specified')}, "
        f"Comfort priorities: {requirements.get('comfortPriorities', 'Not specified')}, "
        f"Safety priorities: {requirements.get('safetyPriorities', 'Not specified')}, "
        f"Performance expectations: {requirements.get('performanceExpectations', 'Not specified')}, "
        f"Additional notes: {requirements.get('additionalNotes', '')}"
    )

    # Retrieve top chunks per available model so all uploaded brochures are fairly evaluated
    combined: list[RetrievedChunk] = []
    seen_ids: set[str] = set()
    per_model_k = max(3, min(5, 12 // max(1, len(available_models))))

    for model in available_models:
        model_chunks = vector_store.search(
            query=f"{model} {req_summary} engine safety comfort seating fuel features",
            owner_id=owner_id,
            top_k=per_model_k,
            vehicle_models=[model],
        )
        for ch in model_chunks:
            if ch.chunk_id not in seen_ids:
                seen_ids.add(ch.chunk_id)
                combined.append(ch)

    if not combined:
        return {
            "recommendedVehicle": "Unavailable",
            "summary": "Could not retrieve relevant specifications from the uploaded brochures.",
            "reasons": [],
            "relevantFeatures": [],
            "missingInformation": ["No matching brochure content found."],
            "alternativeOption": "",
            "sources": [],
        }

    context_block = build_context_block(combined)
    prompt = (
        f"Customer Requirements:\n{req_summary}\n\n"
        f"Available Uploaded Vehicle Models: {', '.join(available_models)}\n\n"
        f"Retrieved Brochure Excerpts:\n{context_block}\n\n"
        "Instructions:\n"
        "1. Recommend the best-fitting Hyundai vehicle (or compare candidate models if the user asked to choose between specific ones) "
        "strictly using the Retrieved Brochure Excerpts.\n"
        "2. Explain clear reasons tied to the customer's requirements and cite file name & page number.\n"
        "3. List relevant features from the brochures.\n"
        "4. Explicitly list any requested information (such as exact pricing, on-road cost, or missing specs) under missingInformation "
        "if it is not present in the brochures. Never invent prices or specifications."
    )

    structured = gemini_client.generate_structured(
        prompt=prompt,
        response_schema=VehicleRecommendationResponse,
        system_instruction=HYUNDAI_SYSTEM_INSTRUCTION,
        temperature=0.2,
    )

    result = structured.model_dump()
    result["sources"] = format_citations(combined)
    return result
