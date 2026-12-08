export type UserRole = "JOB_SEEKER" | "EMPLOYER" | "ADMIN";
export type {
  CandidateProfile,
  CompanyInput,
  CompanyProfile,
  EmployerProfile,
  MyCompany,
  MyProfile,
} from "./profiles";
export type JobStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type ApplicationStatus =
  "NEW" | "REVIEWING" | "SHORTLISTED" | "REJECTED" | "HIRED" | "WITHDRAWN";

export interface JobSummary {
  id: string;
  title: string;
  companyName?: string;
  location?: string;
  workplaceType: "REMOTE" | "HYBRID" | "ONSITE";
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "TEMPORARY";
  experienceLevel: "ENTRY" | "JUNIOR" | "MID" | "SENIOR" | "LEAD" | "EXECUTIVE";
  createdAt: string;
}

export interface PageResult<T> {
  data: T[];
  pagination: { total: number; page: number; limit: number };
}
