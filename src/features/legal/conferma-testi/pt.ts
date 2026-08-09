import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// PORTOGHESE (EUROPEO) — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · Modulo s6*: usei a formulação oficial portuguesa do anexo A do Decreto-Lei n.º 24/2014 (transposição da diretiva 2011/83/UE), que trata o formulário por «você» implícito e usa «resolução» — daí o registo formal («só deve preencher e devolver este formulário se quiser resolver o contrato», «Riscar o 
//  · «Diritto di recesso»: em português europeu o termo legal é «direito de livre resolução» (DL 24/2014), não «direito de retratação» (que é a variante brasileira) nem «desistência». Usei «livre resolução» nos títulos e «resolver o contrato» nos verbos.
//  · s6Dichiarazione: o texto oficial português diz «contrato de compra e venda do seguinte bem/de prestação do seguinte serviço»; como aqui só há serviço, mantive apenas a segunda gama, tal como faz o original italiano.
//  · s8Garanzia: mantive «articoli 135-octies e seguenti del Codice del Consumo» em italiano por ser a norma aplicável ao contrato. Um revisor poderia querer uma glosa entre parênteses («Código do Consumo italiano»), que não acrescentei para não alterar a citação normativa.
//  · carBrand: «kit do marchio» traduzido como «kits de marca» — se na interface portuguesa da Immaginia esta funcionalidade tiver outro nome (p. ex. «kit de marca» no singular ou o inglês «brand kit»), deve alinhar-se com ela.
//  · s5SenzaSpunta e s5ConSpunta: em ambos evitei qualquer formulação que sugira perda do direito; s5ConSpunta refere expressamente o montante proporcional aos dias fruídos calculado sobre o preço total acordado, conforme o art. 49.º/1 al. l) da diretiva.
// ───────────────────────────────────────────────────────────────────────────
export const pt: TestiConferma = {
  oggetto: "Confirmação da encomenda — {piano} {periodo}",
  periodoMensile: "mensal",
  periodoAnnuale: "anual",
  titolo: "A tua encomenda está confirmada",
  salutoCon: "Olá {nome},",
  salutoSenza: "Olá,",
  intro: "{saluto} obrigado. Em baixo tens a confirmação do contrato que acabaste de celebrar. Guarda-a: contém as informações que por lei temos de te dar num suporte que possas reler sempre que quiseres, e os Termos que aceitaste seguem em anexo a este e-mail.",
  pulsante: "Abrir Immaginia",
  piede: "Recebes este e-mail porque compraste uma subscrição na Immaginia: é a confirmação da tua encomenda, não uma mensagem publicitária. Em anexo encontras os Termos de Serviço na versão que aceitaste.",
  s1Titolo: "O que compraste",
  s1Cosa: "{piano}, subscrição {periodo}.",
  s1Descrizione: "A Immaginia é um editor gráfico que funciona no browser. O plano {livello} inclui: {caratteristiche}.",
  carSpazio: "{valore} de espaço para os teus projetos",
  carAi: "{valore} operações de inteligência artificial por mês",
  carBrand: "{valore} kits de marca",
  carMusica: "{valore} faixas musicais por mês",
  s2Titolo: "Quanto custa",
  s2Prezzo: "{importo} € {perPeriodo}, com IVA incluído. Não há custos adicionais.",
  perPeriodoMensile: "por mês",
  perPeriodoAnnuale: "por ano",
  s2OggiZero: "Hoje não te cobrámos nada: estás a usar os meses que ganhaste com os prémios. O preço acima é o que vais pagar quando eles terminarem.",
  s2OggiMeno: "Hoje cobrámos-te {importo} €, porque usaste um desconto. O preço acima é o do contrato.",
  s2Rincaro: "Passados doze meses, o preço de renovação passa a {importo} € {perPeriodo}. Dizemos-te já agora porque faz parte do contrato: não é um aumento decidido depois.",
  s2Primi500: "Estás entre os primeiros 500 clientes: este preço continua a ser o teu também nas renovações, enquanto não cancelares a subscrição.",
  s3Titolo: "Quando começa e como pagaste",
  s3Data: "Encomenda de {data}.",
  s3Pagamento: "Pagaste com cartão ou PayPal através da Stripe, que trata do pagamento por nós: os dados do teu cartão não passam pelos nossos servidores.",
  s3Attivo: "O serviço está ativo desde já: podes entrar e usar todas as funcionalidades do teu plano assim que receberes este e-mail.",
  s3Rinnovo: "A próxima renovação está prevista para {data}.",
  s4Titolo: "Duração, renovação e cancelamento",
  s4DurataMensile: "O contrato dura um mês e renova-se automaticamente todos os meses, até o cancelares.",
  s4DurataAnnuale: "O contrato dura um ano e renova-se automaticamente todos os anos, até o cancelares.",
  s4NessunVincolo: "Não há qualquer período mínimo: não ficas preso por nenhum prazo.",
  s4Disdetta: "Podes cancelar quando quiseres nas definições da tua conta ({url}), com um clique e sem teres de dar explicações. O cancelamento produz efeitos no fim do período que já pagaste: até esse dia continuas a usar tudo.",
  s5Titolo: "O teu direito de livre resolução",
  s5Diritto: "Se compras enquanto consumidor, tens 14 dias a contar da celebração do contrato para mudares de ideias, sem teres de indicar qualquer motivo.",
  s5Come: "Para o exerceres basta uma declaração tua inequívoca: escreve para {email} antes de terminarem os 14 dias. Não é preciso um formulário específico — serve qualquer frase de onde se perceba que queres resolver o contrato.",
  s5Rimborso: "Reembolsamos-te no prazo de 14 dias a contar da tua comunicação, através do mesmo meio de pagamento que usaste, sem qualquer custo para ti.",
  s5ConSpunta: "Pediste que o serviço fosse ativado de imediato, antes de terminarem os 14 dias. Se resolveres o contrato durante esses dias, cobramos-te apenas o montante proporcional aos dias em que tiveste o serviço, calculado com base no preço total acordado: o resto devolvemos-te.",
  s5SenzaSpunta: "Não nos pediste que ativássemos o serviço antes de terminarem os 14 dias. Ativámo-lo na mesma, porque nos parece mal fazer-te esperar duas semanas depois de teres pago — mas a consequência é a teu favor: se resolveres o contrato dentro dos 14 dias, devolvemos-te a totalidade do valor, sem reter nada pelos dias que usaste.",
  s5Continuativo: "O nosso é um serviço digital de execução continuada, não um ficheiro que se descarrega uma vez: o direito de livre resolução não se perde pelo facto de o serviço já estar ativo.",
  s6Titolo: "Modelo de formulário de livre resolução",
  s6Avvertenza: "(só deve preencher e devolver este formulário se quiser resolver o contrato)",
  s6Destinatario: "Para: {venditore}",
  s6Dichiarazione: "Pela presente comunico/comunicamos (*) que resolvo/resolvemos (*) o meu/nosso (*) contrato de prestação do seguinte serviço:",
  s6Ordinato: "Encomendado em (*) / recebido em (*):",
  s6Nome: "Nome do(s) consumidor(es):",
  s6Indirizzo: "Endereço do(s) consumidor(es):",
  s6Firma: "Assinatura do(s) consumidor(es) (só no caso de o presente formulário ser notificado em papel):",
  s6Data: "Data:",
  s6Nota: "(*) Riscar o que não interessa.",
  s7Titolo: "O que assinalaste, e quando",
  s7Spunta1: "Em {data} assinalaste: «{spunta}»",
  s7Spunta2Si: "E assinalaste também: «{spunta}»",
  s7Spunta2No: "Não assinalaste o pedido de ativação imediata: a caixa estava vazia e deixaste-a vazia.",
  s7Termini: "Aceitaste os Termos de Serviço, versão {versione}. Encontra-los em anexo a este e-mail como ficheiro de texto: guarda-os junto com ele, porque são a versão aplicável ao teu contrato.",
  s7TerminiAltraLingua: "Aceitaste os Termos de Serviço, versão {versione}. Encontra-los em anexo a este e-mail como ficheiro de texto, em {lingua}: o contrato existe apenas em italiano e em inglês, e é a versão italiana que faz fé. Se precisares de uma explicação na tua língua, escreve-nos e damos-ta.",
  s8Titolo: "A garantia legal de conformidade",
  s8Garanzia: "Tal como para qualquer serviço digital vendido a um consumidor, tens direito à garantia legal de conformidade prevista nos articoli 135-octies e seguenti del Codice del Consumo: se o serviço não funcionar como prometido, podes pedir-nos que o reponhamos e, se não conseguirmos, obter uma redução do preço ou o fim do contrato com o reembolso da parte não usufruída.",
  s8Aggiornamenti: "As atualizações necessárias para manter o serviço conforme estão incluídas no preço, durante toda a duração da subscrição.",
  s9Titolo: "Como funciona e com o quê",
  s9Browser: "A Immaginia funciona num browser atualizado (Chrome, Edge, Firefox ou Safari), em computador, tablet e telemóvel: não há nada para instalar e não é preciso um sistema operativo específico.",
  s9Export: "Podes exportar os teus projetos em PNG, JPG, WebP, SVG e PDF, e guardar o ficheiro de trabalho para o voltares a carregar. Não pomos marcas de água nas exportações do teu plano e não bloqueamos a transferência.",
  s9Fine: "Se um dia cancelares ou passares para o plano gratuito, os teus projetos continuam a ser teus: podes sempre abri-los, alterá-los e transferi-los. Voltam a valer os limites do plano gratuito, mas não fechamos nada à chave.",
  s10Titolo: "Reclamações e apoio",
  s10Reclami: "Para qualquer problema ou reclamação escreve para {email}, ou abre um pedido em {url}. Respondemos no prazo de dois dias úteis.",
  s10Indirizzo: "A morada para as reclamações escritas é a mesma da sede: {indirizzo}.",
  s11Titolo: "Quem te vendeu o serviço",
  s11Societa: "{riga}.",
  s11Contatti: "Correio eletrónico: {email}. Código de destinatário para a fatura eletrónica: {sdi}.",
};
