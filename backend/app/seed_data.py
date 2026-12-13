"""Seed meetings. `scale` stretches the transcript timestamps so short sample
transcripts behave like realistic 25-45 minute meetings in the player.
Chapters / action items reference transcript lines by 0-based index."""

MEETINGS = [
 {
  "title": "Q1 Product Roadmap Planning", "days_ago": 1, "hour": 10, "platform": "Zoom", "scale": 4,
  "participants": ["Sarah Chen", "Marcus Lee", "Priya Patel", "Daniel Kim"],
  "tags": ["roadmap", "planning", "product"],
  "transcript": """
[00:05] Sarah Chen: Alright, let's get started. Thanks everyone for joining. Today we need to lock the Q1 roadmap and agree on what ships before the March launch.
[00:22] Marcus Lee: Sounds good. I've looked at the backlog and I think we can realistically fit three major features, not five.
[00:41] Sarah Chen: Agreed. The top three by customer demand are shared workspaces, the new analytics dashboard, and the mobile app redesign.
[01:10] Priya Patel: From a design standpoint the analytics dashboard is the furthest along. I already have high fidelity mockups ready for review.
[01:38] Daniel Kim: Marketing wants the analytics dashboard as the headline feature. Our research shows it's the number one request in churn surveys.
[02:15] Marcus Lee: The risk is the data pipeline. We need to migrate the events table before the dashboard can load in under two seconds, and that migration is about three weeks of work.
[03:02] Sarah Chen: Can we parallelize it? I'd like the pipeline work to start this week so design and frontend aren't blocked.
[03:30] Marcus Lee: Yes, I'll assign two engineers to the migration starting Monday. I'll send the technical plan by Wednesday.
[04:12] Priya Patel: For the mobile redesign, I need user research sessions first. I'll schedule five interviews with existing mobile users by next Friday.
[05:00] Daniel Kim: On the launch timeline, I need a feature freeze date to plan the campaign. Can we commit to February twenty-eighth?
[05:35] Sarah Chen: February twenty-eighth for feature freeze works. Shared workspaces will slip to Q2 if the migration runs long.
[06:20] Marcus Lee: That's a fair tradeoff. I'd rather ship two features solidly than three with bugs.
[07:05] Daniel Kim: I'll draft the launch messaging and share it with the team for feedback before the end of the month.
[07:50] Sarah Chen: Great. To summarize, analytics dashboard and mobile redesign are committed for Q1, shared workspaces is stretch. I'll update the roadmap document and circulate it today.
[08:30] Priya Patel: One more thing, we should add accessibility reviews to the definition of done for every feature.
[08:55] Sarah Chen: Good call, I'll add that to the process doc. Thanks everyone, talk next week.
""",
  "overview": "The team locked the Q1 roadmap: the analytics dashboard and mobile app redesign are committed, with shared workspaces as a stretch goal that may slip to Q2. The dashboard depends on a three-week events-table migration that starts Monday, and feature freeze was set for February 28.",
  "bullets": [
    "Three features were considered; capacity only supports two committed plus one stretch.",
    "Analytics dashboard is the headline launch feature, driven by churn-survey demand.",
    "Events table migration (about 3 weeks) is the main technical risk; two engineers start Monday.",
    "Mobile redesign begins with five user research interviews.",
    "Feature freeze is February 28; accessibility reviews join the definition of done.",
  ],
  "chapters": [("Priorities & scope", "Choosing which features fit into Q1 capacity.", 0),
               ("Analytics dashboard & data pipeline", "Design readiness and the events table migration risk.", 3),
               ("Mobile redesign research", "User interviews before design work begins.", 8),
               ("Launch timeline", "Feature freeze date and marketing messaging.", 9),
               ("Wrap-up & process", "Roadmap summary and accessibility reviews.", 13)],
  "actions": [("Send technical plan for the events table migration", "Marcus Lee", 2, 7, False),
              ("Schedule five mobile user research interviews", "Priya Patel", 7, 8, False),
              ("Draft launch messaging and share for feedback", "Daniel Kim", 14, 12, False),
              ("Update the roadmap document and circulate to the team", "Sarah Chen", 0, 13, True),
              ("Add accessibility reviews to the definition of done", "Sarah Chen", 5, 15, False)],
 },
 {
  "title": "Weekly Engineering Standup", "days_ago": 2, "hour": 9, "platform": "Google Meet", "scale": 3,
  "participants": ["Marcus Lee", "Aisha Rahman", "Tom Becker", "Priya Patel"],
  "tags": ["engineering", "standup"],
  "transcript": """
[00:04] Marcus Lee: Morning everyone, let's keep this quick. Aisha, do you want to start?
[00:12] Aisha Rahman: Sure. Last week I finished the authentication refactor and it's merged. This week I'm picking up the rate limiting work for the public API.
[00:48] Tom Becker: I'm still blocked on the staging environment. The deploy pipeline has been failing since Tuesday because of an expired certificate.
[01:15] Marcus Lee: I'll talk to DevOps today and get that certificate renewed. That should unblock you by this afternoon.
[01:40] Tom Becker: Great, thanks. Once that's fixed I'll finish the search indexing changes and open the pull request.
[02:10] Priya Patel: Quick design question, are we still planning to ship the new empty states this sprint?
[02:32] Aisha Rahman: They're in the backlog but I haven't started. I can pick them up after rate limiting if the specs are final.
[02:58] Priya Patel: The specs are final as of this morning. I'll attach the Figma links to the tickets.
[03:25] Marcus Lee: One more item, we had two production incidents last week. I want a short postmortem for the slow query one by Thursday.
[03:55] Tom Becker: I can write that up. It was the missing index on the notifications table, we've already added it.
[04:20] Marcus Lee: Perfect. Let's also add an alert for query latency so we catch this earlier next time.
[04:48] Aisha Rahman: I'll set up the latency alert in the monitoring dashboard once rate limiting is done.
[05:15] Marcus Lee: Alright, that's everything. Thanks team.
""",
  "overview": "A short standup covering the merged authentication refactor, a staging deploy blocked by an expired certificate, final specs for the new empty states, and follow-ups from last week's slow-query production incident.",
  "bullets": [
    "Authentication refactor is merged; rate limiting for the public API is next.",
    "Staging deploys fail because of an expired certificate; Marcus will get it renewed today.",
    "Empty-state designs are final and will be picked up after rate limiting.",
    "The slow query incident was caused by a missing index on the notifications table.",
    "A query latency alert will be added to catch similar issues earlier.",
  ],
  "chapters": [("Status updates", "Authentication refactor and rate limiting.", 0),
               ("Blockers", "Expired staging certificate blocks deploys.", 2),
               ("Design handoff", "Empty states specs are final.", 5),
               ("Incident follow-up", "Postmortem and latency alerting.", 8)],
  "actions": [("Get the expired staging certificate renewed with DevOps", "Marcus Lee", 0, 3, True),
              ("Attach Figma links for empty states to the tickets", "Priya Patel", 1, 7, False),
              ("Write the postmortem for the slow query incident", "Tom Becker", 3, 9, False),
              ("Set up a query latency alert in the monitoring dashboard", "Aisha Rahman", 10, 11, False)],
 },
 {
  "title": "Customer Discovery Call - Acme Corp", "days_ago": 4, "hour": 14, "platform": "Zoom", "scale": 4,
  "participants": ["Sarah Chen", "Jordan Ellis", "Rachel Wu"],
  "tags": ["customer", "discovery", "sales"],
  "transcript": """
[00:06] Sarah Chen: Thanks for making time today, Jordan and Rachel. I'd love to start by understanding how your team currently runs meetings and follows up afterward.
[00:25] Jordan Ellis: Sure. We have about forty people in sales and customer success, and everyone takes notes differently. Important details get lost constantly.
[00:58] Rachel Wu: Right, and action items end up scattered across email, Slack, and spreadsheets. Nobody has one place to look.
[01:30] Sarah Chen: That's a common pattern. How much time would you say the team spends on manual follow-up each week?
[01:52] Jordan Ellis: Roughly five hours per person. That's a huge cost when you multiply it across the team.
[02:25] Sarah Chen: Understood. What does an ideal outcome look like for you in the next quarter?
[02:48] Rachel Wu: Searchable transcripts, automatic summaries, and tasks that sync into Salesforce so our reps don't have to re-enter anything.
[03:30] Jordan Ellis: Security is also a big requirement. We need SOC 2 compliance and single sign-on before we can roll anything out.
[04:05] Sarah Chen: We have both. I'll send over our security documentation and the SSO setup guide after this call.
[04:40] Rachel Wu: Pricing is the other open question. Can you share what a plan for forty seats would look like?
[05:10] Sarah Chen: Absolutely. I'll put together a proposal with volume pricing and send it by Friday.
[05:45] Jordan Ellis: Perfect. We'd also like to run a two week pilot with the customer success team first.
[06:15] Sarah Chen: That makes sense. Let's schedule a pilot kickoff for the week after you've reviewed the proposal.
[06:40] Jordan Ellis: Sounds like a plan. Thanks, Sarah.
""",
  "overview": "Acme Corp's 40-person sales and customer success team loses roughly five hours per person each week to manual meeting follow-up. They want searchable transcripts, automatic summaries and Salesforce task sync, and need SOC 2 and SSO before rollout. Next steps are a 40-seat proposal and a two-week pilot.",
  "bullets": [
    "Notes and action items are scattered across email, Slack and spreadsheets.",
    "Manual follow-up costs about five hours per person every week.",
    "Must-haves: searchable transcripts, auto summaries, Salesforce task sync.",
    "Security requirements: SOC 2 compliance and single sign-on.",
    "A two-week pilot with the customer success team comes before full rollout.",
  ],
  "chapters": [("Current workflow & pain points", "How Acme handles meeting notes today.", 0),
               ("Goals & requirements", "Ideal outcome for next quarter.", 5),
               ("Security & pricing", "SOC 2, SSO and 40-seat pricing.", 7),
               ("Pilot plan", "Two-week pilot with customer success.", 11)],
  "actions": [("Send security documentation and SSO setup guide", "Sarah Chen", 1, 8, True),
              ("Send 40-seat proposal with volume pricing", "Sarah Chen", 3, 10, False),
              ("Confirm pilot participants from customer success", "Jordan Ellis", 7, 11, False),
              ("Schedule the pilot kickoff meeting", "Sarah Chen", 10, 12, False)],
 },
 {
  "title": "Marketing Campaign Kickoff", "days_ago": 6, "hour": 11, "platform": "Microsoft Teams", "scale": 4,
  "participants": ["Daniel Kim", "Olivia Martin", "Sarah Chen", "Priya Patel"],
  "tags": ["marketing", "campaign", "launch"],
  "transcript": """
[00:05] Daniel Kim: Welcome everyone. This is the kickoff for the analytics dashboard launch campaign. Let's align on goals, audience, and channels.
[00:30] Olivia Martin: Our main goal should be driving trial signups. I'd propose a target of two thousand new trials in the first month.
[01:05] Sarah Chen: That's ambitious but doable if we focus on existing users who haven't tried analytics yet.
[01:40] Daniel Kim: Agreed. Primary audience is operations managers at mid-size companies. Secondary is team leads who already use the product.
[02:15] Olivia Martin: For channels, I'd lead with email and LinkedIn ads, then add a webinar in week two.
[02:50] Priya Patel: I can design the email templates and the landing page. I'll need the final copy by the fifteenth.
[03:20] Daniel Kim: I'll have the messaging doc finished by the tenth so copy can start right after.
[03:55] Olivia Martin: Budget-wise, I'm requesting twenty thousand dollars for paid social. I'll submit the formal request to finance today.
[04:30] Sarah Chen: Let's make sure product can support a demo environment for the webinar. I'll check with Marcus about sample data.
[05:05] Daniel Kim: Good. We should also decide on a campaign name before we brief the agency.
[05:30] Olivia Martin: I like the idea of "See Your Whole Picture". It ties directly to the dashboard.
[06:00] Daniel Kim: Love it. Let's go with that as the working title. Thanks everyone.
""",
  "overview": "Kickoff for the analytics dashboard launch campaign targeting 2,000 new trials in the first month, aimed at operations managers at mid-size companies. The plan leads with email and LinkedIn ads and adds a webinar in week two, with a $20k paid social budget request and \"See Your Whole Picture\" as the working campaign name.",
  "bullets": [
    "Goal: 2,000 new trial signups in the first month after launch.",
    "Primary audience is operations managers; secondary is existing team leads.",
    "Channels: email and LinkedIn ads first, then a webinar in week two.",
    "Budget request of $20,000 for paid social goes to finance.",
    "Working campaign title: \"See Your Whole Picture\".",
  ],
  "chapters": [("Goals & audience", "Trial signup target and who we are talking to.", 0),
               ("Channels & creative", "Email, LinkedIn, webinar and design needs.", 4),
               ("Budget & logistics", "Paid social budget and webinar demo data.", 7),
               ("Campaign naming", "Choosing a working title before briefing the agency.", 9)],
  "actions": [("Finish the messaging doc", "Daniel Kim", 5, 6, False),
              ("Submit $20k paid social budget request to finance", "Olivia Martin", 0, 7, True),
              ("Design email templates and the landing page", "Priya Patel", 12, 5, False),
              ("Check with Marcus about demo environment sample data", "Sarah Chen", 4, 8, False)],
 },
 {
  "title": "Candidate Interview - Senior Backend Engineer", "days_ago": 8, "hour": 16, "platform": "Google Meet", "scale": 5,
  "participants": ["Marcus Lee", "Laura Brooks", "Neha Gupta"],
  "tags": ["interview", "hiring", "engineering"],
  "transcript": """
[00:05] Laura Brooks: Hi Neha, welcome. I'm Laura from the people team and Marcus is our engineering lead. Thanks for joining.
[00:25] Neha Gupta: Thank you both, happy to be here.
[00:40] Marcus Lee: Let's start with your background. Can you walk us through your most recent role?
[01:00] Neha Gupta: Sure. For the past four years I've been a backend engineer at a logistics startup, building event-driven services in Python and Go that process about ten million events a day.
[01:50] Marcus Lee: Interesting. How did you handle scaling the ingestion pipeline?
[02:15] Neha Gupta: We moved from a single Postgres writer to Kafka with partitioned consumers, and added idempotency keys so retries were safe. Latency dropped by sixty percent.
[03:05] Marcus Lee: That's a great result. How do you approach debugging a production incident?
[03:30] Neha Gupta: I start with metrics and traces to narrow the blast radius, roll back if needed, then write a blameless postmortem with concrete follow-ups.
[04:20] Laura Brooks: Tell us about a time you disagreed with a teammate on a technical decision.
[04:50] Neha Gupta: We debated microservices versus a modular monolith. I proposed a prototype for both and we chose using data, which ended up being the monolith.
[05:40] Marcus Lee: Love that. Do you have any questions for us?
[06:00] Neha Gupta: Yes, how is the team structured and what does on-call look like?
[06:25] Marcus Lee: We have squads of five with a weekly rotation, and on-call is compensated. I'll send you details on that.
[06:55] Laura Brooks: Next steps are a system design round with the team. I'll email you available times by tomorrow.
[07:15] Neha Gupta: Wonderful, thank you both.
""",
  "overview": "First-round interview with Neha Gupta for the Senior Backend Engineer role. She has four years of experience building event-driven Python and Go services at ten million events per day, cut ingestion latency by 60% by moving to Kafka, and described a data-driven approach to technical disagreements and incident response.",
  "bullets": [
    "Four years of backend experience at a logistics startup with Python and Go.",
    "Scaled ingestion from a single Postgres writer to partitioned Kafka consumers with idempotency keys.",
    "Incident approach: metrics and traces first, roll back, blameless postmortem.",
    "Resolved an architecture disagreement by prototyping both options and using data.",
    "Next step is a system design round with the team.",
  ],
  "chapters": [("Introductions", "Welcome and panel introductions.", 0),
               ("Technical experience", "Event-driven systems, Kafka and incident response.", 2),
               ("Behavioral questions", "Handling technical disagreements.", 8),
               ("Candidate questions & next steps", "Team structure, on-call and the system design round.", 10)],
  "actions": [("Email Neha available times for the system design round", "Laura Brooks", 1, 13, False),
              ("Send on-call compensation details to Neha", "Marcus Lee", 2, 12, False),
              ("Submit interview feedback to the hiring committee", "Marcus Lee", 1, 6, False)],
 },
 {
  "title": "Sales Pipeline Review", "days_ago": 12, "hour": 15, "platform": "Zoom", "scale": 3,
  "participants": ["Chris Morgan", "Olivia Martin", "Daniel Kim", "Sarah Chen"],
  "tags": ["sales", "pipeline", "forecast"],
  "transcript": """
[00:05] Chris Morgan: Let's review the pipeline. We're at three point two million in qualified opportunities against a four million target for the quarter.
[00:35] Olivia Martin: The gap is mostly in mid-market. Enterprise is on track but mid-market conversion dropped from twenty-two to seventeen percent.
[01:10] Chris Morgan: Do we know why it dropped?
[01:25] Daniel Kim: From the lost-deal notes, the top reason is pricing confusion. Prospects can't tell the difference between the team and business plans.
[02:00] Sarah Chen: We can simplify the pricing page and add a comparison table. I'll work with design on it this week.
[02:40] Chris Morgan: Good. What about the large deals closing this month?
[03:00] Olivia Martin: Three deals worth about nine hundred thousand total. Two are in legal review and one is waiting on a security questionnaire.
[03:40] Chris Morgan: I'll follow up with legal on the two contracts and push for signatures by month end.
[04:15] Daniel Kim: I can fast-track the security questionnaire with our compliance team. Should be done in two days.
[04:50] Chris Morgan: Great. Forecast call is Thursday, so please update your opportunities in the CRM before then.
[05:20] Olivia Martin: Will do. I'll also add notes on the risk level for each deal.
[05:45] Chris Morgan: Thanks all. Let's reconvene next week.
""",
  "overview": "Pipeline stands at $3.2M of a $4M quarterly target. Enterprise is on track, but mid-market conversion fell from 22% to 17% mainly due to pricing confusion between plans. Three deals worth about $900K are closing this month, and the team will update the CRM ahead of Thursday's forecast call.",
  "bullets": [
    "Qualified pipeline is $3.2M against a $4M target.",
    "Mid-market conversion dropped from 22% to 17%; enterprise is on track.",
    "Top lost-deal reason is confusion between the Team and Business plans.",
    "Three large deals (~$900K) are in legal review or awaiting a security questionnaire.",
    "CRM updates with risk notes are due before Thursday's forecast call.",
  ],
  "chapters": [("Pipeline overview", "Current pipeline vs quarterly target.", 0),
               ("Mid-market conversion", "Why conversion dropped and how to fix pricing clarity.", 1),
               ("Closing large deals", "Status of three deals closing this month.", 5),
               ("Forecast prep", "CRM hygiene before the forecast call.", 9)],
  "actions": [("Simplify the pricing page and add a plan comparison table", "Sarah Chen", 7, 4, False),
              ("Follow up with legal on the two pending contracts", "Chris Morgan", 3, 7, False),
              ("Fast-track the security questionnaire with compliance", "Daniel Kim", 2, 8, True),
              ("Update CRM opportunities with risk notes before the forecast call", "Olivia Martin", 3, 10, False)],
 },
]

COMMENTS = [  # (meeting index, segment idx, author, text)
    (0, 5, "Sarah Chen", "Let's add the migration risk to the weekly status report."),
    (0, 9, "Daniel Kim", "Confirmed with the events team, Feb 28 works for the campaign."),
    (2, 4, "Alex Morgan", "Great stat to reuse in the Acme proposal."),
]
