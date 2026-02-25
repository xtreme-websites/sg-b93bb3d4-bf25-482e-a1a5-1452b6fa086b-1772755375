# Implementation Roadmap

## Phase 1: Foundation & Database (Essential)
- [ ] **Enable Supabase**: Connect the project to the database.
- [ ] **Schema Setup**: Create the `brand_profiles` table.
- [ ] **Environment Variables**: Configure OpenAI API keys and Webhook secrets.

## Phase 2: The Core Engine (Backend)
- [ ] **Scraper Utility**: Build the function to fetch clean text from a URL.
- [ ] **AI Analyzer**: Implement the OpenAI call to transform raw text -> Brand DNA JSON.
- [ ] **Webhook Receiver**: Create the API route `/api/webhooks/init-dna` to accept requests from WordPress.

## Phase 3: The Dashboard (Frontend)
- [ ] **DNA Editor Component**: A form/table interface using `react-hook-form` and Shadcn UI.
- [ ] **Preview View**: Display the structured data clearly.
- [ ] **Magic Link Access**: Implement the logic to load a profile based on a URL token.

## Phase 4: Integration & Polish
- [ ] **Sync Webhook**: Build the logic to send data back to FluentCRM upon approval.
- [ ] **Agent Context Page**: Create the optimized read-only text view for other AI agents.
- [ ] **Testing**: Verify the full flow from WP Form -> Email -> Next.js -> Approval.

## NEXT STEP:
**Enable Supabase** to begin Phase 1.