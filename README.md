# Hyundai AI Automotive Assistant

A full-stack Retrieval-Augmented Generation (RAG) automotive consultation platform built with **React (Vite + Tailwind CSS)**, **Node.js (Express + MongoDB)**, **Python (FastAPI + PyMuPDF + LangChain + ChromaDB)**, and the **Google Gemini API** (`google-genai` SDK).

## Overview

The Hyundai AI Automotive Assistant acts as a grounded Hyundai automobile consultant. Every answer, vehicle comparison, variant breakdown, and recommendation is retrieved from user-uploaded Hyundai PDF brochures stored in ChromaDB and synthesized by Google Gemini with page-level source citations.

### Key Capabilities
- **JWT Authentication**: Secure registration, login, password hashing (`bcryptjs`), and user-scoped data isolation.
- **Dashboard**: Real-time statistics from MongoDB (total brochures, processed documents, total conversations, recent uploads) and quick workflow navigation.
- **PDF Brochure Management**: Upload Hyundai PDF brochures with automatic or manual vehicle model tagging, SHA-256 duplicate detection, PyMuPDF page-by-page extraction, LangChain chunking, Gemini embeddings, and ChromaDB indexing.
- **Grounded AI Consultant**: Multi-turn conversational interface with conversation history, model filtering, 5 pre-loaded assessment prompts, follow-up suggestions, and expandable source citations (PDF file name, vehicle model, page number, excerpt).
- **Vehicle & Variant Comparison**: Side-by-side RAG comparison across 8 standardized categories (*Engine specifications, Transmission, Performance, Safety, Comfort, Technology, Interior, Exterior*).
- **Personalized Vehicle Recommendation**: Evaluates budget, daily usage, family size, fuel preference, comfort, safety, and performance expectations against uploaded brochures without fabricating prices or specs.

---

## Architecture

```text
React Frontend (Vite :5173)
        │  REST + JWT (Axios)
        ▼
Node.js / Express Backend (:5000) ◄──► MongoDB (Users, Documents, Conversations, Messages)
        │  HTTP JSON
        ▼
Python FastAPI AI Service (:8000)
   ├── PyMuPDF + LangChain Splitter (PDF Extraction & Chunking)
   ├── ChromaDB Persistent Vector Store (Semantic Search + Metadata Filtering)
   └── Google Gen AI SDK (gemini-2.5-flash + gemini-embedding-001)
```

---

## Folder Structure

```text
hyundai-ai-assistant/
├── frontend/
│   ├── src/
│   │   ├── components/       # CitationList, MarkdownRenderer, ProtectedRoute
│   │   ├── context/          # AuthContext
│   │   ├── hooks/            # useAuth
│   │   ├── layouts/          # AppLayout
│   │   ├── pages/            # Login, Register, Dashboard, Documents, Assistant, Compare, Recommend
│   │   └── services/         # Axios API client
│   ├── index.html
│   ├── package.json
│   └── tailwind.config.js
├── backend/
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # auth, document, chat, vehicle
│   ├── middleware/           # JWT auth, Multer PDF upload
│   ├── models/               # User, Document, Conversation, Message
│   ├── routes/               # Express route definitions
│   ├── services/aiService.js # FastAPI HTTP client
│   ├── package.json
│   └── server.js
├── ai-service/
│   ├── agents/               # Comparison & recommendation agents
│   ├── embeddings/           # Gemini embedding wrapper
│   ├── ingestion/            # PyMuPDF extractor & LangChain chunker
│   ├── rag/                  # Grounded RAG pipeline & citation formatting
│   ├── retrieval/            # ChromaDB PersistentClient vector store
│   ├── config.py
│   ├── gemini_client.py      # Centralized official google-genai SDK client
│   ├── main.py               # FastAPI server
│   └── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ and **npm**
- **Python** 3.10+ and **pip**
- **MongoDB** (local Community Server or MongoDB Atlas URI)
- **Google Gemini API Key** (from Google AI Studio)

---

## Setup & Installation

### 1. Configure Environment Variables

Create `.env` files in each service directory using the provided `.env.example` templates:

#### `ai-service/.env`
```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_TIMEOUT_SECONDS=60
AI_SERVICE_HOST=0.0.0.0
AI_SERVICE_PORT=8000
CHROMA_PERSIST_DIR=./chroma_db
CHROMA_COLLECTION_NAME=hyundai_brochures
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
TOP_K_RESULTS=6
```

#### `backend/.env`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/hyundai_ai_assistant
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
AI_SERVICE_URL=http://127.0.0.1:8000
CLIENT_ORIGIN=http://localhost:5173
MAX_FILE_SIZE_MB=25
```

#### `frontend/.env`
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

### 2. MongoDB Setup

Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` to your MongoDB Atlas connection string). Mongoose will automatically create the `hyundai_ai_assistant` database and indexes on startup.

### 3. ChromaDB Setup

ChromaDB runs embedded via `chromadb.PersistentClient` inside `ai-service/` and persists vector indexes automatically to `CHROMA_PERSIST_DIR` (`./chroma_db`). No separate ChromaDB server is required.

---

## Running All Three Services

Open three terminals from `hyundai-ai-assistant/`:

### Terminal 1: Python AI Service (`:8000`)
```bash
cd ai-service
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Terminal 2: Node.js Express Backend (`:5000`)
```bash
cd backend
npm install
npm run dev
```

### Terminal 3: React Vite Frontend (`:5173`)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Documentation

### Authentication
- `POST /api/auth/register` — Register user (`{ name, email, password }`)
- `POST /api/auth/login` — Login (`{ email, password }`)
- `GET /api/auth/me` — Get current authenticated user (Bearer JWT)

### Documents (Protected)
- `POST /api/documents/upload` — Upload PDF brochure (`multipart/form-data`: `file`, optional `vehicleModel`)
- `GET /api/documents` — List user's uploaded brochures
- `GET /api/documents/:id` — Get single brochure metadata
- `DELETE /api/documents/:id` — Delete brochure from MongoDB, disk, and ChromaDB

### Chat (Protected)
- `POST /api/chat` — Send question (`{ conversationId?, message, vehicleFilter? }`)
- `GET /api/chat/conversations` — List user's conversations
- `GET /api/chat/conversations/:id` — Get conversation with all messages and citations
- `DELETE /api/chat/conversations/:id` — Delete conversation and messages

### Vehicles (Protected)
- `POST /api/vehicles/compare` — Compare two vehicles/variants (`{ vehicle1, vehicle2 }`)
- `POST /api/vehicles/recommend` — Recommend vehicle from requirements (`{ budget, dailyUsage, familySize, fuelPreference, comfortPriorities, safetyPriorities, performanceExpectations, additionalNotes }`)

### Health
- `GET /api/health` — Backend, MongoDB, AI Service, and Gemini configuration status

---

## Mandatory Assessment Scenarios

After uploading Hyundai PDF brochures (Alcazar, Creta, i20, Aura), test these prompts in **AI Consultant**, **Vehicle Comparison**, and **Recommendation**:
1. *"What are the major features of Hyundai Alcazar?"*
2. *"Compare Hyundai Alcazar and Creta."*
3. *"Compare different Alcazar variants."*
4. *"Should I choose Hyundai i20 or Hyundai Aura?"*

---

## Deployment Notes

- Build the frontend for production with `npm run build` in `frontend/` (outputs to `frontend/dist/`).
- Set `NODE_ENV=production`, a strong `JWT_SECRET`, and your production `CLIENT_ORIGIN` in `backend/.env`.
- Run `ai-service` behind Gunicorn/Uvicorn workers and `backend` with PM2 or Docker, keeping `GEMINI_API_KEY` strictly in server-side environment variables.
