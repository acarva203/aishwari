-- Exercise the service role and roll back all fixtures.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

select ok(not has_function_privilege('anon', 'public.portfolio_stars(text,text)', 'execute'),
  'anonymous clients cannot call the counter');
select ok(not has_function_privilege('authenticated', 'public.portfolio_stars(text,text)', 'execute'),
  'user accounts cannot call the counter');
select ok(not has_schema_privilege('anon', 'portfolio_private', 'usage'),
  'receipts are private');
select ok(not has_schema_privilege('authenticated', 'portfolio_private', 'usage'),
  'countries are private');

delete from portfolio_private.star_receipts;
delete from portfolio_private.star_countries;
set local role service_role;
select is(public.portfolio_stars(), '{"count":0,"countries":0}'::jsonb, 'read-only totals');
select is(public.portfolio_stars(repeat('a',64),'US'), '{"count":1,"countries":1}'::jsonb,
  'first browser adds a star and country');
select is(public.portfolio_stars(repeat('a',64),'IN'), '{"count":1,"countries":1}'::jsonb,
  'a retry from a different country adds neither');
select is(public.portfolio_stars(repeat('b',64),'US'), '{"count":2,"countries":1}'::jsonb,
  'a second browser from the same country adds one star');
select is(public.portfolio_stars(repeat('c',64),'IN'), '{"count":3,"countries":2}'::jsonb,
  'a different country counts once');
select is(public.portfolio_stars(repeat('d',64)), '{"count":4,"countries":2}'::jsonb,
  'an unknown country still earns a star');
reset role;
select * from finish();
rollback;
