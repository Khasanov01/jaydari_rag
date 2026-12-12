from contextlib import asynccontextmanager
from pathlib import Path
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.services.qdrant_service import QdrantService
from app.services.embeddings_service import EmbeddingService
from app.api.routes import router
from app.core.config import Settings
from app.services.llm_service import LocalLLM
from app.services.rag_service import RAGService

logger = logging.getLogger('uvicorn')
logger.info("*** JAYDARI RAG STARTS ***")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = Settings()
    app.state.settings = settings

    logging.basicConfig(
        level=settings.log_level,
        format='%(asctime)s %(levelname)s %(name)s %(message)s'
    )

    embeddings = EmbeddingService(settings.embedding_model)
    qdrant = QdrantService(settings, embeddings)
    llm = LocalLLM(settings)
    rag = RAGService(settings, embeddings, qdrant, llm)
    app.state.rag = rag

    yield


app = FastAPI(title="JAYDARI RAG", version='1.0.0', lifespan=lifespan)

raw_origins = os.getenv(
    'CORS_ORIGINS',
    'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173',
)
allowed_origins = [o.strip().rstrip('/') for o in raw_origins.split(',') if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(router)

frontend_dist = Path(__file__).resolve().parent.parent / 'frontend' / 'dist'
if frontend_dist.exists():
    app.mount('/', StaticFiles(directory=str(frontend_dist), html=True), name='frontend')