from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from app.schemas.models import NoteSummary, NoteDetail, GraphResponse
from app.services.obsidian_service import vault_service
from app.config import settings

router = APIRouter(prefix="/api/vault", tags=["Vault"])

class SwitchVaultRequest(BaseModel):
    vault_path: str

class CreateNoteRequest(BaseModel):
    title: str
    content: str
    tags: Optional[List[str]] = None

@router.get("/notes", response_model=List[NoteSummary])
async def list_notes(
    query: Optional[str] = Query(None, description="Search query string"),
    cluster: Optional[str] = Query(None, description="Filter by orbital cluster"),
    limit: int = Query(100, ge=1, le=500)
):
    """Returns summaries of indexed Obsidian notes, with optional search and cluster filtering."""
    if query:
        notes = vault_service.search_notes(query, limit=limit)
    else:
        notes = vault_service.get_all_notes()
    
    if cluster and cluster.lower() != "all":
        notes = [n for n in notes if n.cluster.lower() == cluster.lower()]
        
    return notes[:limit]

@router.get("/note/{identifier:path}", response_model=NoteDetail)
async def get_note(identifier: str):
    """Retrieves full note details including content, parsed frontmatter, and inbound backlinks."""
    note = vault_service.get_note_detail(identifier)
    if not note:
        raise HTTPException(status_code=404, detail=f"Nota '{identifier}' não encontrada no cofre.")
    return note

@router.get("/graph", response_model=GraphResponse)
async def get_graph():
    """Returns 3D orbital nodes and gravitational link edges for Sagittarius A* accretion disk."""
    return vault_service.get_graph_data()

@router.post("/rescan")
async def rescan_vault():
    """Forces an immediate rescan and re-indexing of the current vault."""
    count = vault_service.scan_vault()
    return {"message": f"Cofre reindexado com sucesso. {count} notas processadas.", "total_notes": count}

@router.post("/switch")
async def switch_vault(req: SwitchVaultRequest):
    """Switches the active Obsidian vault directory."""
    success = vault_service.set_active_vault(req.vault_path)
    if not success:
        raise HTTPException(status_code=400, detail=f"O diretório '{req.vault_path}' não é válido ou não existe.")
    settings.active_vault = req.vault_path
    count = len(vault_service._notes_cache)
    return {"message": f"Cofre alterado para '{req.vault_path}'.", "total_notes": count}

@router.post("/note", response_model=NoteDetail)
async def create_note(req: CreateNoteRequest):
    """Creates a new note in the active vault."""
    note = vault_service.create_note(title=req.title, content=req.content, tags=req.tags)
    if not note:
        raise HTTPException(status_code=500, detail="Erro ao criar a nota no cofre.")
    return note
