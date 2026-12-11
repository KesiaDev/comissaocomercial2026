import { describe, expect, it } from "vitest";

import { emailDoLogin, loginDoEmail } from "@/lib/login";

describe("login simples", () => {
  it("transforma o nome no endereço interno, sem acentos nem espaços", () => {
    expect(emailDoLogin(" João ")).toBe("joao@llmidia.local");
    expect(emailDoLogin("Gisele")).toBe("gisele@llmidia.local");
  });
  it("mantém um e-mail verdadeiro", () => {
    expect(emailDoLogin("Kesia@llmidiaco.com")).toBe("kesia@llmidiaco.com");
  });
  it("mostra só o nome de quem tem login simples", () => {
    expect(loginDoEmail("rita@llmidia.local")).toBe("rita");
    expect(loginDoEmail("kesia@llmidiaco.com")).toBe("kesia@llmidiaco.com");
  });
});
