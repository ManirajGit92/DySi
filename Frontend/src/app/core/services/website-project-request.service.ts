import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  CreateWebsiteProjectRequestDto,
  CreateWebsiteProjectRequestResponse,
  WebsiteProjectRequestResponse,
} from '../models/website-project-request.models';

@Injectable({
  providedIn: 'root',
})
export class WebsiteProjectRequestService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/WebsiteProjectRequests`;

  create(
    payload: CreateWebsiteProjectRequestDto,
  ): Observable<CreateWebsiteProjectRequestResponse> {
    return this.http.post<CreateWebsiteProjectRequestResponse>(this.endpoint, payload);
  }

  getAll(): Observable<WebsiteProjectRequestResponse[]> {
    return this.http.get<WebsiteProjectRequestResponse[]>(this.endpoint);
  }

  getById(id: number): Observable<WebsiteProjectRequestResponse> {
    return this.http.get<WebsiteProjectRequestResponse>(`${this.endpoint}/${id}`);
  }
}
