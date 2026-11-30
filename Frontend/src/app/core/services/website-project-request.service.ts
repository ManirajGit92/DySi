import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AddProjectCommentDto,
  AssignProjectResponse,
  CreateWebsiteProjectRequestDto,
  CreateWebsiteProjectRequestResponse,
  ProjectRequestStatus,
  UpdateProjectStatusResponse,
  WebsiteProjectCommentResponse,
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
