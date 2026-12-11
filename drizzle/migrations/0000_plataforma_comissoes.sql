create type public.app_role as enum ('vendedor', 'admin', 'aprovador');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text not null default '',
  vendedor text check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.convites (
  email text primary key,
  nome text not null default '',
  perfil public.app_role not null,
  vendedor text check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  criado_por uuid,
  created_at timestamptz not null default now()
);

create table public.meses (
  id text primary key check (id ~ '^\d{4}-\d{2}$'),
  cotacao_eur numeric,
  estado text not null default 'rascunho' check (estado in ('rascunho','em_revisao','devolvido','aprovado')),
  roleta_fora boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vendas (
  transacao text primary key,
  mes text not null,
  produto text not null default '',
  afiliado text not null default '',
  moeda text not null default 'BRL',
  preco_produto numeric not null default 0,
  numero_parcelas integer not null default 1,
  recorrencia integer,
  data_venda timestamp not null,
  status text not null default '',
  nome text not null default '',
  email text not null default '',
  origem_checkout text not null default '',
  taxa_cambio_real numeric not null default 1,
  taxa_cambio_recebido numeric not null default 1,
  updated_at timestamptz not null default now()
);
create index vendas_mes_idx on public.vendas (mes, data_venda);

create table public.wise (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  data date not null,
  recebimento text not null default '',
  valor_eur numeric not null default 0,
  descricao text not null default '',
  vendedor text check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  produto text not null default '',
  conta_meta boolean not null default false,
  valor_cheio numeric,
  evento boolean not null default false,
  created_at timestamptz not null default now()
);
create index wise_mes_idx on public.wise (mes, data);

create table public.correcoes (
  transacao text primary key,
  mes text not null,
  vendedor text check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  retirar_do_fecho boolean not null default false,
  motivo text not null default '',
  descontar_split boolean,
  evento boolean not null default false,
  updated_at timestamptz not null default now()
);
create index correcoes_mes_idx on public.correcoes (mes);

create table public.acertos (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  vendedor text not null check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  valor numeric not null,
  descricao text not null default '',
  created_at timestamptz not null default now()
);
create index acertos_mes_idx on public.acertos (mes);

create table public.observacoes (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  vendedor text check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  texto text not null,
  visivel_vendedor boolean not null default false,
  autor uuid,
  autor_nome text not null default '',
  created_at timestamptz not null default now()
);
create index observacoes_mes_idx on public.observacoes (mes);

create table public.conversa (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  parent_id uuid references public.conversa(id) on delete cascade,
  tipo text not null default 'comentario' check (tipo in ('pendencia','duvida','comentario')),
  texto text not null,
  autor uuid,
  autor_nome text not null default '',
  resolvida boolean not null default false,
  created_at timestamptz not null default now()
);
create index conversa_mes_idx on public.conversa (mes, created_at);
create index conversa_parent_idx on public.conversa (parent_id);

create table public.historico (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  de text,
  para text not null,
  autor uuid,
  autor_nome text not null default '',
  created_at timestamptz not null default now()
);
create index historico_mes_idx on public.historico (mes, created_at);

create table public.giros (
  id uuid primary key default gen_random_uuid(),
  mes text not null,
  vendedor text not null check (vendedor in ('gisele','pamela','rita','joao','kesia')),
  roda text not null check (roda in ('X','Y')),
  indice integer not null check (indice > 0),
  fatia integer not null,
  valor numeric not null,
  created_at timestamptz not null default now(),
  unique (mes, vendedor, roda, indice)
);

-- helper functions
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','aprovador'))
$$;

create or replace function public.meu_vendedor()
returns text language sql stable security definer set search_path = public as $$
  select vendedor from public.profiles where id = auth.uid()
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.is_staff(uuid) to authenticated, service_role;
revoke execute on function public.meu_vendedor() from public, anon;
grant execute on function public.meu_vendedor() to authenticated, service_role;

-- grants
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_roles to authenticated;
grant select, insert, update, delete on public.convites to authenticated;
grant select, insert, update on public.meses to authenticated;
grant select, insert, update, delete on public.vendas, public.wise, public.correcoes, public.acertos, public.observacoes to authenticated;
grant select, insert, update on public.conversa to authenticated;
grant select on public.historico, public.giros to authenticated;
grant all on public.profiles, public.user_roles, public.convites, public.meses, public.vendas, public.wise,
  public.correcoes, public.acertos, public.observacoes, public.conversa, public.historico, public.giros to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.convites enable row level security;
alter table public.meses enable row level security;
alter table public.vendas enable row level security;
alter table public.wise enable row level security;
alter table public.correcoes enable row level security;
alter table public.acertos enable row level security;
alter table public.observacoes enable row level security;
alter table public.conversa enable row level security;
alter table public.historico enable row level security;
alter table public.giros enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "profiles_update_admin" on public.profiles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "roles_select" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff((select auth.uid()))));
create policy "roles_insert_admin" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "roles_update_admin" on public.user_roles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "roles_delete_admin" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "convites_admin" on public.convites for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "meses_select" on public.meses for select to authenticated using (true);
create policy "meses_insert_staff" on public.meses for insert to authenticated
  with check ((select public.is_staff((select auth.uid()))));
create policy "meses_update_staff" on public.meses for update to authenticated
  using ((select public.is_staff((select auth.uid()))))
  with check ((select public.is_staff((select auth.uid()))));

create policy "vendas_staff" on public.vendas for all to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "wise_staff" on public.wise for all to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "correcoes_staff" on public.correcoes for all to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "acertos_staff" on public.acertos for all to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));

create policy "observacoes_select" on public.observacoes for select to authenticated
  using ((select public.is_staff((select auth.uid())))
    or (visivel_vendedor and (vendedor is null or vendedor = (select public.meu_vendedor()))));
create policy "observacoes_insert_staff" on public.observacoes for insert to authenticated
  with check ((select public.is_staff((select auth.uid()))));
create policy "observacoes_update_staff" on public.observacoes for update to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));
create policy "observacoes_delete_staff" on public.observacoes for delete to authenticated
  using ((select public.is_staff((select auth.uid()))));

create policy "conversa_select_staff" on public.conversa for select to authenticated
  using ((select public.is_staff((select auth.uid()))));
create policy "conversa_insert_staff" on public.conversa for insert to authenticated
  with check ((select public.is_staff((select auth.uid()))));
create policy "conversa_update_staff" on public.conversa for update to authenticated
  using ((select public.is_staff((select auth.uid())))) with check ((select public.is_staff((select auth.uid()))));

create policy "historico_select_staff" on public.historico for select to authenticated
  using ((select public.is_staff((select auth.uid()))));

create policy "giros_select" on public.giros for select to authenticated
  using ((select public.is_staff((select auth.uid()))) or vendedor = (select public.meu_vendedor()));

-- new user: profile + role from invite
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare c public.convites%rowtype;
begin
  select * into c from public.convites where email = lower(new.email);
  insert into public.profiles (id, email, nome, vendedor)
  values (new.id, lower(coalesce(new.email, '')), coalesce(c.nome, ''), c.vendedor)
  on conflict (id) do nothing;
  if c.email is not null then
    insert into public.user_roles (user_id, role) values (new.id, c.perfil) on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- author stamping
create or replace function public.set_autor()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.autor := auth.uid();
    new.autor_nome := coalesce((select nullif(nome, '') from public.profiles where id = auth.uid()),
                               (select email from public.profiles where id = auth.uid()), '');
  end if;
  return new;
end $$;
revoke execute on function public.set_autor() from public, anon, authenticated;
create trigger conversa_autor before insert on public.conversa for each row execute function public.set_autor();
create trigger observacoes_autor before insert on public.observacoes for each row execute function public.set_autor();

-- month state rules
create or replace function public.meses_regras()
returns trigger language plpgsql security definer set search_path = public as $$
declare nome_autor text;
begin
  if tg_op = 'INSERT' then
    new.estado := 'rascunho';
    return new;
  end if;
  new.updated_at := now();
  if new.estado is distinct from old.estado then
    if (new.estado in ('aprovado','devolvido') or old.estado = 'aprovado')
       and not public.has_role(auth.uid(), 'aprovador') then
      raise exception 'Só o aprovador pode aprovar, devolver ou reabrir o mês';
    end if;
    if new.estado = 'aprovado' and exists (
      select 1 from public.conversa
      where mes = new.id and parent_id is null and tipo = 'pendencia' and not resolvida) then
      raise exception 'Há pendências em aberto na conversa deste mês';
    end if;
    select coalesce(nullif(nome, ''), email) into nome_autor from public.profiles where id = auth.uid();
    insert into public.historico (mes, de, para, autor, autor_nome)
    values (new.id, old.estado, new.estado, auth.uid(), coalesce(nome_autor, ''));
  end if;
  return new;
end $$;
revoke execute on function public.meses_regras() from public, anon, authenticated;
create trigger meses_regras_trg before insert or update on public.meses
  for each row execute function public.meses_regras();

-- spins are permanent
create or replace function public.giros_imutaveis()
returns trigger language plpgsql set search_path = public as $$
begin
  raise exception 'Os giros da roleta não podem ser alterados nem apagados';
end $$;
revoke execute on function public.giros_imutaveis() from public, anon, authenticated;
create trigger giros_imutaveis_trg before update or delete on public.giros
  for each row execute function public.giros_imutaveis();