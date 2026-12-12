# Jaydari RAG — Semantic Codebase & Document Q&A

Full-stack Retrieval-Augmented Generation (RAG) web application that indexes documents or source code into a vector database and answers questions grounded in the uploaded content.

- **Live Hosted App:** https://huggingface.co/spaces/Nurilloh077777/jaydari-rag
- **Fine-Tuned LoRA Adapter Repo:** https://github.com/Khasanov01/jaydariGPT

## Architecture
1. **Ingestion & Chunking:** Splits uploaded text/code files into overlapping chunks and generates dense vector embeddings with `sentence-transformers/all-MiniLM-L6-v2`.
2. **Vector Retrieval:** Stores and queries chunk vectors in **Qdrant** using cosine similarity search.
3. **Grounded Generation:** Injects top matching chunks into the prompt and generates answers using either a **local LoRA fine-tuned `TinyLlama-1.1B` model** or any **OpenAI-compatible LLM API** (configurable via `.env`).
4. **Frontend Workbench:** Includes a React + TypeScript chat and document-ingestion interface (`frontend/`) served alongside the FastAPI backend via a multi-stage `Dockerfile`.

## Tech Stack
- **Backend:** Python 3.11, FastAPI, Pydantic, Uvicorn
- **Retrieval & AI:** Qdrant Vector DB, SentenceTransformers, PyTorch, Hugging Face Transformers + PEFT (LoRA), OpenAI-compatible API support
- **Frontend:** React, TypeScript, Vite (`frontend/`)
- **Deployment:** Multi-stage Docker build + Hugging Face Spaces (ZeroGPU)

## Project Structure
```text
jaydari_rag/
├── app/
│   ├── api/routes.py          # /ingest, /ingest-text, /query, /stats endpoints
│   ├── services/              # Chunking, embeddings, Qdrant, and LLM services
│   ├── core/config.py         # Environment-driven settings
│   └── main.py                # FastAPI app + CORS + static frontend serving
├── frontend/                  # React + TypeScript RAG chat workbench
├── Dockerfile                 # Multi-stage build (React frontend + FastAPI API)
├── .env.example               # Required & optional env vars
└── requirements.txt
```

## Local Setup

1. **Install backend dependencies**
   ```bash
   python -m venv .venv
   # Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Qdrant credentials (and optional OpenAI-compatible API key for fast API inference):
   ```bash
   cp .env.example .env
   ```

3. **Run the FastAPI backend**
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

4. **Run the React + TypeScript workbench (optional, in a second terminal)**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### Run with Docker
```bash
docker build -t jaydari-rag .
docker run -p 8000:8000 --env-file .env jaydari-rag
```
