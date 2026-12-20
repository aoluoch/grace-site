-- Starts only campaigns whose channel has a provider set up. The others wait,
-- with a note for staff, and their audience is counted when sending begins.
drop function public.claim_campaign();
drop function private.claim_campaign();

create function private.claim_campaign(p_channels text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.campaigns;
begin
  -- Recipients stuck mid-send for a while are counted as failed, never resent.
  update private.campaign_recipients set status = 'failed', error = 'No answer from the provider'
    where status = 'sending' and sent_at < now() - interval '15 minutes';

  update public.campaigns set last_error = case channel
      when 'email' then 'Email sending is not set up yet.'
      else 'SMS sending is not set up yet.' end
    where status = 'scheduled' and send_at <= now() and not (channel = any (p_channels))
      and last_error is distinct from case channel
        when 'email' then 'Email sending is not set up yet.' else 'SMS sending is not set up yet.' end;

  select * into v from public.campaigns
    where status in ('scheduled', 'sending') and send_at <= now() and channel = any (p_channels)
    order by send_at limit 1 for update skip locked;
  if v.id is null then return null; end if;

  if v.status = 'scheduled' then
    insert into private.campaign_recipients (campaign_id, address, token)
      select v.id, a.address, private.new_token() from private.audience(v.channel, v.audience) a
      on conflict do nothing;
    update public.campaigns set status = 'sending', last_error = null,
      recipients = (select count(*) from private.campaign_recipients where campaign_id = v.id)
      where id = v.id;
  end if;
  return jsonb_build_object('id', v.id, 'channel', v.channel, 'subject', v.subject, 'body', v.body);
end;
$$;
create function public.claim_campaign(p_channels text[]) returns jsonb
  language sql security invoker set search_path = '' as 'select private.claim_campaign(p_channels)';
revoke all on function private.claim_campaign(text[]), public.claim_campaign(text[]) from public, anon, authenticated;
grant execute on function private.claim_campaign(text[]), public.claim_campaign(text[]) to service_role;
