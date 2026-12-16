-- NHG for everyone (user request 16-Dec-2026: every user on the NHG theme by default).
--
-- Every account is switched to NHG (palette id 'narai') and a new account starts on it
-- (handle_new_user does not name ui_theme, so the column default decides). Saturday is
-- still a choice in Profile Settings › Theme and More › Theme, so a person can go back
-- to it afterwards. Each account's previous choice is kept in
-- backup.profiles_ui_theme_20261216 (the backup schema is not exposed to the API).
--
-- The browser keeps its own copy of the palette (localStorage 'theme-storage', drawn
-- before the profile loads); useThemeStore's persist version 1 resets that copy to NHG
-- once, so nobody sees Saturday flash before their account's NHG arrives.

create table if not exists backup.profiles_ui_theme_20261216 as
    select id, ui_theme, now() as saved_at from public.profiles;

alter table public.profiles alter column ui_theme set default 'narai';

update public.profiles set ui_theme = 'narai' where ui_theme is distinct from 'narai';
