-- The picture that spins on the loading screen is chosen in Admin › System Settings
-- (system_settings.loader_icon: auto | logo | christmas | newyear | valentine |
-- chinese_new_year | songkran | loy_krathong | halloween). The screen shows before
-- anyone has signed in, so this one row — a picture's name, nothing private — may
-- be read by anon as well; system_settings is otherwise admins-only.
DROP POLICY IF EXISTS "Anyone may read the loading screen picture" ON public.system_settings;
CREATE POLICY "Anyone may read the loading screen picture" ON public.system_settings
    FOR SELECT TO anon, authenticated
    USING (key = 'loader_icon');

-- `auto` follows the calendar (Christmas tree 1–26 Dec, fireworks until 3 Jan, …).
INSERT INTO public.system_settings (key, value, description)
VALUES ('loader_icon', '"auto"'::jsonb, 'Loading screen picture: auto, logo or a festival')
ON CONFLICT (key) DO NOTHING;
