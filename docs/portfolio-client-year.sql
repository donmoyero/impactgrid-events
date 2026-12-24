-- Run once in Supabase > SQL editor. Adds the optional client and year shown under each portfolio card.
alter table public.portfolio_categories add column if not exists client text;
alter table public.portfolio_categories add column if not exists year text;
