import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, catchError, firstValueFrom, map, of, shareReplay, startWith, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AgentConfig,
  DEFAULT_AGENT_CONFIG,
  mergeAgentConfig,
} from '../models/agent-config.models';
import { WebsiteDataService } from './website-data.service';

@Injectable({ providedIn: 'root' })
export class AgentConfigService {
  private readonly http = inject(HttpClient);
  private readonly websiteData = inject(WebsiteDataService);
  private readonly endpoint = `${environment.apiBaseUrl}/agent-config`;
  private readonly refreshSubject = new BehaviorSubject<number>(0);

  readonly agentConfig$: Observable<AgentConfig> = this.refreshSubject.pipe(
    switchMap(() =>
      this.http.get<{ configJson?: string }>(`${this.endpoint}`).pipe(
        map((res) => {
          if (!res?.configJson) return mergeAgentConfig(DEFAULT_AGENT_CONFIG);
          try {
            return mergeAgentConfig(JSON.parse(res.configJson) as Partial<AgentConfig>);
          } catch {
            return mergeAgentConfig(DEFAULT_AGENT_CONFIG);
          }
        }),
        catchError((err) => {
          console.error('Failed to load agent_config from API:', err);
          return of(mergeAgentConfig(DEFAULT_AGENT_CONFIG));
        }),
      ),
    ),
    startWith(mergeAgentConfig(DEFAULT_AGENT_CONFIG)),
    shareReplay(1),
  );

  refresh(): void {
    this.refreshSubject.next(this.refreshSubject.value + 1);
  }

  async saveAgentConfig(config: AgentConfig): Promise<void> {
    await firstValueFrom(
      this.http.put(this.endpoint, {
        configJson: JSON.stringify(config),
      }),
    );
    this.refresh();
  }

  async uploadFile(file: File): Promise<string> {
    return this.websiteData.uploadImage(file);
  }
}
