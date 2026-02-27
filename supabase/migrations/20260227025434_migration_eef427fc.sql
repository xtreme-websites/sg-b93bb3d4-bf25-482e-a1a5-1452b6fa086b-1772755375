ALTER TABLE brand_profiles 
ALTER COLUMN hours_of_operation TYPE text USING (hours_of_operation->>'summary');

ALTER TABLE brand_profiles
ADD COLUMN services_detailed jsonb DEFAULT '[]'::jsonb;