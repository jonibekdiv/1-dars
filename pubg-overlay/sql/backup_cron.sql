-- every night at 03:00 in Tashkent (22:00 UTC)
create extension if not exists pg_cron;
select cron.schedule('overlay-backup', '0 22 * * *', 'select public.overlay_backup_all()');
