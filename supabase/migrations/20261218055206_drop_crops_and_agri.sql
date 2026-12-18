-- Feature cleanup, stage 2 (owner's yes "Delete करा", 2026-12-17): DukaanSathi is a marketing app for every kind
-- of shop, so the farm-only parts are removed. Backup taken first (project files, dukaansathi-backup-2026-12-17).
-- 1. Farmers' crops and crop reminders (competitor features stage 29 / 31).
drop table if exists public.customer_crops;
drop table if exists public.crop_reminder_steps;
drop function if exists public.customer_crops_guard();
drop function if exists public.customer_crops_limit();
drop function if exists public.crop_reminder_steps_limit();
-- 2. Smart Crop Saathi knowledge base (paused 2026-12-16; created outside main from branch smart-crop-saathi-phase2).
drop table if exists public.agri_expert_approvals;
drop table if exists public.agri_banned_pesticides;
drop table if exists public.agri_pesticide_checks;
drop table if exists public.agri_fertigation_doses;
drop table if exists public.agri_recommendations;
drop table if exists public.agri_crop_stages;
drop table if exists public.agri_crop_varieties;
drop table if exists public.agri_crops;
drop table if exists public.agri_sources;
