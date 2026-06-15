# You Don’t Know You — Enterprise Version Specification

## 1. Product Overview

The enterprise version of **You Don’t Know You (YDKY)** transforms the existing consumer self-discovery application into a business-facing talent insight platform.

The current product is a personal psychological assessment app where an individual takes a visual illusion test, uploads handwriting, receives AI-generated character/personality cards, and can compare compatibility with friends.

The enterprise version changes the core user model.

Instead of a personal user taking the test for themselves, an organization admin invites employees or candidates to complete the assessment. The employee/candidate only completes the assessment flow. The admin sees the results, manages participants, and eventually uses the dashboard to understand team fit, role fit, hiring needs, and workforce composition.

The long-term goal is to help organizations place people in roles and teams where they are most likely to succeed and create value.

---

## 2. Existing Application Summary

### Current App Name

You Don’t Know You
Also referred to as Mind Quest / Brain Traits Collector.

### Current Description

An AI-powered psychological assessment application that combines:

* Visual illusion cognitive tests
* Brain dominance scoring
* AI handwriting analysis
* Character card generation
* Social compatibility and synergy reports
* AI life coach functionality

### Current Repository

Repository: `https://github.com/robomentorai/ydkyteams`

This repository is already a fresh fork/copy of the original consumer app and should now be treated as the dedicated enterprise product repository.

### Current Tech Stack

Frontend:

* React 19
* React Router v7
* TailwindCSS v3.4
* Framer Motion
* Three.js / React Three Fiber
* Recharts

Backend:

* Python
* Flask 2.3.2
* Supabase PostgreSQL
* Clerk authentication
* Vercel deployment

AI / External APIs:

* OpenAI API
* Google Generative AI / Gemini
* Mem0AI

Current important files:

* `main.py`
* `database.py`
* `llm_integration.py`
* `coach_service.py`
* `illusions_data.json`
* `frontend/src/App.jsx`
* `frontend/src/components/Dashboard.jsx`
* `frontend/src/components/UnifiedHandwritingFlow.jsx`
* `frontend/src/components/ComparativeAnalysisPage.jsx`
* `frontend/src/hooks/useBackendUser.js`
* `vercel.json`
* `requirements.txt`
* `frontend/package.json`

---

## 3. Repository and Deployment Assumptions

This repository should be treated as the enterprise version of the application.

The coding agent should not preserve the original consumer app as a separate parallel experience. Existing code may be reused, refactored, renamed, or removed as needed to create the enterprise product.

The enterprise app should be deployed separately from the original consumer app.

Expected deployment target:

* `teams.yourdomain.com`

The implementation should not hardcode the final domain. It should support configuration through environment variables.

A new Supabase project/database is recommended for the enterprise version so enterprise data remains isolated from the original consumer application.

---

## 4. Enterprise Product Vision

The enterprise version is an organization-based assessment and people analytics platform.

Admins or managers can invite people to complete the assessment. Participants may be:

* Existing employees
* New hires
* Candidates / potential hires

The participant completes the test and handwriting upload. They do not see the personal dashboard or full results in Phase 1.

The admin sees participant results inside a business dashboard. Over time, the dashboard should help answer:

* Is this person a good fit for their current role?
* Is this person a good fit for a potential role?
* How well might this person work with existing teammates?
* What team composition patterns exist?
* Are there departments with personality or communication imbalances?
* Should the organization hire, move, or support someone differently?
* Where might this person create the most value for the organization?

The product should be framed as a decision-support tool, not an automated employment decision system.

---

## 5. Product Safety and Positioning

Because this product may be used in hiring, onboarding, and employee evaluation, the app must not claim to make final employment decisions.

Use language like:

* “Decision-support”
* “Talent insight”
* “Role-fit indicators”
* “Team compatibility insights”
* “Manager guidance”
* “Workplace assessment”
* “Human-reviewed recommendations”

Avoid language like:

* “AI decides who to hire”
* “AI determines if someone is bad”
* “AI predicts exactly how long someone will stay”
* “This person should be fired”
* “This person should not be hired”

The app should include clear consent language before participants begin the assessment.

---

## 6. Phase Plan

This spec includes the full product direction, but the coding agent should implement **Phase 1 only**.

### Phase 1 — Enterprise Admin MVP

Primary goal:

Admin can invite employees/candidates, participants can complete the assessment, and admin can view their results.

Phase 1 must include:

* Enterprise-only landing/admin experience
* Manual first admin setup
* Admin authentication using Clerk
* Organization/workspace model
* Admin dashboard shell
* Invite center
* Invite token-based participant flow
* Participant type: `candidate` or `employee`
* Optional participant metadata:

  * Department
  * Location
  * Role
  * Tags
* Assessment-only participant experience
* Existing illusion test reused
* Existing handwriting upload / AI analysis reused
* No participant result dashboard
* Thank-you page after submission
* Admin can view completed participant results
* Admin can track invite and assessment status

Phase 1 should not fully implement:

* Billing
* SAML / enterprise SSO
* Advanced team analytics
* AI role-fit recommendations
* Hiring/staffing suggestions
* Report exports
* Deep compatibility engine
* Department health scoring
* Upgrade plans
* Multi-admin management beyond basic RBAC

Static placeholders or disabled UI sections for future features are acceptable.

---

### Phase 2 — Enterprise Insights Dashboard

Future phase. Do not fully implement in Phase 1.

Phase 2 should add:

* Team analytics
* Department-level insights
* Team compatibility
* Employee-to-employee comparison
* AI-generated manager insights
* Prompt changes for workplace interpretation
* Team balance analysis
* Candidate vs employee interpretation differences
* Recent activity based on generated insights
* Search over employees and insights

Possible insight categories:

1. CSAT / Customer Experience Fit
2. Employee Happiness / Retention Support
3. Team Synergy
4. Hiring / Staffing Suggestions

---

### Phase 3 — Role and Responsibility Matching

Future phase. Do not fully implement in Phase 1.

Phase 3 should add:

* Admin-created roles
* Job descriptions
* Responsibility mapping
* Team structures
* Role-fit analysis
* Best-fit role suggestions
* Mismatch warnings
* Team composition recommendations
* Candidate-vs-team comparison

Example use case:

A Dairy Queen manager has roles like cashier, drive-thru, server, ice cream prep, shift lead, and customer support. The manager invites employees or candidates to complete the assessment. The system helps the manager understand who may be best suited for each role and how well different team members may work together.

---

## 7. User Roles

### Admin

The admin is the main authenticated enterprise user.

Admin can:

* Log into the enterprise dashboard
* View organization dashboard
* Create invites
* Copy invite links
* Send invite emails if implemented
* Assign invite metadata
* View participant list
* Filter participants
* View participant results
* Manage basic tags
* See high-level overview metrics

Phase 1 can assume the first admin is created manually.

### Employee / Candidate

The employee/candidate is an assessment participant.

Participant can:

* Open invite link
* Confirm email/name
* Accept consent
* Take illusion test
* Upload handwriting
* Submit assessment
* See thank-you page

Participant cannot:

* Access admin dashboard
* View their full results
* View other participants
* Log back into a dashboard
* Manage account settings

Participant does not need Clerk authentication in Phase 1.

Invite token + email is enough.

---

## 8. Enterprise App Routing

The enterprise app should be the primary experience in this repository.

Suggested routes:

### Admin Routes

* `/login`
* `/admin`
* `/admin/overview`
* `/admin/invites`
* `/admin/employees`
* `/admin/employees/:participantId`
* `/admin/insights`
* `/admin/reports`
* `/admin/settings`

### Participant Routes

* `/assessment/:inviteToken`
* `/assessment/:inviteToken/start`
* `/assessment/:inviteToken/question`
* `/assessment/:inviteToken/handwriting`
* `/assessment/:inviteToken/complete`

Optional fallback routes:

* `/`

  * Redirect to `/login` or enterprise landing page.
* `/invalid-invite`

  * Show expired/invalid invite message.

---

## 9. Phase 1 User Flows

### 9.1 Admin Login Flow

1. Admin visits enterprise app.
2. Admin signs in using Clerk.
3. Backend verifies admin exists in enterprise admin table.
4. If admin is valid, redirect to `/admin/overview`.
5. If user is authenticated but not an admin, show access denied.

Phase 1 may manually seed the first admin by Clerk ID or email.

---

### 9.2 Admin Creates Invite

1. Admin opens Invite Center.
2. Admin clicks “Create Invite.”
3. Admin enters:

   * Name, optional
   * Email
   * Participant type: candidate or employee
   * Department, optional
   * Location, optional
   * Role, optional
   * Tags, optional
4. System creates secure invite token.
5. Invite status is set to `pending`.
6. Admin can:

   * Copy invite link
   * Send invite email if email sending is implemented
7. Invite appears in invite list.

Required invite statuses:

* `pending`
* `opened`
* `started`
* `completed`
* `expired`
* `cancelled`

---

### 9.3 Participant Opens Invite

1. Participant opens invite link.
2. System validates invite token.
3. If token is invalid, expired, cancelled, or already completed, show appropriate message.
4. Participant sees enterprise assessment landing page.

Landing page should say something like:

“You have been invited by [Organization Name] to complete a workplace assessment.”

The page should show:

* Organization name
* Participant email if prefilled
* Assessment overview
* Consent notice
* Start button

Participant must acknowledge that results will be shared with the organization admin.

---

### 9.4 Participant Completes Assessment

1. Participant starts assessment.
2. Participant completes the existing illusion test.
3. No teaser page should appear.
4. Participant continues directly to handwriting upload.
5. Participant uploads handwriting sample.
6. Backend runs existing AI analysis / card generation logic.
7. Results are stored under participant and organization.
8. Invite status becomes `completed`.
9. Participant sees thank-you page.

Thank-you copy:

“Thank you for completing the assessment. Your submission has been received and shared with the organization administrator. They will follow up with next steps if needed.”

Participant should not see their results in Phase 1.

---

### 9.5 Admin Views Results

1. Admin opens Employees page.
2. Admin sees participant table.
3. Admin filters by:

   * Candidate vs employee
   * Status
   * Department
   * Location
   * Role
   * Tags
4. Admin opens participant detail page.
5. Admin sees:

   * Basic participant information
   * Assessment status
   * Completion date
   * Brain dominance score
   * Persona/archetype
   * Character cards
   * Handwriting analysis summary
   * Raw JSON if useful for debugging/admin view

---

## 10. UI / UX Requirements

### 10.1 Overall Visual Direction

The enterprise version should keep the dark purple YDKY visual identity but should feel more like a B2B dashboard.

Use the provided dashboard mockup as the design direction.

The tone should shift from playful self-discovery to professional people analytics.

Current consumer language to remove or avoid:

* “Reveal My Hidden Self”
* “You don’t know you”
* “AI Life Coach”
* “Discover yourself”
* “Shared with friends”
* “Your people”
* “See how you match with anyone”
* “Personal coach”

Enterprise wording should use:

* “Workplace assessment”
* “Talent insights”
* “Team profile”
* “Employee assessment”
* “Candidate assessment”
* “Organization dashboard”
* “Participant results”
* “Team analytics”
* “Assessment completed”

---

### 10.2 Admin Dashboard Layout

The admin dashboard should have a left sidebar and main content area.

Sidebar sections:

Platform:

* Overview
* Team Analytics
* Employees
* Insights

Management:

* Invite Center
* Reports
* Settings

Footer:

* Organization name
* Plan/seats placeholder
* Upgrade button can be placeholder/disabled in Phase 1

Top bar:

* Current page title
* Date/month optional
* Search bar placeholder
* Notification icon placeholder
* Admin profile dropdown

---

### 10.3 Overview Page

Phase 1 overview should include real data where easy and placeholders where future logic is needed.

Required overview cards/sections:

1. Persona Distribution

   * Count participants by archetype/persona
   * Show chart if data available
   * Can use Recharts

2. Company Brain Balance

   * Average logic vs intuition / left vs right score across completed participants

3. Recent Activity

   * Invite created
   * Invite opened
   * Assessment started
   * Assessment completed

4. Quick Actions

   * Invite employees to profile
   * View employee list
   * Explore insights, disabled or placeholder

5. Department Health

   * Phase 1 may show simple department completion cards
   * Advanced health scoring should be placeholder only

---

### 10.4 Invite Center

Invite Center is a core Phase 1 feature.

Required UI:

* Create invite button
* Invite list/table
* Status badges
* Copy invite link
* Optional resend button if email is implemented
* Cancel invite button
* Filters by status and participant type

Create invite form fields:

* Email
* Name, optional
* Participant type:

  * Candidate
  * Existing employee
* Department, optional
* Location, optional
* Role, optional
* Tags, optional
* Expiration date, optional

---

### 10.5 Employees Page

The Employees page is admin-facing. It should not reuse the current personal user dashboard.

Required columns:

* Name
* Email
* Type: candidate or employee
* Department
* Location
* Role
* Tags
* Status
* Completion date
* Persona/archetype
* Brain balance
* Actions

Actions:

* View details
* Copy invite link for incomplete participants
* Cancel invite if not completed

Filters:

* Type
* Status
* Department
* Location
* Role
* Tags

---

### 10.6 Participant Detail Page

The participant detail page should show the admin a structured result view.

Required sections:

1. Header

   * Name
   * Email
   * Candidate/employee type
   * Status
   * Department/location/role/tags

2. Assessment Summary

   * Completed date
   * Brain dominance score
   * Persona/archetype
   * Key tags

3. Character Cards

   * Personality card
   * Character card
   * Growth card

4. Handwriting Analysis Summary

   * Strengths
   * Traits
   * Possible workplace interpretation
   * Raw analysis summary

5. Phase 2 Placeholder

   * Role fit insights
   * Team fit insights
   * Compatibility recommendations

---

### 10.7 Participant Assessment Landing Page

This replaces the current consumer landing page.

Required content:

* Organization name
* “You have been invited to complete a workplace assessment”
* Approximate time required
* What the assessment includes:

  * Short visual assessment
  * Handwriting upload
* Consent notice
* Start assessment button

Example copy:

“You have been invited by [Organization Name] to complete a workplace assessment. This assessment includes a short visual exercise and a handwriting upload. Your results will be shared with the organization administrator for workplace insight, onboarding, hiring-support, or team-fit review.”

---

### 10.8 Participant Thank-You Page

After completion, show only a completion message.

Do not show results.

Example copy:

“Thank you for completing the assessment. Your submission has been received and shared with the organization administrator. They will follow up with next steps if needed.”

---

## 11. Database Requirements

A new Supabase database/project is recommended.

The database should support organization-scoped enterprise usage.

### 11.1 Suggested Tables

#### organizations

Stores enterprise organizations.

Fields:

* `id` UUID primary key
* `name` text not null
* `slug` text unique
* `created_at` timestamp
* `updated_at` timestamp

---

#### enterprise_admins

Stores admins who can access the dashboard.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `clerk_id` text unique
* `email` text
* `name` text
* `role` text default `admin`
* `created_at` timestamp
* `updated_at` timestamp

Allowed roles for Phase 1:

* `admin`

Future roles:

* `owner`
* `manager`
* `viewer`

---

#### enterprise_invites

Stores invites created by admins.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `created_by_admin_id` UUID references enterprise_admins(id)
* `token` text unique not null
* `email` text not null
* `name` text
* `participant_type` text not null
* `department` text
* `location` text
* `role_title` text
* `tags` JSONB or text array
* `status` text not null default `pending`
* `opened_at` timestamp
* `started_at` timestamp
* `completed_at` timestamp
* `expires_at` timestamp
* `cancelled_at` timestamp
* `created_at` timestamp
* `updated_at` timestamp

Allowed `participant_type` values:

* `candidate`
* `employee`

Allowed `status` values:

* `pending`
* `opened`
* `started`
* `completed`
* `expired`
* `cancelled`

---

#### assessment_participants

Stores participant records tied to invites.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `invite_id` UUID references enterprise_invites(id)
* `email` text not null
* `name` text
* `participant_type` text
* `department` text
* `location` text
* `role_title` text
* `tags` JSONB or text array
* `status` text default `invited`
* `created_at` timestamp
* `updated_at` timestamp

Allowed `status` values:

* `invited`
* `opened`
* `started`
* `completed`

---

#### enterprise_assessment_sessions

Stores assessment progress and illusion test answers.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `participant_id` UUID references assessment_participants(id)
* `invite_id` UUID references enterprise_invites(id)
* `session_id` text unique
* `illusion_answers` JSONB
* `brain_result` JSONB
* `left_brain_score` numeric
* `right_brain_score` numeric
* `archetype` text
* `status` text default `started`
* `started_at` timestamp
* `completed_at` timestamp
* `created_at` timestamp
* `updated_at` timestamp

---

#### enterprise_character_cards

Stores AI-generated cards.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `participant_id` UUID references assessment_participants(id)
* `assessment_session_id` UUID references enterprise_assessment_sessions(id)
* `personality_card` JSONB
* `character_card` JSONB
* `growth_card` JSONB
* `raw_cards_json` JSONB
* `created_at` timestamp
* `updated_at` timestamp

---

#### enterprise_personality_analysis

Stores raw AI handwriting analysis.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `participant_id` UUID references assessment_participants(id)
* `assessment_session_id` UUID references enterprise_assessment_sessions(id)
* `analysis_json` JSONB
* `raw_llm_response` text
* `model_provider` text
* `model_name` text
* `created_at` timestamp

---

#### enterprise_activity_log

Stores dashboard activity events.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `actor_admin_id` UUID references enterprise_admins(id), nullable
* `participant_id` UUID references assessment_participants(id), nullable
* `invite_id` UUID references enterprise_invites(id), nullable
* `event_type` text not null
* `event_message` text not null
* `metadata` JSONB
* `created_at` timestamp

Example event types:

* `invite_created`
* `invite_opened`
* `assessment_started`
* `assessment_completed`
* `invite_cancelled`

---

#### enterprise_tags

Optional for Phase 1. If simple JSON tags are easier, this can wait.

Fields:

* `id` UUID primary key
* `organization_id` UUID references organizations(id)
* `name` text not null
* `tag_type` text
* `created_at` timestamp

Example `tag_type` values:

* `department`
* `location`
* `role`
* `custom`

---

## 12. Backend API Requirements

The backend currently uses Flask in `main.py` with Supabase logic in `database.py`.

Phase 1 should add enterprise routes while reusing assessment, scoring, and AI generation logic where possible.

### 12.1 Admin Auth Routes

#### `GET /api/enterprise/admin/me`

Returns current admin profile based on Clerk auth.

Response:

* admin id
* organization id
* name
* email
* role
* organization name

If authenticated Clerk user is not an enterprise admin, return 403.

---

### 12.2 Invite Routes

#### `POST /api/enterprise/invites`

Create invite.

Requires admin auth.

Request body:

* email
* name, optional
* participant_type
* department, optional
* location, optional
* role_title, optional
* tags, optional
* expires_at, optional

Response:

* invite id
* token
* invite URL
* status

---

#### `GET /api/enterprise/invites`

List invites for admin organization.

Supports filters:

* status
* participant_type
* department
* location
* role
* tag

---

#### `GET /api/enterprise/invites/:inviteId`

Get invite details.

---

#### `POST /api/enterprise/invites/:inviteId/cancel`

Cancel invite if not completed.

---

#### `POST /api/enterprise/invites/:inviteId/resend`

Optional Phase 1 if email sending exists. Otherwise return not implemented or hide button.

---

### 12.3 Public Participant Invite Routes

These routes do not require Clerk auth. They require a valid invite token.

#### `GET /api/enterprise/assessment/:token`

Validate invite token and return safe invite details.

Response:

* organization name
* participant email
* participant name
* participant type
* status
* whether invite is valid
* whether invite is completed
* whether invite is expired

Do not return admin-only data.

---

#### `POST /api/enterprise/assessment/:token/opened`

Mark invite as opened.

---

#### `POST /api/enterprise/assessment/:token/start`

Create or update participant and assessment session.

Request body:

* email confirmation
* name, optional
* consent accepted boolean

Response:

* participant id
* session id
* first question

---

#### `GET /api/enterprise/assessment/:token/question`

Return current illusion question.

---

#### `POST /api/enterprise/assessment/:token/answer`

Submit illusion answer.

Reuse existing test scoring where possible.

---

#### `POST /api/enterprise/assessment/:token/handwriting`

Upload handwriting image and run AI analysis.

Must:

* Validate token
* Store result under organization and participant
* Generate character cards
* Mark assessment completed
* Mark invite completed
* Log activity

---

#### `GET /api/enterprise/assessment/:token/status`

Return participant assessment status.

---

### 12.4 Admin Participant Routes

#### `GET /api/enterprise/participants`

List participants for admin organization.

Supports filters:

* status
* participant_type
* department
* location
* role
* tags

---

#### `GET /api/enterprise/participants/:participantId`

Return full participant details and assessment results.

Must enforce organization access.

---

### 12.5 Admin Overview Routes

#### `GET /api/enterprise/overview`

Returns dashboard summary.

Response should include:

* total participants
* completed assessments
* pending invites
* started assessments
* persona distribution
* average brain balance
* department completion summary
* recent activity

---

### 12.6 Activity Routes

#### `GET /api/enterprise/activity`

Returns recent activity for organization.

---

## 13. Frontend Requirements

### 13.1 Refactor Goal

The existing frontend can be reused, but should be refactored into enterprise-specific pages.

The coding agent should avoid relying on the fragile current `currentState` string/localStorage flow from the consumer app for enterprise routing.

Use route-based navigation instead.

Recommended page/component structure:

```text
frontend/src/
  enterprise/
    components/
      EnterpriseLayout.jsx
      Sidebar.jsx
      Topbar.jsx
      StatCard.jsx
      StatusBadge.jsx
      InviteForm.jsx
      ParticipantTable.jsx
    pages/
      AdminLogin.jsx
      OverviewPage.jsx
      InviteCenterPage.jsx
      EmployeesPage.jsx
      ParticipantDetailPage.jsx
      InsightsPage.jsx
      ReportsPage.jsx
      SettingsPage.jsx
      AssessmentLandingPage.jsx
      AssessmentTestPage.jsx
      AssessmentHandwritingPage.jsx
      AssessmentCompletePage.jsx
    hooks/
      useEnterpriseAdmin.js
      useInviteToken.js
      useEnterpriseApi.js
```

Existing components that may be reused:

* Illusion test UI
* Handwriting upload flow
* Loading states
* Character card rendering
* Chart components
* Visual styling utilities

Components to replace or heavily rewrite:

* Landing page
* Results/sneak peek page
* Dashboard personal profile framing
* Connections/friend invite UI
* Coach tab
* Settings privacy sharing

---

### 13.2 Admin Dashboard Pages

Required Phase 1 pages:

1. Overview
2. Invite Center
3. Employees
4. Participant Detail
5. Settings shell

Future placeholder pages:

1. Team Analytics
2. Insights
3. Reports

These placeholder pages should clearly show “Coming soon” or disabled future functionality.

---

### 13.3 Participant Pages

Required Phase 1 pages:

1. Assessment Landing
2. Consent / Start
3. Illusion Test
4. Handwriting Upload
5. Thank You

Do not include:

* Consumer landing page
* Profile sneak peek
* Signup wall
* User dashboard
* Coach tab
* Connections tab

---

## 14. AI / Prompt Requirements

Phase 1 may reuse current AI handwriting and character card generation logic.

However, generated text should be suitable for admin viewing, not direct personal coaching.

Current “life coach” framing should be removed from enterprise UI.

Prompt changes can be minimal in Phase 1, but the system should avoid writing as if it is speaking directly to the participant.

Preferred framing:

* “This participant appears to…”
* “Potential workplace strengths…”
* “Possible support areas…”
* “Communication tendencies…”
* “Role-fit considerations…”

Avoid:

* “You are…”
* “Your hidden self…”
* “Your life coach recommends…”
* “Your people…”

Phase 2 can add deeper enterprise prompts.

---

## 15. Consent and Legal Copy Requirement

Participant must see consent language before starting.

Suggested copy:

“You have been invited by [Organization Name] to complete a workplace assessment. This assessment includes a short visual exercise and a handwriting upload. Your responses, uploaded handwriting sample, AI-generated analysis, and resulting profile may be visible to the organization administrator for workplace insight, onboarding, hiring-support, or team-fit review.

This tool is intended to support human decision-making and should not be used as the sole basis for hiring, firing, compensation, promotion, or disciplinary decisions.”

Required checkbox:

“I understand and agree to complete this assessment and share my results with [Organization Name].”

Participant cannot start unless checkbox is selected.

---

## 16. Security and Access Control

Phase 1 security requirements:

* Admin routes require Clerk authentication.
* Backend must verify Clerk user is listed in `enterprise_admins`.
* Admins can only access data for their own organization.
* Participant routes require valid invite token.
* Invite tokens must be unguessable.
* Expired/cancelled/completed invites should not allow duplicate submissions unless explicitly allowed.
* Participant results must never be returned from public invite validation endpoint.
* Participant should not be able to access admin endpoints.
* Do not expose Supabase service keys to frontend.
* Do not log sensitive handwriting uploads or full LLM responses to frontend console.

---

## 17. Environment Variables

Expected environment variables:

Frontend:

* `VITE_CLERK_PUBLISHABLE_KEY`
* `VITE_API_BASE_URL`
* `VITE_ENTERPRISE_BASE_URL`

Backend:

* `SUPABASE_URL`
* `SUPABASE_SERVICE_ROLE_KEY`
* `CLERK_SECRET_KEY`
* `OPENAI_API_KEY`
* `GOOGLE_API_KEY`
* `MEM0_API_KEY`, if still used
* `ENTERPRISE_BASE_URL`
* `INVITE_TOKEN_SECRET`, if token signing is used

Do not commit secrets.

---

## 18. Data Migration / Setup

Since this is a fresh enterprise repository, the coding agent should provide SQL migrations or setup instructions for the new Supabase database.

Required setup:

1. Create new Supabase project.
2. Create enterprise tables.
3. Seed one organization.
4. Seed one admin user by Clerk ID or email.
5. Configure backend environment variables.
6. Deploy to enterprise domain/subdomain.

Manual first admin setup is acceptable for Phase 1.

---

## 19. Acceptance Criteria — Phase 1

Phase 1 is complete when all of the following are true.

### Admin

* Admin can sign in with Clerk.
* Non-admin Clerk users cannot access dashboard.
* Admin can view enterprise dashboard.
* Admin can create invite for candidate or employee.
* Admin can copy invite link.
* Admin can view invite list and statuses.
* Admin can view participant list.
* Admin can filter participants by status and type.
* Admin can open completed participant detail page.
* Admin can view participant assessment results.

### Participant

* Participant can open invite link without Clerk login.
* Invalid/expired/cancelled invite shows a clear error.
* Participant sees enterprise assessment landing page.
* Participant accepts consent before starting.
* Participant completes illusion test.
* Participant uploads handwriting.
* AI analysis/card generation runs.
* Participant sees thank-you page.
* Participant does not see results.
* Participant does not get dashboard access.

### Data

* Invite is stored in Supabase.
* Participant is stored in Supabase.
* Assessment session is stored in Supabase.
* Brain dominance result is stored.
* AI analysis is stored.
* Character cards are stored.
* Invite status updates correctly:

  * pending
  * opened
  * started
  * completed
* Activity log records key events.

### UI

* Consumer landing page is no longer the primary enterprise entry.
* Admin dashboard uses B2B layout.
* Employee/candidate flow uses enterprise wording.
* No personal “life coach” framing appears in Phase 1 participant flow.
* No teaser page appears between test and handwriting upload.

### Security

* Admin data is organization-scoped.
* Public invite routes do not leak results.
* Participant cannot view admin pages.
* Admin cannot view another organization’s data.

---

## 20. Non-Goals for Phase 1

Do not implement these fully in Phase 1:

* SAML / SSO
* Billing or paid plans
* Multiple organizations self-signup
* Multi-admin invite management
* Advanced RBAC
* Team synergy reports
* Role-fit recommendations
* Hiring recommendations
* CSAT prediction
* Employee happiness prediction
* Retention prediction
* Reports export
* Advanced search
* Department health scoring
* Compatibility leaderboard
* Employee-facing dashboard
* Employee result sharing

Placeholders are acceptable only if they do not block the core invite-to-result flow.

---

## 21. Implementation Order for Coding Agent

Recommended implementation order:

1. Review existing repo structure.
2. Identify reusable assessment, scoring, upload, and AI generation code.
3. Create enterprise database schema/migrations.
4. Add enterprise database methods in `database.py`.
5. Add admin auth verification.
6. Add enterprise invite APIs.
7. Add participant invite validation APIs.
8. Add participant assessment APIs.
9. Add admin participant/result APIs.
10. Build frontend enterprise layout.
11. Build admin overview page.
12. Build invite center.
13. Build participant assessment landing page.
14. Reuse/refactor illusion test for invite flow.
15. Reuse/refactor handwriting upload for invite flow.
16. Build thank-you page.
17. Build employees table.
18. Build participant detail page.
19. Add activity log.
20. Test end-to-end flow.
21. Clean up consumer-only routes/components that are no longer needed.
22. Document setup and environment variables.

---

## 22. Testing Plan

Manual test cases:

### Admin Access

* Admin can log in and access dashboard.
* Non-admin cannot access dashboard.
* Logged-out user redirects to login.

### Invite Flow

* Admin creates candidate invite.
* Admin creates employee invite.
* Invite link can be copied.
* Invite appears as pending.
* Opening invite changes status to opened.
* Starting assessment changes status to started.
* Completing assessment changes status to completed.

### Participant Flow

* Participant opens valid link.
* Participant cannot start without consent.
* Participant completes test.
* Participant uploads handwriting.
* Participant sees thank-you page.
* Participant cannot access result page.

### Result Flow

* Admin sees completed participant.
* Admin opens participant detail.
* Brain score appears.
* Character cards appear.
* Analysis appears.
* Department/location/role/tags appear.

### Invalid States

* Invalid token shows error.
* Expired invite shows error.
* Cancelled invite shows error.
* Completed invite cannot be resubmitted unless intentionally allowed.
* Missing handwriting upload shows validation error.
* LLM parsing failure shows recoverable admin/participant error.

---

## 23. Future Product Roadmap Context

The following roadmap is included for context only.

The coding agent should not implement these fully in Phase 1.

### Phase 2

* Advanced team analytics
* AI-generated organization insights
* Employee-to-employee compatibility
* Department-level summaries
* Persona distribution insights
* Team balance warnings
* Manager-facing recommendations
* Search and filtering improvements

### Phase 3

* Role creation
* Job description ingestion
* Role-fit comparison
* Candidate-to-role scoring
* Employee reassignment suggestions
* Team composition planning
* Staffing and hiring recommendations

### Later Phases

* SAML / enterprise SSO
* Billing
* Multi-organization onboarding
* Advanced RBAC
* Audit logs
* Exportable reports
* API access
* HRIS integrations
* Slack/Teams integrations

---

## 24. Final Instruction to Coding Agent

Implement Phase 1 only.

The goal is to create a working enterprise MVP where:

1. Admin logs in.
2. Admin creates invite.
3. Employee/candidate opens invite without login.
4. Employee/candidate completes assessment.
5. Employee/candidate sees thank-you page.
6. Admin sees completed result in dashboard.

Prioritize correctness, clean data modeling, access control, and end-to-end functionality over advanced analytics or visual polish.

The current consumer app can be refactored aggressively because this repository is now dedicated to the enterprise version.
