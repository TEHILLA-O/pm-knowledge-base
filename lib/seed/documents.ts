export type SeedDocument = {
  filename: string;
  date: string;
  text: string;
};

export const SEED_DOCUMENTS: SeedDocument[] = [
  {
    filename: "keel-passkeys.md",
    date: "2026-02-18",
    text: `# Decision: Passkeys replace SMS codes

Keel is the retail onboarding project for Meridian Bank. The studio replaced SMS codes with passkeys as the primary sign in.

## Decision

Title: Passkeys replace SMS codes
Status: accepted
Date: 12 Feb 2026
Owner: Amara Cole
Rationale: SMS codes failed for customers who travel and for people who changed phone numbers. Passkeys sit on the devices customers already carry, and they remove a support queue that grew every holiday.

The team agreed to make passkeys the primary sign in before the summer release. SMS codes stay as a fallback for 90 days, then the bank will review the remaining volume.

## Decision

Title: SMS codes as the only sign in factor
Status: superseded
Date: 3 Jun 2025
Owner: Elias Ward
Rationale: The first release used SMS codes because the bank already had the gateway. Travel, number changes, and SIM swap complaints made that choice too brittle for a retail bank.

This decision is superseded by passkeys. The gateway stays in place only for the fallback window.`,
  },
  {
    filename: "keel-pilot-lesson.md",
    date: "2026-03-04",
    text: `# Lesson: Pilot passkeys in one city first

The Manchester pilot for Keel, the Meridian Bank onboarding project, ran for four weeks before any national plan.

## Lesson

Title: Pilot passkeys in one city first
Outcome: worked
Date: 2 Mar 2026
Owner: Noor Haddad
Context: Manchester branch staff could sit with customers who had never used a passkey. The support team saw the real failure, which was a confusing system prompt, not the cryptography.
Recommendation: Keep the next rollout inside one region until branch staff can explain the prompt without a script. Do not switch the whole bank on the same morning.

What we learned is that a calm colleague at the counter teaches the pattern faster than another tooltip.`,
  },
  {
    filename: "keel-risks.md",
    date: "2026-03-12",
    text: `# Risk register: Keel onboarding risks

Open risks for Keel, the Meridian Bank retail onboarding project, as of March 2026.

## Risk

Title: Customers abroad cannot receive SMS codes
Likelihood: high
Impact: high
Mitigation: Passkeys are now the primary sign in. SMS stays only as a short term fallback, and the support desk tracks how often that fallback is used.
Owner: Elias Ward

## Risk

Title: Passkey prompts differ by phone vendor
Likelihood: medium
Impact: medium
Mitigation: Test the happy path on the two phone platforms the bank supports, and keep the Manchester script updated when a vendor changes the prompt.
Owner: Priya Shah`,
  },
  {
    filename: "lumen-discovery.md",
    date: "2026-03-20",
    text: `# Discovery notes: Lumen clinic scheduling

Lumen is the scheduling project for Northshore Health. These notes come from twelve clinic visits and twenty patient interviews.

Patients do not experience the clinic as separate books. They experience a waiting room. When one clinician runs late, the board still shows other names moving, and people assume the clinic has forgotten them.

Staff want one queue they can trust. They do not want a tool that asks them to rebalance six calendars during a busy morning.

The language on the waiting room screen is doing as much work as the timetable. People asked what delayed meant in minutes, and they asked who to speak to if the delay grew.

Research for Lumen points to a single clinic queue, plain language on the board, and a named person when the wait passes twenty minutes.`,
  },
  {
    filename: "lumen-queue-decision.md",
    date: "2026-04-09",
    text: `# Decision: One queue for the whole clinic

Lumen serves Northshore Health. Scheduling will use one queue for the clinic instead of a private book per clinician.

## Decision

Title: One queue for the whole clinic
Status: accepted
Date: 8 Apr 2026
Owner: Jonah Ellis
Rationale: Patients watch the waiting room, not a personal calendar. Separate books hid delays and made the board look arbitrary. One queue lets the coordinator move the next person to the first free clinician.

The clinic keeps clinician preferences as a soft signal, not as a wall. A patient who must see a named clinician can still be pinned.`,
  },
  {
    filename: "lumen-language-lesson.md",
    date: "2026-04-24",
    text: `# Lesson: Plain language on the waiting room board

Lumen learned this during interviews at Northshore Health.

## Lesson

Title: Say the wait in minutes and name a person
Outcome: worked
Date: 22 Apr 2026
Owner: Noor Haddad
Context: The board said delayed and people filled the silence with worry. When the board said about 15 minutes and named the coordinator, questions at the desk dropped.
Recommendation: Write waiting room status in minutes, and always name the person a patient can speak to. Avoid status words that sound like a system.

What we learned is that plain language is part of the service, not a coat of paint at the end.`,
  },
  {
    filename: "harbor-ia.md",
    date: "2026-06-16",
    text: `# Discovery notes: Harbor permits information architecture

Harbor is the permits portal for the City of Grayhaven. Residents apply for home works, shopfront changes, and street use.

The current site groups content by the department that owns it. Residents group the same task by the thing they are trying to do. A porch and a cafe awning should not force two different mental models if both are a change to the front of a building.

Status labels inside the council were accurate to the case system and opaque to applicants. Referred meant a specialist had the file. Applicants heard that the application was in trouble.

The information architecture for Harbor should follow the resident task first, and show the department second. Status language needs a plain sentence beside the official code.`,
  },
  {
    filename: "harbor-consultation-lesson.md",
    date: "2026-10-12",
    text: `# Lesson: Public consultation changed the status language

Harbor held three open sessions with Grayhaven residents and local builders.

## Lesson

Title: Official status codes need a plain sentence
Outcome: mixed
Date: 9 Oct 2026
Owner: Priya Shah
Context: Builders wanted the official code because it matches the emails they already file. Residents wanted a sentence. The first design picked one audience and frustrated the other.
Recommendation: Show the official status and a plain sentence together. Test both with a builder and a first time applicant before release.

The consultation worked as a listening exercise and failed as a hunt for a single perfect word. Harbor needs both layers.`,
  },
  {
    filename: "harbor-access-risk.md",
    date: "2026-10-20",
    text: `# Risk register: Harbor accessibility risks

Accessibility risks for Harbor, the Grayhaven permits portal.

## Risk

Title: Status changes are only shown by colour
Likelihood: high
Impact: high
Mitigation: Every status uses text, not colour alone. The plain sentence is in the accessibility name of the badge, and a screen reader test is part of the release checklist.
Owner: Samira Quaye

## Risk

Title: PDF advice packs are not readable
Likelihood: medium
Impact: high
Mitigation: Advice that residents must follow is published as HTML. PDF remains a print copy, not the only copy.
Owner: Samira Quaye`,
  },
  {
    filename: "vesper-brief.md",
    date: "2026-09-02",
    text: `# Brief: Vesper loyalty for Solstice Hotels

Vesper is the loyalty programme for Solstice Hotels. Guests earn points on stays, dining, and spa visits.

The brand team wants the programme to feel like a host, not a spreadsheet. Finance wants breakage they can forecast. Guest research says people forget points that vanish without a warning, and they forgive expiry when the warning is early and kind.

Open questions are the expiry window, the name of the top tier, and whether dining points and stay points should sit in one purse.

This brief is the starting point. It is not a decision.`,
  },
  {
    filename: "vesper-expiry-decision.md",
    date: "2026-11-19",
    text: `# Decision: Points expire after 24 months

Vesper is considering expiry for the Solstice Hotels loyalty programme.

## Decision

Title: Points expire after 24 months with two warnings
Status: proposed
Date: 19 Nov 2026
Owner: Amara Cole
Rationale: Finance can forecast breakage at 24 months. Guest research accepts expiry when a warning arrives at 90 days and again at 30 days. A silent loss feels like a trick and a host should not play tricks.

This is proposed, not accepted. Brand review still has to approve the warning copy before the decision is final.`,
  },
  {
    filename: "vesper-brand-process.md",
    date: "2026-09-18",
    text: `# Process: Brand review before a Vesper release

Use this process before any guest facing change to Vesper, the Solstice Hotels loyalty programme.

## Steps

1. Write the guest sentence first. If the sentence sounds like a ledger, start again.
2. Check the sentence against the loyalty brief and the latest decision log.
3. Ask brand to review the words, the tier names, and the warning timing.
4. Record the outcome in the decision log, including a rejection.
5. Only then book the release.

Brand review is a gate, not a decoration. Vesper does not ship guest copy that brand has not seen.`,
  },
  {
    filename: "orchard-checkout-decision.md",
    date: "2026-09-03",
    text: `# Decision: Guest checkout stays

Orchard is the grocery checkout for Greenlane Markets.

## Decision

Title: Guest checkout stays on Orchard
Status: accepted
Date: 2 Sep 2026
Owner: Jonah Ellis
Rationale: Forcing an account before payment added a step on the busiest path in the shop. Guest checkout keeps the basket moving. Accounts are offered after payment, when the order number is already a reason to return.

The team will not hide guest checkout behind a quiet link. It sits beside account sign in.`,
  },
  {
    filename: "orchard-incident-lesson.md",
    date: "2026-08-19",
    text: `# Lesson: The Saturday checkout outage

Orchard, the Greenlane Markets checkout, failed on a Saturday morning in August.

## Lesson

Title: A price file can empty the basket
Outcome: failed
Date: 18 Aug 2026
Owner: Elias Ward
Context: A bad price file published at 07:10. The checkout treated a missing price as a hard error and cleared baskets instead of holding the last known price. Saturday is the busiest morning in the shops.
Recommendation: Hold the last known price when a file is late or invalid, and page a person before the customer sees an empty basket. Rehearse this failure on a Thursday, not on a Saturday.

The outage failed customers in a visible way. The team learned to fail softly on price data and to practice the failure while the shops are quiet.`,
  },
  {
    filename: "aster-weekly.md",
    date: "2026-11-14",
    text: `# Weekly update: Aster fleet visibility

Aster is the fleet project for Calder Logistics. This note covers the week ending 14 Nov 2026.

Depots in Leeds and Bristol now send a location every minute. The board shows a vehicle as quiet after ten minutes of silence, which is what dispatchers asked for.

The telematics vendor decision is recorded separately. This update is only the picture of the week.

Dispatchers still want a plain reason when a vehicle goes quiet, such as a tunnel, a yard with a weak signal, or a device that is off. That copy is the next design task.`,
  },
  {
    filename: "aster-vendor-decision.md",
    date: "2026-10-16",
    text: `# Decision: Telematics vendor for Aster

Aster compared three telematics vendors for Calder Logistics.

## Decision

Title: Choose Northsignal for telematics
Status: accepted
Date: 15 Oct 2026
Owner: Samira Quaye
Rationale: Northsignal already covered the Leeds and Bristol depots, offered a read only feed the studio can shape, and did not require Calder to replace devices that still have two years of life. The cheaper bid could not show a yard with a weak signal without guessing.

The studio will keep the feed boring and stable. Aster owns the board. The vendor owns the devices.`,
  },
  {
    filename: "paperlane-template.md",
    date: "2026-07-08",
    text: `# Template: Editorial checklist before publishing

Paperlane is the editorial system for Folio Press. Use this checklist before a package goes to the reader.

## Checklist

Title: Editorial checklist before publishing
* The headline matches the brief in plain language.
* Sources are named, including interviews.
* The legal read is booked before the package is called final.
* Every figure has a text alternative.
* The editor on duty has signed the package in Paperlane.
* The draft stayed in the system. It was not exported to a side file.

This template is the gate for Folio Press. A package that skips a line is not ready.`,
  },
  {
    filename: "paperlane-drafts-decision.md",
    date: "2026-07-22",
    text: `# Decision: Drafts stay inside Paperlane

Folio Press was losing versions to side files. Paperlane is the editorial system that holds them.

## Decision

Title: Drafts stay inside Paperlane
Status: accepted
Date: 21 Jul 2026
Owner: Jonah Ellis
Rationale: Side files created two sources of truth. Editors could not see which version the legal read had used. Paperlane keeps the draft, the comments, and the sign off in one place.

Export remains possible for print, after the editor on duty has signed the package.`,
  },
  {
    filename: "solace-research.md",
    date: "2026-10-28",
    text: `# Research notes: Solace staff wellbeing

Solace is the staff wellbeing project for Brightpath Schools. These notes come from conversations with teachers and school office staff.

People will talk about workload with a person they trust. They will not do that in a mandatory survey that feels like an inspection.

The most useful question was small. What would make next week lighter? It opened practical answers. A long form about mood scores did not.

Staff asked for an opt in conversation, a private note, and a promise that the head sees themes rather than names.

This research is the input for the opt in lesson. It is not itself a decision.`,
  },
  {
    filename: "solace-opt-in-lesson.md",
    date: "2026-11-06",
    text: `# Lesson: Opt in beats a mandatory survey

Solace tested two ways to hear from Brightpath Schools staff.

## Lesson

Title: Opt in conversations beat a mandatory survey
Outcome: worked
Date: 5 Nov 2026
Owner: Noor Haddad
Context: A mandatory survey produced short, careful answers and a few jokes in the free text. An opt in conversation with a promise that names stay private produced specific ideas about next week.
Recommendation: Invite, do not compel. Report themes to the head, never names. Keep the question small enough to answer on a tired afternoon.

What we learned is that wellbeing data is only useful when people believe it will not be used against them.`,
  },
  {
    filename: "studio-decision-process.md",
    date: "2026-01-15",
    text: `# Process: How Marlow Studio writes a decision log

This is the studio practice for every live project at Marlow Studio.

## Steps

1. Write the decision while the room still remembers the argument, not a week later.
2. Give it a title a new teammate can understand without the deck.
3. Name the owner, the date, and the status. Status is proposed, accepted, superseded, or rejected.
4. Write the rationale in sentences. Include the option you did not pick and why.
5. Link the lesson later if the decision teaches something. Do not hide a lesson inside the rationale.
6. If a new decision replaces an old one, mark the old one superseded. Do not delete it.

A decision log is a memory the whole studio can consult. Chat is not that memory.`,
  },
  {
    filename: "studio-closeout-template.md",
    date: "2026-01-16",
    text: `# Template: Project closeout checklist

Use this template when a Marlow Studio project closes or pauses.

## Checklist

Title: Project closeout checklist
* The decision log is current, including rejected options.
* Lessons learned are written with an outcome of worked, failed, or mixed.
* Open risks are either closed or handed to a named owner.
* Documents live in the library, not only in a personal drive.
* The client has the plain language summary, not only the slide deck.
* Access for people who left the project is removed.

Closeout is part of the work. A project without this checklist is not finished.`,
  },
];
