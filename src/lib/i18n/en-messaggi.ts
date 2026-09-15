// ──────────────────────────────────────────────────────────────────────────────
// MESSAGGI, NOTIFICHE, NAVIGAZIONE SOCIAL, COLLEZIONI E TAG (12/9, voce 32).
// Le registrano le superfici che le mostrano: `app/messages`, `app/contatti`, le pagine social.
export const enMessaggi = {
  "collections.delete": "Delete this collection?",
  "messages.title": "Messages",
  "messages.empty": "No conversations yet",
  "messages.emptyDesc": "Private messages work between friends. Visit a friend's profile and press Message.",
  "messages.placeholder": "Write a message…",
  "messages.send": "Send",
  "messages.notFriends": "You can only message each other as friends. Send a friend request first!",
  "messages.login": "Sign in to use messages",
  "messages.select": "Pick a conversation to start chatting",
  "tags.add": "Add a tag…",
  "nav.contatti": "Contact requests",
} as const;

export type enMessaggi = typeof enMessaggi;

