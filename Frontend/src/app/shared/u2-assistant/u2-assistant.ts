import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  AgentConfig,
  AgentQuickAction,
  DEFAULT_AGENT_CONFIG,
  mergeAgentConfig,
} from '../../core/models/agent-config.models';
import { AgentConfigService } from '../../core/services/agent-config.service';
import { ThemeService } from '../../core/services/theme.service';

export interface AssistantMessage {
  id: string;
  sender: 'assistant' | 'user' | 'human';
  text: string;
  time: string;
  actionRoute?: string;
  actionLabel?: string;
}

@Component({
  selector: 'app-u2-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './u2-assistant.html',
  styleUrls: ['./u2-assistant.scss'],
})
export class U2AssistantComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  private readonly agentConfigService = inject(AgentConfigService);

  @ViewChild('messagesEnd') private messagesEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('launcherEl') private launcherEl?: ElementRef<HTMLDivElement>;
  @ViewChild('panelEl') private panelEl?: ElementRef<HTMLElement>;

  readonly config = signal<AgentConfig>(mergeAgentConfig(DEFAULT_AGENT_CONFIG));
  readonly isOpen = signal(false);
  readonly isMaximized = signal(false);
  readonly isMuted = signal(true);
  readonly isListening = signal(false);
  readonly isEscalated = signal(false);
  readonly inputText = signal('');
  readonly avatarFailed = signal(false);

  // Dragging & free positioning state
  readonly launcherPos = signal<{ x: number; y: number } | null>(null);
  readonly panelPos = signal<{ x: number; y: number } | null>(null);
  readonly isDraggingLauncher = signal(false);
  readonly isDraggingPanel = signal(false);

  readonly isLauncherOnLeftHalf = computed(() => {
    const pos = this.launcherPos();
    if (!pos) {
      return this.config().appearance.position === 'bottom-left';
    }
    return pos.x < window.innerWidth / 2;
  });

  readonly messages = signal<AssistantMessage[]>([]);

  readonly enabledQuickActions = computed(() =>
    [...(this.config().quickActions || [])]
      .filter((a) => a.enabled)
      .sort((a, b) => a.order - b.order),
  );

  private recognition: any = null;
  private readonly subscriptions = new Subscription();

  private activeDrag: {
    target: 'launcher' | 'panel';
    pointerId: number;
    startPointerX: number;
    startPointerY: number;
    startLeft: number;
    startTop: number;
    width: number;
    height: number;
    hasMoved: boolean;
  } | null = null;
  private suppressLauncherClick = false;

  ngOnInit(): void {
    this.subscriptions.add(
      this.agentConfigService.agentConfig$.subscribe((cfg) => {
        this.config.set(cfg);
        this.avatarFailed.set(false);
        this.isMuted.set(!cfg.experience.voiceResponses);

        const initialText =
          cfg.availability.status === 'offline'
            ? cfg.identity.offlineMessage
            : cfg.identity.welcomeMessage;

        if (this.messages().length === 0) {
          this.messages.set([
            {
              id: 'welcome-1',
              sender: 'assistant',
              text: initialText,
              time: this.formatNow(),
            },
          ]);
        } else if (this.messages()[0]?.id === 'welcome-1') {
          this.messages.update((list) => [
            { ...list[0], text: initialText },
            ...list.slice(1),
          ]);
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  toggleOpen(): void {
    if (this.suppressLauncherClick) {
      this.suppressLauncherClick = false;
      return;
    }
    this.isOpen.update((v) => !v);
    if (this.isOpen()) {
      this.scrollToBottom();
    }
  }

  onLauncherPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const el = this.launcherEl?.nativeElement;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    this.activeDrag = {
      target: 'launcher',
      pointerId: event.pointerId,
      startPointerX: event.clientX,
      startPointerY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      width: rect.width,
      height: rect.height,
      hasMoved: false,
    };
  }

  onPanelHeaderPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const targetEl = event.target as HTMLElement | null;
    if (targetEl?.closest('button, a, input, textarea, select')) return;

    const el = this.panelEl?.nativeElement;
    if (!el) return;

    event.preventDefault();
    const rect = el.getBoundingClientRect();
    this.activeDrag = {
      target: 'panel',
      pointerId: event.pointerId,
      startPointerX: event.clientX,
      startPointerY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      width: rect.width,
      height: rect.height,
      hasMoved: false,
    };
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    const drag = this.activeDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startPointerX;
    const dy = event.clientY - drag.startPointerY;

    if (!drag.hasMoved) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.hasMoved = true;
      if (drag.target === 'launcher') {
        this.isDraggingLauncher.set(true);
      } else {
        this.isDraggingPanel.set(true);
      }
    }

    const pos = this.clampToViewport(
      drag.startLeft + dx,
      drag.startTop + dy,
      drag.width,
      drag.height,
    );

    if (drag.target === 'launcher') {
      this.launcherPos.set(pos);
    } else {
      this.panelPos.set(pos);
    }
  }

  @HostListener('window:pointerup', ['$event'])
  @HostListener('window:pointercancel', ['$event'])
  onWindowPointerUp(event: PointerEvent): void {
    const drag = this.activeDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    if (drag.target === 'launcher' && drag.hasMoved) {
      this.suppressLauncherClick = true;
      window.setTimeout(() => {
        this.suppressLauncherClick = false;
      }, 200);
    }

    this.activeDrag = null;
    this.isDraggingLauncher.set(false);
    this.isDraggingPanel.set(false);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    const lPos = this.launcherPos();
    const lEl = this.launcherEl?.nativeElement;
    if (lPos && lEl) {
      const rect = lEl.getBoundingClientRect();
      this.launcherPos.set(this.clampToViewport(lPos.x, lPos.y, rect.width, rect.height));
    }

    const pPos = this.panelPos();
    const pEl = this.panelEl?.nativeElement;
    if (pPos && pEl) {
      const rect = pEl.getBoundingClientRect();
      this.panelPos.set(this.clampToViewport(pPos.x, pPos.y, rect.width, rect.height));
    }
  }

  private clampToViewport(
    x: number,
    y: number,
    width: number,
    height: number,
  ): { x: number; y: number } {
    const margin = 8;
    const maxX = Math.max(margin, window.innerWidth - width - margin);
    const maxY = Math.max(margin, window.innerHeight - height - margin);
    return {
      x: Math.min(Math.max(margin, x), maxX),
      y: Math.min(Math.max(margin, y), maxY),
    };
  }

  minimize(): void {
    this.isOpen.set(false);
    this.isMaximized.set(false);
  }

  close(): void {
    this.isOpen.set(false);
    this.isMaximized.set(false);
  }

  toggleMaximize(): void {
    this.isMaximized.update((v) => !v);
    window.setTimeout(() => this.onWindowResize(), 260);
  }

  toggleSound(): void {
    this.isMuted.update((v) => !v);
    if (this.isMuted() && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  handleQuickAction(action: AgentQuickAction): void {
    if (action.id === 'theme' || action.label.toLowerCase() === 'theme') {
      this.themeService.toggleTheme();
      const mode = this.themeService.isDark() ? 'Dark Mode' : 'Light Mode';
      this.pushUserMessage(action.label);
      this.pushAssistantMessage(`Switched the website to ${mode}! Click "Theme" again anytime to switch back.`);
      return;
    }

    if (action.id === 'explain') {
      this.pushUserMessage(action.label);
      this.pushAssistantMessage(this.explainCurrentRoute());
      return;
    }

    if (action.id === 'help') {
      this.pushUserMessage(action.label);
      this.pushAssistantMessage(
        'I can help you explore services, book a tour ticket, view your profile & requirements, or jump to the Admin panel.',
        '/profile',
        'Open My Profile & Support',
      );
      return;
    }

    if (action.id === 'actions') {
      this.pushUserMessage(action.label);
      this.pushAssistantMessage(
        'Here are popular shortcuts:\n• Book a tour or bus ticket\n• Browse Services & Packages\n• Open My Profile & Templates\n• Manage content in Admin Panel',
        '/bookTicket',
        'Go to Booking Page',
      );
      return;
    }

    if (action.id === 'standup') {
      this.pushUserMessage(action.label);
      this.pushAssistantMessage(
        'Daily Overview:\n• Website CMS & live sections are active\n• Bookings & Products sync in real time via Firestore\n• Templates, Requirements & Support Center are ready in My Profile',
        '/admin',
        'Open Admin Dashboard',
      );
      return;
    }

    this.pushUserMessage(action.prompt || action.label);
    const resp = this.buildResponse(action.prompt || action.label);
    this.pushAssistantMessage(resp.text, resp.route, resp.actionLabel);
  }

  sendMessage(): void {
    const text = this.inputText().trim();
    if (!text) return;
    this.inputText.set('');
    this.pushUserMessage(text);

    const cfg = this.config();
    if (cfg.availability.status === 'offline') {
      this.pushAssistantMessage(cfg.identity.offlineMessage);
      return;
    }

    // Check human handoff escalation conditions (continues same conversation seamlessly)
    const shouldEscalate = this.checkEscalation(text, cfg);
    if (shouldEscalate && !this.isEscalated()) {
      this.isEscalated.set(true);
      window.setTimeout(() => {
        this.pushAssistantMessage(
          `Connecting you with ${cfg.humanSupport.assignedTeam} right here in this chat—your full conversation history is preserved.`,
          undefined,
          undefined,
          'human',
        );
      }, 260);
      return;
    }

    const response = this.buildResponse(text);
    window.setTimeout(() => {
      this.pushAssistantMessage(response.text, response.route, response.actionLabel);
    }, 220);
  }

  navigateTo(route: string): void {
    void this.router.navigate([route]);
  }

  toggleVoiceInput(): void {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      this.pushAssistantMessage(
        'Voice input is not supported in this browser. You can type your question directly below.',
      );
      return;
    }

    if (this.isListening()) {
      this.recognition?.stop();
      this.isListening.set(false);
      return;
    }

    this.recognition = new SpeechRec();
    this.recognition.lang = 'en-US';
    this.recognition.interimResults = false;
    this.isListening.set(true);

    this.recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        this.inputText.set(transcript);
      }
      this.isListening.set(false);
    };
    this.recognition.onerror = () => this.isListening.set(false);
    this.recognition.onend = () => this.isListening.set(false);
    this.recognition.start();
  }

  private checkEscalation(text: string, cfg: AgentConfig): boolean {
    if (!cfg.humanSupport.enabled) return false;
    const lower = text.toLowerCase();
    if (
      cfg.humanSupport.escalationConditions.userRequest &&
      (lower.includes('human') || lower.includes('agent') || lower.includes('support team'))
    ) {
      return true;
    }
    if (cfg.humanSupport.escalationConditions.keywordDetected && cfg.humanSupport.escalationKeywords) {
      const kws = cfg.humanSupport.escalationKeywords
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      if (kws.some((kw) => lower.includes(kw))) return true;
    }
    return false;
  }

  private pushUserMessage(text: string): void {
    this.messages.update((list) => [
      ...list,
      { id: `u_${Date.now()}`, sender: 'user', text, time: this.formatNow() },
    ]);
    this.scrollToBottom();
  }

  private pushAssistantMessage(
    text: string,
    actionRoute?: string,
    actionLabel?: string,
    sender: 'assistant' | 'human' = 'assistant',
  ): void {
    this.messages.update((list) => [
      ...list,
      {
        id: `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender,
        text,
        time: this.formatNow(),
        actionRoute,
        actionLabel,
      },
    ]);
    this.scrollToBottom();

    if (!this.isMuted() && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[👋•]/g, ''));
      utterance.rate = 1.02;
      window.speechSynthesis.speak(utterance);
    }
  }

  private explainCurrentRoute(): string {
    const url = this.router.url.split('?')[0].split('#')[0];
    if (url.startsWith('/official/admin')) {
      return 'You are in the Dysi Admin Portal where you can manage website sections, products, bookings, analytics, and Agent Configuration in real time.';
    }
    if (url.startsWith('/official/profile')) {
      return 'You are in My Profile & Project Builder where you can update personal details, manage requirements, track projects, browse templates, and chat with Support.';
    }
    if (url.startsWith('/official/bookTicket')) {
      return 'You are on the Booking Page where customers select bus seats, travel dates, and packages to confirm a booking.';
    }
    if (url.startsWith('/official/services')) {
      return 'You are viewing the Services page showcasing available offerings and solutions.';
    }
    if (url.startsWith('/official/super-admin')) {
      return 'You are in the Super Admin Portal for managing user roles, admin section permissions, and security audit logs.';
    }
    return 'You are on the Dysi Website homepage. Explore sections like About Us, Services, Team, Feedback, Gallery, and Contact Us—or sign in to customize everything!';
  }

  private buildResponse(query: string): { text: string; route?: string; actionLabel?: string } {
    const q = query.toLowerCase();
    if (q.includes('theme') || q.includes('dark') || q.includes('light')) {
      this.themeService.toggleTheme();
      return {
        text: `Done! I toggled the website to ${this.themeService.isDark() ? 'Dark Mode' : 'Light Mode'}.`,
      };
    }
    if (q.includes('book') || q.includes('ticket') || q.includes('bus') || q.includes('seat')) {
      return {
        text: 'You can select seats, choose your bus type, and confirm your trip on the Booking Page.',
        route: '/official/bookTicket',
        actionLabel: 'Open Booking Page',
      };
    }
    if (q.includes('profile') || q.includes('template') || q.includes('requirement') || q.includes('project')) {
      return {
        text: 'You can manage your profile, requirements, projects, templates, and support tickets in My Profile.',
        route: '/official/profile',
        actionLabel: 'Open My Profile',
      };
    }
    if (q.includes('admin') || q.includes('dashboard') || q.includes('setting')) {
      return {
        text: 'Admins can customize sections, products, bookings, and themes in the Admin Portal.',
        route: '/official/admin',
        actionLabel: 'Open Admin Portal',
      };
    }
    if (q.includes('service') || q.includes('product')) {
      return {
        text: 'Explore our digital services and product catalog on the Services page.',
        route: '/official/services',
        actionLabel: 'View Services',
      };
    }
    return {
      text: this.config().advanced.fallbackResponse || `Got it! Regarding "${query}" — visit My Profile & Support for guided help.`,
      route: '/profile',
      actionLabel: 'Go to Support Center',
    };
  }

  private formatNow(): string {
    return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  private scrollToBottom(): void {
    window.setTimeout(() => {
      this.messagesEnd?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 40);
  }
}
