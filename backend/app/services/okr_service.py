from typing import List, Optional
from app.schemas.models import OKRItem, KeyResult

INITIAL_OKRS: List[OKRItem] = [
    OKRItem(
        id="okr-1",
        title="Estabilidade Total & Latência Sub-100ms no Elevel Finance",
        quarter="Q1 2026",
        category="Engineering & Performance",
        progress=84.5,
        status="on_track",
        key_results=[
            KeyResult(
                id="kr-1-1",
                title="P99 Latência da API Spring Boot < 95ms",
                current=82.0,
                target=95.0,
                unit="ms",
                progress=86.3
            ),
            KeyResult(
                id="kr-1-2",
                title="Consumo de RAM Railway por réplica < 450MB",
                current=380.0,
                target=450.0,
                unit="MB",
                progress=84.4
            ),
            KeyResult(
                id="kr-1-3",
                title="Cobertura de Testes Automatizados no Backend",
                current=88.0,
                target=100.0,
                unit="%",
                progress=88.0
            )
        ]
    ),
    OKRItem(
        id="okr-2",
        title="Autonomia do Segundo Cérebro 3D & Gemini Agent Cockpit",
        quarter="Q1 2026",
        category="AI & Productivity",
        progress=92.0,
        status="on_track",
        key_results=[
            KeyResult(
                id="kr-2-1",
                title="Indexação em tempo real de notas Obsidian (100%)",
                current=100.0,
                target=100.0,
                unit="%",
                progress=100.0
            ),
            KeyResult(
                id="kr-2-2",
                title="Tempo de resposta de voz Gemini < 1.2s",
                current=1.05,
                target=1.2,
                unit="s",
                progress=87.5
            ),
            KeyResult(
                id="kr-2-3",
                title="Triagem automática de e-mails prioritários",
                current=95.0,
                target=100.0,
                unit="%",
                progress=95.0
            )
        ]
    ),
    OKRItem(
        id="okr-3",
        title="Blindagem de Borda, RLS e Zero Quebra de Multi-Tenancy",
        quarter="Q1 2026",
        category="Security & Compliance",
        progress=78.0,
        status="at_risk",
        key_results=[
            KeyResult(
                id="kr-3-1",
                title="Auditoria das 70 migrations Flyway para RLS TenantId",
                current=68.0,
                target=70.0,
                unit="migr",
                progress=97.1
            ),
            KeyResult(
                id="kr-3-2",
                title="Adoção de WebAuthn Passkeys em contas Admin",
                current=58.0,
                target=100.0,
                unit="%",
                progress=58.0
            ),
            KeyResult(
                id="kr-3-3",
                title="Mitigação de requisições maliciosas na borda WAF",
                current=99.9,
                target=99.9,
                unit="%",
                progress=100.0
            )
        ]
    )
]

class OKRService:
    def __init__(self):
        self._okrs: List[OKRItem] = [o.model_copy(deep=True) for o in INITIAL_OKRS]

    def get_okrs(self) -> List[OKRItem]:
        return self._okrs

    def update_kr(self, kr_id: str, new_value: float) -> Optional[OKRItem]:
        for okr in self._okrs:
            for kr in okr.key_results:
                if kr.id == kr_id:
                    kr.current = new_value
                    # Recalculate KR progress
                    if kr.target > 0:
                        kr.progress = min(100.0, max(0.0, round((kr.current / kr.target) * 100.0, 1)))
                    # Recalculate OKR progress
                    if okr.key_results:
                        total_kr_prog = sum(k.progress for k in okr.key_results)
                        okr.progress = round(total_kr_prog / len(okr.key_results), 1)
                        if okr.progress >= 80.0:
                            okr.status = "on_track"
                        elif okr.progress >= 60.0:
                            okr.status = "at_risk"
                        else:
                            okr.status = "critical"
                    return okr
        return None

okr_service = OKRService()
