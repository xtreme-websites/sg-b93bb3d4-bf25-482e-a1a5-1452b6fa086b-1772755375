# Technical Architecture & Integration Strategy

## 1. System Overview

```mermaid
graph LR
    WP[WordPress / Fluent Forms] -->|Submit URL| UA[Uncanny Automator]
    UA -->|Webhook (POST)| NEXT_API[Next.js API Route]
    NEXT_API -->|Queue Job| AI[AI Analysis Engine]
    AI -->|Save Profile| SUPA[(Supabase DB)]
    NEXT_API -->|Return Edit URL| UA
    UA -->|Email Link| CLIENT[Client]
    CLIENT -->|Edit & Approve| NEXT_UI[Next.js Dashboard]
    NEXT_UI -->|Webhook (Sync)| FLUENT[FluentCRM]
```

## 2. Data Models (Supabase)

### Table: `brand_profiles`
| Column | Type | Description |
|os|---|---|
| `id` | UUID | Primary Key |
| `user_email` | Text | Link to WP User |
| `wp_user_id` | Text | External ID from WP |
| `website_url` | Text | The source URL |
| `dna_json` | JSONB | The structured brand data |
| `status` | Enum | `pending`, `draft`, `approved` |
| `access_token` | Text | Secure token for magic link access |
| `created_at` | Timestamp | |

## 3. API Routes

### A. Inbound (From Automator)
`POST /api/webhooks/init-dna`
- **Auth**: API Key (Stored in WP Automator headers).
- **Body**: `{ email, url, wp_id }`
- **Action**: Initiates scraping, creates DB record, returns `{ edit_url }`.

### B. Outbound (To FluentCRM)
`POST [Fluent_Webhook_URL]`
- **Trigger**: User clicks "Approve" in Dashboard.
- **Body**: `{ wp_id, dna_summary_text, status: "approved", view_link }`

### C. Context (For AI Agents)
`GET /dna/[id]/agent-context`
- **Format**: Plain Text / Markdown (Optimized for LLM Context Windows).
- **Content**: "This is the brand profile for [Name]. Their core value is..."

## 4. AI & Scraping Stack
-   **Scraper**: `cheerio` or `puppeteer` (server-side) to fetch HTML.
-   **LLM Integration**: OpenAI API (`gpt-4o-mini` or similar) via Vercel AI SDK.
-   **Prompt Engineering**: Strict JSON schema output enforcement to ensure the "Table Mode" works reliably.

## 5. Security
-   **Magic Links**: The "Edit" URL will contain a signed JWT or a high-entropy random token (`/dna/edit?token=xyz...`). This allows clients to edit without creating a separate account on this platform.
-   **CORS**: Restricted to your WP domain and internal API calls.