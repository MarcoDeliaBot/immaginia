# Immaginia — UI Spec Developer-Ready

## Scope
Rifinitura dello stato vuoto delle cornici immagine nella pagina/editor. La reference allegata resta la source of truth per layout e proporzioni.

## Componenti

### `ImageFrameEmptyState`
Responsabilità: mostrare il contenuto quando una cornice non contiene ancora un’immagine.

Props suggerite:
- `variant: "large" | "medium" | "compact"`
- `isDragging: boolean`
- `isLoading: boolean`
- `hasError: boolean`
- `disabled: boolean`
- `onPickFile(): void`
- `onDrop(files): void`
- `ariaLabel?: string`

### `ImagePlaceholderIllustration`
SVG responsive; stessa icona per tutte le varianti, scalata e semplificata tramite CSS.

## Token

| Token | Valore base | Uso |
|---|---:|---|
| `--img-frame-bg-top` | `#F7FBFF` | fondo superiore |
| `--img-frame-bg-bottom` | `#EEF5FF` | fondo inferiore |
| `--img-frame-border` | `#8CB8F5` | dashed default |
| `--img-frame-border-hover` | `#6FA4F2` | hover |
| `--img-frame-border-drag` | `#5F91F0` | drag over |
| `--img-frame-text-strong` | `#173A78` | headline |
| `--img-frame-text-muted` | `#667399` | testo secondario |
| `--img-frame-icon-stroke` | `#7DA8EE` | SVG |
| `--img-frame-icon-fill` | `#DCEAFE` | SVG |
| `--img-frame-plus` | `#3972CB` | plus |
| `--img-frame-focus` | `#6E55D8` | focus ring |
| `--img-frame-error` | `#D96A74` | errore |

## Geometry
- border radius: 22 px desktop, `clamp(14px, 2cqw, 24px)` se container queries disponibili;
- border: 1.5 px dashed;
- padding interno: large 32–40 px; medium 24–28 px; compact 12–16 px;
- icon group width: large 150–170 px; medium 110–135 px; compact 72–92 px.

## Microcopy
Large:
- primary: `Trascina la tua foto qui`
- secondary: `o clicca per inserire un’immagine`

Medium:
- `Clicca per inserire un’immagine`

Drag-over:
- `Rilascia la foto qui`

Error:
- `Immagine non caricata. Riprova.`

## State matrix

### Default
- pale blue fill;
- dashed border;
- pointer cursor;
- icon at rest.

### Hover
- border darker;
- icon translateY(-2px) scale(1.015);
- plus shadow +10–15% perceived intensity.

### Focus-visible
- 2–3 px purple ring;
- 2 px white offset/halo;
- no layout shift.

### Drag-over
- 2 px border;
- background slightly deeper blue;
- icon scale 1.04;
- copy switches to “Rilascia la foto qui”.

### Loading
- local image preview if available;
- fallback minimal spinner/progress indicator;
- interaction locked only where needed.

### Success
- empty state removed;
- image `object-fit: cover`;
- 140–180 ms crossfade.

### Error
- soft red border;
- concise message;
- retry interaction available.

### Disabled
- opacity 0.58;
- no hover animation;
- no file picker.

## Responsive/container rules
- large: width >= 320 AND height >= 300;
- medium: width 180–319 OR height 160–299;
- compact: width < 180 OR height < 160.

Prefer CSS Container Queries rather than viewport media queries.

## DnD
- accept first valid image file or existing app rule;
- prevent browser default when dragging over valid target;
- keep layout stable during drag;
- optional rejection message for invalid MIME/oversized asset.

## Keyboard
- Tab focuses dropzone;
- Enter/Space opens picker;
- Escape closes any transient picker/crop UI handled by app;
- aria-label: `Inserisci un’immagine in questa cornice`.

## Filled frame
- image clipped to frame mask/shape;
- no empty-state UI;
- selection outline is editor selection, not dropzone border;
- preserve crop/position metadata.

## Sidebar integration
With a selected frame, clicking a media item in “Immagini” assigns it to that selected frame. If no frame is selected, retain existing behavior.

## QA checklist
- test rectangle portrait/landscape;
- test circle/heart/star/hexagon;
- test very small frame;
- test pointer hover;
- test drag image from desktop;
- test file picker;
- test keyboard;
- test invalid file;
- test slow upload;
- test high DPI / zoom 125% / 150%;
- test reduced motion.
