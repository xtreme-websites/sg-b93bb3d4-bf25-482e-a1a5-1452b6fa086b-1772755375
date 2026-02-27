-- Add Company Info fields
ALTER TABLE brand_profiles
ADD COLUMN IF NOT EXISTS short_description text,
ADD COLUMN IF NOT EXISTS long_description text,
ADD COLUMN IF NOT EXISTS about_us_text text,
ADD COLUMN IF NOT EXISTS process_description text,
ADD COLUMN IF NOT EXISTS years_experience integer,
ADD COLUMN IF NOT EXISTS projects_completed integer,
ADD COLUMN IF NOT EXISTS legal_business_name text,
ADD COLUMN IF NOT EXISTS company_ein text,
ADD COLUMN IF NOT EXISTS business_type text,
ADD COLUMN IF NOT EXISTS satisfaction_guarantee_text text,
ADD COLUMN IF NOT EXISTS awards_partnerships text[],
ADD COLUMN IF NOT EXISTS company_additional_info text;

-- Add Contact Info fields
ALTER TABLE brand_profiles
ADD COLUMN IF NOT EXISTS business_email text,
ADD COLUMN IF NOT EXISTS business_phone text,
ADD COLUMN IF NOT EXISTS business_opening_date date,
ADD COLUMN IF NOT EXISTS business_category text,
ADD COLUMN IF NOT EXISTS business_secondary_categories text[],
ADD COLUMN IF NOT EXISTS business_name_address_changed boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS name_address_change_details text,
ADD COLUMN IF NOT EXISTS hours_of_operation jsonb,
ADD COLUMN IF NOT EXISTS service_areas text[],
ADD COLUMN IF NOT EXISTS social_profiles jsonb,
ADD COLUMN IF NOT EXISTS payment_methods text[],
ADD COLUMN IF NOT EXISTS contact_form_fields text[],
ADD COLUMN IF NOT EXISTS contact_additional_info text;

-- Add Audience Info fields
ALTER TABLE brand_profiles
ADD COLUMN IF NOT EXISTS audience_questions jsonb;

COMMENT ON COLUMN brand_profiles.hours_of_operation IS 'JSON: {monday: "9am-5pm", tuesday: "10am-7pm", ...}';
COMMENT ON COLUMN brand_profiles.social_profiles IS 'JSON: {facebook: "url", instagram: "url", twitter: "url", ...}';
COMMENT ON COLUMN brand_profiles.audience_questions IS 'JSON: [{question: "...", answer: "..."}, ...]';