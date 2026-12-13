export type ProjectRequestStatus =
  | 'Draft'
  | 'New'
  | 'Pending'
  | 'Under Review'
  | 'In Progress'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled';

export interface CreateWebsiteProjectRequestDto {
  projectName?: string | null;
  fullName: string;
  emailAddress: string;
  phoneNumber: string;
  contactAddress: string | null;
  businessType: string;
  primaryDomain: string | null;
  expectedCompletionDate: string | null;
  projectBudget: number | null;
  projectDescription: string;
  alternativeDomains: string[];
  status?: string | null;
  templateName?: string | null;
}

export interface UpdateWebsiteProjectRequestDto {
  projectName?: string | null;
  fullName?: string | null;
  emailAddress?: string | null;
  phoneNumber?: string | null;
  contactAddress?: string | null;
  businessType: string;
  primaryDomain: string | null;
  expectedCompletionDate?: string | null;
  projectBudget?: number | null;
  projectDescription: string;
  alternativeDomains: string[];
  status?: string | null;
  templateName?: string | null;
}

export interface CreateWebsiteProjectRequestResponse {
  success: boolean;
  message: string;
  projectId: number;
  userProjectId?: number | null;
  projectName?: string | null;
}

export interface WebsiteProjectAlternativeDomainResponse {
  id: number;
  projectRequestId: number;
  domainName: string;
}

export interface WebsiteProjectCommentResponse {
  id: number;
  projectRequestId: number;
  authorName: string;
  authorEmail: string | null;
  commentText: string;
  createdAt: string;
}

export interface WebsiteProjectRequestResponse {
  id: number;
  title?: string | null;
  fullName: string;
  emailAddress: string;
  phoneNumber: string;
  contactAddress: string | null;
  businessType: string;
  primaryDomain: string | null;
  expectedCompletionDate: string | null;
  projectBudget: number | null;
  projectDescription: string;
  status: ProjectRequestStatus;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string | null;
  alternativeDomains: WebsiteProjectAlternativeDomainResponse[];
  comments: WebsiteProjectCommentResponse[];
}

export interface UpdateProjectStatusResponse {
  success: boolean;
  id: number;
  status: ProjectRequestStatus;
  updatedAt: string;
}

export interface AssignProjectResponse {
  success: boolean;
  id: number;
  assignedTo: string | null;
  updatedAt: string;
}

export interface AddProjectCommentDto {
  authorName: string;
  authorEmail?: string | null;
  commentText: string;
}
