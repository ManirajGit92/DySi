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
  projectName: string;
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
  selectedTemplateId?: string | null;
  templateName?: string | null;
  selectedPlan?: string | null;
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
  selectedTemplateId?: string | null;
  templateName?: string | null;
  selectedPlan?: string | null;
}

export interface DomainCheckResponse {
  valid: boolean;
  reserved: boolean;
  available: boolean;
  message: string | null;
}

export interface ProjectNameCheckResponse {
  available: boolean;
  message: string | null;
}

export interface CreateWebsiteProjectRequestResponse {
  success: boolean;
  message: string;
  projectId: number;
  userProjectId?: number | null;
  projectName?: string | null;
  selectedTemplateId?: string | null;
  selectedPlan?: string | null;
  websiteId?: number | null;
  websiteSlug?: string | null;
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
  selectedTemplateId?: string | null;
  selectedPlan?: string | null;
  websiteSlug?: string | null;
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
