# 🌌 Sagittarius A* — Personal Agent Cockpit & 3D Second Brain Dashboard

Inspirado na visão futurista do cockpit de produtividade e segundo cérebro em 3D ([referência visual do reel Sagittarius](https://www.instagram.com/reel/DfGKCx4xX-_/)), o **Sagittarius A*** é um ecossistema completo para gestão executiva, inteligência artificial multimodal por voz e visualização tridimensional de notas do **Obsidian**.

---

## 🏛️ Arquitetura do Cockpit (Layout em 3 Colunas)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        🌌 SAGITTARIUS A* HUD TOP TELEMETRY                             │
├─────────────────────┬────────────────────────────────────┬─────────────────────────────┤
│ 1. PRODUCTIVITY DECK│ 2. SAGITTARIUS A* 3D ACCRETION DISK│ 3. GEMINI NEURAL COCKPIT    │
│                     │                                    │                             │
│ 📨 Triagem de       │  ⚫ Buraco Negro Supermassivo      │ ⚡ Trilho de Circuitos:     │
│    E-mails IA       │  🔥 Disco de Acréscimo Relativístico│    - Obsidian Neural Link   │
│    (Urgência 1-10)  │  🪐 Notas Obsidian em Órbita:      │    - Email Triage Core      │
│                     │     • Elevel Finance (Dourado)     │    - Calendar Dispatcher    │
│ 🗓️ Agenda Calendar  │     • Segurança & RLS (Esmeralda)  │    - Strategic OKR Radar    │
│    (Countdown T-xx) │     • IA & Samantha (Ciano)        │    - Deep Reasoning Core    │
│                     │     • Infraestrutura (Rosa)        │    - Vocal Circuit Synth    │
│ 🎯 OKRs & Metas     │                                    │                             │
│    (Barras de       │  🔍 Clique na partícula:           │ 🎙️ Assistente de Voz:       │
│     progresso anim) │     • Drawer Glassmorphism         │    - Web Speech / Mic       │
│                     │     • Markdown Viewer              │    - Waveform Visualizer    │
│                     │     • Grafo Neural de Backlinks    │    - Síntese de Voz (TTS)   │
└─────────────────────┴────────────────────────────────────┴─────────────────────────────┘
```

---

## 🚀 Principais Recursos Implementados

### 1. Coluna Central: Disco de Acréscimo 3D Sagittarius A* (Three.js / WebGL)
- **Simulação Astrofísica em Tempo Real:** Horizonte de eventos em preto absoluto, anel de fótons com lente gravitacional e mais de 1.800 partículas em turbilhão diferencial kepleriano ($v \propto 1/\sqrt{r}$).
- **Segundo Cérebro em Órbita:** Cada nota `.md` dos seus cofres Obsidian (`elevel-finance-segundo-cerebro` e `bombados-segundo-cerebro`) atua como um nó celeste iluminado, orbitando em anéis concêntricos definidos pelo cluster temático.
- **Raycasting e Interação Holográfica:** Passe o mouse para inspecionar backlinks e metadados; clique em qualquer partícula para abrir o **Drawer Glassmorphism**.
- **Grafo Neural e Leitor de Markdown:** Visualização completa do conteúdo formatado e mapa interativo de conexões bidirecionais (inbound e outbound wikilinks `[[Nota]]`).
- **Botão "Interrogar Gemini":** Envia a nota instantaneamente para análise profunda do assistente de IA.

### 2. Coluna Esquerda: Deck de Produtividade Executiva
- **Triagem Autônoma de E-mails com IA:** Priorização em 4 quadrantes (`Crítico`, `Urgente`, `Ação Requerida`, `Briefing`) com cálculo de score de urgência (1 a 10), diagnósticos rápidos e geração de **Rascunho Inteligente com 1 clique**.
- **Agenda Integrada com Contagem Regressiva:** Visualização dos próximos eventos com cálculo dinâmico de `T-hh:mm:ss` até a próxima reunião e link de acesso direto ao Google Meet.
- **Rastreador de Metas & OKRs Estratégicos:** Métricas com barras de progresso animadas e sliders interativos para ajuste dos Key Results (P99 de latência, RLS, quota de tokens).

### 3. Coluna Direita: Assistente Gemini & Trilho de Circuitos Reativo
- **Google GenAI SDK Primário:** Conexão nativa com os modelos de última geração (`gemini-2.5-flash`, `gemini-3.8-flash`, `gemini-2.5-pro`).
- **Trilho de Circuitos de Habilidades:** Barramento visual cyber que **acende e pulsa em neon ciano/roxo** quando o agente ativa ferramentas (`Obsidian Neural Link`, `Email Triage`, `Calendar Dispatcher`, etc.).
- **Interação Bidirecional por Voz:**
  - Microfone com Web Speech API em tempo real.
  - Visualizador de ondas sonoras reativo via HTML5 Canvas.
  - Síntese vocal (TTS) que lê as respostas do Gemini em Português Brasileiro.
  - Chips de ação rápida para comandos frequentes.

---

## 🛠️ Tecnologias Utilizadas

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Three.js, Lucide Icons, Canvas Web Audio.
- **Backend:** Python 3.13, FastAPI, `google-genai` (SDK oficial do Google), Pydantic v2, PyYAML, Uvicorn.
- **Testes:** Pytest (11 testes automatizados cobrindo rotas, indexação, backlinks e cálculo orbital).

---

## 💻 Como Rodar o Sistema

### Método 1: Orquestrador Único (Recomendado)
Na raiz de `sagittarius-cockpit`:

```bash
python start.py
```
Isso iniciará simultaneamente o backend FastAPI (`http://localhost:8000`) e o frontend Vite (`http://localhost:5173`).

### Método 2: Iniciar Manualmente em Terminais Separados

**Terminal 1 — Backend:**
```bash
cd backend
python run.py
```

**Terminal 2 — Frontend:**
```bash
cd frontend
pnpm dev
```

Abra seu navegador em: **`http://localhost:5173`**

---

## 🧪 Executando os Testes Automatizados

O backend conta com uma suíte rigorosa de testes unitários e de integração:

```bash
cd backend
python -m pytest tests/ -v
```

Resultado verificado:
```
tests/test_obsidian_service.py::test_vault_scan_and_backlinks PASSED
tests/test_obsidian_service.py::test_vault_graph_data PASSED
tests/test_obsidian_service.py::test_vault_search PASSED
tests/test_obsidian_service.py::test_create_note PASSED
tests/test_routes.py::test_root_and_health PASSED
tests/test_routes.py::test_vault_endpoints PASSED
tests/test_routes.py::test_emails_endpoints PASSED
tests/test_routes.py::test_calendar_endpoints PASSED
tests/test_routes.py::test_okrs_endpoints PASSED
tests/test_routes.py::test_ai_endpoints PASSED
tests/test_routes.py::test_config_endpoints PASSED

======================== 11 passed in 3.52s ========================
```

---

## 🔐 Configuração de Chave de API Gemini
O Sagittarius funciona out-of-the-box com o motor neural de fallback e integra perfeitamente com a API real do Gemini:
1. Abra o painel no navegador em `http://localhost:5173`.
2. Clique no ícone de **Configurações (Engrenagem)** no topo direito.
3. Cole sua chave `GEMINI_API_KEY` e selecione o modelo (`gemini-2.5-flash` ou `gemini-3.8-flash`).
4. Clique em **Salvar Alterações**. A inteligência do Google GenAI SDK assumirá o controle imediato.
