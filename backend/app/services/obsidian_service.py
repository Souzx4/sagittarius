import os
import re
import math
import hashlib
import unicodedata
from pathlib import Path
from typing import List, Dict, Any, Optional, Set
from datetime import datetime
import yaml

from app.schemas.models import NoteSummary, NoteDetail, GraphNode, GraphEdge, GraphResponse
from app.config import settings

WIKILINK_PATTERN = re.compile(r'\[\[([^\]\|]+)(?:\|([^\]]+))?\]\]')
TAG_PATTERN = re.compile(r'(?:^|\s)#([a-zA-Z0-9_\-\/]+)')
FRONTMATTER_PATTERN = re.compile(r'^---\s*\n(.*?)\n---\s*\n', re.DOTALL)

CLUSTER_RULES = {
    "Finance": ["fatura", "cartao", "amortizacao", "banco", "dinheiro", "fipe", "patrimonio", "score", "finance", "financas"],
    "Security": ["seguranca", "security", "passkey", "auth", "jwt", "honeypot", "ddos", "rls", "token", "waf"],
    "AI & Agents": ["ia", "samantha", "gemini", "vertex", "agent", "agente", "prompt", "voz", "vozes", "persona"],
    "Infrastructure": ["infra", "cloud", "railway", "rabbitmq", "docker", "edge", "cloudflare", "tidb", "render", "uptimerobot"],
    "Architecture": ["backend", "frontend", "arquitetura", "rotas", "telas", "componentes", "endpoints", "servicos", "tabelas", "colunas", "migracoes"],
    "System": ["bombados", "master", "licenca", "pdv", "estoque", "vendas", "fiados", "saas"],
}

CLUSTER_ORBIT_LEVELS = {
    "AI & Agents": 10.0,
    "Finance": 17.0,
    "Security": 24.0,
    "Architecture": 31.0,
    "Infrastructure": 38.0,
    "System": 45.0,
    "General": 52.0,
}


class ObsidianVaultService:
    def __init__(self, default_vault_path: Optional[str] = None):
        self.active_vault_path = default_vault_path or settings.active_vault
        self._notes_cache: Dict[str, Dict[str, Any]] = {}
        self._backlinks_index: Dict[str, Set[str]] = {}
        self._last_scanned: Optional[datetime] = None

    def set_active_vault(self, path: str) -> bool:
        """Sets the active vault path and triggers a rescan if valid."""
        p = Path(path)
        if p.is_dir():
            self.active_vault_path = str(p.resolve())
            self.scan_vault()
            return True
        return False

    def scan_vault(self) -> int:
        """Recursively scans the active vault and parses all markdown notes."""
        vault_dir = Path(self.active_vault_path)
        if not vault_dir.is_dir():
            self._notes_cache.clear()
            self._backlinks_index.clear()
            return 0

        notes: Dict[str, Dict[str, Any]] = {}
        backlinks: Dict[str, Set[str]] = {}

        # Ignored directory names
        ignored_dirs = {".obsidian", ".git", "node_modules", ".trash", ".system_generated"}

        for root, dirs, files in os.walk(vault_dir):
            # Prune ignored directories in place
            dirs[:] = [d for d in dirs if d not in ignored_dirs and not d.startswith('.')]

            for file in files:
                if not file.lower().endswith('.md'):
                    continue

                full_path = Path(root) / file
                try:
                    rel_path = full_path.relative_to(vault_dir).as_posix()
                except Exception:
                    rel_path = file

                note_id = self._normalize_id(full_path.stem)
                
                content = ""
                try:
                    with open(full_path, "r", encoding="utf-8") as f:
                        content = f.read()
                except UnicodeDecodeError:
                    try:
                        with open(full_path, "r", encoding="latin-1") as f:
                            content = f.read()
                    except Exception:
                        continue
                except Exception:
                    continue

                parsed = self._parse_note_content(note_id, full_path.stem, str(full_path), rel_path, content, vault_dir.name)
                notes[note_id] = parsed

        # Build backlinks mapping
        for nid, data in notes.items():
            for target_title in data["outbound_links"]:
                target_id = self._normalize_id(target_title)
                if target_id in notes:
                    if target_id not in backlinks:
                        backlinks[target_id] = set()
                    backlinks[target_id].add(nid)

        # Inject backlinks back into notes
        for nid, data in notes.items():
            inbound = sorted(list(backlinks.get(nid, set())))
            data["inbound_links"] = inbound
            data["backlinks_count"] = len(inbound)

        self._notes_cache = notes
        self._backlinks_index = backlinks
        self._last_scanned = datetime.now()
        return len(notes)

    def _strip_diacritics(self, text: str) -> str:
        """Removes Portuguese diacritics/accents for robust cross-matching."""
        return "".join(
            c for c in unicodedata.normalize("NFD", text)
            if unicodedata.category(c) != "Mn"
        )

    def _normalize_id(self, name: str) -> str:
        """Generates a stable normalized slug for matching wikilinks."""
        # Strip #anchor or .md/.markdown extension if present
        clean = name.split('#')[0].strip()
        if clean.lower().endswith('.md'):
            clean = clean[:-3]
        elif clean.lower().endswith('.markdown'):
            clean = clean[:-9]
        # Use filename stem if path was provided
        clean = Path(clean).name
        # Remove accents and lowercase
        clean = self._strip_diacritics(clean.lower())
        # Replace spaces and underscores with hyphens
        s = re.sub(r'[\s_]+', '-', clean)
        s = re.sub(r'[^a-z0-9\-]', '', s)
        s = re.sub(r'-+', '-', s).strip('-')
        return s or "untitled"

    def _detect_cluster(self, title: str, content: str, tags: List[str], path: str) -> str:
        """Determines the semantic cluster for the note."""
        text_to_check = f"{title} {' '.join(tags)} {path}".lower()
        
        for cluster, keywords in CLUSTER_RULES.items():
            for kw in keywords:
                if kw in text_to_check:
                    return cluster
                    
        # Check first 500 chars of content
        content_sample = content[:500].lower()
        for cluster, keywords in CLUSTER_RULES.items():
            for kw in keywords:
                if kw in content_sample:
                    return cluster

        return "General"

    def _parse_note_content(
        self,
        note_id: str,
        title: str,
        full_path: str,
        rel_path: str,
        content: str,
        vault_name: str
    ) -> Dict[str, Any]:
        """Parses markdown frontmatter, wikilinks, tags, and computes metadata."""
        frontmatter: Dict[str, Any] = {}
        body = content

        fm_match = FRONTMATTER_PATTERN.match(content)
        if fm_match:
            raw_fm = fm_match.group(1)
            try:
                loaded = yaml.safe_load(raw_fm)
                if isinstance(loaded, dict):
                    frontmatter = loaded
            except Exception:
                pass
            body = content[fm_match.end():]

        # Extract tags from frontmatter
        tags: List[str] = []
        if "tags" in frontmatter:
            raw_tags = frontmatter["tags"]
            if isinstance(raw_tags, list):
                tags.extend([str(t).strip().lstrip('#') for t in raw_tags if t])
            elif isinstance(raw_tags, str):
                tags.extend([t.strip().lstrip('#') for t in raw_tags.split(',') if t.strip()])
        elif "tag" in frontmatter:
            t = frontmatter["tag"]
            if isinstance(t, str):
                tags.extend([x.strip().lstrip('#') for x in t.split(',') if x.strip()])

        # Extract inline tags (#tag)
        inline_tags = TAG_PATTERN.findall(body)
        for it in inline_tags:
            clean_tag = it.strip().lstrip('#')
            if clean_tag and clean_tag not in tags:
                tags.append(clean_tag)

        # Extract wikilinks [[Target]]
        wikilinks = WIKILINK_PATTERN.findall(content)
        outbound = []
        for target, _ in wikilinks:
            clean_target = target.split('#')[0].strip()
            if clean_target.lower().endswith('.md'):
                clean_target = clean_target[:-3]
            elif clean_target.lower().endswith('.markdown'):
                clean_target = clean_target[:-9]
            clean_title = Path(clean_target).name
            if clean_title and clean_title not in outbound:
                outbound.append(clean_title)

        # Words count & snippet
        words = re.findall(r'\w+', body)
        word_count = len(words)
        reading_time_min = round(word_count / 200.0, 1) if word_count > 0 else 0.5

        # Snippet
        clean_lines = [l.strip() for l in body.splitlines() if l.strip() and not l.startswith('#')]
        snippet = " ".join(clean_lines[:3])[:240] if clean_lines else "Nota vazia ou apenas com cabeçalhos."

        # File modification time
        try:
            mtime = os.path.getmtime(full_path)
            modified_at = datetime.fromtimestamp(mtime).strftime("%d/%m/%Y %H:%M")
        except Exception:
            modified_at = datetime.now().strftime("%d/%m/%Y %H:%M")

        cluster = self._detect_cluster(title, body, tags, rel_path)

        return {
            "id": note_id,
            "title": title,
            "path": full_path,
            "relative_path": rel_path,
            "vault": vault_name,
            "tags": tags,
            "word_count": word_count,
            "reading_time_min": reading_time_min,
            "modified_at": modified_at,
            "content": content,
            "frontmatter": frontmatter,
            "outbound_links": outbound,
            "inbound_links": [],
            "backlinks_count": 0,
            "snippet": snippet,
            "cluster": cluster
        }

    def get_all_notes(self) -> List[NoteSummary]:
        """Returns summaries of all scanned notes."""
        if not self._notes_cache:
            self.scan_vault()

        summaries = []
        for d in self._notes_cache.values():
            summaries.append(NoteSummary(
                id=d["id"],
                title=d["title"],
                path=d["path"],
                relative_path=d["relative_path"],
                vault=d["vault"],
                tags=d["tags"],
                word_count=d["word_count"],
                reading_time_min=d["reading_time_min"],
                modified_at=d["modified_at"],
                snippet=d["snippet"],
                backlinks_count=d["backlinks_count"],
                cluster=d["cluster"]
            ))
        # Sort by backlinks and title
        summaries.sort(key=lambda x: (x.backlinks_count, x.title), reverse=True)
        return summaries

    def get_note_detail(self, identifier: str) -> Optional[NoteDetail]:
        """Retrieves full detail of a note by id, title, or path."""
        if not self._notes_cache:
            self.scan_vault()

        # Check by direct id or cache key
        if identifier in self._notes_cache:
            return NoteDetail(**self._notes_cache[identifier])

        # Check by normalized slug
        norm = self._normalize_id(identifier)
        if norm in self._notes_cache:
            return NoteDetail(**self._notes_cache[norm])

        # Check by title, unaccented title, path, or filename stem
        unaccented_ident = self._strip_diacritics(identifier).lower().strip()
        for d in self._notes_cache.values():
            unaccented_title = self._strip_diacritics(d["title"]).lower().strip()
            if (
                d["title"].lower() == identifier.lower()
                or unaccented_title == unaccented_ident
                or d["path"] == identifier
                or d["relative_path"] == identifier
                or Path(d["path"]).stem.lower() == identifier.lower()
                or self._strip_diacritics(Path(d["path"]).stem).lower() == unaccented_ident
            ):
                return NoteDetail(**d)

        return None

    def get_graph_data(self) -> GraphResponse:
        """Constructs 3D celestial orbital nodes and gravitational link edges for Sagittarius A*."""
        if not self._notes_cache:
            self.scan_vault()

        nodes: List[GraphNode] = []
        edges: List[GraphEdge] = []
        clusters_found = set()

        # Group notes by cluster to assign distinct sub-orbits and evenly distributed angular phases
        cluster_notes: Dict[str, List[tuple]] = {}
        for nid, d in self._notes_cache.items():
            cl = d["cluster"]
            clusters_found.add(cl)
            if cl not in cluster_notes:
                cluster_notes[cl] = []
            cluster_notes[cl].append((nid, d))

        for cluster, note_list in cluster_notes.items():
            base_radius = CLUSTER_ORBIT_LEVELS.get(cluster, 40.0)
            count = len(note_list)
            angle_step = (2 * math.pi) / max(1, count)

            for i, (nid, d) in enumerate(note_list):
                h = int(hashlib.md5(nid.encode('utf-8')).hexdigest()[:6], 16)
                # Stagger distinct sub-orbital lanes within the cluster so planets never share exact tracks
                lane_offset = ((i % 5) - 2) * 1.0 + ((h % 50) / 100.0 - 0.25) * 0.8
                orbit_radius = round(max(5.0, base_radius + lane_offset), 2)

                # Keplerian orbital angular velocity: omega proportional to 1 / (r^(1.5))
                orbit_speed = round(1.2 / math.sqrt(orbit_radius), 3)

                # Disc inclination with gentle cosmic depth
                inclination = round(((h % 70) / 70.0 - 0.5) * 0.30, 3)

                # Evenly spaced angular phase around the galactic ring
                initial_phase = round((i * angle_step + ((h % 40) / 100.0) * angle_step) % (2 * math.pi), 3)

                # Planet size proportional to importance and connections
                size = round(0.9 + min(2.2, d["backlinks_count"] * 0.35 + (d["word_count"] / 1200.0) * 0.2), 2)

                nodes.append(GraphNode(
                    id=nid,
                    title=d["title"],
                    cluster=cluster,
                    tags=d["tags"],
                    size=size,
                    orbit_radius=orbit_radius,
                    orbit_speed=orbit_speed,
                    orbit_inclination=inclination,
                    initial_phase=initial_phase,
                    backlinks_count=d["backlinks_count"]
                ))

                # Build edges (avoid duplicate edges between same pair)
                seen_targets = set()
                for target_title in d["outbound_links"]:
                    target_id = self._normalize_id(target_title)
                    if target_id in self._notes_cache and target_id != nid and target_id not in seen_targets:
                        seen_targets.add(target_id)
                        edges.append(GraphEdge(
                            source=nid,
                            target=target_id,
                            weight=1.0
                        ))

        return GraphResponse(
            nodes=nodes,
            edges=edges,
            total_notes=len(nodes),
            clusters=sorted(list(clusters_found))
        )

    def search_notes(self, query: str, limit: int = 15) -> List[NoteSummary]:
        """Full-text search in note titles, tags, and body."""
        if not self._notes_cache:
            self.scan_vault()

        q = query.strip().lower()
        if not q:
            return self.get_all_notes()[:limit]

        results = []
        for d in self._notes_cache.values():
            score = 0
            t_lower = d["title"].lower()
            if q == t_lower:
                score += 100
            elif q in t_lower:
                score += 50
            
            for tag in d["tags"]:
                if q in tag.lower():
                    score += 30

            if q in d["content"].lower():
                score += 10

            if score > 0:
                results.append((score, d))

        results.sort(key=lambda x: x[0], reverse=True)
        summaries = []
        for _, d in results[:limit]:
            summaries.append(NoteSummary(
                id=d["id"],
                title=d["title"],
                path=d["path"],
                relative_path=d["relative_path"],
                vault=d["vault"],
                tags=d["tags"],
                word_count=d["word_count"],
                reading_time_min=d["reading_time_min"],
                modified_at=d["modified_at"],
                snippet=d["snippet"],
                backlinks_count=d["backlinks_count"],
                cluster=d["cluster"]
            ))
        return summaries

    def create_note(self, title: str, content: str, tags: Optional[List[str]] = None) -> Optional[NoteDetail]:
        """Creates a new markdown note in the active vault."""
        vault_dir = Path(self.active_vault_path)
        if not vault_dir.is_dir():
            vault_dir.mkdir(parents=True, exist_ok=True)

        clean_filename = re.sub(r'[\/\\:\*\?"<>\|]', '_', title).strip() + ".md"
        file_path = vault_dir / clean_filename

        tag_list = tags or []
        fm = ""
        if tag_list:
            fm = f"---\ntags:\n" + "\n".join([f"  - {t}" for t in tag_list]) + "\n---\n\n"

        full_body = f"{fm}# {title}\n\n{content}"

        with open(file_path, "w", encoding="utf-8") as f:
            f.write(full_body)

        # Rescan to update graph & cache
        self.scan_vault()
        return self.get_note_detail(self._normalize_id(title))

# Global service singleton
vault_service = ObsidianVaultService()
