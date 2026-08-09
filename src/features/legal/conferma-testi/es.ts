import type { TestiConferma } from "./tipo";

// ───────────────────────────────────────────────────────────────────────────
// SPAGNOLO — tradotto dall'italiano il 9 agosto 2026.
//
// La sorgente e' `it.ts`, che e' anche la versione autoritativa del
// contratto. Le formule di legge non sono slogan: `s5ConSpunta` e'
// l'avviso dell'art. 49 c.1 lett. l), le nove righe `s6*` sono il modulo
// tipo di recesso dell'allegato I parte B della direttiva 2011/83/UE, e
// `s5Continuativo` dice che il recesso NON si perde. Cambiarle a orecchio
// le rompe, e c'e' una prova che le sorveglia in tutte e trentadue le lingue.
//
// Una rilettura giuridica indipendente ha corretto 8 stringhe.
//
// Scelte da rivedere se qualcuno madrelingua le legge:
//  · s6*: he usado la formulación oficial española del modelo de formulario de desistimiento tal como aparece en el anexo I letra B de la Directiva 2011/83/UE en su versión española (recogida en el anexo B del TRLGDCU). Esa versión oficial usa el tratamiento de usted («si desea desistir», «le comunico»),
//  · s6Destinatario: la versión española oficial dice «A la atención de:» (no «Destinatario:»). Lo he mantenido así, aunque en italiano el original diga «Destinatario».
//  · s8Garanzia: «Codice del Consumo» se queda en italiano por indicación, pero he añadido «italiano» detrás para que un consumidor español no crea que se refiere al TRLGDCU. Un revisor podría preferir dejarlo sin la aclaración.
//  · s8Garanzia: he traducido «la fine del contratto» por «la resolución del contrato», que es el término técnico español; «el fin del contrato» sería más llano pero jurídicamente impreciso.
//  · s4Titolo/s4Disdetta: «disdetta» se ha traducido como «baja» (registro coloquial y habitual en servicios por suscripción en España) en lugar de «desistimiento» o «resolución», para no confundirla con el derecho de desistimiento del apartado 5, que es cosa distinta.
//  · salutoSenza: «Hola:» con dos puntos es la puntuación correcta del saludo en español; con {nome} he dejado la coma («Hola {nome},») para que el texto siga fluyendo en la frase siguiente, como en el original. Un revisor purista pondría dos puntos también ahí.
// ───────────────────────────────────────────────────────────────────────────
export const es: TestiConferma = {
  oggetto: "Confirmación de pedido — {piano} {periodo}",
  periodoMensile: "mensual",
  periodoAnnuale: "anual",
  titolo: "Tu pedido está confirmado",
  salutoCon: "Hola {nome},",
  salutoSenza: "Hola,",
  intro: "{saluto} gracias. Aquí abajo tienes la confirmación del contrato que acabas de celebrar. Guárdala: contiene la información que por ley debemos darte en un formato que puedas releer cuando quieras, y las Condiciones que has aceptado van adjuntas a este correo.",
  pulsante: "Abrir Immaginia",
  piede: "Recibes este correo porque has comprado una suscripción en Immaginia: es la confirmación de tu pedido, no un mensaje publicitario. Adjuntas encontrarás las Condiciones del Servicio en la versión que has aceptado.",
  s1Titolo: "Qué has comprado",
  s1Cosa: "{piano}, suscripción {periodo}.",
  s1Descrizione: "Immaginia es un editor gráfico que funciona en el navegador. El plan {livello} incluye: {caratteristiche}.",
  carSpazio: "{valore} de espacio para tus proyectos",
  carAi: "{valore} operaciones de inteligencia artificial al mes",
  carBrand: "{valore} kits de marca",
  carMusica: "{valore} pistas musicales al mes",
  s2Titolo: "Cuánto cuesta",
  s2Prezzo: "{importo} € {perPeriodo}, IVA incluido. No hay costes adicionales.",
  perPeriodoMensile: "al mes",
  perPeriodoAnnuale: "al año",
  s2OggiZero: "Hoy no te hemos cobrado nada: estás usando los meses que has ganado con los premios. El precio de arriba es el que pagarás cuando se acaben.",
  s2OggiMeno: "Hoy te hemos cobrado {importo} €, porque has usado un descuento. El precio de arriba es el del contrato.",
  s2Rincaro: "Al cabo de doce meses el precio de renovación pasa a ser {importo} € {perPeriodo}. Te lo decimos ahora porque forma parte del contrato: no es una subida decidida después.",
  s2Primi500: "Estás entre los primeros 500 clientes: este precio sigue siendo el tuyo también en las renovaciones, mientras no interrumpas la suscripción.",
  s3Titolo: "Cuándo empieza y cómo has pagado",
  s3Data: "Pedido del {data}.",
  s3Pagamento: "Has pagado con tarjeta o PayPal a través de Stripe, que gestiona el pago por nosotros: los datos de tu tarjeta no pasan por nuestros servidores.",
  s3Attivo: "El servicio está activo desde ya: puedes entrar y usar todas las funciones de tu plan en cuanto recibas este correo.",
  s3Rinnovo: "La próxima renovación está prevista para el {data}.",
  s4Titolo: "Duración, renovación y baja",
  s4DurataMensile: "El contrato dura un mes y se renueva automáticamente cada mes, mientras no lo canceles.",
  s4DurataAnnuale: "El contrato dura un año y se renueva automáticamente cada año, mientras no lo canceles.",
  s4NessunVincolo: "No hay ninguna permanencia mínima: no estás atado a ningún periodo.",
  s4Disdetta: "Puedes darte de baja cuando quieras desde los ajustes de tu cuenta ({url}), con un clic y sin tener que dar explicaciones. La baja surte efecto al final del periodo que ya has pagado: hasta ese día sigues usándolo todo.",
  s5Titolo: "Tu derecho de desistimiento",
  s5Diritto: "Si compras como consumidor tienes 14 días naturales desde la celebración del contrato para cambiar de idea, sin tener que dar ningún motivo.",
  s5Come: "Para ejercerlo basta con una declaración explícita tuya: escribe a {email} antes de que terminen los 14 días. No hace falta un formulario concreto: vale cualquier frase de la que se entienda que quieres desistir.",
  s5Rimborso: "Te devolvemos el dinero en un plazo de 14 días naturales desde tu comunicación, con el mismo medio de pago que has usado, sin ningún coste para ti.",
  s5ConSpunta: "Has pedido que el servicio se active enseguida, antes de que venzan los 14 días. Si desistes durante esos días, solo te cobramos el importe proporcional a los días en los que has tenido el servicio, calculado sobre el precio total acordado: el resto te lo devolvemos.",
  s5SenzaSpunta: "No nos has pedido que activáramos el servicio antes de que vencieran los 14 días. Lo hemos activado igualmente, porque nos parece mal hacerte esperar dos semanas después de que hayas pagado, pero la consecuencia es a tu favor: si desistes dentro de los 14 días te devolvemos el importe íntegro, sin retener nada por los días que hayas usado.",
  s5Continuativo: "El nuestro es un servicio digital continuado, no un archivo que se descarga una vez: el derecho de desistimiento no se pierde por el hecho de que el servicio ya esté activo.",
  s6Titolo: "Modelo de formulario de desistimiento",
  s6Avvertenza: "(solo debe cumplimentar y enviar el presente formulario si desea desistir del contrato)",
  s6Destinatario: "A la atención de: {venditore}",
  s6Dichiarazione: "Por la presente le comunico/comunicamos (*) que desisto de mi/desistimos de nuestro (*) contrato de prestación del siguiente servicio:",
  s6Ordinato: "Pedido el (*) / recibido el (*):",
  s6Nome: "Nombre del consumidor y usuario o de los consumidores y usuarios:",
  s6Indirizzo: "Domicilio del consumidor y usuario o de los consumidores y usuarios:",
  s6Firma: "Firma del consumidor y usuario o de los consumidores y usuarios (solo si el presente formulario se presenta en papel):",
  s6Data: "Fecha:",
  s6Nota: "(*) Táchese lo que no proceda.",
  s7Titolo: "Qué has marcado, y cuándo",
  s7Spunta1: "El {data} marcaste: «{spunta}»",
  s7Spunta2Si: "Y marcaste también: «{spunta}»",
  s7Spunta2No: "No marcaste la solicitud de activación inmediata: la casilla estaba vacía y la dejaste vacía.",
  s7Termini: "Has aceptado las Condiciones del Servicio, versión {versione}. Las tienes adjuntas a este correo como archivo de texto: guárdalas junto con él, porque son la versión aplicable a tu contrato.",
  s7TerminiAltraLingua: "Has aceptado las Condiciones del Servicio, versión {versione}. Las tienes adjuntas a este correo como archivo de texto, en {lingua}: el contrato existe solo en italiano y en inglés, y la versión italiana es la que da fe. Si necesitas una explicación en tu idioma, escríbenos y te la damos.",
  s8Titolo: "La garantía legal de conformidad",
  s8Garanzia: "Como con cualquier servicio digital vendido a un consumidor, tienes derecho a la garantía legal de conformidad prevista en los artículos 135-octies y siguientes del Codice del Consumo italiano: si el servicio no funciona como te hemos prometido, puedes pedirnos que lo restablezcamos y, si no lo conseguimos, obtener una reducción del precio o la resolución del contrato con la devolución de la parte no disfrutada.",
  s8Aggiornamenti: "Las actualizaciones necesarias para mantener el servicio conforme están incluidas en el precio, durante toda la duración de la suscripción.",
  s9Titolo: "Cómo funciona y con qué",
  s9Browser: "Immaginia funciona en un navegador actualizado (Chrome, Edge, Firefox o Safari), en ordenador, tableta y móvil: no hay nada que instalar y no hace falta un sistema operativo concreto.",
  s9Export: "Puedes exportar tus proyectos en PNG, JPG, WebP, SVG y PDF, y guardar el archivo de trabajo para volver a cargarlo. No ponemos marcas de agua en las exportaciones de tu plan y no bloqueamos la descarga.",
  s9Fine: "Si algún día te das de baja o pasas al plan gratuito, tus proyectos siguen siendo tuyos: siempre puedes abrirlos, modificarlos y descargarlos. Vuelven a aplicarse los límites del plan gratuito, pero no cerramos nada con llave.",
  s10Titolo: "Reclamaciones y asistencia",
  s10Reclami: "Ante cualquier problema o reclamación escribe a {email}, o abre una solicitud desde {url}. Respondemos en un plazo de dos días laborables.",
  s10Indirizzo: "La dirección para las reclamaciones por escrito es la misma que la del domicilio social: {indirizzo}.",
  s11Titolo: "Quién te ha vendido el servicio",
  s11Societa: "{riga}.",
  s11Contatti: "Correo electrónico: {email}. Código de destinatario para la factura electrónica: {sdi}.",
};
