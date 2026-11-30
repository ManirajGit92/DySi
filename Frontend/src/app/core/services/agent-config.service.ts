import { Injectable, inject } from '@angular/core';
import { Firestore, doc, docData, serverTimestamp, setDoc } from '@angular/fire/firestore';
import { Observable, catchError, map, of, shareReplay, startWith } from 'rxjs';

import {
  AgentConfig,
  DEFAULT_AGENT_CONFIG,
  mergeAgentConfig,
} from '../models/agent-config.models';
import { WebsiteDataService } from './website-data.service';

@Injectable({ providedIn: 'root' })
export class AgentConfigService {
  private readonly firestore = inject(Firestore);
  private readonly websiteData = inject(WebsiteDataService);

  readonly agentConfig$: Observable<AgentConfig> = docData(
    doc(this.firestore, 'agent_config', 'global'),
  ).pipe(
    map((data) => mergeAgentConfig(data as Partial<AgentConfig> | undefined)),
    catchError((err) => {
      console.error('Failed to stream agent_config:', err);
      return of(mergeAgentConfig(DEFAULT_AGENT_CONFIG));
    }),
    startWith(mergeAgentConfig(DEFAULT_AGENT_CONFIG)),
    shareReplay(1),
  );

  async saveAgentConfig(config: AgentConfig): Promise<void> {
    const ref = doc(this.firestore, 'agent_config', 'global');
    await setDoc(
      ref,
      {
        ...config,
        id: 'global',
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }

  async uploadFile(file: File): Promise<string> {
    return this.websiteData.uploadImage(file);
  }
}
