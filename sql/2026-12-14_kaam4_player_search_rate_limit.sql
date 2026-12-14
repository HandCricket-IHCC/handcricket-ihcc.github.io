-- Kaam 4 (14 Dec 2026): limit the public player search to 20 searches a minute for each visitor.
-- APPLIED on 14 Dec 2026 (migration kaam4_player_search_rate_limit), after Moosa Khan said yes. Checked: 20 searches pass, the 21st in the minute gets "limited", and with no address the search is not limited.
-- What it does:
--   * Before searching, counts the searches of this visitor (by the internet address that Supabase passes on)
--     in the current minute, with the existing helper _rate_hit (the same one the complaint and join forms use).
--   * From the 21st search in a minute it returns {"limited": true} and no players; the page then says
--     "Too many searches. Please try again in a minute." Nothing else about the search changes.
--   * When the visitor's address cannot be read, the search is NOT limited (so one missing header can never block everyone).
--   * The function becomes VOLATILE (it now writes one counter row), so it can only be called with POST, which the page already uses.
-- To undo: run the old definition again (kept at the end of this file, commented out).

create or replace function public.public_player_search(p_q text)
 returns jsonb
 language plpgsql
 volatile security definer
 set search_path to 'public'
as $function$
declare q text := btrim(coalesce(p_q, '')); pat text; res jsonb; tot int; ip text; hdr json;
begin
  if char_length(q) < 3 or char_length(q) > 60 then
    return jsonb_build_object('short', true, 'total', 0, 'results', '[]'::jsonb);
  end if;
  begin hdr := nullif(current_setting('request.headers', true), '')::json; exception when others then hdr := null; end;
  ip := btrim(split_part(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-real-ip', hdr ->> 'x-forwarded-for', ''), ',', 1));
  if ip <> '' and not public._rate_hit('pps:' || ip, 20, 60) then
    return jsonb_build_object('short', false, 'limited', true, 'total', 0, 'results', '[]'::jsonb);
  end if;
  pat := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  select count(*) into tot from public.squad_players s
    join public.boards b on b.name = s.board_name and b.active
    join public.board_names n on n.board_name = s.board_name
   where s.display_name ilike pat or s.real_name ilike pat;
  select coalesce(jsonb_agg(jsonb_build_object('display_name', r.display_name, 'real_name', r.real_name,
           'board', r.bdisplay, 'code', r.new_code, 'position', r.position)), '[]'::jsonb)
    into res
  from (select s.display_name, s.real_name, n.display_name as bdisplay, n.new_code, s.position
          from public.squad_players s
          join public.boards b on b.name = s.board_name and b.active
          join public.board_names n on n.board_name = s.board_name
         where s.display_name ilike pat or s.real_name ilike pat
         order by s.display_name, n.display_name, s.position limit 20) r;
  return jsonb_build_object('short', false, 'total', tot, 'results', res);
end $function$;

-- The grants stay as they were (create or replace keeps them).

-- OLD DEFINITION (for undo): identical except "stable" instead of "volatile" and without the four lines
-- that read the address and call _rate_hit.
