import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// GIAPPONESE — tradotto il 12 agosto 2026.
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
export const ja: TestiConferma = {
  oggetto: "ご注文確認 — {piano}、{periodo}",
  periodoMensile: "月額",
  periodoAnnuale: "年額",
  titolo: "ご注文が確定しました",
  salutoCon: "{nome} 様",
  salutoSenza: "こんにちは",
  intro: "{saluto} ありがとうございます。以下は、ただいま成立した契約の確認です。大切に保管してください。法律により当社がお客様に提供することを義務づけられている情報を、いつでも読み返せる形で記載しており、ご同意いただいた利用規約もこのメールに添付されています。",
  pulsante: "Immaginia を開く",
  piede: "このメールは、お客様が Immaginia でサブスクリプションをご購入されたため送信されています。宣伝メールではなく、ご注文の確認です。ご同意いただいた版の利用規約を添付しています。",
  s1Titolo: "ご購入内容",
  s1Cosa: "{piano}、{periodo}のサブスクリプション。",
  s1Descrizione: "Immaginia はブラウザ上で動作するグラフィックエディターです。{livello} プランには次が含まれます：{caratteristiche}。",
  carSpazio: "プロジェクト用ストレージ {valore}",
  carAi: "月あたり {valore} 回の人工知能処理",
  carBrand: "ブランドキット {valore} 個",
  carMusica: "月あたり {valore} 曲",
  s2Titolo: "料金",
  s2Prezzo: "{perPeriodo}{importo} ユーロ（付加価値税込み）。追加料金は一切ありません。",
  perPeriodoMensile: "月額",
  perPeriodoAnnuale: "年額",
  s2OggiZero: "本日は請求しておりません。リワードで獲得された月分をご利用中です。上記の料金は、それが尽きた時点でお支払いいただく金額です。",
  s2OggiMeno: "割引をご利用いただいたため、本日は {importo} ユーロを請求しました。上記の料金が契約上の価格です。",
  s2Rincaro: "12 か月後、更新価格は{perPeriodo}{importo} ユーロになります。これは契約の一部であるため、今の時点でお知らせします。後から決められた値上げではありません。",
  s2Primi500: "お客様は最初の 500 名のお客様のお一人です。サブスクリプションを継続されるかぎり、この価格は更新時にも維持されます。",
  s3Titolo: "開始時期とお支払い方法",
  s3Data: "ご注文日：{data}。",
  s3Pagamento: "お支払いは、当社に代わって決済を処理する Stripe を通じて、カードまたは PayPal で行われました。カード情報が当社のサーバーを通過することは一切ありません。",
  s3Attivo: "サービスはただちに有効です。このメールを受け取った時点で、サインインしてプランのすべての機能をご利用いただけます。",
  s3Rinnovo: "次回の更新は {data} に予定されています。",
  s4Titolo: "期間・更新・解約",
  s4DurataMensile: "契約期間は 1 か月で、解約されるまで毎月自動的に更新されます。",
  s4DurataAnnuale: "契約期間は 1 年で、解約されるまで毎年自動的に更新されます。",
  s4NessunVincolo: "最低契約期間はありません。いかなる期間にも拘束されません。",
  s4Disdetta: "アカウント設定（{url}）からいつでも、ワンクリックで、理由を告げることなく解約できます。解約はお支払い済みの期間の終了時に効力を生じます。その日まではすべてをご利用いただけます。",
  s5Titolo: "撤回権について",
  s5Diritto: "消費者としてご購入の場合、契約成立から 14 日以内であれば、理由を告げることなくお考えを変えることができます。",
  s5Come: "行使にはお客様の明確な意思表示で足ります。14 日が経過する前に {email} までご連絡ください。特定の書式は不要で、撤回の意思が明確に分かる表現であれば十分です。",
  s5Rimborso: "ご通知から 14 日以内に、お支払いに用いられたのと同じ方法で、お客様のご負担なく返金します。",
  s5ConSpunta: "お客様は 14 日が経過する前に、サービスをただちに有効化するようご依頼になりました。その期間中に撤回される場合、合意された総額を基礎として、サービスを受けられた日数に比例する金額のみを請求し、残額はお返しします。",
  s5SenzaSpunta: "お客様は 14 日が経過する前にサービスを有効化するようご依頼にはなりませんでした。それでも当社は有効化しました。お支払い後に 2 週間お待たせするのは適切でないと考えたからです。その結果はお客様に有利に働きます。14 日以内に撤回される場合、ご利用日数分を差し引くことなく全額を返金します。",
  s5Continuativo: "当社のサービスは一度きりのダウンロードファイルではなく、継続的なデジタルサービスです。すでに有効であることのみを理由に撤回権が失われることはありません。",
  s6Titolo: "撤回のための標準書式",
  s6Avvertenza: "（契約を撤回される場合にのみ、この書式に記入してご返送ください）",
  s6Destinatario: "宛先：{venditore}",
  s6Dichiarazione: "私／私たち（*）は、以下のサービスの提供に係る売買契約を撤回することをここに通知します（*）：",
  s6Ordinato: "注文日（*）／受領日（*）：",
  s6Nome: "消費者の氏名：",
  s6Indirizzo: "消費者の住所：",
  s6Firma: "消費者の署名（この書式を書面で通知する場合のみ）：",
  s6Data: "日付：",
  s6Nota: "（*）該当しないものを削除してください。",
  s7Titolo: "チェックされた内容と日時",
  s7Spunta1: "{data} に次をチェックされました：「{spunta}」",
  s7Spunta2Si: "さらに次もチェックされました：「{spunta}」",
  s7Spunta2No: "即時有効化の依頼はチェックされていません。チェックボックスは空欄のままでした。",
  s7Termini: "利用規約（版 {versione}）にご同意いただきました。このメールにテキストファイルとして添付されています。お客様の契約に適用される版ですので、このメールとあわせて保管してください。",
  s7TerminiAltraLingua: "利用規約（版 {versione}）にご同意いただきました。このメールに{lingua}のテキストファイルとして添付されています。契約はイタリア語と英語でのみ存在し、イタリア語版が正文です。お客様の言語での説明が必要な場合は、ご連絡ください。",
  s8Titolo: "適合性の法定保証",
  s8Garanzia: "消費者に販売されるすべてのデジタルサービスと同様に、お客様には articoli 135-octies e seguenti del Codice del Consumo（イタリア消費法典第 135-octies 条以下）が定める適合性の法定保証が認められます。サービスが約束どおり機能しない場合、適合状態に戻すよう当社に求めることができ、当社がこれを果たせないときは、代金の減額、または契約の解除とご利用にならなかった部分の返金を受けることができます。",
  s8Aggiornamenti: "サービスを適合状態に保つために必要な更新は、サブスクリプション期間の全体にわたり料金に含まれています。",
  s9Titolo: "動作環境と必要なもの",
  s9Browser: "Immaginia は最新のブラウザ（Chrome、Edge、Firefox、Safari）で、パソコン・タブレット・スマートフォン上で動作します。インストールするものはなく、特定の OS も必要ありません。",
  s9Export: "プロジェクトは PNG、JPG、WebP、SVG、PDF で書き出せます。作業ファイルを保存して後から読み込むこともできます。お客様のプランからの書き出しに透かしを入れることはなく、ダウンロードを制限することもありません。",
  s9Fine: "いつか解約されたり無料プランに移行されたりしても、プロジェクトはお客様のものです。いつでも開いて編集し、ダウンロードできます。無料プランの制限は再び適用されますが、当社が何かを閉ざすことはありません。",
  s10Titolo: "苦情とサポート",
  s10Reclami: "問題や苦情がございましたら、{email} までご連絡いただくか、{url} からご依頼ください。2 営業日以内に回答します。",
  s10Indirizzo: "書面による苦情の宛先は、当社の登記上の所在地と同じです：{indirizzo}。",
  s11Titolo: "サービスの販売者",
  s11Societa: "{riga}。",
  s11Contatti: "メール：{email}。電子インボイス用の受信者コード：{sdi}。",
};
