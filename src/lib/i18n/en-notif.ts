// ──────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA CAMPANELLA, FUORI DAL PACCHETTO INIZIALE (voce 32, 2/9).
//
// `en.ts` e' l'unico dizionario nel pacchetto iniziale e lo scarica ogni pagina:
// le notifiche le mostra la campanella, non la home.
// ──────────────────────────────────────────────────────────────────────────────
export const enNotif = {
  "notif.title": "Notifications",
  "notif.empty": "No notifications yet",
  "notif.someone": "Someone",
  "notif.follow": "{name} started following you",
  "notif.like": "{name} liked «{title}»",
  "notif.comment": "{name} commented on «{title}»",
  "notif.critique": "{name} wrote a critique of «{title}»",
  "notif.friend_request": "{name} sent you a friend request",
  "notif.friend_accept": "{name} accepted your friend request",
  "notif.support_reply": "The Immaginia team replied to: {title}",
  "notif.project_invite": "{name} invited you to the project “{title}”",
  "notif.project_stage": "{name} moved “{title}”",
  "notif.contatto_richiesta": "{name} sent you a contact request",
  "notif.contatto_accettato": "{name} accepted your contact request",
  "notif.project_note": "{name} added a note on {title}: '{testo}'",
} as const;

