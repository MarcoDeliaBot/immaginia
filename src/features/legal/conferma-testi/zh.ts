import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// CINESE SEMPLIFICATO — tradotto il 12 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del contratto.
// Le formule di legge non sono slogan: le nove righe `s6*` sono il MODULO TIPO
// DI RECESSO dell'allegato I parte B della direttiva 2011/83/UE, `s5ConSpunta`
// e' l'avviso dell'art. 49 c.1 lett. l), e `s5Continuativo` dice che il recesso
// NON si perde. Rese fedelmente nel senso, non parola per parola: per queste
// lingue non esiste una versione ufficiale del modulo, perche' non sono lingue
// dell'Unione.
//
// `s8Garanzia` tiene la citazione IN ITALIANO con la glossa fra parentesi,
// esattamente come fa la versione inglese: una norma si cita col suo nome.
//
// ⛔ DA FAR RILEGGERE A UN LEGALE prima di aprire le vendite in questo mercato.
// Non e' urgente oggi: `PIANI_A_PAGAMENTO_ATTIVI` e' falso e non si vende nulla.
// ───────────────────────────────────────────────────────────────────────────
export const zh: TestiConferma = {
  oggetto: "订单确认 —— {piano}，{periodo}",
  periodoMensile: "按月",
  periodoAnnuale: "按年",
  titolo: "你的订单已确认",
  salutoCon: "你好，{nome}：",
  salutoSenza: "你好：",
  intro: "{saluto}谢谢你。以下是你刚刚订立的合同确认。请保存好：其中包含法律要求我们以可随时重读的形式向你提供的信息，你所接受的服务条款也已随本邮件附上。",
  pulsante: "打开 Immaginia",
  piede: "你收到这封邮件，是因为你在 Immaginia 购买了订阅：这是你的订单确认，不是营销邮件。附件是你所接受的那一版服务条款。",
  s1Titolo: "你买了什么",
  s1Cosa: "{piano}，{periodo}订阅。",
  s1Descrizione: "Immaginia 是一款在浏览器中运行的图形编辑器。{livello} 方案包含：{caratteristiche}。",
  carSpazio: "{valore} 项目存储空间",
  carAi: "每月 {valore} 次人工智能操作",
  carBrand: "{valore} 套品牌工具包",
  carMusica: "每月 {valore} 首音乐",
  s2Titolo: "价格是多少",
  s2Prezzo: "{importo} 欧元{perPeriodo}，含增值税。没有任何额外费用。",
  perPeriodoMensile: "每月",
  perPeriodoAnnuale: "每年",
  s2OggiZero: "我们今天没有向你收取任何费用：你正在使用通过奖励获得的月份。上面的价格是这些月份用完后你将支付的金额。",
  s2OggiMeno: "今天我们向你收取了 {importo} 欧元，因为你使用了折扣。上面的价格是合同价格。",
  s2Rincaro: "十二个月之后，续订价格将变为 {importo} 欧元{perPeriodo}。我们现在就告诉你，因为这属于合同内容：它不是事后决定的涨价。",
  s2Primi500: "你是前 500 位客户之一：只要你保留订阅，这个价格在续订时同样属于你。",
  s3Titolo: "何时开始，以及你如何付款",
  s3Data: "下单日期：{data}。",
  s3Pagamento: "你通过 Stripe 使用银行卡或 PayPal 付款，由 Stripe 代我们处理支付：你的卡片信息从不经过我们的服务器。",
  s3Attivo: "服务立即生效：收到这封邮件后，你就可以登录并使用你方案中的全部功能。",
  s3Rinnovo: "下一次续订日期为 {data}。",
  s4Titolo: "期限、续订与取消",
  s4DurataMensile: "合同期限为一个月，并每月自动续订，直到你取消为止。",
  s4DurataAnnuale: "合同期限为一年，并每年自动续订，直到你取消为止。",
  s4NessunVincolo: "没有最短期限：你不被任何期限约束。",
  s4Disdetta: "你可以随时在账户设置（{url}）中取消，一次点击即可，无需说明理由。取消在你已付费的周期结束时生效：在那一天之前，你仍可继续使用全部功能。",
  s5Titolo: "你的撤回权",
  s5Diritto: "如果你以消费者身份购买，自合同订立之日起你有 14 天时间改变主意，无需说明任何理由。",
  s5Come: "行使该权利，只需你作出明确声明：在 14 天期满前写信至 {email}。无需特定格式——任何能清楚表明你希望撤回的措辞都可以。",
  s5Rimborso: "我们在收到你的通知后 14 天内退款，使用你付款时的同一方式，不向你收取任何费用。",
  s5ConSpunta: "你要求我们在 14 天期满前立即启用服务。如果你在这些天内撤回，我们只按已约定总价、依你已获得服务的天数按比例计费：其余部分退还给你。",
  s5SenzaSpunta: "你没有要求我们在 14 天期满前启用服务。我们仍然启用了，因为让你在付款后再等两周在我们看来并不妥当——但由此产生的后果对你有利：如果你在 14 天内撤回，我们全额退款，不为你已使用的天数保留任何费用。",
  s5Continuativo: "我们提供的是持续性数字服务，而不是一次性下载的文件：撤回权不会仅仅因为服务已经启用而丧失。",
  s6Titolo: "标准撤回表格",
  s6Avvertenza: "（只有在你希望撤回合同时，才填写并寄回本表格）",
  s6Destinatario: "致：{venditore}",
  s6Dichiarazione: "本人／我们（*）在此通知，本人／我们（*）撤回本人／我们（*）就提供以下服务所订立的买卖合同：",
  s6Ordinato: "订购日期（*）／收到日期（*）：",
  s6Nome: "消费者姓名：",
  s6Indirizzo: "消费者地址：",
  s6Firma: "消费者签名（仅在以纸质形式提交本表格时需要）：",
  s6Data: "日期：",
  s6Nota: "（*）删除不适用者。",
  s7Titolo: "你勾选了什么，以及在何时",
  s7Spunta1: "你在 {data} 勾选了：“{spunta}”",
  s7Spunta2Si: "你还勾选了：“{spunta}”",
  s7Spunta2No: "你没有勾选立即启用的请求：该选项框是空的，你也让它保持为空。",
  s7Termini: "你接受了服务条款，版本 {versione}。你会在本邮件附件中找到它的文本文件：请与本邮件一并保存，因为那是适用于你合同的版本。",
  s7TerminiAltraLingua: "你接受了服务条款，版本 {versione}。你会在本邮件附件中找到它的文本文件，语言为{lingua}：合同仅有意大利文和英文两个版本，其中意大利文版本具有权威效力。如果你需要用自己的语言获得解释，写信给我们，我们会提供。",
  s8Titolo: "法定符合性保证",
  s8Garanzia: "与向消费者出售的每一项数字服务一样，你享有 articoli 135-octies e seguenti del Codice del Consumo（意大利《消费法典》第 135-octies 条及以下各条）所规定的法定符合性保证：如果服务未按承诺运行，你可以要求我们使其恢复符合性；如果我们未能做到，你可以获得降价，或者解除合同并就你未享用的部分获得退款。",
  s8Aggiornamenti: "为使服务保持符合性所需的更新已包含在价格中，覆盖整个订阅期间。",
  s9Titolo: "如何运行，以及你需要什么",
  s9Browser: "Immaginia 在最新版浏览器（Chrome、Edge、Firefox 或 Safari）中运行，可用于电脑、平板和手机：无需安装任何东西，也不需要特定的操作系统。",
  s9Export: "你可以将项目导出为 PNG、JPG、WebP、SVG 和 PDF，并保存工作文件以便日后重新载入。我们不会在你方案的导出文件上添加水印，也不会阻止下载。",
  s9Fine: "如果有一天你取消订阅或转为免费方案，你的项目依然属于你：你随时可以打开、编辑和下载它们。免费方案的限制会重新适用，但我们不会把任何东西锁起来。",
  s10Titolo: "投诉与支持",
  s10Reclami: "如有任何问题或投诉，请写信至 {email}，或在 {url} 提交请求。我们在两个工作日内回复。",
  s10Indirizzo: "书面投诉的地址与我们的注册办事处相同：{indirizzo}。",
  s11Titolo: "是谁把服务卖给你的",
  s11Societa: "{riga}。",
  s11Contatti: "电子邮箱：{email}。电子发票接收码：{sdi}。",
};
