import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.services.obsidian_service import vault_service
from app.services.gemini_service import gemini_service
from app.routes import (
    vault_router,
    emails_router,
    calendar_router,
    okrs_router,
    ai_router,
    config_router,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("sagittarius")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Scan vaults
    logger.info("🌌 Initializing Sagittarius Cockpit Backend...")
    existing = settings.get_existing_vaults()
    logger.info(f"Detected {len(existing)} existing Obsidian vaults: {existing}")
    
    if existing:
        settings.active_vault = existing[0]
        vault_service.set_active_vault(existing[0])
        total = vault_service.scan_vault()
        logger.info(f"Indexed {total} notes in active vault: {existing[0]}")
    else:
        logger.warning(f"No default vault found at {settings.vault_paths}. Creating empty index.")
        vault_service.scan_vault()

    yield
    logger.info("Sagittarius Cockpit Backend shutting down gracefully.")

app = FastAPI(
    title=settings.title,
    version=settings.version,
    description="Sagittarius A* 3D Personal Agent Cockpit Backend with Gemini AI and Obsidian Neural Integration",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(vault_router)
app.include_router(emails_router)
app.include_router(calendar_router)
app.include_router(okrs_router)
app.include_router(ai_router)
app.include_router(config_router)

@app.get("/")
async def root():
    return {
        "cockpit": "Sagittarius A* Personal Agent",
        "status": "ONLINE",
        "version": settings.version,
        "active_vault": settings.active_vault,
        "endpoints": {
            "notes": "/api/vault/notes",
            "graph": "/api/vault/graph",
            "emails": "/api/emails",
            "calendar": "/api/calendar",
            "okrs": "/api/okrs",
            "chat": "/api/ai/chat",
            "skills": "/api/ai/skills",
            "config": "/api/config"
        }
    }

@app.get("/health")
async def health():
    return {"status": "ok", "timestamp": "live"}
