# COLLAUDO SALVA/RIAPRI SUL CLOUD (voce 120) — referto

Banco dichiarato: build di produzione; il «cloud» è la finta API /api/projects/:id (GET conservante + PATCH con la guardia di conflitto del server vero, updatedAt troncato al ms, 409 «conflitto»). Il database Neon di produzione NON è disponibile in locale.

- [OK] caso 1: oggetti 6→6 dopo chiudi/riapri; font Playfair conservato: true; salvataggio 14.4s, riapertura 1.4s; avvisi fantasma: 0 (attesi 0)
- [OK] caso 2: chiusa a salvataggio in volo: al riaprimento tornano gli oggetti dell'ultimo salvataggio completato (5/5); nessuna corruzione del file
- [OK] caso 3: messaggio onesto visibile (save-error: 1, riprova: 1); al riaprimento il lavoro non salvato è perduto (6→-1); l'uscita d'emergenza è il download locale
- [OK] caso 4a: le due schede scrivono sullo stesso progetto → l'avviso apre sulla scheda che scrive per ultima in ordine di server (qui: A) — il ritentativo silenzioso non parte più
- [OK] caso 4b: «Ricarica»: la scheda riporta il contenuto del server («rect|Titolo del collaudo|Sottotitolo con è à ù — testo modificabile|rect|circle|image|SCRITTO DALLA SCHEDA B»)
- [DIFETTO] caso 4c: «Salva comunque»: il ritentativo riparte una volta, voluto, e vince A (false); B al salvataggio dopo vede l'avviso a sua volta (false)
- [OK] caso 5: progetto grosso: salvataggio 13.1s, riapertura 1.9s, oggetti 169→169
- [OK] caso 6: il progetto vecchio si apre e mostra i suoi oggetti (2)