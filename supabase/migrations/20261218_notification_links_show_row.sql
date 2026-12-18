-- The due-date reminder email's "View Task" link now carries &show=row, so it
-- takes the person to the task's row on the board (flashing) instead of opening
-- its popup — the same destination as the in-app bell (user request 18-Dec-2026;
-- App.tsx reads show=row, src/lib/revealItem.ts does the reveal).
--
-- notify_due_date_reminders() is long and was last written out in 20261116_trash.sql;
-- rather than copy it again, this rewrites the one line that builds the link, and
-- fails (changing nothing) if that line is not found exactly once.
do $m$
declare
  def text;
  patched text;
begin
  def := pg_get_functiondef('public.notify_due_date_reminders()'::regprocedure);
  patched := replace(def, $a$'&itemId=' || rec.item_id$a$, $b$'&itemId=' || rec.item_id || '&show=row'$b$);
  if patched = def then
    raise exception 'notify_due_date_reminders(): itemLink line not found, nothing changed';
  end if;
  execute patched;
end
$m$;
