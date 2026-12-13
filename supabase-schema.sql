-- Run this in your Supabase SQL Editor to enable live portfolio persistence + media storage

create table if not exists public.portfolio_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Create public storage bucket for profile & project media
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;
