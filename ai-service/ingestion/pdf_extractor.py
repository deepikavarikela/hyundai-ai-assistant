"""PDF text extraction and cleaning using PyMuPDF (fitz)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

import fitz


@dataclass(frozen=True)
class ExtractedPage:
    """Represents cleaned text extracted from a single PDF page."""

    page_number: int
    text: str


class PDFExtractionError(Exception):
    """Raised when a PDF cannot be opened or contains no extractable text."""


def clean_extracted_text(raw_text: str) -> str:
    """Normalize whitespace, line breaks, and stray control characters."""
    if not raw_text:
        return ""
    # Replace null bytes and non-printable control chars (except newline/tab)
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", raw_text)
    # Collapse repeated horizontal whitespace
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    # Normalize 3+ newlines into double newline
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    # Strip trailing spaces per line
    lines = [line.strip() for line in cleaned.splitlines()]
    return "\n".join(line for line in lines if line).strip()


def extract_pdf_pages(file_path: str | Path) -> list[ExtractedPage]:
    """Extract and clean text page-by-page from a PDF file."""
    path = Path(file_path)
    if not path.exists() or not path.is_file():
        raise PDFExtractionError(f"PDF file not found: {path}")

    pages: list[ExtractedPage] = []
    try:
        with fitz.open(path) as doc:
            if doc.is_encrypted:
                raise PDFExtractionError("Encrypted/password-protected PDFs are not supported.")
            for index, page in enumerate(doc, start=1):
                raw_text = page.get_text("text") or ""
                cleaned = clean_extracted_text(raw_text)
                if cleaned:
                    pages.append(ExtractedPage(page_number=index, text=cleaned))
    except PDFExtractionError:
        raise
    except Exception as exc:
        raise PDFExtractionError(f"Failed to read PDF file: {exc}") from exc

    if not pages:
        raise PDFExtractionError(
            "No extractable text found in PDF. Ensure the brochure is not a scanned image-only PDF."
        )

    return pages
