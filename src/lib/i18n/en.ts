// ── Immaginia i18n — ENGLISH (native language) ───────────────────────────
// Flat dictionary, dot-namespaced keys. This file is the source of truth:
// it.ts must mirror every key. Add keys here first.

export const en = {
  // ── Editor rail (sidebar) ──

  // ── Common ──
  "common.close": "Close",
  "common.add": "Add",
  "common.delete": "Delete",
  "common.duplicate": "Duplicate",
  "common.cancel": "Cancel",
  "common.apply": "Apply",
  "common.save": "Save",
  "common.loading": "Loading…",
  "common.search": "Search",
  "common.upload": "Upload",
  "common.back": "Back",
  "common.language": "Language",

  // ── Navbar ──
  // ── Canvas context menu ──

  "settings.rail": "Sidebar items",
  "settings.rail.desc": "Choose which buttons appear in the sidebar — Settings always stays visible. Stickers, Frames and QR also live inside Elements.",

  // ── Share ──

  // ── Text sidebar ──

  // ── Shape sidebar ──

  // ── Frames sidebar ──

  // ── Decor sidebar ──

  // ── Images sidebar ──
  "images.title": "Images",
  "images.desc": "Search free photos or upload yours",
  "images.search.placeholder": "Search photos (sea, food, backgrounds…)",
  "images.search.clear": "Clear search",
  "images.upload": "Upload an image",
  "images.unavailable": "Images unavailable",
  "images.none": "No photos for “{query}”. Try another word.",
  "images.results": "{count} photos for “{query}”",
  "images.loadMore": "Load more photos",
  "images.frameHint": "Frame selected: the next photo you click will fill the shape.",

  // ── Sticker sidebar ──

  // ── Draw sidebar ──

  // ── Layers sidebar ──

  // ── QR sidebar ──

  // ── AI sidebar ──

  // ── Remove BG / Magic eraser ──

  // ── Filter sidebar ──

  // ── Fill / stroke sidebars ──

  // ── Opacity ──

  // ── Font sidebar ──

  // ── Settings sidebar ──
  "settings.title": "Settings",
  "settings.desc": "Resize the page or change its background",
  "settings.width": "Width",
  "settings.height": "Height",
  "settings.resize": "Resize",
  "settings.magicResize": "Magic resize",
  "settings.magicResize.desc": "Elements scale along with the page",
  "settings.background": "Background color",
  "settings.presets": "Common sizes",
  "settings.language": "Language",
  "settings.language.desc": "Interface language",
  "settings.language.en": "English",
  "settings.language.it": "Italiano",

  // ── Templates sidebar ──
  "templates.title": "Templates",
  "templates.desc": "Start from a ready-made design",
  "templates.empty": "No templates available yet",
  "templates.replaceWarning": "The template replaces the current page content",

  // ── Properties panel ──

  // ── Toolbar / floating toolbar ──

  // ── Page strip (multi-page) ──
  "pages.page": "Page",
  "pages.of": "of",
  "pages.add": "Add page",
  "pages.duplicate": "Duplicate page",
  "pages.delete": "Delete page",
  "pages.rename": "Rename page",
  "pages.moveLeft": "Move left",
  "pages.moveRight": "Move right",
  "pages.max": "Limit reached: max {max} pages per project",

  // ── Footer ──
  "footer.zoomIn": "Zoom in",
  "footer.zoomOut": "Zoom out",
  "footer.zoomFit": "Fit to screen",
  "footer.grid": "Grid",
  "footer.guides": "Guides",
  "footer.rulers": "Rulers",

  // ── Dashboard ──
  "dash.untitled": "Untitled project",

  // ── Auth ──
  "auth.error.generic": "Something went wrong. Try again.",

  // ── Subscriptions / paywall ──
  "pro.title": "Upgrade to Immaginia Pro",
  "pro.desc": "Unlock all the magic tools",
  "pro.feature.ai": "Coming: shared boards, full Video Studio, generated images that stay yours",
  "pro.feature.templates": "Subscriber-only templates",
  "pro.cta": "Upgrade now",
  "pro.manage": "Manage subscription",
  "pro.success": "Welcome to {piano}!",
  "pro.canceled": "Checkout canceled",

  // ── Toasts / errors ──
  "toast.projectCreated": "Project created",
  "toast.projectCreateFailed": "Could not create the project",
  "toast.projectDeleted": "Project deleted",
  "toast.projectDeleteFailed": "Could not delete the project",
  "toast.projectCopied": "Copy created",
  "toast.projectCopyFailed": "Could not copy the project",
  "toast.saveFailed": "Failed to save the project",
  "toast.imageFailed": "Could not load the image",
  "toast.genericError": "Something went wrong",
  "toast.sessionFailed": "Failed to create session",

  // ── Common (extra) ──
  "common.image": "Image",
  "common.areYouSure": "Are you sure?",
  "common.confirm": "Confirm",
  "common.continue": "Continue",

  // ── Stickers (extra) ──

  // ── Shapes / Images (extra) ──
  "images.alt": "Image",

  // ── AI hub ──

  // ── Remove BG / Magic eraser (extra) ──

  // ── Filters (extra) ──

  // ── Settings: grid, guides, helpers ──
  "settings.grid.squares": "Squares",
  "settings.grid.squareSize": "Square size",
  "settings.grid.snap": "Snap to grid",
  "settings.guides.addV": "＋ Vertical",
  "settings.guides.addH": "＋ Horizontal",
  "settings.guides.lock": "Lock guides",
  "settings.guides.clear": "Clear all guides",
  "settings.guides.hint": "Tip: click the rulers to add a guide at that spot, then drag it. Elements snap to guides on their own.",
  "settings.helpers": "Helpers",
  "settings.smartGuides": "Smart guides (magnet)",
  "settings.snap.hint": "Hold Ctrl (or ⌘) while dragging to pause snapping for a moment.",

  // ── Templates (extra) ──
  "templates.loadError": "Failed to fetch templates",

  // ── Navbar (extra) ──

  // ── Toolbar (extra) ──

  // ── Layers (extra) ──

  // ── Pages (extra) ──
  "pages.options": "Page {n} options",
  "pages.copySuffix": "(copy)",

  // ── Mask frames (properties panel) ──

  // ── Properties panel (extra) ──

  // ── Dashboard (extra) ──

  // ── Dashboard V2 ──
  "dash.preset.post": "Social post",
  "dash.preset.story": "Story",
  "dash.preset.presentation": "Presentation",
  "dash.preset.a4": "A4 document",
  "dash.preset.poster": "Poster",
  "dash.preset.card": "Cover",
  "dash.preset.video": "Video",

  // ── Pro (extra) ──
  "pro.feature.projects": "Up to 5 Brand Kits instead of one",
  "pro.canceled.desc": "We could not process your payment",
  "pro.success.desc": "Your {piano} plan is active.",

  // ── Auth (extra) ──

  // ── Sticker categories ──

  // ── Text effects (proper names like Lift/Neon/Splice/Glitch stay) ──
  "np.f.igpost": "Instagram Post",
  "np.f.igvert": "Instagram Post (vertical)",
  "np.f.igstory": "Instagram Story",
  "np.f.fbpost": "Facebook Post",
  "np.f.fbcover": "Facebook Cover",
  "np.f.ytthumb": "YouTube Thumbnail",
  "np.f.ytbanner": "YouTube Banner",
  "np.f.xpost": "X (Twitter) Post",
  "np.f.lipost": "LinkedIn Post",
  "np.f.pin": "Pinterest Pin",
  "np.f.tiktok": "TikTok Video",
  "np.f.wastatus": "WhatsApp Status",
  "np.f.bizcard": "Business card",
  "np.f.flyer": "Flyer",
  "np.f.a4": "A4",
  "np.f.poster": "Poster",
  "np.f.invite": "Invitation",
  "np.f.cert": "Certificate",
  "np.f.pres169": "Presentation (16:9)",
  "np.f.pres43": "Presentation (4:3)",
  "np.f.blogbanner": "Blog Banner",
  "np.f.emailheader": "Email header",
  "np.f.ebook": "eBook Cover",
  "np.f.podcast": "Podcast Cover",
  "np.f.logo": "Logo",
  "np.f.cv": "CV",
  "np.f.moodboard": "Moodboard",
  "np.f.mindmap": "Mind map",
  "np.title": "Create a new design",
  "np.custom": "Custom size",
  "np.create": "Create design",
  "np.lockRatio": "Lock proportions",
  "np.cat.social": "Social media",
  "np.cat.print": "For print",
  "np.cat.web": "Web & presentations",
  "np.cat.business": "Business & personal",
  "templates.dialog.title": "Replace the template?",
  "templates.dialog.desc": "Start fresh with the new template or add it as a page to your current project.",
  "templates.addAsPage": "Add as new page",
  "templates.replace": "Replace",
  "common.dontShowAgain": "Don't show again",
  "pages.thumbSize": "Thumbnail size",
  "feedback.title": "Send feedback",
  "feedback.desc": "Ideas, problems, wishes: we read everything.",
  "feedback.placeholder": "Tell us what you'd improve or what didn't work…",
  "feedback.email": "Your email (optional, for a reply)",
  "feedback.send": "Send",
  "feedback.sent": "Thank you! Feedback received.",
  "feedback.error": "Couldn't send right now — try again in a moment.",
  "activity.title": "Recent activity",
  "activity.create": "Project created",
  "activity.rename": "Project renamed",
  "activity.duplicate": "Project duplicated",
  "activity.delete": "Project deleted",
  "activity.other": "Action",

  // Effetti immagine V2 (posterize, retino, puntini, glitch)

  // Log attività: export e template (19/7)
  "activity.exportFmt": "Design exported ({fmt})",
  "activity.template": "Template applied",

  // Dock del progetto: Note + Cronologia (19/7)

  // Note di progetto: taccuino richieste cliente (19/7)

  // Impostazioni account (Marco 19/7)

  // Profilo account: nome, uso, avatar (19/7)

  // Profilo social Tranche 1: handle, bio, nascita, gender, ecc (19/7)
  "social.publish": "Publish to profile",
  "social.unpublish": "Unpublish",
  "notif.title": "Notifications",
  "notif.empty": "No notifications yet",
  "notif.someone": "Someone",
  "notif.follow": "{name} started following you",
  "notif.like": "{name} liked «{title}»",
  "notif.comment": "{name} commented on «{title}»",
  "notif.friend_request": "{name} sent you a friend request",
  "notif.friend_accept": "{name} accepted your friend request",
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
  "footer.terms": "Terms",
  "footer.privacy": "Privacy",
  "notif.support_reply": "The Immaginia team replied to: {title}",
  "review.unavailable": "The review is temporarily unavailable. Please try again.",
  "review.commentSent": "Comment sent",
  "review.nameRequired": "Enter your name first",
  "review.approved": "Design approved",
  "review.changesRequested": "Changes requested",
  "review.expired": "This review link is no longer active",
  "review.expiredDesc": "Ask the project owner for a new private link.",
  "review.private": "Private review",
  "review.statusApproved": "Approved",
  "review.statusChanges": "Changes requested",
  "review.statusReview": "In review",
  "review.refresh": "Refresh review",
  "review.noPreview": "A preview is not available yet. Ask the owner to save the project again.",
  "review.title": "Review and approval",
  "review.yourName": "Your name",
  "review.requestChanges": "Request changes",
  "review.approve": "Approve",
  "review.comments": "Comments",
  "review.noComments": "No comments yet",
  "review.guest": "Guest",
  "review.pinPlaced": "Pin placed on the design",
  "review.clickHint": "Click the design to pin your comment to an exact point.",
  "review.commentPlaceholder": "Write a clear comment…",
  "review.send": "Send comment",
  "review.linkCreated": "Private review link copied",
  "review.linkError": "Could not create the review link",
  "collab.manage": "Manage review and versions",
  // Filigrana creativa volontaria (testo/logo, design o solo export)
  "settings.spellcheck.title": "Spell check",
  "settings.spellcheck.on": "Spell check on",
  "settings.spellcheck.off": "Spell check off",
  "settings.spellcheck.desc": "Underlines misspelled words in red. Turn it off to hide the red squiggles.",
  "settings.sheet": "Sheet size",
  "format.postInstagram": "Instagram post",
  "format.story": "Story / Reel",
  "format.postFacebook": "Facebook post",
  "format.coverFacebook": "Facebook cover",
  "format.coverLinkedin": "LinkedIn cover",
  "format.postLinkedin": "LinkedIn post",
  "format.youtubeThumb": "YouTube thumbnail",
  "format.coverX": "X (Twitter) cover",
  "format.pinPinterest": "Pinterest pin",
  "format.flyerA5": "A5 flyer",
  "format.posterA4": "A4 poster",
  "format.poster": "Poster",
  "format.businessCard": "Business card",
  "format.menu": "Menu",
  "format.invitation": "Invitation",
  "format.sticker": "Sticker",
  "format.presentation": "Presentation 16:9",
  "format.docA4": "A4 document",
  "format.webBanner": "Web banner",
  "format.cv": "Resume (CV)",
  "pages.show": "Show pages",
  "pages.hide": "Hide pages",
  "attivita.title": "Your activity",
  "attivita.subtitle": "What you did, day by day. Only your own actions: nobody else sees them.",
  "attivita.empty": "Nothing here yet. Create or export a project and it will show up.",
  "attivita.today": "Today",
  "attivita.yesterday": "Yesterday",
  "attivita.total": "{n} actions recorded",
  "attivita.busiest": "Busiest day: {day}",
  "attivita.privacy": "Kept to show you your own history. It is not used to profile you and nobody else can read it.",
  "notif.project_invite": "{name} invited you to the project “{title}”",
  "notif.project_stage": "{name} moved “{title}”",
  "quality.title": "Quality check",
  "quality.score": "Project quality",
  "quality.mood.great": "Great work!",
  "quality.mood.good": "Nearly there.",
  "quality.mood.work": "A few things to fix.",
  "quality.mood.empty": "Nothing to check yet.",
  "quality.check.thumb": "Previews present",
  "quality.check.named": "Projects have a name",
  "quality.check.size": "Correct dimensions",
  "quality.check.vertical": "Published in vertical format",
  "quality.check.brand": "Brand applied",
  "quality.nd": "Not measurable yet",
  "quality.ndNote": "{n} checks need a Brand Kit or the design engine: they are not counted in the score.",
  "quality.open": "Open full report",
  "data.down.title": "The data service is not responding right now.",
  "data.down.body": "Your projects are safe and nothing is lost: this is not something you can fix. Try again in a few minutes.",
  "data.failed.title": "This request did not go through.",
  "data.failed.body": "It may have been the connection. Trying again is usually enough.",
  "data.retry": "Try again",
  "quality.nv": "Not verified",
  "quality.check.sharp": "Sharp images",
  "quality.check.readable": "Readable text",
  "quality.check.colors": "Balanced colours",
  "quality.scoreLabel": "Project quality",
  "images.uploadTooBig": "This photo is {mb} MB — the limit is {max} MB. Try a smaller one, or reduce it first.",
  "images.uploadFailed": "The photo could not be uploaded. Check your connection and try again.",
  "images.uploadLimit": "JPG, PNG or WebP · up to {max} MB",
  "quality.fix.action": "Fix sheet problems",
  "quality.fix.margins": "Moved back inside the sheet: {n}",
  "quality.fix.sharp": "Images back to their real size: {n}",
  "quality.fix.none": "Nothing to fix: the sheet is fine",
  "quality.fix.tooBig": "Too big for the sheet, moving them isn't enough: {n}",
  "dash.forYourBrand": "For your brand",
  "billing.late.title": "We couldn't renew your subscription",
  "billing.late.body": "Your projects stay open and downloadable for {n} more days. Pro features are paused until the payment goes through — usually it's just an expired card.",
  "billing.late.action": "Update payment method",
  "premi.title": "Rewards",
  "np.cat.hero": "Hero & web banners",
  "np.hero.desc": "Professional images for articles, blogs, homepages and Shopify stores.",
  "np.f.heroArticolo": "Article hero",
  "np.f.heroFullHd": "Full HD hero",
  "np.f.heroOpenGraph": "Social & Open Graph preview",
  "np.f.heroShopifyDesktop": "Shopify hero, desktop",
  "np.f.heroShopifyMobile": "Shopify hero, phone",
  "np.hero.shopifyNote": "What you see can change with your Shopify theme: themes crop full-width banners differently on each screen. Keep the important part in the middle.",
  "oauth.title": "Allow access?",
  "oauth.asking": "{client} is asking to connect to your Immaginia account.",
  "oauth.account": "Signed in as",
  "oauth.willBeAble": "What it will be able to do",
  "oauth.scopeRead": "Read your projects: names, sizes and content.",
  "oauth.scopeWrite": "Create new projects and templates in your account.",
  "oauth.wontBeAble": "What it will never be able to do",
  "oauth.neverList": "Read your support tickets, see other people's accounts, propose moderation, change your settings, or delete anything.",
  "oauth.revokeNote": "You can revoke this access at any time from Account.",
  "oauth.allow": "Allow",
  "oauth.deny": "No, cancel",
  "oauth.working": "One moment…",
  "oauth.failed": "It did not work. Go back to the app that sent you here and try again.",
  "oauth.stopTitle": "This request cannot be completed",
  "oauth.stopClient": "The app that sent you here is not registered with Immaginia. Nothing was shared.",
  "oauth.stopRedirect": "The return address does not match the one the app registered. This is the check that stops a stolen authorisation, so we stop here. Nothing was shared.",
  "hero.title": "Hero and web banners",
  "hero.hint": "A hero is not shown as you drew it: the theme crops it, differently on every screen. Here you see where.",
  "hero.dove": "Where it will be published",
  "hero.piattaformaWeb": "Article or blog header",
  "hero.piattaformaSocial": "Link preview (Open Graph)",
  "hero.piattaformaShopify": "Shopify store banner",
  "hero.zoneTitle": "Safe zone and focal point",
  "hero.zoneShow": "Show the guides",
  "hero.zoneHide": "Hide the guides",
  "hero.zoneMisura": "Safe zone: {w} × {h} px, centred.",
  "hero.zoneAvviso": "These are the crops themes actually use, not a guarantee: a custom theme can crop however it likes. And the guides never end up in the exported file.",
  "hero.focale": "Focal point",
  "hero.focaleHint": "The spot that must never leave the frame: a face, a product. Drag the two sliders.",
  "hero.focaleDentro": "The focal point survives every crop.",
  "hero.focaleFuori": "The focal point falls outside: move it {dx} px horizontally and {dy} px vertically to bring it back in.",
  "hero.leggibilita": "Readability check",
  "hero.leggibilitaHint": "It looks and tells you. It never moves or recolours anything on its own.",
  "hero.leggibilitaRun": "Check the sheet",
  "hero.leggibilitaOk": "Nothing to report: everything important is inside the safe zone and readable.",
  "hero.oFuori": "«{cosa}» is completely outside the safe zone: on a narrow screen it disappears.",
  "hero.oCavallo": "«{cosa}» straddles the edge of the safe zone: it gets cut in half, which reads worse than missing.",
  "hero.oContrasto": "«{cosa}» has {valore}:1 contrast against the background — under 3:1 it stops being readable on a photo.",
  "hero.oCorpo": "«{cosa}» is set at {valore} px: a hero gets shrunk by the container, so it lands smaller than that.",
  "hero.anteprimaTitle": "Preview on four screens",
  "hero.anteprimaHint": "A photo of the sheet, cropped the way each container would. It does not touch your project.",
  "hero.anteprimaRun": "Take the preview",
  "hero.anteprimaPeggiore": "Worst case: on {schermo} you lose {n}% of the image.",
  "hero.persa": "−{n}%",
  "hero.schermoDesktop": "Wide desktop",
  "hero.schermoLaptop": "Laptop",
  "hero.schermoTablet": "Tablet",
  "hero.schermoTelefono": "Phone",
  "hero.exportTitle": "Export with the SEO fields",
  "hero.exportHint": "Both fields are a suggestion, already filled in: change them or empty them. Nothing is imposed.",
  "hero.nomeFile": "File name",
  "hero.testoAlt": "Alt text",
  "hero.exportWebp": "Download the WebP",
  "hero.exportZip": "Download the ZIP (WebP + PNG + fields)",
  "hero.exportFatto": "Downloaded: {nome}",
  "hero.exportNoWebp": "This browser cannot produce WebP. Nothing was downloaded: a PNG renamed .webp would be worse.",
  "hero.seoNomeVuoto": "The file name is empty: the browser will use the project name.",
  "hero.seoNomeLungo": "The file name is {valore} characters: past 80 it gets truncated and loses the useful tail.",
  "hero.seoNomeRipetitivo": "«{parola}» appears {valore} times in the file name: a keyword pile-up hurts more than it helps.",
  "hero.seoAltVuoto": "The alt text is empty: whoever cannot see the image will not know what is in it.",
  "hero.seoAltCorto": "The alt text is {valore} characters: too short to describe anything.",
  "hero.seoAltLungo": "The alt text is {valore} characters: screen readers cut it past 125.",
  "hero.seoAltRipetitivo": "«{parola}» appears {valore} times in the alt text: it is read aloud, so the repetition is heard.",
  "bc.shape.onda": "Wave",
  "bc.shape.zigzag": "Zig-zag",
  "bc.shape.arco": "Arch",
  "bc.shape.cupola": "Dome",
  "bc.shape.montagna": "Mountain",
  "bc.shape.colline": "Hills",
  "bc.shape.skyline": "Skyline",
  "bc.shape.ondeMarine": "Sea waves",
  "bc.shape.cerchio": "Circle",
  "bc.shape.cuore": "Heart",
  "bc.shape.stella": "Star",
  "bc.shape.diamante": "Diamond",
  "bc.shape.albero": "Tree",
  "bc.shape.foglia": "Leaf",
  "bc.shape.nuvola": "Cloud",
  "bc.shape.sole": "Sun",
  "bc.shape.gatto": "Cat",
  "bc.shape.cane": "Dog",
  "bc.shape.cavallo": "Horse",
  "bc.shape.balena": "Whale",
  "bc.shape.zampa": "Paw",
  "bc.shape.bottiglia": "Bottle",
  "bc.shape.tazza": "Cup",
  "bc.shape.automobile": "Car",
  "bc.shape.casa": "House",
  "bc.shape.chitarra": "Guitar",
  "bc.shape.gelato": "Ice cream",
  "bc.shape.pizza": "Pizza",
  "bc.shape.ananas": "Pineapple",
  "bc.pal.nero": "Classic black",
  "bc.pal.viola": "Immaginia purple",
  "bc.pal.notte": "Midnight blue",
  "bc.pal.bosco": "Forest green",
  "bc.pal.oceano": "Ocean",
  "bc.pal.tramonto": "Sunset",
  "bc.pal.tropicale": "Tropical",
  "bc.pal.caldo": "Warm mono",
  "bc.pal.freddo": "Cool mono",
  "bc.cat.all": "All",
  "bc.cat.geometric": "Geometric",
  "bc.cat.landscape": "Landscapes",
  "bc.cat.nature": "Nature",
  "bc.cat.animal": "Animals",
  "bc.cat.object": "Objects",
  "bc.cat.food": "Food",
  "bc.mode.standard": "Standard",
  "bc.mode.artistic": "Artistic",
  "bc.kind.shapes": "Shapes",
  "bc.kind.logo": "Custom logo",
  "bc.intensity": "Shape intensity",
  "bc.protectedZone": "Protected scan area",
  "bc.zone.sicura": "Safe",
  "bc.zone.bilanciata": "Balanced",
  "bc.zone.creativa": "Creative",
  "bc.zoneNote": "The lower part stays regular, to keep the structure of the code.",
  "bc.printNote": "Always check the scan at the final size and on the printing material.",
  "bc.logoNote": "The logo only changes the decorative top. The lower band stays regular to help scanning.",
  "bc.colors": "Bar colours",
  "bc.background": "Background",
  "bc.bgWhite": "White",
  "bc.bgTransparent": "Transparent",
  "bc.logoUpload": "Upload logo",
  "bc.logoReplace": "Replace logo",
  "bc.logoRemove": "Remove logo",
  "bc.logoHint": "SVG or PNG, up to 5 MB. The file stays on your computer.",
  "bc.applyMode": "How the logo is used",
  "bc.apply.silhouette": "Silhouette",
  "bc.apply.topProfile": "Top profile",
  "bc.fit": "Fit",
  "bc.fit.contain": "Contain",
  "bc.fit.cover": "Fill",
  "bc.fit.stretch": "Stretch",
  "bc.scale": "Scale",
  "bc.offsetX": "Horizontal position",
  "bc.offsetY": "Vertical position",
  "bc.padding": "Inner margin",
  "bc.keepRatio": "Keep proportions",
  "bc.invert": "Invert shape",
  "bc.threshold": "Threshold",
  "bc.removeLight": "Remove light background",
  "bc.copySvg": "Copy SVG",
  "bc.downloadSvg": "Download SVG",
  "bc.copied": "SVG copied",
  "bc.copyFailed": "Could not copy: your browser blocked the clipboard.",
  "bc.update": "Update the barcode",
  "bc.completed": "We added the check digit: {valore}",
  "bc.err.vuoto": "Write a value first.",
  "bc.err.soloCifre": "This format only takes digits.",
  "bc.err.lunghezza": "It takes {attese} digits: you wrote {attuale}.",
  "bc.err.checksum": "The check digit does not match. Remove the last digit and I will work it out.",
  "bc.err.caratteri": "There are characters this format cannot encode.",
  "bc.err.generazione": "The barcode could not be generated with this value.",
  "bc.err.fileGrande": "The file is over 5 MB.",
  "bc.err.fileTipo": "Only SVG and PNG (and JPG or WebP) can be used as a shape.",
  "bc.err.svgNonValido": "That SVG could not be read.",
  "bc.warn.vuota": "This shape leaves nothing visible. Raise the scale, change the threshold, or invert it.",
  "bc.warn.piena": "The shape covers everything: the result looks like a standard barcode.",
  "bc.warn.sottile": "The shape is very thin: try raising the scale.",
  "bc.warn.frammentata": "The shape breaks into many pieces: «Top profile» reads better here.",
  "bc.warn.contrasto": "The contrast between bars and background may not be enough.",
  "bc.svgRemoved": "Removed from the SVG for safety: {elenco}",
  "bc.logoDrop": "…or drag the file here",
  "bc.zone.intera": "Whole",
  "bc.artHeight": "Artwork height",
  "bc.artHeightNote": "The artwork grows above the code: the taller it is, the more the shape reads. At zero it stays inside the bars.",
  "bc.artGap": "Distance from the code",
  "bc.artGapZero": "touching",
  "elab.sfondo": "Removing the background…",
  "elab.migliora": "Improving the image…",
  "elab.generico": "Working on it…",
  "elab.quasi": "Almost there…",
  "elab.riprova": "Try again",
  "elab.gomma": "Rebuilding what you painted over…",
  "elab.estrai": "Lifting it into its own layer…",
  "elab.livelli": "Separating the layers…",
  "elab.ingrandisci": "Enlarging the image…",
  "elab.anima": "Building the animation…",
  "toast.errorRetry": "Something went wrong. Try again.",
  "dash.home": "Home",
  "dash.billing": "Billing",
  "dash.logout": "Log out",
  "dash.adminPanel": "Control panel",
  "dash.myProfile": "Go to my profile",
  "social.publish.done": "Published! See it on your profile.",
  "social.publish.noHandle": "First choose your @handle in Account settings.",
  "social.publish.failed": "Publishing failed.",
  "social.unpublish.done": "Removed from publication.",
  "social.limited": "Your account is limited: you can't publish or comment right now. Write to us from Support if you think this is a mistake.",
  // ⚠️ `rail.*` RESTA QUI, ed è una scelta misurata (voce 82). Sono le
  // etichette degli strumenti dentro `editor-plugin-manifest.ts`, che la
  // PAGINA dell'editor importa staticamente per leggere `?strumento=`.
  // Estraendole, il controllo pretendeva che quella pagina registrasse il
  // pezzo — e siccome la pagina è statica, i 44 KB delle stringhe dei
  // pannelli finivano nel pacchetto INIZIALE dell'editor: misurato,
  // 433.814 → 475.093 byte. Cioè il peso si spostava dalla Dashboard
  // all'editor invece di sparire. 550 byte che restano sono il prezzo
  // giusto per non pagarne 41.000 dall'altra parte.
  "rail.templates": "Templates",
  "rail.images": "Images",
  "rail.text": "Text",
  "rail.shapes": "Elements",
  "rail.decor": "Decor",
  "rail.frames": "Frames",
  "rail.stickers": "Stickers",
  "rail.draw": "Draw",
  "rail.layers": "Layers",
  "rail.qr": "QR",
  "rail.ai": "AI",
  "rail.settings": "Settings",
  "rail.styles": "Styles",
  "rail.background": "Backgrounds",
  "rail.diagram": "Diagram",
  "rail.bulk": "Bulk",
  "rail.pen": "Pen",
  "rail.mockup": "Mockups",
  "rail.animate": "Animate",
  "rail.hero": "Hero",
  "pro.periodo.annuale": "Yearly",
  "pro.periodo.mensile": "Monthly",
  "pro.periodo.regalo": "{mesi} months free",
  "pro.prezzo.alMese": "per month",
  "pro.prezzo.notaAnnuale": "Billed {totale} € per year — {mesi} months free compared with monthly.",
  "pro.prezzo.notaMensile": "Billed every month. With the yearly plan {mesi} months are free.",
  "pro.beta.pill": "Coming soon — not on sale yet",
  "pro.beta.avviso": "Paid plans are not switched on yet, so nothing can be bought today. These prices say what Pro will cost, not what it costs now.",
  "pro.beta.cta": "See all the plans",} as const;

export type TranslationKey = keyof typeof en;
