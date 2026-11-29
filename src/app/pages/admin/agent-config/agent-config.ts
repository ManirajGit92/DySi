import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

import {
  AI_PROVIDER_MODELS,
  AgentAvailabilityStatus,
  AgentConfig,
  AgentQuickAction,
  AiProviderId,
  DEFAULT_AGENT_CONFIG,
  KnowledgeDocument,
  KnowledgeUrlSource,
  ResponseMode,
  ResponseStyle,
  mergeAgentConfig,
} from '../../../core/models/agent-config.models';
import { AgentConfigService } from '../../../core/services/agent-config.service';

export type AgentConfigTab =
  | 'general'
  | 'ai'
  | 'behavior'
  | 'human'
  | 'experience'
  | 'quick-actions'
  | 'appearance'
  | 'availability'
  | 'advanced';

@Component({
  selector: 'app-agent-config',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './agent-config.html',
  styleUrls: ['./agent-config.scss'],
})
export class AgentConfigComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly agentConfigService = inject(AgentConfigService);

  readonly activeTab = signal<AgentConfigTab>('general');
  readonly isSaving = signal(false);
  readonly isUploading = signal(false);
  readonly toastMessage = signal('');
  readonly toastType = signal<'success' | 'error' | 'info'>('info');
  readonly hasUnsavedChanges = signal(false);

  // Live Preview Controls
  readonly previewState = signal<'expanded' | 'minimized'>('expanded');
  readonly previewDevice = signal<'desktop' | 'mobile'>('desktop');
  readonly previewSampleInput = signal('');

  // Dynamic sub-lists (kept reactive for instant preview + Firestore save)
  readonly documents = signal<KnowledgeDocument[]>([]);
  readonly externalLinks = signal<KnowledgeUrlSource[]>([]);
  readonly quickActions = signal<AgentQuickAction[]>([]);
  readonly workingDays = signal<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  // External URL form state
  readonly newUrlTitle = signal('');
  readonly newUrlValue = signal('');

  // Quick Action editor state
  readonly editingActionId = signal<string | null>(null);
  readonly actionDraftLabel = signal('');
  readonly actionDraftIcon = signal('fa-solid fa-sparkles');
  readonly actionDraftColor = signal('#7c3aed');
  readonly actionDraftTooltip = signal('');
  readonly actionDraftPrompt = signal('');
  readonly draggedActionId = signal<string | null>(null);

  readonly tabs: Array<{ id: AgentConfigTab; label: string; icon: string }> = [
    { id: 'general', label: 'General', icon: 'fa-solid fa-gear' },
    { id: 'ai', label: 'AI & Knowledge', icon: 'fa-solid fa-layer-group' },
    { id: 'behavior', label: 'Chat Behavior', icon: 'fa-regular fa-comment-dots' },
    { id: 'human', label: 'Human Support', icon: 'fa-solid fa-headset' },
    { id: 'experience', label: 'Chat Experience', icon: 'fa-solid fa-bolt' },
    { id: 'quick-actions', label: 'Quick Actions', icon: 'fa-solid fa-wand-magic-sparkles' },
    { id: 'appearance', label: 'Appearance', icon: 'fa-solid fa-palette' },
    { id: 'availability', label: 'Availability', icon: 'fa-regular fa-calendar-check' },
    { id: 'advanced', label: 'Advanced', icon: 'fa-solid fa-sliders' },
  ];

  readonly allWeekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  readonly providerOptions: Array<{ id: AiProviderId; label: string }> = [
    { id: 'azure-openai', label: 'Azure OpenAI / Microsoft Foundry' },
    { id: 'openai', label: 'OpenAI' },
    { id: 'gemini', label: 'Google Gemini' },
    { id: 'anthropic', label: 'Anthropic Claude' },
  ];

  readonly iconChoices = [
    { value: 'fa-regular fa-comment-dots', label: 'Chat / Help' },
    { value: 'fa-regular fa-lightbulb', label: 'Lightbulb / Explain' },
    { value: 'fa-solid fa-rocket', label: 'Rocket / Actions' },
    { value: 'fa-solid fa-palette', label: 'Palette / Theme' },
    { value: 'fa-regular fa-clipboard', label: 'Clipboard / Standup' },
    { value: 'fa-solid fa-bus', label: 'Bus / Booking' },
    { value: 'fa-solid fa-bag-shopping', label: 'Shop / Orders' },
    { value: 'fa-solid fa-headset', label: 'Support / Call' },
    { value: 'fa-solid fa-circle-question', label: 'FAQ / Info' },
  ];

  readonly languages = [
    'Auto (Detect from user)',
    'English',
    'Tamil',
    'Hindi',
    'Spanish',
    'French',
    'German',
    'Arabic',
  ];

  readonly timezones = [
    'Asia/Kolkata (IST)',
    'UTC',
    'America/New_York (EST)',
    'America/Los_Angeles (PST)',
    'Europe/London (GMT)',
    'Asia/Singapore (SGT)',
    'Asia/Dubai (GST)',
  ];

  private lastSavedConfig: AgentConfig = mergeAgentConfig(DEFAULT_AGENT_CONFIG);
  private readonly subscriptions = new Subscription();

  readonly form = this.fb.nonNullable.group({
    // Identity
    name: [DEFAULT_AGENT_CONFIG.identity.name, [Validators.required, Validators.maxLength(60)]],
    greetingMessage: [DEFAULT_AGENT_CONFIG.identity.greetingMessage, [Validators.required, Validators.maxLength(200)]],
    welcomeMessage: [DEFAULT_AGENT_CONFIG.identity.welcomeMessage, [Validators.required, Validators.maxLength(500)]],
    avatarUrl: [DEFAULT_AGENT_CONFIG.identity.avatarUrl],
    description: [DEFAULT_AGENT_CONFIG.identity.description, Validators.maxLength(160)],
    enabled: [DEFAULT_AGENT_CONFIG.identity.enabled],
    offlineMessage: [DEFAULT_AGENT_CONFIG.identity.offlineMessage, Validators.maxLength(300)],

    // AI & Knowledge
    provider: [DEFAULT_AGENT_CONFIG.ai.provider as AiProviderId],
    model: [DEFAULT_AGENT_CONFIG.ai.model, Validators.required],
    ksWebsiteContent: [DEFAULT_AGENT_CONFIG.ai.knowledgeSources.websiteContent],
    ksUploadedDocuments: [DEFAULT_AGENT_CONFIG.ai.knowledgeSources.uploadedDocuments],
    ksFaqs: [DEFAULT_AGENT_CONFIG.ai.knowledgeSources.faqs],
    ksCustomKb: [DEFAULT_AGENT_CONFIG.ai.knowledgeSources.customKnowledgeBase],
    ksExternalUrls: [DEFAULT_AGENT_CONFIG.ai.knowledgeSources.externalUrls],
    customKnowledgeText: [DEFAULT_AGENT_CONFIG.ai.customKnowledgeText],

    // Behavior
    responseMode: [DEFAULT_AGENT_CONFIG.behavior.responseMode as ResponseMode],
    responseStyle: [DEFAULT_AGENT_CONFIG.behavior.responseStyle as ResponseStyle],
    language: [DEFAULT_AGENT_CONFIG.behavior.language],
    autoDetectLanguage: [DEFAULT_AGENT_CONFIG.behavior.autoDetectLanguage],
    maxResponseLength: [DEFAULT_AGENT_CONFIG.behavior.maxResponseLength],
    responseTimeout: [DEFAULT_AGENT_CONFIG.behavior.responseTimeout],
    behaviorTypingIndicator: [DEFAULT_AGENT_CONFIG.behavior.typingIndicator],
    behaviorMemory: [DEFAULT_AGENT_CONFIG.behavior.conversationMemory],
    behaviorSuggestedQuestions: [DEFAULT_AGENT_CONFIG.behavior.suggestedQuestions],
    contextualResponses: [DEFAULT_AGENT_CONFIG.behavior.contextualResponses],

    // Human Support
    humanEnabled: [DEFAULT_AGENT_CONFIG.humanSupport.enabled],
    escUserRequest: [DEFAULT_AGENT_CONFIG.humanSupport.escalationConditions.userRequest],
    escAiCannotAnswer: [DEFAULT_AGENT_CONFIG.humanSupport.escalationConditions.aiCannotAnswer],
    escUserDissatisfied: [DEFAULT_AGENT_CONFIG.humanSupport.escalationConditions.userDissatisfied],
    escKeywordDetected: [DEFAULT_AGENT_CONFIG.humanSupport.escalationConditions.keywordDetected],
    escalationKeywords: [DEFAULT_AGENT_CONFIG.humanSupport.escalationKeywords],
    assignedTeam: [DEFAULT_AGENT_CONFIG.humanSupport.assignedTeam],
    assignedAgents: [DEFAULT_AGENT_CONFIG.humanSupport.assignedAgents],
    humanWorkingHours: [DEFAULT_AGENT_CONFIG.humanSupport.workingHours],
    notifyEmail: [DEFAULT_AGENT_CONFIG.humanSupport.notifications.email],
    notifyInApp: [DEFAULT_AGENT_CONFIG.humanSupport.notifications.inApp],
    notifyTeams: [DEFAULT_AGENT_CONFIG.humanSupport.notifications.teams],
    notifySlack: [DEFAULT_AGENT_CONFIG.humanSupport.notifications.slack],

    // Chat Experience
    showTypingIndicator: [DEFAULT_AGENT_CONFIG.experience.showTypingIndicator],
    conversationMemory: [DEFAULT_AGENT_CONFIG.experience.conversationMemory],
    showSuggestedQuestions: [DEFAULT_AGENT_CONFIG.experience.showSuggestedQuestions],
    messageTimestamps: [DEFAULT_AGENT_CONFIG.experience.messageTimestamps],
    readReceipts: [DEFAULT_AGENT_CONFIG.experience.readReceipts],
    soundNotifications: [DEFAULT_AGENT_CONFIG.experience.soundNotifications],
    allowFileAttach: [DEFAULT_AGENT_CONFIG.experience.allowFileAttach],
    allowImageUpload: [DEFAULT_AGENT_CONFIG.experience.allowImageUpload],
    voiceInput: [DEFAULT_AGENT_CONFIG.experience.voiceInput],
    voiceResponses: [DEFAULT_AGENT_CONFIG.experience.voiceResponses],

    // Appearance
    theme: [DEFAULT_AGENT_CONFIG.appearance.theme as 'light' | 'dark'],
    primaryColor: [DEFAULT_AGENT_CONFIG.appearance.primaryColor],
    secondaryColor: [DEFAULT_AGENT_CONFIG.appearance.secondaryColor],
    chatBgColor: [DEFAULT_AGENT_CONFIG.appearance.chatBgColor],
    textColor: [DEFAULT_AGENT_CONFIG.appearance.textColor],
    buttonColor: [DEFAULT_AGENT_CONFIG.appearance.buttonColor],
    windowWidth: [DEFAULT_AGENT_CONFIG.appearance.windowWidth],
    windowHeight: [DEFAULT_AGENT_CONFIG.appearance.windowHeight],
    borderRadius: [DEFAULT_AGENT_CONFIG.appearance.borderRadius],
    position: [DEFAULT_AGENT_CONFIG.appearance.position as 'bottom-right' | 'bottom-left'],
    chatSize: [DEFAULT_AGENT_CONFIG.appearance.chatSize as 'small' | 'medium' | 'large'],
    avatarSize: [DEFAULT_AGENT_CONFIG.appearance.avatarSize],
    showOnlineIndicator: [DEFAULT_AGENT_CONFIG.appearance.showOnlineIndicator],
    greetingBubbleEnabled: [DEFAULT_AGENT_CONFIG.appearance.greetingBubbleEnabled],
    greetingBubbleText: [DEFAULT_AGENT_CONFIG.appearance.greetingBubbleText],
    greetingBubbleDelay: [DEFAULT_AGENT_CONFIG.appearance.greetingBubbleDelay],
    ctrlMinimize: [DEFAULT_AGENT_CONFIG.appearance.controls.minimize],
    ctrlMaximize: [DEFAULT_AGENT_CONFIG.appearance.controls.maximize],
    ctrlClose: [DEFAULT_AGENT_CONFIG.appearance.controls.close],
    ctrlMicrophone: [DEFAULT_AGENT_CONFIG.appearance.controls.microphone],
    ctrlAttachment: [DEFAULT_AGENT_CONFIG.appearance.controls.attachment],
    ctrlEmoji: [DEFAULT_AGENT_CONFIG.appearance.controls.emoji],
    ctrlSend: [DEFAULT_AGENT_CONFIG.appearance.controls.send],

    // Availability
    availabilityStatus: [DEFAULT_AGENT_CONFIG.availability.status as AgentAvailabilityStatus],
    alwaysAvailable: [DEFAULT_AGENT_CONFIG.availability.alwaysAvailable],
    startTime: [DEFAULT_AGENT_CONFIG.availability.startTime],
    endTime: [DEFAULT_AGENT_CONFIG.availability.endTime],
    timezone: [DEFAULT_AGENT_CONFIG.availability.timezone],
    holidayMode: [DEFAULT_AGENT_CONFIG.availability.holidayMode],
    autoWorkingHours: [DEFAULT_AGENT_CONFIG.availability.autoWorkingHours],

    // Advanced
    conversationLogging: [DEFAULT_AGENT_CONFIG.advanced.conversationLogging],
    errorLogging: [DEFAULT_AGENT_CONFIG.advanced.errorLogging],
    maskPii: [DEFAULT_AGENT_CONFIG.advanced.maskPii],
    maxFileSizeMb: [DEFAULT_AGENT_CONFIG.advanced.maxFileSizeMb],
    allowedFileTypes: [DEFAULT_AGENT_CONFIG.advanced.allowedFileTypes],
    enableFeedback: [DEFAULT_AGENT_CONFIG.advanced.enableFeedback],
    fallbackResponse: [DEFAULT_AGENT_CONFIG.advanced.fallbackResponse],
    apiEndpoint: [DEFAULT_AGENT_CONFIG.advanced.apiEndpoint],
    apiKeyHeader: [DEFAULT_AGENT_CONFIG.advanced.apiKeyHeader],
  });

  // Live reactive signal snapshot for instant Live Preview updates
  readonly liveConfig = signal<AgentConfig>(mergeAgentConfig(DEFAULT_AGENT_CONFIG));

  readonly availableModels = computed(() => {
    const provider = this.liveConfig().ai.provider;
    return AI_PROVIDER_MODELS[provider] || AI_PROVIDER_MODELS['azure-openai'];
  });

  readonly enabledQuickActions = computed(() =>
    [...this.quickActions()]
      .filter((a) => a.enabled)
      .sort((a, b) => a.order - b.order),
  );

  ngOnInit(): void {
    this.subscriptions.add(
      this.agentConfigService.agentConfig$.subscribe((cfg) => {
        if (!this.hasUnsavedChanges()) {
          this.lastSavedConfig = structuredClone(cfg);
          this.applyConfigToForm(cfg, false);
        }
      }),
    );

    this.subscriptions.add(
      this.form.valueChanges.subscribe(() => {
        this.hasUnsavedChanges.set(true);
        this.syncLivePreview();
      }),
    );

    // Sync model when provider changes
    this.subscriptions.add(
      this.form.controls.provider.valueChanges.subscribe((provider) => {
        const models = AI_PROVIDER_MODELS[provider] || [];
        if (models.length && !models.some((m) => m.id === this.form.controls.model.value)) {
          this.form.controls.model.setValue(models[0].id);
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private applyConfigToForm(cfg: AgentConfig, markDirty: boolean): void {
    this.documents.set(structuredClone(cfg.ai.documents || []));
    this.externalLinks.set(structuredClone(cfg.ai.externalLinks || []));
    this.quickActions.set(structuredClone(cfg.quickActions || []));
    this.workingDays.set([...(cfg.availability.workingDays || [])]);

    this.form.patchValue(
      {
        name: cfg.identity.name,
        greetingMessage: cfg.identity.greetingMessage,
        welcomeMessage: cfg.identity.welcomeMessage,
        avatarUrl: cfg.identity.avatarUrl,
        description: cfg.identity.description,
        enabled: cfg.identity.enabled,
        offlineMessage: cfg.identity.offlineMessage,

        provider: cfg.ai.provider,
        model: cfg.ai.model,
        ksWebsiteContent: cfg.ai.knowledgeSources.websiteContent,
        ksUploadedDocuments: cfg.ai.knowledgeSources.uploadedDocuments,
        ksFaqs: cfg.ai.knowledgeSources.faqs,
        ksCustomKb: cfg.ai.knowledgeSources.customKnowledgeBase,
        ksExternalUrls: cfg.ai.knowledgeSources.externalUrls,
        customKnowledgeText: cfg.ai.customKnowledgeText,

        responseMode: cfg.behavior.responseMode,
        responseStyle: cfg.behavior.responseStyle,
        language: cfg.behavior.language,
        autoDetectLanguage: cfg.behavior.autoDetectLanguage,
        maxResponseLength: cfg.behavior.maxResponseLength,
        responseTimeout: cfg.behavior.responseTimeout,
        behaviorTypingIndicator: cfg.behavior.typingIndicator,
        behaviorMemory: cfg.behavior.conversationMemory,
        behaviorSuggestedQuestions: cfg.behavior.suggestedQuestions,
        contextualResponses: cfg.behavior.contextualResponses,

        humanEnabled: cfg.humanSupport.enabled,
        escUserRequest: cfg.humanSupport.escalationConditions.userRequest,
        escAiCannotAnswer: cfg.humanSupport.escalationConditions.aiCannotAnswer,
        escUserDissatisfied: cfg.humanSupport.escalationConditions.userDissatisfied,
        escKeywordDetected: cfg.humanSupport.escalationConditions.keywordDetected,
        escalationKeywords: cfg.humanSupport.escalationKeywords,
        assignedTeam: cfg.humanSupport.assignedTeam,
        assignedAgents: cfg.humanSupport.assignedAgents,
        humanWorkingHours: cfg.humanSupport.workingHours,
        notifyEmail: cfg.humanSupport.notifications.email,
        notifyInApp: cfg.humanSupport.notifications.inApp,
        notifyTeams: cfg.humanSupport.notifications.teams,
        notifySlack: cfg.humanSupport.notifications.slack,

        showTypingIndicator: cfg.experience.showTypingIndicator,
        conversationMemory: cfg.experience.conversationMemory,
        showSuggestedQuestions: cfg.experience.showSuggestedQuestions,
        messageTimestamps: cfg.experience.messageTimestamps,
        readReceipts: cfg.experience.readReceipts,
        soundNotifications: cfg.experience.soundNotifications,
        allowFileAttach: cfg.experience.allowFileAttach,
        allowImageUpload: cfg.experience.allowImageUpload,
        voiceInput: cfg.experience.voiceInput,
        voiceResponses: cfg.experience.voiceResponses,

        theme: cfg.appearance.theme,
        primaryColor: cfg.appearance.primaryColor,
        secondaryColor: cfg.appearance.secondaryColor,
        chatBgColor: cfg.appearance.chatBgColor,
        textColor: cfg.appearance.textColor,
        buttonColor: cfg.appearance.buttonColor,
        windowWidth: cfg.appearance.windowWidth,
        windowHeight: cfg.appearance.windowHeight,
        borderRadius: cfg.appearance.borderRadius,
        position: cfg.appearance.position,
        chatSize: cfg.appearance.chatSize,
        avatarSize: cfg.appearance.avatarSize,
        showOnlineIndicator: cfg.appearance.showOnlineIndicator,
        greetingBubbleEnabled: cfg.appearance.greetingBubbleEnabled,
        greetingBubbleText: cfg.appearance.greetingBubbleText,
        greetingBubbleDelay: cfg.appearance.greetingBubbleDelay,
        ctrlMinimize: cfg.appearance.controls.minimize,
        ctrlMaximize: cfg.appearance.controls.maximize,
        ctrlClose: cfg.appearance.controls.close,
        ctrlMicrophone: cfg.appearance.controls.microphone,
        ctrlAttachment: cfg.appearance.controls.attachment,
        ctrlEmoji: cfg.appearance.controls.emoji,
        ctrlSend: cfg.appearance.controls.send,

        availabilityStatus: cfg.availability.status,
        alwaysAvailable: cfg.availability.alwaysAvailable,
        startTime: cfg.availability.startTime,
        endTime: cfg.availability.endTime,
        timezone: cfg.availability.timezone,
        holidayMode: cfg.availability.holidayMode,
        autoWorkingHours: cfg.availability.autoWorkingHours,

        conversationLogging: cfg.advanced.conversationLogging,
        errorLogging: cfg.advanced.errorLogging,
        maskPii: cfg.advanced.maskPii,
        maxFileSizeMb: cfg.advanced.maxFileSizeMb,
        allowedFileTypes: cfg.advanced.allowedFileTypes,
        enableFeedback: cfg.advanced.enableFeedback,
        fallbackResponse: cfg.advanced.fallbackResponse,
        apiEndpoint: cfg.advanced.apiEndpoint,
        apiKeyHeader: cfg.advanced.apiKeyHeader,
      },
      { emitEvent: false },
    );

    this.hasUnsavedChanges.set(markDirty);
    this.syncLivePreview();
  }

  private buildConfigFromForm(): AgentConfig {
    const v = this.form.getRawValue();
    return {
      id: 'global',
      identity: {
        name: v.name,
        greetingMessage: v.greetingMessage,
        welcomeMessage: v.welcomeMessage,
        avatarUrl: v.avatarUrl,
        description: v.description,
        enabled: v.enabled,
        offlineMessage: v.offlineMessage,
      },
      ai: {
        provider: v.provider,
        model: v.model,
        knowledgeSources: {
          websiteContent: v.ksWebsiteContent,
          uploadedDocuments: v.ksUploadedDocuments,
          faqs: v.ksFaqs,
          customKnowledgeBase: v.ksCustomKb,
          externalUrls: v.ksExternalUrls,
        },
        documents: this.documents(),
        externalLinks: this.externalLinks(),
        customKnowledgeText: v.customKnowledgeText,
      },
      behavior: {
        responseMode: v.responseMode,
        responseStyle: v.responseStyle,
        language: v.language,
        autoDetectLanguage: v.autoDetectLanguage,
        maxResponseLength: Number(v.maxResponseLength) || 300,
        responseTimeout: Number(v.responseTimeout) || 30,
        typingIndicator: v.behaviorTypingIndicator,
        conversationMemory: v.behaviorMemory,
        suggestedQuestions: v.behaviorSuggestedQuestions,
        contextualResponses: v.contextualResponses,
      },
      humanSupport: {
        enabled: v.humanEnabled,
        escalationConditions: {
          userRequest: v.escUserRequest,
          aiCannotAnswer: v.escAiCannotAnswer,
          userDissatisfied: v.escUserDissatisfied,
          keywordDetected: v.escKeywordDetected,
        },
        escalationKeywords: v.escalationKeywords,
        assignedTeam: v.assignedTeam,
        assignedAgents: v.assignedAgents,
        workingHours: v.humanWorkingHours,
        notifications: {
          email: v.notifyEmail,
          inApp: v.notifyInApp,
          teams: v.notifyTeams,
          slack: v.notifySlack,
        },
      },
      experience: {
        showTypingIndicator: v.showTypingIndicator,
        conversationMemory: v.conversationMemory,
        showSuggestedQuestions: v.showSuggestedQuestions,
        messageTimestamps: v.messageTimestamps,
        readReceipts: v.readReceipts,
        soundNotifications: v.soundNotifications,
        allowFileAttach: v.allowFileAttach,
        allowImageUpload: v.allowImageUpload,
        voiceInput: v.voiceInput,
        voiceResponses: v.voiceResponses,
      },
      quickActions: this.quickActions(),
      appearance: {
        theme: v.theme,
        primaryColor: v.primaryColor,
        secondaryColor: v.secondaryColor,
        chatBgColor: v.chatBgColor,
        textColor: v.textColor,
        buttonColor: v.buttonColor,
        windowWidth: Number(v.windowWidth) || 390,
        windowHeight: Number(v.windowHeight) || 520,
        borderRadius: Number(v.borderRadius) || 22,
        position: v.position,
        chatSize: v.chatSize,
        avatarSize: Number(v.avatarSize) || 56,
        showOnlineIndicator: v.showOnlineIndicator,
        greetingBubbleEnabled: v.greetingBubbleEnabled,
        greetingBubbleText: v.greetingBubbleText,
        greetingBubbleDelay: Number(v.greetingBubbleDelay) || 1,
        controls: {
          minimize: v.ctrlMinimize,
          maximize: v.ctrlMaximize,
          close: v.ctrlClose,
          microphone: v.ctrlMicrophone,
          attachment: v.ctrlAttachment,
          emoji: v.ctrlEmoji,
          send: v.ctrlSend,
        },
      },
      availability: {
        status: v.availabilityStatus,
        alwaysAvailable: v.alwaysAvailable,
        workingDays: this.workingDays(),
        startTime: v.startTime,
        endTime: v.endTime,
        timezone: v.timezone,
        holidayMode: v.holidayMode,
        autoWorkingHours: v.autoWorkingHours,
      },
      advanced: {
        conversationLogging: v.conversationLogging,
        errorLogging: v.errorLogging,
        maskPii: v.maskPii,
        responseTimeout: Number(v.responseTimeout) || 30,
        maxResponseLength: Number(v.maxResponseLength) || 300,
        maxFileSizeMb: Number(v.maxFileSizeMb) || 10,
        allowedFileTypes: v.allowedFileTypes,
        enableFeedback: v.enableFeedback,
        fallbackResponse: v.fallbackResponse,
        apiEndpoint: v.apiEndpoint,
        apiKeyHeader: v.apiKeyHeader,
      },
    };
  }

  private syncLivePreview(): void {
    this.liveConfig.set(this.buildConfigFromForm());
  }

  // ---- AVATAR UPLOAD ----
  async uploadAvatar(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.isUploading.set(true);
    try {
      const url = await this.agentConfigService.uploadFile(file);
      this.form.controls.avatarUrl.setValue(url);
      this.showToast('Assistant avatar uploaded.', 'success');
    } catch (err) {
      console.error(err);
      this.showToast('Avatar upload failed. Check Firebase Storage rules.', 'error');
    } finally {
      this.isUploading.set(false);
      input.value = '';
    }
  }

  removeAvatar(): void {
    this.form.controls.avatarUrl.setValue('');
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  // ---- KNOWLEDGE SOURCES ----
  async uploadKnowledgeDoc(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.isUploading.set(true);
    try {
      const url = await this.agentConfigService.uploadFile(file);
      const docItem: KnowledgeDocument = {
        id: `doc_${Date.now().toString(36)}`,
        name: file.name,
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        url,
        uploadedAt: new Date().toLocaleDateString(),
      };
      this.documents.update((list) => [...list, docItem]);
      this.hasUnsavedChanges.set(true);
      this.syncLivePreview();
      this.showToast(`Uploaded "${file.name}".`, 'success');
    } catch (err) {
      console.error(err);
      this.showToast('Document upload failed.', 'error');
    } finally {
      this.isUploading.set(false);
      input.value = '';
    }
  }

  removeKnowledgeDoc(id: string): void {
    this.documents.update((list) => list.filter((d) => d.id !== id));
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  addExternalUrl(): void {
    const url = this.newUrlValue().trim();
    if (!url) return;
    const title = this.newUrlTitle().trim() || url;
    this.externalLinks.update((list) => [
      ...list,
      { id: `url_${Date.now().toString(36)}`, title, url },
    ]);
    this.newUrlTitle.set('');
    this.newUrlValue.set('');
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  removeExternalUrl(id: string): void {
    this.externalLinks.update((list) => list.filter((u) => u.id !== id));
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  // ---- WORKING DAYS ----
  toggleWorkingDay(day: string): void {
    this.workingDays.update((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  // ---- QUICK ACTIONS CRUD + DRAG & DROP ----
  toggleQuickAction(actionId: string): void {
    this.quickActions.update((list) =>
      list.map((a) => (a.id === actionId ? { ...a, enabled: !a.enabled } : a)),
    );
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  startEditQuickAction(action: AgentQuickAction): void {
    this.editingActionId.set(action.id);
    this.actionDraftLabel.set(action.label);
    this.actionDraftIcon.set(action.icon);
    this.actionDraftColor.set(action.color);
    this.actionDraftTooltip.set(action.tooltip);
    this.actionDraftPrompt.set(action.prompt);
  }

  saveQuickAction(): void {
    const label = this.actionDraftLabel().trim();
    if (!label) return;
    const editId = this.editingActionId();

    if (editId) {
      this.quickActions.update((list) =>
        list.map((a) =>
          a.id === editId
            ? {
                ...a,
                label,
                icon: this.actionDraftIcon(),
                color: this.actionDraftColor(),
                tooltip: this.actionDraftTooltip().trim(),
                prompt: this.actionDraftPrompt().trim() || label,
              }
            : a,
        ),
      );
    } else {
      const nextOrder = this.quickActions().length + 1;
      this.quickActions.update((list) => [
        ...list,
        {
          id: `qa_${Date.now().toString(36)}`,
          label,
          icon: this.actionDraftIcon(),
          color: this.actionDraftColor(),
          tooltip: this.actionDraftTooltip().trim(),
          prompt: this.actionDraftPrompt().trim() || label,
          enabled: true,
          order: nextOrder,
        },
      ]);
    }

    this.resetQuickActionDraft();
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  deleteQuickAction(id: string): void {
    this.quickActions.update((list) =>
      list.filter((a) => a.id !== id).map((a, idx) => ({ ...a, order: idx + 1 })),
    );
    if (this.editingActionId() === id) {
      this.resetQuickActionDraft();
    }
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  resetQuickActionDraft(): void {
    this.editingActionId.set(null);
    this.actionDraftLabel.set('');
    this.actionDraftIcon.set('fa-regular fa-comment-dots');
    this.actionDraftColor.set('#7c3aed');
    this.actionDraftTooltip.set('');
    this.actionDraftPrompt.set('');
  }

  onActionDragStart(id: string): void {
    this.draggedActionId.set(id);
  }

  onActionDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onActionDrop(event: DragEvent, targetId: string): void {
    event.preventDefault();
    const draggedId = this.draggedActionId();
    this.draggedActionId.set(null);
    if (!draggedId || draggedId === targetId) return;

    const list = [...this.quickActions()];
    const fromIdx = list.findIndex((a) => a.id === draggedId);
    const toIdx = list.findIndex((a) => a.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    this.quickActions.set(list.map((a, idx) => ({ ...a, order: idx + 1 })));
    this.hasUnsavedChanges.set(true);
    this.syncLivePreview();
  }

  // ---- PREVIEW CONTROLS ----
  resetPreviewView(): void {
    this.previewState.set('expanded');
    this.previewDevice.set('desktop');
    this.previewSampleInput.set('');
  }

  // ---- SAVE / CANCEL / RESET ----
  async saveChanges(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.showToast('Please fill in required fields (Agent Name, Greeting, Welcome Message).', 'error');
      this.activeTab.set('general');
      return;
    }

    this.isSaving.set(true);
    try {
      const payload = this.buildConfigFromForm();
      await this.agentConfigService.saveAgentConfig(payload);
      this.lastSavedConfig = structuredClone(payload);
      this.hasUnsavedChanges.set(false);
      this.showToast('Agent configuration saved and applied to live U2 Assistant!', 'success');
    } catch (err) {
      console.error('Failed to save agent configuration:', err);
      this.showToast('Failed to save configuration. Check Firestore rules.', 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  cancelChanges(): void {
    this.applyConfigToForm(this.lastSavedConfig, false);
    this.showToast('Reverted unsaved changes to last saved configuration.', 'info');
  }

  resetToDefault(): void {
    const confirmed = window.confirm(
      'Reset all Agent Configuration fields to default values? Click "Save Changes" afterward to persist.',
    );
    if (!confirmed) {
      this.applyConfigToForm(this.lastSavedConfig, false);
      return;
    }
    this.applyConfigToForm(mergeAgentConfig(DEFAULT_AGENT_CONFIG), true);
    this.showToast('Defaults restored locally. Click Save Changes to apply.', 'info');
  }

  private showToast(msg: string, type: 'success' | 'error' | 'info'): void {
    this.toastMessage.set(msg);
    this.toastType.set(type);
  }
}
