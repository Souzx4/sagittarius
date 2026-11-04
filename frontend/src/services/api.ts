import type {
  NoteSummary,
  NoteDetail,
  GraphResponse,
  EmailItem,
  CalendarEvent,
  OKRItem,
  SkillStatus,
  ChatMessage,
  ChatResponse,
  SystemStatus,
} from '../types';

const API_BASE = '/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    let errorMsg = `HTTP Error ${res.status}`;
    try {
      const err = await res.json();
      if (err.detail) errorMsg = err.detail;
    } catch (_) {}
    throw new Error(errorMsg);
  }

  return res.json();
}

export const api = {
  // Vault
  getNotes: (query?: string, cluster?: string): Promise<NoteSummary[]> => {
    const params = new URLSearchParams();
    if (query) params.append('query', query);
    if (cluster) params.append('cluster', cluster);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return fetchJson<NoteSummary[]>(`${API_BASE}/vault/notes${qs}`);
  },

  getNoteDetail: (identifier: string): Promise<NoteDetail> => {
    return fetchJson<NoteDetail>(`${API_BASE}/vault/note/${encodeURIComponent(identifier)}`);
  },

  getGraph: (): Promise<GraphResponse> => {
    return fetchJson<GraphResponse>(`${API_BASE}/vault/graph`);
  },

  rescanVault: (): Promise<{ message: string; total_notes: number }> => {
    return fetchJson<{ message: string; total_notes: number }>(`${API_BASE}/vault/rescan`, {
      method: 'POST',
    });
  },

  switchVault: (vaultPath: string): Promise<{ message: string; total_notes: number }> => {
    return fetchJson<{ message: string; total_notes: number }>(`${API_BASE}/vault/switch`, {
      method: 'POST',
      body: JSON.stringify({ vault_path: vaultPath }),
    });
  },

  createNote: (title: string, content: string, tags?: string[]): Promise<NoteDetail> => {
    return fetchJson<NoteDetail>(`${API_BASE}/vault/note`, {
      method: 'POST',
      body: JSON.stringify({ title, content, tags }),
    });
  },

  // Emails
  getEmails: (category?: string, unreadOnly?: boolean): Promise<EmailItem[]> => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (unreadOnly) params.append('unread_only', 'true');
    const qs = params.toString() ? `?${params.toString()}` : '';
    return fetchJson<EmailItem[]>(`${API_BASE}/emails${qs}`);
  },

  emailAction: (
    id: string,
    action: 'mark_read' | 'archive' | 'draft_reply' | 'star',
    customReply?: string
  ): Promise<EmailItem> => {
    return fetchJson<EmailItem>(`${API_BASE}/emails/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, custom_reply: customReply }),
    });
  },

  // Calendar
  getCalendarEvents: (): Promise<CalendarEvent[]> => {
    return fetchJson<CalendarEvent[]>(`${API_BASE}/calendar`);
  },

  addCalendarEvent: (event: {
    title: string;
    start_time: string;
    end_time: string;
    location?: string;
    category?: string;
  }): Promise<CalendarEvent> => {
    return fetchJson<CalendarEvent>(`${API_BASE}/calendar/add`, {
      method: 'POST',
      body: JSON.stringify(event),
    });
  },

  // OKRs
  getOKRs: (): Promise<OKRItem[]> => {
    return fetchJson<OKRItem[]>(`${API_BASE}/okrs`);
  },

  updateOKR: (krId: string, newValue: number): Promise<OKRItem> => {
    return fetchJson<OKRItem>(`${API_BASE}/okrs/update`, {
      method: 'POST',
      body: JSON.stringify({ kr_id: krId, new_value: newValue }),
    });
  },

  // AI & Skills
  getSkills: (): Promise<SkillStatus[]> => {
    return fetchJson<SkillStatus[]>(`${API_BASE}/ai/skills`);
  },

  chat: (
    message: string,
    history: ChatMessage[] = [],
    voiceEnabled: boolean = false,
    model?: string
  ): Promise<ChatResponse> => {
    return fetchJson<ChatResponse>(`${API_BASE}/ai/chat`, {
      method: 'POST',
      body: JSON.stringify({
        message,
        history,
        voice_enabled: voiceEnabled,
        model,
      }),
    });
  },

  tts: async (
    text: string,
    voice?: string,
    rate?: string,
    pitch?: string
  ): Promise<Blob> => {
    const res = await fetch(`${API_BASE}/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, voice, rate, pitch }),
    });

    if (!res.ok) {
      throw new Error(`TTS HTTP error: ${res.status}`);
    }

    return res.blob();
  },

  // Config & Status
  getStatus: (): Promise<SystemStatus> => {
    return fetchJson<SystemStatus>(`${API_BASE}/config`);
  },

  testGemini: (
    apiKey?: string,
    model?: string
  ): Promise<{
    success: boolean;
    message: string;
    model: string;
    latency_ms?: number;
  }> => {
    return fetchJson<{
      success: boolean;
      message: string;
      model: string;
      latency_ms?: number;
    }>(`${API_BASE}/config/test-gemini`, {
      method: 'POST',
      body: JSON.stringify({ api_key: apiKey, model }),
    });
  },

  updateConfig: (data: {
    gemini_api_key?: string;
    gemini_model?: string;
    tts_voice?: string;
    active_vault?: string;
    vault_paths?: string[];
  }): Promise<SystemStatus> => {
    return fetchJson<SystemStatus>(`${API_BASE}/config`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

