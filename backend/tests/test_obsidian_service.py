import pytest
from pathlib import Path
from app.services.obsidian_service import ObsidianVaultService

@pytest.fixture
def temp_vault(tmp_path):
    vault_dir = tmp_path / "mock_vault"
    vault_dir.mkdir()

    # Note 1: Architecture & RLS
    note1 = vault_dir / "Backend - Arquitetura e RLS.md"
    note1.write_text(
        "---\ntags:\n  - backend\n  - seguranca\n---\n\n"
        "# Backend - Arquitetura e RLS\n\n"
        "O sistema utiliza Spring Boot e PostgreSQL 16 com RLS.\n"
        "Veja mais em [[IA - Samantha]] e [[Regras de Negocio]].\n",
        encoding="utf-8"
    )

    # Note 2: IA Samantha
    note2 = vault_dir / "IA - Samantha.md"
    note2.write_text(
        "# IA - Samantha\n\n"
        "Samantha é o agente de IA com 6 personas. #ia #gemini\n"
        "Conectada com [[Backend - Arquitetura e RLS]].\n",
        encoding="utf-8"
    )

    # Note 3: Regras de Negocio
    note3 = vault_dir / "Regras de Negocio.md"
    note3.write_text(
        "# Regras de Negocio\n\n"
        "Faturas de cartao com truncamento no dia 31 e amortizacao SAC.\n",
        encoding="utf-8"
    )

    return vault_dir

def test_vault_scan_and_backlinks(temp_vault):
    service = ObsidianVaultService(str(temp_vault))
    count = service.scan_vault()
    assert count == 3

    notes = service.get_all_notes()
    assert len(notes) == 3

    # Check backlinks
    detail_backend = service.get_note_detail("backend---arquitetura-e-rls")
    assert detail_backend is not None
    assert "IA - Samantha" in detail_backend.outbound_links
    assert len(detail_backend.inbound_links) >= 1

    detail_samantha = service.get_note_detail("ia---samantha")
    assert detail_samantha is not None
    assert detail_samantha.cluster == "AI & Agents"

def test_vault_graph_data(temp_vault):
    service = ObsidianVaultService(str(temp_vault))
    service.scan_vault()
    graph = service.get_graph_data()

    assert graph.total_notes == 3
    assert len(graph.nodes) == 3
    assert len(graph.edges) >= 2

    # Check that nodes have 3D orbital fields
    for node in graph.nodes:
        assert node.orbit_radius > 0
        assert node.orbit_speed > 0
        assert isinstance(node.orbit_inclination, float)
        assert isinstance(node.initial_phase, float)

def test_vault_search(temp_vault):
    service = ObsidianVaultService(str(temp_vault))
    service.scan_vault()

    results = service.search_notes("Samantha")
    assert len(results) >= 1
    assert "Samantha" in results[0].title

    results_rls = service.search_notes("RLS")
    assert len(results_rls) >= 1
    assert "RLS" in results_rls[0].title

def test_create_note(temp_vault):
    service = ObsidianVaultService(str(temp_vault))
    service.scan_vault()

    new_note = service.create_note(
        title="Nova Diretriz Gemini",
        content="Conteúdo explicativo sobre Gemini 2.5 Flash no Sagittarius.",
        tags=["ia", "gemini"]
    )
    assert new_note is not None
    assert new_note.title == "Nova Diretriz Gemini"
    assert "ia" in new_note.tags
    assert (temp_vault / "Nova Diretriz Gemini.md").exists()

def test_accented_wikilinks_and_subfolder_resolution(tmp_path):
    vault_dir = tmp_path / "accent_vault"
    vault_dir.mkdir()
    sub_dir = vault_dir / "Subfolder"
    sub_dir.mkdir()

    # Note on disk WITHOUT accents in subfolder: revisao de seguranca.md
    note1 = sub_dir / "revisao de seguranca.md"
    note1.write_text("# Revisao de Seguranca\n\nDiretrizes de RLS.", encoding="utf-8")

    # Note referencing note1 WITH accents and with folder path and with .md extension: [[Subfolder/revisão de segurança.md#regras]]
    note2 = vault_dir / "Auditoria Geral.md"
    note2.write_text(
        "# Auditoria Geral\n\nConsulte [[Subfolder/revisão de segurança.md#regras]].",
        encoding="utf-8"
    )

    service = ObsidianVaultService(str(vault_dir))
    service.scan_vault()

    # Verify that backlink was resolved despite accents, folder, and extension
    detail_sec = service.get_note_detail("revisao de seguranca")
    assert detail_sec is not None
    assert len(detail_sec.inbound_links) == 1
    assert "auditoria-geral" in detail_sec.inbound_links

    # Verify query with accents finds unaccented note
    detail_lookup_accent = service.get_note_detail("revisão de segurança")
    assert detail_lookup_accent is not None
    assert detail_lookup_accent.id == detail_sec.id

def test_circular_backlinks(tmp_path):
    vault_dir = tmp_path / "circular_vault"
    vault_dir.mkdir()

    (vault_dir / "Alpha.md").write_text("# Alpha\n\nLinks to [[Beta]]", encoding="utf-8")
    (vault_dir / "Beta.md").write_text("# Beta\n\nLinks to [[Gamma]]", encoding="utf-8")
    (vault_dir / "Gamma.md").write_text("# Gamma\n\nLinks to [[Alpha]]", encoding="utf-8")

    service = ObsidianVaultService(str(vault_dir))
    service.scan_vault()

    graph = service.get_graph_data()
    assert graph.total_notes == 3
    assert len(graph.edges) == 3
    for node in graph.nodes:
        assert node.backlinks_count == 1

