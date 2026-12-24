begin;
-- Run the same language decision before the legacy send routine raises.
-- Returning the warning keeps its transaction and mutation receipt intact.
alter function tzg_private.sg_text(text,uuid,text) rename to sg_text_v1;
create function tzg_private.sg_text(subject text,request uuid,body text) returns jsonb
language plpgsql set search_path='' as $$
declare notice jsonb;
begin
 if subject is null or request is null or body is null or body='' then return null;end if;
 if length(body)<=4096 then
  begin
   perform tzg_private.clean_text(body,4096);
  exception when invalid_parameter_value then
   if sqlerrm not in ('Text blocked by the language filter. Please rephrase.',
    'Text was blocked by a language filter.') then raise;end if;
   notice:=tzg_private.sg_warn(subject,request,'chat');
   return notice || jsonb_build_object('filterMessage',sqlerrm);
  end;
 end if;
 return tzg_private.sg_text_v1(subject,request,body);
end$$;
revoke all on function tzg_private.sg_text(text,uuid,text),tzg_private.sg_text_v1(text,uuid,text) from public,anon,authenticated;
commit;
