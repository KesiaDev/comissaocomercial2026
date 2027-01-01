# Roadmap

- [x] Plataforma base: acessos, regras de comissão, ecrãs de vendedor e admin, roleta
- [x] Passo a passo para a Késia obter as credenciais da API Hotmart (dado no chat)
- [x] Ligação automática à Hotmart: credenciais guardadas, consulta real verificada e horário ativo
- [ ] Késia configurar o webhook 2.0.0 na Hotmart e enviar uma notificação de teste; o token já está guardado
- [x] Leitura automática da planilha "Wise recebimentos" (sincronização horária + botão "Atualizar agora" na aba Wise)
- [x] Publicar pagamentos aprovados para a equipa, com data e distinção provisório/final
- [ ] Confirmar com a Késia: gestão de 1% com ou sem 0,935 na Hotmart; % de "outros produtos" para Gisele/Rita/João; valor cheio em vendas parceladas; validar novembro/2026 com dados reais
- [x] Marcar as vendas sem equipa de novembro/2026 como sem comissão e voltar a conferir o fecho
- [x] Retirar a Pamela da equipa atual e remover o acesso dela, mantendo o histórico de novembro
- [x] Lançar em novembro/2026 as decisões do Master (bate ao cêntimo com o fecho manual)
- [x] Gestão de 1% da Késia sobre o valor cheio (sem 0,935), como no Master
- [x] Taxa Inicial do Accelerator deixou de dar giro na roleta
- [x] Importação Hotmart passa a ler a coluna "Taxa de Câmbio Real" (antes lia a "Taxa de Câmbio" simples)
- [ ] Késia reimportar o CSV de novembro para corrigir o câmbio das vendas sem comissão (só afeta o valor em reais mostrado, não os totais)
- [ ] Késia decidir o Wise da Sónia Maria dos Reis (Traffic Master, €966,66, 27/11): vendedor ou sem comissão
- [x] Avisos por venda na aba "Vendas Hotmart" (histórico, por tratar / tratado) e perfis Marketing e Financeiro
- [x] Acessos criados: andressa (Marketing) e aline (Financeiro)
- [x] Importar Hotmart abre sozinho o mês do ficheiro (antes ficava no mês atual e parecia vazio)
- [x] Dezembro/2026: 248 vendas importadas, cotação 6,0522 (BCE 31/12), split da Patrícia Isabel Mendes (parcela 2) descontado à Gisele
- [ ] Dezembro/2026, espera pela Késia: vendas sem vendedor, 2 Taxas Iniciais da Gisele por cookie (live.zoom), parcelas da Celina e da Georgina, 2 splits (Andreia Carreto, Alcionio Silva), restantes Wise sem vendedor, split da Laura Freitas
- [x] Wise dezembro: dois Accelerator da Késia de €2600, cinco mentorias atribuídas e oito recebimentos de evento sem comissão
- [x] Sincronização Wise liga manual à planilha pela mesma pessoa e valor inequívocos, preservando vendedor, produto e meta
- [x] Fecho da Késia conferido no painel: meta €9910, bónus €210 (R$1270,96), 8 giros ganhos, 0 feitos; 54 testes passam
- [ ] Aline confirmar as datas provisórias de 26/12 dos recebimentos de Bruno e André antes de aprovar dezembro

## Automatização pedida em 01/01/2027
- [x] Receção Hotmart autenticada, parser e registo, preservação do CSV e trabalho manual (teste real de preservação com venda fictícia removida)
- [x] Sincronização horária Hotmart + botão e última atualização: consulta real guardou 16 vendas, recuperação por lotes retomáveis
- [x] Cotação mensal automática e criação do novo mês: horário ativo no dia 1, fecha mês anterior sem substituir cotação manual
- [x] Avisos de estornos de meses aprovados e resumo para revisão
- [x] Publicar pagamentos aprovados e guia do vendedor
- [x] 49 testes a passar, painel verificado e instruções de configuração Hotmart fornecidas
- [x] Versão publicada: endereços Hotmart confirmados; horários ativos Wise, Hotmart e BCE
- [x] Acesso direto aos meses restringido à equipa de gestão; nova verificação básica sem alertas
- [ ] Confirmar primeiro envio real do webhook e primeira execução automática dos horários; aguardam configuração da Hotmart e horário previsto
