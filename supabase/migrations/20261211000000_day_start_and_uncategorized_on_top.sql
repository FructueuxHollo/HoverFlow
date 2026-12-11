-- Start-of-day hour chosen by the user (early bird or night owl).
-- 0–8: the day starts that morning; 18–23: it starts the evening before.
alter table public.user_settings
  add column if not exists day_start_hour smallint not null default 0
  check (day_start_hour between 0 and 8 or day_start_hour between 18 and 23);

-- Uncategorized tasks now sit above the categories by default so they don't go unnoticed.
-- One-time move of the existing ones above every category, keeping their relative order.
update public.tasks t
set position = t.position - (s.max_uncategorized - s.min_category) - 1024
from (
  select c.user_id,
         min(c.position) as min_category,
         (select max(u.position) from public.tasks u
           where u.user_id = c.user_id and u.category_id is null) as max_uncategorized
  from public.categories c
  group by c.user_id
) s
where t.user_id = s.user_id
  and t.category_id is null
  and s.max_uncategorized >= s.min_category;

-- Make the API see the new column right away.
notify pgrst, 'reload schema';
