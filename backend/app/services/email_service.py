from typing import List, Optional
from datetime import datetime
from app.schemas.models import EmailItem

INITIAL_EMAILS: List[EmailItem] = [
    EmailItem(
        id="em-001",
        sender_name="Carlos Mendes (Diretor Cloud Ops)",
        sender_email="carlos.ops@elevel.io",
        subject="[URGENTE] Railway: Alocação de memória do Worker RabbitMQ atingiu 88%",
        timestamp="Há 12 min",
        snippet="Observamos pico incomum de mensagens não consumidas na fila DLQ de conciliação bancária...",
        category="urgent",
        urgency_score=10,
        is_read=False,
        is_archived=False,
        ai_summary="O worker RabbitMQ na Railway está sob pressão de memória devido a um backlog na fila de conciliação. Risco de OOM kill nos próximos 45 minutos se não houver escalonamento horizontal.",
        recommended_action="Reiniciar worker com flag de swap ou escalar para réplica 2X imediatamente via painel da Railway."
    ),
    EmailItem(
        id="em-002",
        sender_name="Beatriz Lima (Financeiro)",
        sender_email="beatriz.fin@eletelnext.com.br",
        subject="Revisão de Fechamento Mensal e Amortização de Cartões Itaú / Nubank",
        timestamp="Há 48 min",
        snippet="Gilmar, finalizamos a conciliação do dia 31 com truncamento de data. Precisamos aprovar o relatório de fluxo...",
        category="action_required",
        urgency_score=8,
        is_read=False,
        is_archived=False,
        ai_summary="Relatório de fechamento mensal pronto para homologação com as novas regras de parcelamento e truncamento dia 31.",
        recommended_action="Validar a planilha consolidada de amortização SAC e aprovar liberação para diretoria."
    ),
    EmailItem(
        id="em-003",
        sender_name="Cloudflare Security Telemetry",
        sender_email="no-reply@notify.cloudflare.com",
        subject="Edge WAF Alert: 14.2k requisições anômalas bloqueadas na rota /api/auth",
        timestamp="Há 2h",
        snippet="A regra de Rate Limiting da Borda Cloudflare mitigou com sucesso uma tentativa de credential stuffing...",
        category="briefing",
        urgency_score=5,
        is_read=True,
        is_archived=False,
        ai_summary="Mitigação automática de DDoS/Credential Stuffing pelo WAF da Cloudflare. Nenhuma requisição espúria atingiu o backend Java/Spring.",
        recommended_action="Nenhuma ação imediata necessária. O score de segurança da zona permanece em 99.9%."
    ),
    EmailItem(
        id="em-004",
        sender_name="Google Cloud Vertex AI",
        sender_email="billing-alerts@google.com",
        subject="Relatório Semanal de Quota Gemini 2.5 Flash / Samantha Bot",
        timestamp="Há 5h",
        snippet="Seu consumo de tokens no projeto 'elevel-finance-ai' está em 23% da cota mensal contratada...",
        category="briefing",
        urgency_score=3,
        is_read=True,
        is_archived=False,
        ai_summary="Consumo de IA dentro da margem de eficiência planejada. Custo projetado para o ciclo atual é de R$ 142,00.",
        recommended_action="Manter modelo atual Flash como orquestrador primário e Pro para raciocínio profundo."
    ),
    EmailItem(
        id="em-005",
        sender_name="GitHub Dependabot",
        sender_email="notifications@github.com",
        subject="[Security Update] 1 dependência atualizada no repositório financas-backend",
        timestamp="Ontem às 19:40",
        snippet="Bump spring-security-web from 6.3.1 to 6.3.4 in the spring group...",
        category="action_required",
        urgency_score=6,
        is_read=False,
        is_archived=False,
        ai_summary="Patch de segurança menor do Spring Security. Testes automatizados do CI já passaram 100%.",
        recommended_action="Fazer merge do Pull Request #482 e acionar pipeline do Railway."
    )
]

class EmailService:
    def __init__(self):
        self._emails: List[EmailItem] = [e.model_copy() for e in INITIAL_EMAILS]

    def get_emails(self, category: Optional[str] = None, unread_only: bool = False) -> List[EmailItem]:
        filtered = [e for e in self._emails if not e.is_archived]
        if category:
            filtered = [e for e in filtered if e.category == category]
        if unread_only:
            filtered = [e for e in filtered if not e.is_read]
        # Sort by urgency descending
        filtered.sort(key=lambda x: (x.urgency_score, not x.is_read), reverse=True)
        return filtered

    def get_email(self, email_id: str) -> Optional[EmailItem]:
        for e in self._emails:
            if e.id == email_id:
                return e
        return None

    def execute_action(self, email_id: str, action: str, custom_reply: Optional[str] = None) -> Optional[EmailItem]:
        email = self.get_email(email_id)
        if not email:
            return None

        if action == "mark_read":
            email.is_read = True
        elif action == "archive":
            email.is_archived = True
        elif action == "draft_reply":
            email.drafted_response = custom_reply or (
                f"Olá {email.sender_name.split()[0]},\n\n"
                f"Recebi a notificação sobre '{email.subject}'. "
                f"O cockpit Sagittarius AI já realizou o diagnóstico prévio e aprovei a recomendação técnica.\n\n"
                f"Procedam conforme o plano estabelecido.\n\nAtenciosamente,\nGilmar"
            )
        return email

email_service = EmailService()
