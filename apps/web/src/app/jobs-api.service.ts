import { httpResource } from "@angular/common/http";
import { Injectable } from "@angular/core";

import { environment } from "../environments/environment";

export interface JobListing {
  id: string;
  title: string;
  description: string;
  requirements: string | null;
  location: string | null;
  country: string;
  workplaceType: string;
  employmentType: string;
  experienceLevel: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  createdAt: string;
  closingDate: string | null;
  companyName: string | null;
}

interface JobsResponse {
  data: JobListing[];
  pagination: { total: number; page: number; limit: number };
}

@Injectable({ providedIn: "root" })
export class JobsApiService {
  load(params: () => Record<string, string | number>) {
    return httpResource<JobsResponse>(() => ({
      url: `${environment.apiBaseUrl}/jobs`,
      params: params(),
    }));
  }
}
