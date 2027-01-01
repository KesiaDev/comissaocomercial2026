export function valorFinal(mes: { estado: string; publicado_em: string | null }): boolean {
  return mes.estado === "aprovado" && mes.publicado_em !== null;
}
export function podePublicar(mes: { estado: string; publicado_em: string | null }, staff: boolean, estornosAbertos: number): boolean {
  return staff && mes.estado === "aprovado" && estornosAbertos === 0 && !valorFinal(mes);
}
