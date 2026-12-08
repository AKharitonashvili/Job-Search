export interface CandidateProfile {
  name: string;
  location: string | null;
  skills: string[];
  experience: string | null;
  portfolioUrl: string | null;
  linkedinUrl: string | null;
}

export interface EmployerProfile {
  name: string;
}

export type MyProfile =
  | { role: "JOB_SEEKER"; profile: CandidateProfile }
  | { role: "EMPLOYER"; profile: EmployerProfile };

export interface CompanyProfile {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  website: string | null;
}

export interface MyCompany extends CompanyProfile {
  membershipRole: string;
}
export type CompanyInput = Omit<CompanyProfile, "id">;
