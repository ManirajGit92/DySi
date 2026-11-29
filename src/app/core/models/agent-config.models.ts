export type AiProviderId = 'azure-openai' | 'openai' | 'gemini' | 'anthropic';
export type ResponseMode = 'ai-only' | 'human-only' | 'ai-human';
export type ResponseStyle = 'friendly' | 'professional' | 'casual' | 'concise' | 'detailed';
export type AgentAvailabilityStatus = 'online' | 'offline' | 'away';

export interface KnowledgeDocument {
  id: string;
  name: string;
  size: string;
  url: string;
  uploadedAt: string;
}

export interface KnowledgeUrlSource {
  id: string;
  title: string;
  url: string;
}

export interface AgentQuickAction {
  id: string;
  label: string;
  icon: string;
  color: string;
  tooltip: string;
  prompt: string;
  enabled: boolean;
  order: number;
}

export interface AgentConfig {
  id?: string;
  identity: {
    name: string;
    greetingMessage: string;
    welcomeMessage: string;
    avatarUrl: string;
    description: string;
    enabled: boolean;
    offlineMessage: string;
  };
  ai: {
    provider: AiProviderId;
    model: string;
    knowledgeSources: {
      websiteContent: boolean;
      uploadedDocuments: boolean;
      faqs: boolean;
      customKnowledgeBase: boolean;
      externalUrls: boolean;
    };
    documents: KnowledgeDocument[];
    externalLinks: KnowledgeUrlSource[];
    customKnowledgeText: string;
  };
  behavior: {
    responseMode: ResponseMode;
    responseStyle: ResponseStyle;
    language: string;
    autoDetectLanguage: boolean;
    maxResponseLength: number;
    responseTimeout: number;
    typingIndicator: boolean;
    conversationMemory: boolean;
    suggestedQuestions: boolean;
    contextualResponses: boolean;
  };
  humanSupport: {
    enabled: boolean;
    escalationConditions: {
      userRequest: boolean;
      aiCannotAnswer: boolean;
      userDissatisfied: boolean;
      keywordDetected: boolean;
    };
    escalationKeywords: string;
    assignedTeam: string;
    assignedAgents: string;
    workingHours: string;
    notifications: {
      email: boolean;
      inApp: boolean;
      teams: boolean;
      slack: boolean;
    };
  };
  experience: {
    showTypingIndicator: boolean;
    conversationMemory: boolean;
    showSuggestedQuestions: boolean;
    messageTimestamps: boolean;
    readReceipts: boolean;
    soundNotifications: boolean;
    allowFileAttach: boolean;
    allowImageUpload: boolean;
    voiceInput: boolean;
    voiceResponses: boolean;
  };
  quickActions: AgentQuickAction[];
  appearance: {
    theme: 'light' | 'dark';
    primaryColor: string;
    secondaryColor: string;
    chatBgColor: string;
    textColor: string;
    buttonColor: string;
    windowWidth: number;
    windowHeight: number;
    borderRadius: number;
    position: 'bottom-right' | 'bottom-left';
    chatSize: 'small' | 'medium' | 'large';
    avatarSize: number;
    showOnlineIndicator: boolean;
    greetingBubbleEnabled: boolean;
    greetingBubbleText: string;
    greetingBubbleDelay: number;
    controls: {
      minimize: boolean;
      maximize: boolean;
      close: boolean;
      microphone: boolean;
      attachment: boolean;
      emoji: boolean;
      send: boolean;
    };
  };
  availability: {
    status: AgentAvailabilityStatus;
    alwaysAvailable: boolean;
    workingDays: string[];
    startTime: string;
    endTime: string;
    timezone: string;
    holidayMode: boolean;
    autoWorkingHours: boolean;
  };
  advanced: {
    conversationLogging: boolean;
    errorLogging: boolean;
    maskPii: boolean;
    responseTimeout: number;
    maxResponseLength: number;
    maxFileSizeMb: number;
    allowedFileTypes: string;
    enableFeedback: boolean;
    fallbackResponse: string;
    apiEndpoint: string;
    apiKeyHeader: string;
  };
  updatedAt?: unknown;
}

export const AI_PROVIDER_MODELS: Record<AiProviderId, Array<{ id: string; label: string }>> = {
  'azure-openai': [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini (Azure / Foundry)' },
    { id: 'gpt-4o', label: 'GPT-4o (Azure / Foundry)' },
    { id: 'gpt-4.1', label: 'GPT-4.1 (Foundry)' },
    { id: 'o3-mini', label: 'o3-mini (Reasoning)' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
  ],
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  ],
  anthropic: [
    { id: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet' },
    { id: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku' },
  ],
};

export const DEFAULT_AGENT_QUICK_ACTIONS: AgentQuickAction[] = [
  {
    id: 'help',
    label: 'Help',
    icon: 'fa-regular fa-comment-dots',
    color: '#7c3aed',
    tooltip: 'Get general guidance about this website',
    prompt: 'How can you help me on this website?',
    enabled: true,
    order: 1,
  },
  {
    id: 'explain',
    label: 'Explain',
    icon: 'fa-regular fa-lightbulb',
    color: '#eab308',
    tooltip: 'Explain the current page and features',
    prompt: 'Explain what I can do on this page.',
    enabled: true,
    order: 2,
  },
  {
    id: 'actions',
    label: 'Actions',
    icon: 'fa-solid fa-rocket',
    color: '#ef4444',
    tooltip: 'Show quick shortcuts and navigation actions',
    prompt: 'Show me the most useful quick actions.',
    enabled: true,
    order: 3,
  },
  {
    id: 'theme',
    label: 'Theme',
    icon: 'fa-solid fa-palette',
    color: '#ec4899',
    tooltip: 'Toggle Light / Dark theme',
    prompt: 'Switch website theme',
    enabled: true,
    order: 4,
  },
  {
    id: 'standup',
    label: 'Standup',
    icon: 'fa-regular fa-clipboard',
    color: '#3b82f6',
    tooltip: 'Get a quick website status summary',
    prompt: 'Give me a quick standup summary of this site.',
    enabled: true,
    order: 5,
  },
];

export const DEFAULT_AGENT_CONFIG: AgentConfig = {
  id: 'global',
  identity: {
    name: 'U2 Assistant',
    greetingMessage: 'Hi! Ask me anything about U2 Tools',
    welcomeMessage:
      "Hi! 👋 I'm your U2 Assistant.\nAsk me anything about this website or tell me what you want to do.",
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    description: 'How can I help you today?',
    enabled: true,
    offlineMessage:
      "I'm currently offline. Please leave your message, and our team will get back to you soon.",
  },
  ai: {
    provider: 'azure-openai',
    model: 'gpt-4o-mini',
    knowledgeSources: {
      websiteContent: true,
      uploadedDocuments: true,
      faqs: true,
      customKnowledgeBase: false,
      externalUrls: false,
    },
    documents: [],
    externalLinks: [],
    customKnowledgeText: '',
  },
  behavior: {
    responseMode: 'ai-human',
    responseStyle: 'friendly',
    language: 'Auto (Detect from user)',
    autoDetectLanguage: true,
    maxResponseLength: 300,
    responseTimeout: 30,
    typingIndicator: true,
    conversationMemory: true,
    suggestedQuestions: true,
    contextualResponses: true,
  },
  humanSupport: {
    enabled: true,
    escalationConditions: {
      userRequest: true,
      aiCannotAnswer: true,
      userDissatisfied: true,
      keywordDetected: false,
    },
    escalationKeywords: 'refund, urgent, manager, complaint',
    assignedTeam: 'Support Team',
    assignedAgents: 'Maniraj, Support Desk',
    workingHours: 'Mon–Fri, 9:00 AM – 6:00 PM IST',
    notifications: {
      email: true,
      inApp: true,
      teams: false,
      slack: false,
    },
  },
  experience: {
    showTypingIndicator: true,
    conversationMemory: true,
    showSuggestedQuestions: true,
    messageTimestamps: true,
    readReceipts: true,
    soundNotifications: false,
    allowFileAttach: false,
    allowImageUpload: false,
    voiceInput: true,
    voiceResponses: false,
  },
  quickActions: DEFAULT_AGENT_QUICK_ACTIONS,
  appearance: {
    theme: 'light',
    primaryColor: '#7c3aed',
    secondaryColor: '#9333ea',
    chatBgColor: '#faf9ff',
    textColor: '#1e1b4b',
    buttonColor: '#7c3aed',
    windowWidth: 390,
    windowHeight: 520,
    borderRadius: 22,
    position: 'bottom-right',
    chatSize: 'medium',
    avatarSize: 56,
    showOnlineIndicator: true,
    greetingBubbleEnabled: true,
    greetingBubbleText: 'Hi! Ask me anything about U2 Tools',
    greetingBubbleDelay: 1,
    controls: {
      minimize: true,
      maximize: true,
      close: true,
      microphone: true,
      attachment: false,
      emoji: false,
      send: true,
    },
  },
  availability: {
    status: 'online',
    alwaysAvailable: true,
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    startTime: '09:00',
    endTime: '18:00',
    timezone: 'Asia/Kolkata (IST)',
    holidayMode: false,
    autoWorkingHours: false,
  },
  advanced: {
    conversationLogging: true,
    errorLogging: true,
    maskPii: true,
    responseTimeout: 30,
    maxResponseLength: 300,
    maxFileSizeMb: 10,
    allowedFileTypes: 'pdf, doc, docx, png, jpg',
    enableFeedback: true,
    fallbackResponse:
      "I'm not sure about that yet. Would you like me to connect you with our human support team?",
    apiEndpoint: '',
    apiKeyHeader: 'api-key',
  },
};

export function mergeAgentConfig(partial?: Partial<AgentConfig> | null): AgentConfig {
  if (!partial) return structuredClone(DEFAULT_AGENT_CONFIG);
  return {
    ...DEFAULT_AGENT_CONFIG,
    ...partial,
    identity: { ...DEFAULT_AGENT_CONFIG.identity, ...(partial.identity || {}) },
    ai: {
      ...DEFAULT_AGENT_CONFIG.ai,
      ...(partial.ai || {}),
      knowledgeSources: {
        ...DEFAULT_AGENT_CONFIG.ai.knowledgeSources,
        ...(partial.ai?.knowledgeSources || {}),
      },
      documents: partial.ai?.documents ?? DEFAULT_AGENT_CONFIG.ai.documents,
      externalLinks: partial.ai?.externalLinks ?? DEFAULT_AGENT_CONFIG.ai.externalLinks,
    },
    behavior: { ...DEFAULT_AGENT_CONFIG.behavior, ...(partial.behavior || {}) },
    humanSupport: {
      ...DEFAULT_AGENT_CONFIG.humanSupport,
      ...(partial.humanSupport || {}),
      escalationConditions: {
        ...DEFAULT_AGENT_CONFIG.humanSupport.escalationConditions,
        ...(partial.humanSupport?.escalationConditions || {}),
      },
      notifications: {
        ...DEFAULT_AGENT_CONFIG.humanSupport.notifications,
        ...(partial.humanSupport?.notifications || {}),
      },
    },
    experience: { ...DEFAULT_AGENT_CONFIG.experience, ...(partial.experience || {}) },
    quickActions:
      Array.isArray(partial.quickActions) && partial.quickActions.length > 0
        ? partial.quickActions
        : structuredClone(DEFAULT_AGENT_QUICK_ACTIONS),
    appearance: {
      ...DEFAULT_AGENT_CONFIG.appearance,
      ...(partial.appearance || {}),
      controls: {
        ...DEFAULT_AGENT_CONFIG.appearance.controls,
        ...(partial.appearance?.controls || {}),
      },
    },
    availability: {
      ...DEFAULT_AGENT_CONFIG.availability,
      ...(partial.availability || {}),
      workingDays: partial.availability?.workingDays ?? DEFAULT_AGENT_CONFIG.availability.workingDays,
    },
    advanced: { ...DEFAULT_AGENT_CONFIG.advanced, ...(partial.advanced || {}) },
  };
}
