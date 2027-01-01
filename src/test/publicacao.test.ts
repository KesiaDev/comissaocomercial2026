import { describe, expect, it } from "vitest";
import { podePublicar, valorFinal } from "@/lib/publicacao";
describe("publicação dos pagamentos", () => {
  const mes = { estado: "aprovado", publicado_em: null };
  it("só permite publicar meses aprovados à equipa de gestão", () => {
    expect(podePublicar(mes, true, 0)).toBe(true);
    expect(podePublicar({ ...mes, estado: "rascunho" }, true, 0)).toBe(false);
    expect(podePublicar(mes, false, 0)).toBe(false);
  });
  it("estornos por tratar impedem publicar", () => { expect(podePublicar(mes, true, 1)).toBe(false); });
  it("aprovado sem publicação continua provisório", () => { expect(valorFinal(mes)).toBe(false); });
  it("só é final depois da publicação, e reabertura volta a provisório", () => {
    const publicado = { estado: "aprovado", publicado_em: "2027-01-01T12:00:00Z" };
    expect(valorFinal(publicado)).toBe(true);
    expect(podePublicar(publicado, true, 0)).toBe(false);
    expect(valorFinal({ ...publicado, estado: "em_revisao" })).toBe(false);
  });
});
