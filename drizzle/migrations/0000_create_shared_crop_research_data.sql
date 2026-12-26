CREATE TABLE public.crop_research_data (
  slug text PRIMARY KEY CHECK (slug IN ('rice', 'wheat', 'maize', 'soybean', 'sugarcane')),
  lifecycle jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(lifecycle) = 'array' AND jsonb_array_length(lifecycle) > 0),
  feeding_schedule jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(feeding_schedule) = 'array'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.crop_research_data TO anon, authenticated;
GRANT ALL ON public.crop_research_data TO service_role;

ALTER TABLE public.crop_research_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shared crop research is readable" ON public.crop_research_data
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Shared crop research can be added" ON public.crop_research_data
  FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Shared crop research can be updated" ON public.crop_research_data
  FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);