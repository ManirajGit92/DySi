import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AddProjectCommentDto,
  AssignProjectResponse,
  CreateWebsiteProjectRequestDto,
  CreateWebsiteProjectRequestResponse,
  DomainCheckResponse,
  ProjectNameCheckResponse,
  ProjectRequestStatus,
  UpdateProjectStatusResponse,
  UpdateWebsiteProjectRequestDto,
  WebsiteProjectCommentResponse,
  WebsiteProjectRequestResponse,
} from '../models/website-project-request.models';

@Injectable({
  providedIn: 'root',
})
export class WebsiteProjectRequestService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiBaseUrl}/WebsiteProjectRequests`;

  checkDomain(domain: string, excludeId?: number | null): Observable<DomainCheckResponse> {
    const params: Record<string, string> = { domain };
    if (excludeId != null && excludeId > 0) params['excludeId'] = String(excludeId);
    return this.http.get<DomainCheckResponse>(`${this.endpoint}/check-domain`, { params });
  }

  checkProjectName(name: string, excludeId?: number | null): Observable<ProjectNameCheckResponse> {
    const params: Record<string, string> = { name };
    if (excludeId != null && excludeId > 0) params['excludeId'] = String(excludeId);
    return this.http.get<ProjectNameCheckResponse>(`${this.endpoint}/check-project-name`, { params });
  }

  create(
    payload: CreateWebsiteProjectRequestDto,
  ): Observable<CreateWebsiteProjectRequestResponse> {
    return this.http.post<CreateWebsiteProjectRequestResponse>(this.endpoint, payload);
  }

  getMine(): Observable<WebsiteProjectRequestResponse[]> {
    return this.http.get<WebsiteProjectRequestResponse[]>(`${this.endpoint}/my`);
  }

  getAll(): Observable<WebsiteProjectRequestResponse[]> {
    return this.http.get<WebsiteProjectRequestResponse[]>(this.endpoint);
  }

  getById(id: number): Observable<WebsiteProjectRequestResponse> {
    return this.http.get<WebsiteProjectRequestResponse>(`${this.endpoint}/${id}`);
  }

  update(
    id: number,
    payload: UpdateWebsiteProjectRequestDto,
  ): Observable<WebsiteProjectRequestResponse> {
    return this.http.put<WebsiteProjectRequestResponse>(`${this.endpoint}/${id}`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  updateStatus(
    id: number,
    status: ProjectRequestStatus,
  ): Observable<UpdateProjectStatusResponse> {
    return this.http.patch<UpdateProjectStatusResponse>(`${this.endpoint}/${id}/status`, {
      status,
    });
  }

  assignProject(
    id: number,
    assignedTo: string | null,
  ): Observable<AssignProjectResponse> {
    return this.http.patch<AssignProjectResponse>(`${this.endpoint}/${id}/assign`, {
      assignedTo,
    });
  }

  addComment(
    id: number,
    payload: AddProjectCommentDto,
  ): Observable<WebsiteProjectCommentResponse> {
    return this.http.post<WebsiteProjectCommentResponse>(
      `${this.endpoint}/${id}/comments`,
      payload,
    );
  }
}
