import type { DecisionStatus, DocType, DraftStatus, LessonOutcome, ProviderId, SourceKind } from "@/lib/types";

export const copy = {
  product: "Project Knowledge Management",
  studio: "Marlow Studio",
  studioLine: "Studio library",
  fictional: "Fictional sample data",
  readOnlyBanner: "This public demo is read only. Browsing and questions stay open. Filing notes and approving drafts needs an admin password.",
  signInBanner: "Sign in to file notes, sync sources, and approve drafts.",
  signedInBanner: "You are signed in. Writes are open.",
  signIn: "Sign in",
  signOut: "Sign out",
  signInTitle: "Admin sign in",
  signInLede: "Enter the admin password to file notes and approve drafts.",
  signInClosed: "The password field appears here after an admin password is set on the server.",
  password: "Password",
  readOnlyAction: "Filing is closed in the public demo.",
  wrongPassword: "That password is not right.",
  lede: "A library of project decisions, lessons learned, documents, and history the team can consult any time.",
  workflow: "Workflow",
  steps: ["Documentation", "Categorisation", "Knowledge base", "Retrieval"],
  skip: "Skip to content",
  nav: {
    overview: "Overview",
    knowledge: "Knowledge base",
    projects: "Projects",
    lessons: "Lessons learned",
    decisions: "Decisions",
    ask: "Ask",
    add: "Add source",
    outbox: "Outbox",
  },
  assistantTitle: "Archive assistant",
  assistantBody: "Ask about any project, decision, or lesson learned.",
  askNow: "Ask now",
  searchPlaceholder: "Search decisions, lessons, or projects",
  searchButton: "Search",
  searchHint: "Press / to search",
  browse: "Browse by category",
  recent: "Recent knowledge",
  viewAll: "View all",
  glance: "Knowledge at a glance",
  glanceTotal: "Notes",
  tabs: {
    library: "Knowledge base",
    recent: "Recent additions",
    bookmarks: "Bookmarks",
  },
  allProjects: "All projects",
  allTypes: "All types",
  emptySearch: "Nothing in the library matches that yet.",
  emptyBookmarks: "No bookmarks yet. Save a note and it will wait here, in this browser.",
  emptyRecent: "Showing the newest notes in the library.",
  askPlaceholder: "Ask about a decision, a lesson, or a document",
  askSend: "Ask",
  asking: "Looking through the library",
  citations: "Sources",
  openPassage: "Open passage",
  suggested: "Try one of these",
  newQuestion: "New question",
  addTitle: "Add to the library",
  addLede: "Upload a note, or pull documents from Google Drive and Notion. Categorisation runs before anything is filed.",
  dropTitle: "Upload a document",
  dropBody: "PDF, DOCX, Markdown, or text. The words are categorised, then filed.",
  chooseFile: "Choose a file",
  uploading: "Reading and categorising",
  filed: "Document filed in the library.",
  syncTitle: "Sync sources",
  syncBody: "Pull new notes from the Drive and Notion connectors.",
  syncAction: "Sync now",
  syncing: "Syncing sources",
  syncDone: "Sync finished.",
  driveDemo: "Google Drive is running in demo mode. Sync adds sample notes from a fictional folder.",
  driveLive: "Google Drive is connected.",
  notionDemo: "Notion is running in demo mode. Sync adds sample pages.",
  notionLive: "Notion is connected.",
  sampleLink: "Download a sample note",
  draftTitle: "Share a finding",
  draftHelp: "Nothing is sent until you approve the draft.",
  saveDraft: "Save draft",
  approve: "Approve and send",
  draftSaved: "Draft saved in the outbox.",
  channel: "Channel",
  slack: "Slack",
  email: "Email",
  recipient: "Recipient",
  subject: "Subject",
  message: "Message",
  slackHint: "#studio",
  emailHint: "name@studio.test",
  outboxTitle: "Outbox",
  outboxLede: "Drafts wait here until a person approves them. Nothing sends on its own.",
  outboxEmpty: "No drafts waiting. Share a finding from a document when you want a second pair of eyes.",
  remove: "Remove document",
  removeConfirm: "Remove this document from the library?",
  removeSeed: "Seeded sample notes stay.",
  cancel: "Cancel",
  backKnowledge: "Back to knowledge",
  backProjects: "All projects",
  backOverview: "Back to overview",
  notFoundTitle: "That page is not in the library.",
  notFoundBody: "The link may be old. The knowledge base is still here.",
  errorTitle: "Something went wrong while loading this view.",
  tryAgain: "Try again",
  decisionsTitle: "Decision timeline",
  decisionsLede: "Choices extracted from the library, including the ones that were later replaced.",
  lessonsTitle: "Lessons learned",
  lessonsLede: "What the team would repeat, repair, or refuse to do again.",
  projectsTitle: "Projects",
  projectsLede: "Nine projects at Marlow Studio, including the studio practice that holds the others together.",
  openProject: "Open project",
  documents: "Documents",
  noDocuments: "No notes for this filter yet.",
  noDecisions: "No decisions for this filter yet.",
  noLessons: "No lessons for this filter yet.",
  passages: "Passages the assistant can cite",
  summary: "Summary",
  extractedDecisions: "Decisions in this note",
  extractedLessons: "Lessons in this note",
  tags: "Tags",
  more: "More",
  share: "Share finding",
  bookmark: "Save bookmark",
  bookmarked: "Remove bookmark",
  resultCount: "Results",
  teamLabel: "Delivery team",
  stats: {
    documents: "Project documents",
    decisions: "Project decisions",
    lessons: "Lessons learned",
    projects: "Active projects",
  },
  categories: {
    project_doc: "Project docs",
    decision: "Decisions",
    lesson: "Lessons learned",
    risk: "Risks and issues",
    practice: "Processes and templates",
  },
  outcomes: {
    all: "All lessons",
    worked: "Worked",
    failed: "Failed",
    mixed: "Mixed",
  },
  statuses: {
    all: "All statuses",
    proposed: "Proposed",
    accepted: "Accepted",
    superseded: "Superseded",
    rejected: "Rejected",
  },
  provider: {
    rules: "Rules",
    gemini: "Gemini",
    groq: "Groq",
    openai: "OpenAI",
  },
  source: {
    seed: "Sample library",
    upload: "Upload",
    drive: "Google Drive",
    notion: "Notion",
  },
  type: {
    project_doc: "Project doc",
    decision: "Decision",
    lesson: "Lesson learned",
    risk: "Risk",
    process: "Process",
    template: "Template",
  },
  fields: {
    title: "Title",
    status: "Status",
    date: "Date",
    owner: "Owner",
    rationale: "Rationale",
    outcome: "Outcome",
    context: "Context",
    recommendation: "Recommendation",
    likelihood: "Likelihood",
    impact: "Impact",
    mitigation: "Mitigation",
  },
  weekQuiet: "Quiet week in the library",
  lessonsSub: "From live project work",
  acceptedSub: "Accepted in the log",
  undated: "Undated",
  modelNote: "Studio rules",
  readDraft: "Read the draft, then approve it.",
  waiting: "Waiting for approval",
  sent: "Sent",
  recorded: "Recorded in the demo",
  close: "Close",
  homeAsk: "Ask the archive",
  viewDocument: "View document",
  syncAdded: "New notes",
  alreadyFiled: "Already in the library",
  categorised: "Categorised",
  project: "Project",
  industry: "Industry",
  client: "Client",
  filterProject: "Filter by project",
  apiTitle: "Library API",
  answeredWith(provider: ProviderId) {
    const name = copy.provider[provider] ?? copy.provider.rules;
    return `Answered with ${name}.`;
  },
} as const;

export const sampleQuestions = [
  "Why did Keel replace SMS codes with passkeys?",
  "What did Harbor learn from the public consultation?",
  "What should we do before a Folio Press package is published?",
  "Which telematics vendor did Aster choose?",
  "What did the Orchard outage teach the team?",
  "How does Marlow Studio write a decision log?",
];

export const team = [
  { name: "Amara Cole", role: "Delivery", initials: "AC" },
  { name: "Jonah Ellis", role: "Product", initials: "JE" },
  { name: "Priya Shah", role: "Design", initials: "PS" },
  { name: "Elias Ward", role: "Engineering", initials: "EW" },
  { name: "Noor Haddad", role: "Research", initials: "NH" },
  { name: "Samira Quaye", role: "Programme", initials: "SQ" },
];

export function weekLabel(count: number): string {
  if (count <= 0) return copy.weekQuiet;
  if (count === 1) return "1 added this week";
  return `${count} added this week`;
}

export function industryLabel(count: number): string {
  if (count === 1) return "Across 1 industry";
  return `Across ${count} industries`;
}

export function acceptedLabel(count: number): string {
  if (count === 1) return "1 accepted";
  return `${count} accepted`;
}

export function categorisedWith(provider: ProviderId): string {
  return `Categorised with ${copy.provider[provider]}.`;
}

export function typeLabel(type: DocType): string {
  return copy.type[type];
}

export function statusLabel(status: DecisionStatus): string {
  return copy.statuses[status];
}

export function outcomeLabel(outcome: LessonOutcome): string {
  return copy.outcomes[outcome];
}

export function sourceLabel(source: SourceKind): string {
  return copy.source[source];
}

export function draftStatusLabel(status: DraftStatus): string {
  if (status === "sent") return copy.sent;
  if (status === "recorded") return copy.recorded;
  return copy.waiting;
}

export function countPhrase(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
