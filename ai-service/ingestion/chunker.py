"""Document chunking using LangChain RecursiveCharacterTextSplitter."""

from __future__ import annotations

from dataclasses import dataclass

from langchain_text_splitters import RecursiveCharacterTextSplitter

from config import get_settings
from ingestion.pdf_extractor import ExtractedPage


@dataclass(frozen=True)
class DocumentChunk:
    """A text chunk with full provenance metadata for ChromaDB indexing."""

    chunk_id: str
    text: str
    document_id: str
    owner_id: str
    file_name: str
    vehicle_model: str
    page_number: int
    chunk_index: int


def chunk_pages(
    pages: list[ExtractedPage],
    document_id: str,
    owner_id: str,
    file_name: str,
    vehicle_model: str,
) -> list[DocumentChunk]:
    """Split extracted PDF pages into overlapping chunks while preserving page numbers."""
    settings = get_settings()
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks: list[DocumentChunk] = []
    global_index = 0

    for page in pages:
        page_splits = splitter.split_text(page.text)
        for piece in page_splits:
            text = piece.strip()
            if not text:
                continue
            chunk_id = f"{document_id}_p{page.page_number}_c{global_index}"
            chunks.append(
                DocumentChunk(
                    chunk_id=chunk_id,
                    text=text,
                    document_id=document_id,
                    owner_id=owner_id,
                    file_name=file_name,
                    vehicle_model=vehicle_model,
                    page_number=page.page_number,
                    chunk_index=global_index,
                )
            )
            global_index += 1

    return chunks
