-- Being asked to slow down is not a failed attempt. Before, a busy hour could
-- use up an email's five attempts and the receipt was never sent.
create or replace function private.email_results(p_results jsonb)
returns void language sql security definer set search_path to '' as $$
  update private.email_outbox o set
    status = case when x.ok then 'sent'
                  when x.limited then 'queued'
                  when x.permanent or o.attempts >= 5 then 'failed'
                  else 'queued' end,
    attempts = case when x.limited then o.attempts - 1 else o.attempts end,
    provider_id = left(x.provider_id, 120),
    error = case when x.ok then null else left(x.error, 300) end,
    sent_at = case when x.ok then now() end,
    next_try_at = now() + case when x.limited then interval '1 minute'
                               else make_interval(mins => o.attempts * o.attempts * 2) end,
    claimed_at = null
  from jsonb_to_recordset(p_results) as x(id bigint, ok boolean, permanent boolean, limited boolean, provider_id text, error text)
  where o.id = x.id and o.status = 'sending';
$$;
