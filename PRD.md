# Product Requirements Document (PRD): Xtreme Brand DNA Engine

## 1. Executive Summary
The **Xtreme Brand DNA Engine** is an AI-powered micro-application designed to streamline the onboarding process for digital marketing clients. Instead of tedious manual forms, the system autonomously crawls a client's existing website to extract, analyze, and structure their "Brand DNA" (Identity, Tone, Services, USP). This data is presented in an interactive dashboard for client validation and is made accessible to other AI agents via API/Links.

## 2. Integration Context
- **Primary Platform**: WordPress (Client Area, FluentCRM, Fluent Boards).
- **Automation Hub**: Uncanny Automator.
- **Engine (This App)**: Next.js + Supabase + AI.
- **Role**: The Next.js app acts as the "Intelligence Layer" that processes raw URLs and returns structured strategic data.

## 3. User Flows

### A. The "Extraction" Flow (Triggered by Automation)
1.  **Trigger**: User submits a simple form in WordPress (Field: `Website URL`).
2.  **Handoff**: Uncanny Automator triggers a Webhook to the Next.js Engine (Payload: `URL`, `User Email`, `WP_User_ID`).
3.  **Processing**:
    - Engine receives request.
    - Scraper fetches Homepage + About Page.
    - AI Agent analyzes content and extracts the "Brand DNA Schema".
    - Engine creates a new `Brand Profile` record in Supabase with status `Draft`.
4.  **Notification**: Engine returns a unique `Edit Link` to Uncanny Automator.
5.  **Delivery**: Uncanny Automator emails the `Edit Link` to the client (or redirects them if synchronous).

### B. The "Validation" Flow (Client Interaction)
1.  **Access**: Client clicks the `Edit Link`.
2.  **Interface**: Client lands on the Next.js Dashboard (No login required if using secure magic links, or simple Auth).
3.  **Review**: Client sees their Brand DNA in a structured "Table Mode" (Editable fields).
4.  **Refinement**: Client edits incorrect inferences (e.g., corrects "Target Audience" or "Core Values").
5.  **Approval**: Client clicks "Save & Approve".
6.  **Sync**:
    - Profile status updates to `Approved`.
    - Webhook fires back to FluentCRM to update the contact (e.g., adds tag `Brand DNA Ready`, saves summary to custom field).

### C. The "Agent Access" Flow (Internal/External Usage)
1.  **Access**: Admin or API requests the `Agent Context Link` (e.g., `/api/dna/[id]/context`).
2.  **Output**: Returns a highly optimized, token-efficient text/JSON summary of the brand.
3.  **Usage**: This URL is pasted into ChatGPT, Claude, or other agents to "prime" them before generating creative assets.

## 4. Core Features

### 4.1 Brand DNA Schema (The Data)
The AI will be prompted to extract:
-   **Company Name & Tagline**
-   **Mission Statement**
-   **Core Services** (List)
-   **Target Audience** (Demographics/Psychographics)
-   **Brand Voice/Tone** (e.g., Professional, Playful, Authoritative)
-   **Unique Selling Proposition (USP)**
-   **Key Keywords/Topics**
-   **Color Palette** (Hex codes, if detectable)

### 4.2 Dashboard UI
-   **Split View**: Website preview (Iframe) vs. Data Table.
-   **Smart Fields**: Text areas with "Regenerate" buttons for individual sections.
-   **Export Options**: Copy to Clipboard, Download JSON/PDF.

## 5. Non-Functional Requirements
-   **Performance**: Extraction process should handle timeouts gracefully (background processing recommended for large sites).
-   **Security**: `Edit Links` must be cryptographically secure (Signed URLs) to prevent unauthorized access to client data.
-   **Scalability**: Database must handle multiple profiles per user (e.g., a client with multiple businesses).