-- Phase 10 — Lite launch, part 2 of 2 (owner's decisions 2026-12-11). Applied after the app that writes the finish
-- mark through setup_mark_finished() is live, right before LITE_MODE=on.
--
-- 1. Owners can no longer write the finish mark (business_setup.completed_at) themselves: it keeps the Lite | Pro
--    switch for good (decision 4), so only the server writes it, after checking the setup is really complete.
-- 2. Lite starts: owners who already have posts or a paid plan keep the Pro switch (decision 16).

-- ---------------------------------------------------------------------------
-- 1. Finish mark: server-only
-- ---------------------------------------------------------------------------

revoke insert (completed_at), update (completed_at) on public.business_setup from authenticated;

comment on column public.business_setup.completed_at is
  'When the owner saw "सगळं तयार!" (keeps the Lite | Pro switch). Written only by setup_mark_finished(). Setup complete itself is computed, never stored.';

-- ---------------------------------------------------------------------------
-- 2. Lite starts: active owners keep the Pro switch
-- ---------------------------------------------------------------------------

select public.grant_pro_switch_to_active_owners();
