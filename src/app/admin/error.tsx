"use client";

// VOCE 290/133 (incarico 133): il confine d'errore del segmento. Il
// re-export porta dentro il telaio del segmento lo stesso confine radice
// (src/app/error.tsx, che ha già reset, ridaction e i18n): l'errore resta
// DENTRO il layout (la sidebar della dashboard resta al suo posto) invece
// di ricoprire tutto il telaio.
export { default } from "@/app/error";
