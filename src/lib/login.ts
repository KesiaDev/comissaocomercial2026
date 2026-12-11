// O login é um nome simples (ex.: "gisele"); por baixo, a conta usa um endereço interno que nunca recebe e-mail.
export const DOMINIO_LOGIN = "llmidia.local";

export function emailDoLogin(login: string): string {
  const l = login.trim().toLowerCase();
  if (l.includes("@")) return l;
  const limpo = l
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]/g, "");
  return `${limpo}@${DOMINIO_LOGIN}`;
}

export function loginDoEmail(email: string): string {
  const fim = `@${DOMINIO_LOGIN}`;
  return email.endsWith(fim) ? email.slice(0, -fim.length) : email;
}
