-- Review and apply as a new migration after tests and approval.
-- Preserve the current production authorization, idempotent awards, and all existing destinations.
begin;
CREATE OR REPLACE FUNCTION public.tzg_account_explore(p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare caller uuid:=tzg_private.require_player();begin
 if p_body is null or not(p_body=any(ARRAY['Mercury','Venus','Earth','Moon','Mars','Ceres','Pluto','Eris','Haumea','Makemake','Phobos','Deimos','Io','Europa','Ganymede','Callisto','Titan','Enceladus','Mimas','Rhea','Dione','Tethys','Iapetus','Miranda','Ariel','Umbriel','Titania','Oberon','Triton','Proteus','Nereid','Charon','Nix','Hydra','Dysnomia','Hiʻiaka','Namaka','Proxima b','Andromeda · simulated world','Triangulum · simulated world','Large Magellanic Cloud · simulated world','Small Magellanic Cloud · simulated world','M87 · simulated world','M51 · simulated world','M104 · simulated world','TRAPPIST-1 b','TRAPPIST-1 c','TRAPPIST-1 d','TRAPPIST-1 e','TRAPPIST-1 f','TRAPPIST-1 g','TRAPPIST-1 h','RS 2041 b','RS 2041 c','RS 2041 c I','RS 2041 d','RS 2042 b','RS 2042 c','RS 2042 c I','RS 2042 d','RS 2043 b','RS 2043 c','RS 2043 c I','RS 2043 d','RS 2044 b','RS 2044 c','RS 2044 c I','RS 2044 d','RS 2045 b','RS 2045 c','RS 2045 c I','RS 2045 d','RS 2046 b','RS 2046 c','RS 2046 c I','RS 2046 d','Orcus','Quaoar','Sedna','Gonggong','Salacia','Varda','Actaea','Ilmarë','Vanth','Xiangliu','Proxima d','Varuna','Ixion','Vesta','Pallas','Hygiea','Eros','Ida','Gaspra','Itokawa','Bennu','Ryugu','Saffron','Fleck','Vesper Tide','Nixie','Emberfall','Scoria','Lumen','Pale Echo','Hourglass','Second Hand'])) then raise invalid_parameter_value using message='Unknown exploration destination.';end if;
 insert into tzg_private.exploration_visits(user_id,body) values(caller,p_body) on conflict do nothing;
 return tzg_private.account_progress(caller);end;$function$;
-- The previous function is already restricted to authenticated users; keep it explicit.
revoke all on function public.tzg_account_explore(text) from public,anon;
grant execute on function public.tzg_account_explore(text) to authenticated;
commit;
