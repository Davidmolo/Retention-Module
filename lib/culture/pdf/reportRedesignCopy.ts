/** Static copy from XXII_Culture_Survey_Report_Redesign_v2.pdf (Mantas template). */
export const TRAIT_NAMES = {
  A: "Autonomy",
  B: "Social Ability",
  C: "Pace",
  D: "Conformity",
  L: "Logic",
  I: "Ingenuity",
} as const;

/** General product naming (all companies — not XXII-specific). */
export const redesignCopy = {
  brandPrimary: "Work Style",
  brandSecondary: "Assessment",
  /** Page 1 top-right — distinct from left brand row. */
  page1TopRight: "CANDIDATE REPORT",
  /** Pages 2–4 running header, top-right. */
  runningHeaderLabel: "WORK STYLE ASSESSMENT",
  surveyTraitsLine: "Survey Traits and Job Behaviors",
  footerReportName: "Work Style Assessment Report",
  footerDisclaimer: "For internal hiring and development use only",
  profilePatternLabel: "PROFILE  PATTERN",
  legendAbove: "Above profile center",
  legendBelow: "Below profile center",
  legendCenter: "Profile Center",
  traitsSectionTitle: "Survey Traits",
  traitsSectionSubtitle: "Natural style — who this person is",
  jobSectionTitle: "Job Behaviors",
  jobSectionSubtitle: "Perceived role — how this person believes they should behave at work",
  energyUnits: "ENERGY UNITS",
  profileCenter: "Profile Center",
  aboutTitle: "About This Report",
  aboutSubtitle: "A short guide for the hiring manager",
  introTitle: "Introduction",
  introParagraphs: [
    "This report describes a candidate's natural work style and the way they believe they need to behave in their current role. It is meant to help you judge fit: whether the work, the pace, and the culture of the position suit the person as they naturally are.",
    "The Traits Summary describes who the person is when they are not adjusting to meet the expectations of those around them. These tendencies are stable and long-standing. The summary explains how the person tends to make decisions, how they communicate, the pace at which they prefer to work, and how much they lean toward detail and following established ways of doing things.",
    "The Job Behavior Summary describes how the person perceives they must behave to meet the demands of the job they are in. Comparing it with the natural style shows where the person is adapting, and it can help explain stress, friction, or morale concerns when those are present.",
    "This survey is not a test, and there is no passing or failing result. No trait is good or bad on its own. Each one is useful in the right role, and each profile comes with strengths and trade-offs that should be weighed against the specific position.",
  ],
  howToReadTitle: "How to Read the Profile",
  howToReadBody:
    "On the profile page, Autonomy through Conformity (A–D) are drawn as bars from the person's Profile Center (dashed line): right means stronger than their baseline, left means less pronounced, relative to that center—not to other people. Logic (L) and Ingenuity (I) are shown below and are measured from zero on the scale, not from the dashed center line. Energy Units count selected A–D trait words and reflect overall behavioral flexibility.",
  characteristicsTitle: "The Characteristics",
  characteristics: [
    {
      key: "A",
      label: "Autonomy",
      body: "The drive to take charge, decide independently, and push toward results. Higher means more assertive and directive; lower means more accommodating and team-oriented.",
    },
    {
      key: "B",
      label: "Social Ability",
      body: "Comfort with people and persuasion. Higher means outgoing and influential through conversation; lower means reserved and more focused on the task or facts.",
    },
    {
      key: "C",
      label: "Pace",
      body: "Preferred speed and rhythm of work. Higher means patient, steady, and comfortable with routine; lower means urgent, quick-moving, and drawn to variety.",
    },
    {
      key: "D",
      label: "Conformity",
      body: "Orientation to detail, rules, and procedure. Higher means precise, structured, and careful; lower means big-picture, flexible, and comfortable with loose structure.",
    },
    {
      key: "EU",
      label: "Energy Units",
      body: "The overall drive and stamina the person brings. It also reflects how readily they can adapt their behavior and sustain that adjustment over time.",
    },
    {
      key: "L",
      label: "Logic",
      body: "How decisions are weighed. Higher means objective and guided by facts and reason; lower means more attuned to feelings, people, and emotional context.",
    },
    {
      key: "I",
      label: "Ingenuity",
      body: "Comfort with new ideas and inventive solutions. Higher means imaginative and open to fresh approaches; lower means practical and reliant on proven methods.",
    },
    {
      key: "Profile Pattern",
      label: "",
      body: "Names the overall shape of the Survey Traits — the candidate's natural work style.",
    },
  ],
  traitsPageTitle: "Traits Summary",
  traitsPageSubtitle: "How this person naturally operates",
  patternPillPrefix: "Pattern:",
  jobPageTitle: "Job Behavior Summary",
  jobPageSubtitle: "How this person believes they need to behave at work",
} as const;