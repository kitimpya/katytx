-- A photo credit belongs to one photo. When the cover changes and the credit was not changed with it, the old credit goes.
create function private.clear_cover_credit() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.cover_url is distinct from old.cover_url and new.image_credit is not distinct from old.image_credit then new.image_credit := null; end if;
  return new;
end $$;
create trigger zz_cover_credit before update of cover_url on public.businesses for each row execute function private.clear_cover_credit();
