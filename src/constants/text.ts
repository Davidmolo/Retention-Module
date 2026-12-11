export const text = {
  culture: {
    moduleTitle: 'Culture / hiring',
    overviewTitle: 'Overview',
    overviewSubtitle:
      'Hiring surveys, position fit, and applicant pipeline for XXII Century.',
    positionsTitle: 'Positions',
    positionsSubtitle: 'Open roles, ideal profiles, and public apply links.',
    invitationsTitle: 'Invitations',
    invitationsSubtitle: 'Invite links and email delivery for culture surveys.',
    backSurveys: '← Back to surveys',
    backInvitations: '← Back to invitations',
    invitationDetailTitle: 'Invitation',
    invitationInfoSection: 'Invitation information',
    positionInfoSection: 'Position information',
    surveysTitle: 'Surveys',
    surveysSubtitle: 'Completed assessments with trait and job-behavior profiles.',
    positionDetailTitle: 'Position',
    deletePosition: 'Delete position',
    deletePositionConfirm:
      'Delete this position? Invitations will be unlinked; survey history stays.',
    surveyDetailTitle: 'Survey',
    emptyPositions: 'No positions yet. Add one to start collecting applicants.',
    emptySurveys: 'No completed surveys yet.',
    emptyInvitations: 'No invitations yet.',
    orgChartDetailTitle: 'Org chart',
    orgChartDetails: 'Chart details',
    orgChartVisualNote:
      'Interactive org layout from Culture Index is not editable here; link open positions below to rebuild per-chart survey mix.',
    orgChartLinkedPositions: 'Linked positions',
    orgChartLinkedPositionsHint:
      'Completed surveys that selected these positions are included in this chart’s pattern mix.',
    orgChartSaveLinks: 'Save position links',
    orgChartSaveLinksOk: 'Position links updated.',
    backOrgCharts: '← Back to org charts',
    portalUserDetailTitle: 'Portal user',
    portalUserDetails: 'User details',
    backPortalUsers: '← Back to users',
    orgChartsTitle: 'Org charts',
    orgChartsSubtitle:
      'Organization charts from Culture Index export. Card view matches CI layout (top 4 patterns + Other).',
    orgChartMixNote:
      'Link positions on this page (or via org_chart_positions_ import) so pattern mix reflects surveys tied to those roles.',
    orgChartOverviewNote:
      'Each card is a different chart from Culture Index. Pattern mix per chart appears after member data is imported.',
    orgChartCardNoMix:
      'Open for chart details. Trait mix per chart is not synced from export yet.',
    orgChartMixFromMembers: 'Pattern mix from linked surveys',
    orgChartMixFromCompany: 'Company-wide survey mix (no linked positions with surveys yet)',
    downloadResume: 'Download resume',
    previewResume: 'Preview resume',
    ciDocumentsReceived: 'Documents received in Culture Index',
    ciSurveyReport: 'Culture Index survey report',
    noResumeOnFile: 'No resume file on file',
    emptyOrgCharts:
      'No org charts yet. Run Culture Index export import (pnpm culture:import).',
    portalUsersTitle: 'Portal users',
    portalUsersSubtitle:
      'Culture Index portal user list (who had access in CI — not XXII Admin logins).',
    portalUsersNote:
      'These rows sync from your Culture Index Users export. To grant XXII Admin access, use Settings → permissions (culture-survey module).',
    emptyPortalUsers:
      'No portal users yet. Run Culture Index export import (pnpm culture:import).',
    publicSurveyConsent: {
      title: 'XXII culture survey',
      intro:
        'We are asking you to complete this culture survey so we can understand how your work-related behaviors may align with role needs and our company expectations. Results also help us with employee management and development.',
      bulletLead: 'Please be aware that this survey:',
      bullets: [
        'Is a survey, not a test. There is no passing or failing.',
        'Has no “perfect” result.',
        'Measures work-related behaviors only.',
        'Does not measure intelligence.',
        'Does not measure how quickly someone learns.',
        'Does not determine race, gender, or religion.',
        'Does not determine your age.',
        'Does not determine your ambition.',
        'Does not measure anything clinical or abnormal.',
      ],
      timing:
        'Take your time, read the instructions, and complete the survey yourself. Once you begin, please finish in one sitting. Most people need about 8–10 minutes. If you do not have that time now, close this page and use your invite link again when you are ready. Thank you for your cooperation.',
      consentBefore: 'I have read and consent to the',
      termsLink: 'Terms and Conditions',
      termsTitle: 'Terms and Conditions',
      termsParagraphs: [
        'As a condition of your participation in this survey and any of its products and services, you acknowledge and agree to be subject to the following Terms and Conditions.',
        'You are of legal adult age in your country of residence.',
        'You consent to XXII Century Inc. sharing your data with the employer to whom you may be applying, who are active users and clients of XXII Century Inc.',
        'You consent to XXII Century Inc. using your data, stripped of any personal identifying information, as necessary to validate or improve their software.',
        'You acknowledge that the direct contact for the controller of your information at this time is XXII Century Inc.',
        'You acknowledge that reasonable identification methods and evidence may be required to ensure the identity of the individual submitting requests for access, rectification or erasure of personal data, restriction of processing as well as withdrawal of consent.',
      ],
      termsClose: 'Close',
      nextPage: 'Next Page',
      nextBusy: 'Starting…',
    },
    surveyReport: {
      reportTitle: 'XXII culture survey report',
      reportContents:
        'This report includes: (1) Introduction, (2) Traits summary with scores, (3) Job behavior summary with scores.',
      introParagraphs: [
        'The “Survey traits” chart summarizes seven work-related characteristics—who you are when you are not adapting to a specific job. These behaviors are relatively stable and inform how you decide, communicate, pace work, and use detail.',
        'The “Job behaviors” chart summarizes how you perceive you need to behave to meet the demands of your current role. Comparing traits and job behaviors can highlight adaptation, stress, or morale themes for discussion with your manager.',
        'This is a survey, not a test. There is no pass or fail. Results support hiring and development conversations; interpret them with a trained reviewer inside your organization.',
      ],
      traitsSummaryTitle: 'Traits summary',
      traitsSummaryLead: (
        pattern: string,
        scores: { A: number; B: number; C: number; D: number; L: number; I: number; EU: number },
        arrow: number | null | undefined,
      ) =>
        `Trait pattern: ${pattern}. Survey dots — A ${scores.A}, B ${scores.B}, C ${scores.C}, D ${scores.D}, L ${scores.L}, I ${scores.I}. Energy (words selected): ${scores.EU}.${arrow != null ? ` Average of A–D (arrow): ${Number(arrow).toFixed(1)}.` : ''}`,
      jobSummaryTitle: 'Job behavior summary',
      jobSummaryLead: (pattern: string, scores: { A: number; B: number; C: number; D: number; L: number; I: number; EU: number }) =>
        `Job behavior pattern: ${pattern}. Job dots — A ${scores.A}, B ${scores.B}, C ${scores.C}, D ${scores.D}, L ${scores.L}, I ${scores.I}. Energy (words selected): ${scores.EU}.`,
      scoreTableTitle: 'Trait scale scores (0–10):',
      footer: 'For internal hiring and development use only. Not a clinical assessment.',
    },
    publicSurveyResult: {
      closeHint:
        'You may close this window. Your employer can view the full report in XXII Admin.',
    },
    loading: 'Loading…',
    errorConnectionTitle: 'Database connection dropped',
    errorConnectionDetail:
      'MySQL closed the connection (ECONNRESET). This is not a sign-in problem. Restart pnpm dev, confirm MySQL is running, then refresh this page.',
    errorAccessTitle: 'Culture / Hiring access required',
    errorAccessDetail:
      'Sign in to XXII Admin with a user that has Culture / Hiring enabled under Settings → permissions.',
    errorDbTitle: 'Database unavailable',
    errorDbDetail:
      'The app could not reach MySQL. Check DATABASE_URL in .env and that the database server is running.',
    errorGenericTitle: 'Could not load this page',
    retryLoad: 'Try again',
  },
  retention: {
    resolvedTitle: 'Resolved',
    resolvedCases: 'Each case marked resolved, including older ones.',
    noResolvedCases: 'No resolved cases yet',
    viewAllResolved: 'View all',
  },
  runningBalance: {
    title: 'Running balance',
    loading: 'Loading…',
    empty: 'No gross profit weeks are stored yet.',
    loadError: 'Could not load running balance.',
    saveError: 'Could not save that amount.',
    prevWeek: '← Prev',
    nextWeek: 'Next →',
    week: 'Week',
    year: 'Year',
    showOlderWeek: 'Older week',
    olderWeekPlaceholder: 'Show an older week',
    hideWeek: 'Hide',
    summary: 'Summary',
    owners: 'Owners',
    total: 'Total gross profit',
    negative: 'Red (below $0)',
    white: 'White ($0–$599.99)',
    green: 'Green ($600+)',
    forSale: 'For sale',
    readyAbandonedShop: 'Ready/abandoned/in-shop',
    grandTotal: 'Grand total',
    driver: 'Driver',
    average: 'Average',
    emptyCell: '—',
    nav: 'Running balance',
  },
};
