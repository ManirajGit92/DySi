export interface CreateWebsiteProjectRequestDto {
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
}

export interface CreateWebsiteProjectRequestResponse {
  success: boolean;
  message: string;
  projectId: number;
}

export interface WebsiteProjectAlternativeDomainResponse {
  id: number;
  projectRequestId: number;
  domainName: string;
}

export interface WebsiteProjectRequestResponse {
  id: number;
  fullName: string;
  emailAddress: string;
  phoneNumber: string;
  contactAddress: string | null;
  businessType: string;
  primaryDomain: string | null;
  expectedCompletionDate: string | null;
  projectBudget: number | null;
  projectDescription: string;
  createdAt: string;
  updatedAt: string | null;
  alternativeDomains: WebsiteProjectAlternativeDomainResponse[];
}
