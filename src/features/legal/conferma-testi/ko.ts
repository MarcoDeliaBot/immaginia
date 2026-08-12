import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// COREANO — tradotto il 12 agosto 2026.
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
export const ko: TestiConferma = {
  oggetto: "주문 확인 — {piano}, {periodo}",
  periodoMensile: "월간",
  periodoAnnuale: "연간",
  titolo: "주문이 확정되었습니다",
  salutoCon: "{nome} 님, 안녕하세요.",
  salutoSenza: "안녕하세요.",
  intro: "{saluto} 감사합니다. 아래는 방금 체결하신 계약의 확인 내용입니다. 잘 보관해 주세요. 법에 따라 저희가 제공해야 하는 정보를 언제든 다시 읽을 수 있는 형태로 담고 있으며, 동의하신 이용약관도 이 메일에 첨부되어 있습니다.",
  pulsante: "Immaginia 열기",
  piede: "이 메일은 Immaginia에서 구독을 구매하셨기 때문에 발송되었습니다. 마케팅 메일이 아니라 주문 확인서입니다. 동의하신 버전의 이용약관을 첨부합니다.",
  s1Titolo: "구매하신 내용",
  s1Cosa: "{piano}, {periodo} 구독.",
  s1Descrizione: "Immaginia는 브라우저에서 실행되는 그래픽 편집기입니다. {livello} 요금제에는 다음이 포함됩니다: {caratteristiche}.",
  carSpazio: "프로젝트 저장 공간 {valore}",
  carAi: "월 {valore}회 인공지능 작업",
  carBrand: "브랜드 키트 {valore}개",
  carMusica: "월 {valore}곡",
  s2Titolo: "요금",
  s2Prezzo: "{perPeriodo} {importo}유로, 부가가치세 포함. 추가 비용은 없습니다.",
  perPeriodoMensile: "월",
  perPeriodoAnnuale: "연",
  s2OggiZero: "오늘은 아무것도 청구하지 않았습니다. 보상으로 얻으신 개월 수를 사용 중이시기 때문입니다. 위 요금은 그것이 모두 소진된 뒤 지불하시게 될 금액입니다.",
  s2OggiMeno: "할인을 사용하셨기 때문에 오늘 {importo}유로를 청구했습니다. 위 요금이 계약상 가격입니다.",
  s2Rincaro: "12개월이 지나면 갱신 가격은 {perPeriodo} {importo}유로가 됩니다. 계약의 일부이므로 지금 알려드립니다. 나중에 결정된 인상이 아닙니다.",
  s2Primi500: "고객님은 첫 500명의 고객 중 한 분입니다. 구독을 유지하시는 한 이 가격은 갱신 시에도 그대로 유지됩니다.",
  s3Titolo: "언제 시작되며 어떻게 결제하셨는지",
  s3Data: "주문일: {data}.",
  s3Pagamento: "저희를 대신해 결제를 처리하는 Stripe를 통해 카드 또는 PayPal로 결제하셨습니다. 카드 정보는 저희 서버를 거치지 않습니다.",
  s3Attivo: "서비스는 즉시 활성화됩니다. 이 메일을 받으신 즉시 로그인하여 요금제의 모든 기능을 사용하실 수 있습니다.",
  s3Rinnovo: "다음 갱신일은 {data}입니다.",
  s4Titolo: "기간, 갱신 및 해지",
  s4DurataMensile: "계약 기간은 1개월이며, 해지하실 때까지 매월 자동으로 갱신됩니다.",
  s4DurataAnnuale: "계약 기간은 1년이며, 해지하실 때까지 매년 자동으로 갱신됩니다.",
  s4NessunVincolo: "최소 약정 기간이 없습니다. 어떤 기간에도 묶이지 않으십니다.",
  s4Disdetta: "계정 설정({url})에서 언제든지 클릭 한 번으로, 이유를 밝히지 않고 해지하실 수 있습니다. 해지는 이미 결제하신 기간이 끝날 때 효력이 발생합니다. 그날까지는 모든 기능을 계속 사용하실 수 있습니다.",
  s5Titolo: "청약철회권",
  s5Diritto: "소비자로서 구매하시는 경우, 계약 체결일로부터 14일 이내에는 이유를 밝히지 않고 마음을 바꾸실 수 있습니다.",
  s5Come: "행사하시려면 명확한 의사표시만으로 충분합니다. 14일이 지나기 전에 {email}로 알려주세요. 특별한 양식은 필요하지 않으며, 철회 의사가 분명히 드러나는 표현이면 됩니다.",
  s5Rimborso: "통지를 받은 날로부터 14일 이내에, 결제하신 것과 동일한 수단으로, 고객님께 아무런 비용 없이 환불해 드립니다.",
  s5ConSpunta: "고객님께서는 14일이 지나기 전에 서비스를 즉시 활성화해 달라고 요청하셨습니다. 그 기간에 철회하시는 경우, 합의된 총액을 기준으로 서비스를 이용하신 일수에 비례하는 금액만 청구하고 나머지는 돌려드립니다.",
  s5SenzaSpunta: "고객님께서는 14일이 지나기 전에 서비스를 활성화해 달라고 요청하지 않으셨습니다. 그럼에도 저희는 활성화했습니다. 결제 후 2주를 기다리시게 하는 것이 옳지 않다고 보았기 때문입니다. 그 결과는 고객님께 유리합니다. 14일 이내에 철회하시면 이용하신 일수를 공제하지 않고 전액을 환불해 드립니다.",
  s5Continuativo: "저희 서비스는 한 번 내려받는 파일이 아니라 계속 제공되는 디지털 서비스입니다. 서비스가 이미 활성화되었다는 이유만으로 청약철회권이 소멸하지는 않습니다.",
  s6Titolo: "표준 청약철회 서식",
  s6Avvertenza: "(계약을 철회하고자 하실 때에만 이 서식을 작성하여 반송해 주세요)",
  s6Destinatario: "수신: {venditore}",
  s6Dichiarazione: "본인/당사(*)는 아래 서비스의 제공에 관한 매매계약을 철회함을 이에 통지합니다(*):",
  s6Ordinato: "주문일(*) / 수령일(*):",
  s6Nome: "소비자 성명:",
  s6Indirizzo: "소비자 주소:",
  s6Firma: "소비자 서명(이 서식을 서면으로 통지하는 경우에만):",
  s6Data: "날짜:",
  s6Nota: "(*) 해당하지 않는 것은 삭제하십시오.",
  s7Titolo: "무엇을, 언제 체크하셨는지",
  s7Spunta1: "{data}에 다음을 체크하셨습니다: \"{spunta}\"",
  s7Spunta2Si: "그리고 다음도 체크하셨습니다: \"{spunta}\"",
  s7Spunta2No: "즉시 활성화 요청은 체크하지 않으셨습니다. 확인란은 비어 있었고 그대로 두셨습니다.",
  s7Termini: "이용약관 {versione} 버전에 동의하셨습니다. 이 메일에 텍스트 파일로 첨부되어 있습니다. 고객님의 계약에 적용되는 버전이므로 이 메일과 함께 보관해 주세요.",
  s7TerminiAltraLingua: "이용약관 {versione} 버전에 동의하셨습니다. 이 메일에 {lingua} 텍스트 파일로 첨부되어 있습니다. 계약은 이탈리아어와 영어로만 존재하며, 이탈리아어본이 정본입니다. 고객님의 언어로 설명이 필요하시면 연락 주세요.",
  s8Titolo: "적합성에 대한 법정 보증",
  s8Garanzia: "소비자에게 판매되는 모든 디지털 서비스와 마찬가지로, 고객님께는 articoli 135-octies e seguenti del Codice del Consumo(이탈리아 소비자법 제135-octies조 이하)가 정하는 적합성에 대한 법정 보증이 인정됩니다. 서비스가 약속대로 작동하지 않으면 적합한 상태로 되돌려 달라고 저희에게 요구하실 수 있고, 저희가 이를 이행하지 못하면 대금 감액 또는 계약 해제와 함께 이용하지 못하신 부분에 대한 환불을 받으실 수 있습니다.",
  s8Aggiornamenti: "서비스를 적합한 상태로 유지하는 데 필요한 업데이트는 구독 기간 전체에 걸쳐 요금에 포함되어 있습니다.",
  s9Titolo: "어떻게 작동하며 무엇이 필요한지",
  s9Browser: "Immaginia는 최신 브라우저(Chrome, Edge, Firefox 또는 Safari)에서 컴퓨터, 태블릿, 휴대전화로 실행됩니다. 설치할 것이 없으며 특정 운영체제도 필요하지 않습니다.",
  s9Export: "프로젝트를 PNG, JPG, WebP, SVG, PDF로 내보낼 수 있고, 작업 파일을 저장해 두었다가 나중에 다시 불러올 수 있습니다. 고객님 요금제의 내보내기에 워터마크를 넣지 않으며 다운로드를 막지도 않습니다.",
  s9Fine: "언젠가 해지하시거나 무료 요금제로 옮기셔도 프로젝트는 고객님의 것입니다. 언제든 열고, 편집하고, 내려받으실 수 있습니다. 무료 요금제의 제한이 다시 적용되지만, 저희가 무언가를 잠가 두지는 않습니다.",
  s10Titolo: "불만 접수와 지원",
  s10Reclami: "문제나 불만이 있으시면 {email}로 알려주시거나 {url}에서 요청을 남겨주세요. 영업일 기준 2일 이내에 답변드립니다.",
  s10Indirizzo: "서면 불만 접수 주소는 저희 등기상 주소와 동일합니다: {indirizzo}.",
  s11Titolo: "서비스를 판매한 주체",
  s11Societa: "{riga}.",
  s11Contatti: "이메일: {email}. 전자 인보이스 수신자 코드: {sdi}.",
};
