export type TraitAxis = "A" | "B" | "C" | "D" | "L" | "I";

export type TraitScores = Record<TraitAxis, number> & { EU: number };

export type IdealProfile = {
  axisScores: Record<TraitAxis, number>;
  euMin: number;
  euMax: number;
  patternKey: string;
  /** Culture Index “Trait Pattern” label when imported */
  patternLabel?: string;
  /** Opaque CI ideal profile code from export */
  ciIdealCode?: string;
};

export type WordEntry = {
  id: string;
  label: string;
  weights: Partial<Record<TraitAxis, number>>;
  /** traits = section 1, job = section 2, both = either section */
  section?: "traits" | "job" | "both";
};

export const TRAIT_AXES: TraitAxis[] = ["A", "B", "C", "D", "L", "I"];

export const DEFAULT_IDEAL_PROFILE: IdealProfile = {
  axisScores: { A: 5, B: 5, C: 5, D: 5, L: 5, I: 5 },
  euMin: 20,
  euMax: 45,
  patternKey: "balanced",
};

export type InvitationCategory = "applicant" | "general";

export type PositionStatus = "open" | "new" | "closed";

export type CulturePosition = {
  id: string;
  companyId: string;
  slug: string;
  title: string;
  description: string;
  status: PositionStatus;
  idealProfile: IdealProfile;
  externalId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CultureInvitation = {
  id: string;
  token: string;
  category: InvitationCategory;
  language: string;
  email: string | null;
  positionId: string | null;
  status: string;
  message: string | null;
  expiresAt: string;
  createdAt: string;
};

export type CultureInvitationRow = CultureInvitation & {
  positionTitle: string | null;
  companyId?: string;
  companyName?: string;
};

export type SessionMatch = { positionId: string; matchPercent: number };

export type CultureOverview = {
  companyName: string;
  companySlug: string;
  kpis: {
    openPositions: number;
    pendingInvitations: number;
    completedSurveys: number;
  };
  patternDistribution: { label: string; count: number }[];
  applicantsByPosition: { title: string; applicants: number }[];
  publicLinks: { applicantApply: string; generalSurvey: string };
  companySurveyLinks: {
    slug: string;
    name: string;
    generalSurveyUrl: string;
    applicantApplyUrl: string;
  }[];
  generalSurveyLinks: { slug: string; name: string; url: string }[];
  openPositions: {
    id: string;
    title: string;
    slug: string;
    status: string;
    applicantCount: number;
    idealProfile: IdealProfile;
    idealPatternLabel: string;
  }[];
  recentSurveys: {
    id: string;
    name: string;
    email: string | null;
    patternLabel: string | null;
    completedAt: string | null;
    traitScores: TraitScores | null;
  }[];
  topPatterns: { label: string; count: number }[];
  orgCharts: CultureOverviewOrgChart[];
  portalUsers: CulturePortalUser[];
};

export type CultureSurveyLinkedPosition = {
  id: string;
  title: string;
  externalId: string | null;
  matchPercent: number | null;
  idealPatternLabel: string;
  idealProfile: IdealProfile;
};

export type CultureBrandPublic = {
  slug: string;
  name: string;
  legalName: string;
  logoPath: string;
};

export type CultureCompanyOption = {
  id: string;
  slug: string;
  name: string;
  legalName: string;
  logoPath: string;
  generalSurveyUrl: string;
};

export type CultureSurveySession = {
  id: string;
  companyId: string;
  companySlug?: string;
  invitationId: string | null;
  status: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  jobTitle: string | null;
  positionIds: string[];
  patternKey: string | null;
  patternLabel: string | null;
  jobPatternKey: string | null;
  jobPatternLabel: string | null;
  traitArrow: number | null;
  jobArrow: number | null;
  traitScores: TraitScores | null;
  jobScores: TraitScores | null;
  section1WordIds?: string[];
  section2WordIds?: string[];
  /** Generated on submit (word-driven + LLM); used for PDF and portal. */
  traitsSummary?: string[] | null;
  jobBehaviorSummary?: string[] | null;
  narrativeSource?: "grok" | "fallback" | "partial" | null;
  narrativeFallbackReason?: string | null;
  narrativeStatus?: "pending" | "generating" | "ready" | "failed" | null;
  narrativeAttempts?: number | null;
  narrativeError?: string | null;
  narrativeDurationMs?: number | null;
  narrativeModel?: string | null;
  /** Admin-only: last rejected Grok JSON for review (§1.2). */
  narrativeRejectedJson?: string | null;
  narrativePlanJson?: string | null;
  narrativeAttemptsJson?: string | null;
  validatorTests?: { passed: number; failed: number; at: string } | null;
  birthMonth: number | null;
  birthDay: number | null;
  avoidant: boolean;
  matches: SessionMatch[];
  completedAt: string | null;
  resumeFileKey: string | null;
  createdAt: string;
  updatedAt: string | null;
  externalId: string | null;
  phone: string | null;
  employeeStatus: string | null;
  notes: string | null;
  importSource: string | null;
  language: string;
  linkedPositions: CultureSurveyLinkedPosition[];
  ciReportUrl: string | null;
  documentsReceived: boolean;
  assignedToCi: string | null;
  hasResume: boolean;
  companyName?: string;
  surveyType?: "General" | "Applicant";
  administeredBy?: string | null;
  locationLabel?: string;
  referrer?: string;
};

export type CultureInvitationDetail = CultureInvitationRow & {
  externalId: string | null;
  surveyUrl: string;
  linkedSurveyId: string | null;
  linkedSurveyStatus: string | null;
};

export type CultureOrgChart = {
  id: string;
  externalId: string | null;
  name: string;
  status: string;
  assignedTo: string | null;
  createdBy: string | null;
  sourceCreatedAt: string | null;
  sourceModifiedAt: string | null;
};

export type CultureOrgChartLinkedPosition = {
  id: string;
  title: string;
};

export type CultureOrgChartDetail = CultureOrgChart & {
  memberCount: number;
  patternDistribution: { label: string; count: number }[];
  patternMixSource: "members" | "company" | "empty";
  linkedPositions: CultureOrgChartLinkedPosition[];
};

export type CultureOverviewOrgChart = CultureOrgChart & {
  memberCount: number;
  patternDistribution: { label: string; count: number }[];
  patternMixSource: "members" | "company" | "empty";
};

export type CulturePortalUser = {
  id: string;
  externalId: string | null;
  name: string;
  email: string;
  city: string | null;
  accessLevel: string | null;
  isAdmin: boolean;
  isCfilter: boolean;
  lastLoginAt: string | null;
  sourceCreatedAt: string | null;
};