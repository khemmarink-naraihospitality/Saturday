-- The dates "Follow the calendar" uses for the loading screen picture are set in
-- Admin › System Settings (system_settings.loader_icon_schedule, a jsonb object
-- of month-day ranges per festival). Like loader_icon, the screen shows before
-- sign-in, so anon may read this row too; nothing private is in it.
DROP POLICY IF EXISTS "Anyone may read the loading screen picture" ON public.system_settings;
CREATE POLICY "Anyone may read the loading screen picture" ON public.system_settings
    FOR SELECT TO anon, authenticated
    USING (key IN ('loader_icon', 'loader_icon_schedule'));
