-- Private sets keep the browser receipt and its country unlinked.
create schema portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;

create table portfolio_private.star_receipts (
  digest text primary key check (digest ~ '^[a-f0-9]{64}$')
);
create table portfolio_private.star_countries (
  code text primary key check (code ~ '^[A-Z]{2}$')
);
alter table portfolio_private.star_receipts enable row level security;
alter table portfolio_private.star_countries enable row level security;
revoke all on all tables in schema portfolio_private from public, anon, authenticated;
grant usage on schema portfolio_private to service_role;
grant select, insert on all tables in schema portfolio_private to service_role;

-- An empty call reads the two totals. Only the transaction that inserts
-- a new receipt may add its country, including across concurrent retries.
create function public.portfolio_stars(receipt_hash text default null, country_code text default null)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if receipt_hash is not null then
    insert into portfolio_private.star_receipts (digest) values (receipt_hash)
      on conflict do nothing;
    if found and country_code is not null then
      insert into portfolio_private.star_countries (code) values (country_code)
        on conflict do nothing;
    end if;
  end if;

  return jsonb_build_object(
    'count', (select count(*) from portfolio_private.star_receipts),
    'countries', (select count(*) from portfolio_private.star_countries)
  );
end;
$$;

revoke execute on function public.portfolio_stars(text, text) from public, anon, authenticated;
grant execute on function public.portfolio_stars(text, text) to service_role;
