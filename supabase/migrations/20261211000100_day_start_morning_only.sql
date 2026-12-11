-- The day can no longer start the evening before: only midnight to 8h.
update public.user_settings set day_start_hour = 0 where day_start_hour > 8;

alter table public.user_settings drop constraint if exists user_settings_day_start_hour_check;
alter table public.user_settings
  add constraint user_settings_day_start_hour_check check (day_start_hour between 0 and 8);

notify pgrst, 'reload schema';
