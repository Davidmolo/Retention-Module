"use client";

import dynamic from "next/dynamic";
import { CultureLoadingGrid } from "./ui";

function OverviewFallback() {
  return (
    <div className="space-y-6">
      <CultureLoadingGrid />
      <div className="xxii-card xxii-skeleton h-48 rounded-lg" />
    </div>
  );
}

function PanelFallback({ tall }: { tall?: boolean }) {
  return (
    <div className={tall ? "xxii-card xxii-skeleton h-56 rounded-lg" : "xxii-card xxii-skeleton h-48 rounded-lg"} />
  );
}

export const CultureOverviewPanel = dynamic(
  () => import("./CultureOverviewPanel").then((m) => m.CultureOverviewPanel),
  { ssr: false, loading: OverviewFallback },
);

export const CulturePositionsPanel = dynamic(
  () => import("./CulturePositionsPanel").then((m) => m.CulturePositionsPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CultureInvitationsPanel = dynamic(
  () => import("./CultureInvitationsPanel").then((m) => m.CultureInvitationsPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CultureSurveysPanel = dynamic(
  () => import("./CultureSurveysPanel").then((m) => m.CultureSurveysPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CultureOrgChartsPanel = dynamic(
  () => import("./CultureOrgChartsPanel").then((m) => m.CultureOrgChartsPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CulturePortalUsersPanel = dynamic(
  () => import("./CulturePortalUsersPanel").then((m) => m.CulturePortalUsersPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CulturePositionDetailPanel = dynamic(
  () => import("./CulturePositionDetailPanel").then((m) => m.CulturePositionDetailPanel),
  { ssr: false, loading: () => <PanelFallback tall /> },
);

export const CultureSurveyDetailPanel = dynamic(
  () => import("./CultureSurveyDetailPanel").then((m) => m.CultureSurveyDetailPanel),
  { ssr: false, loading: () => <PanelFallback tall /> },
);

export const CultureInvitationDetailPanel = dynamic(
  () => import("./CultureInvitationDetailPanel").then((m) => m.CultureInvitationDetailPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CultureOrgChartDetailPanel = dynamic(
  () => import("./CultureOrgChartDetailPanel").then((m) => m.CultureOrgChartDetailPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);

export const CulturePortalUserDetailPanel = dynamic(
  () => import("./CulturePortalUserDetailPanel").then((m) => m.CulturePortalUserDetailPanel),
  { ssr: false, loading: () => <PanelFallback /> },
);