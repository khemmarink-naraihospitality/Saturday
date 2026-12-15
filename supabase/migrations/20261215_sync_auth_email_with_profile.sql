-- An admin who changes someone's email in User Management changes
-- profiles.email only, so the account kept signing in (and showing, in Profile
-- Settings) its old auth.users.email. Worse, loadUserData upserts the profile on
-- every sign-in, and guard_profile_privileged_columns rewrites that insert's
-- email to the sign-in address, so the stale auth email overwrote the admin's
-- change the next time the person opened the app.
--
-- The two now follow each other, whichever side changes:
--   * profiles.email changed (an admin)      -> auth.users.email and the
--     email/password identity follow;
--   * auth.users.email changed (auth itself) -> profiles.email follows.
-- A Google / Microsoft identity is matched by the provider's own id, not the
-- address, so changing auth.users.email does not affect how those sign in.
-- If another sign-in account already holds the new address the admin's change is
-- refused with a message saying so, rather than leaving two accounts disagreeing.

create or replace function public.sync_auth_email_from_profile()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'auth'
as $fn$
begin
    if new.email is not distinct from old.email or new.email is null then
        return new;
    end if;
    if exists (select 1 from auth.users u where u.id = new.id and lower(u.email) = lower(new.email)) then
        return new;
    end if;
    if exists (select 1 from auth.users u
               where u.id <> new.id and lower(u.email) = lower(new.email) and u.is_sso_user = false) then
        raise exception 'Another sign-in account already uses %. Remove or merge that account first.', new.email
            using errcode = '23505';
    end if;
    update auth.users set email = new.email, updated_at = now() where id = new.id;
    update auth.identities
       set identity_data = identity_data || jsonb_build_object('email', new.email), updated_at = now()
     where user_id = new.id and provider = 'email';
    return new;
end;
$fn$;

create or replace function public.sync_profile_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'auth'
as $fn$
begin
    if new.email is distinct from old.email and new.email is not null then
        update public.profiles set email = new.email
         where id = new.id and email is distinct from new.email;
    end if;
    return new;
end;
$fn$;

revoke all on function public.sync_auth_email_from_profile() from public, anon, authenticated;
revoke all on function public.sync_profile_email_from_auth() from public, anon, authenticated;

drop trigger if exists sync_auth_email_from_profile on public.profiles;
create trigger sync_auth_email_from_profile
    after update of email on public.profiles
    for each row execute function public.sync_auth_email_from_profile();

drop trigger if exists sync_profile_email_from_auth on auth.users;
create trigger sync_profile_email_from_auth
    after update of email on auth.users
    for each row execute function public.sync_profile_email_from_auth();
