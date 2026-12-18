-- The product is called NHG WorkSpace everywhere (user request 18-Dec-2026): the
-- emails the system sends still said "Saturday.com" / "NHG Saturday". This rewrites
-- the stored email templates and the sender's display name; the code's own default
-- templates and subjects were reworded in the same change.
--
-- The rows as they were are kept in backup.system_settings_20261218 (not exposed to
-- the API). The old address in a template's header link becomes work.nhgspace.com.
create schema if not exists backup;

create table if not exists backup.system_settings_20261218 as
  select * from public.system_settings where value::text ilike '%saturday%';

update public.system_settings
set value = regexp_replace(
              regexp_replace(
                replace(value::text, 'https://saturday.naraihospitalitygroup.com', 'https://work.nhgspace.com'),
                'NHG Saturday(\.com)?', 'NHG WorkSpace', 'gi'),
              'Saturday\.com', 'NHG WorkSpace', 'gi')::jsonb
where key <> 'smtp_config'
  and value::text ilike '%saturday%';

-- The "From" name people see in their inbox
update public.system_settings
set value = jsonb_set(value, '{fromName}', '"NHG WorkSpace"')
where key = 'smtp_config'
  and value->>'fromName' ilike '%saturday%';
