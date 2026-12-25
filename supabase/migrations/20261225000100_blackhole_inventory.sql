-- Preserve the installed item checks and all previously supported mining origins.
do $worlds$
declare
  src text := pg_get_functiondef('tzg_private.validate_save(jsonb)'::regprocedure);
  marker text := $start$(row->>'body')=any(ARRAY['Mercury',$start$;
  origins text := $list$'Saffron','Fleck','Basalt Reach','Kite','Vesper Tide','Nixie','Cobalt Ridge','Wisp','Emberfall','Scoria','Winterglass','Veil','Lumen','Pale Echo','Duskvale','Shard','Hourglass','Second Hand','Terminus','Stillpoint',$list$;
begin
  if position(marker||origins in src)>0 then return; end if;
  if position(marker in src)=0 then raise exception 'Unexpected mining catalog format'; end if;
  execute replace(src,marker,marker||origins);
end;
$worlds$;
