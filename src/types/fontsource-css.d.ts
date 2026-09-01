// I CSS dei pacchetti @fontsource importati con import() dinamico (voce 37,
// TRANCHE 1): webpack li trasforma in chunk CSS pigri. TypeScript non li
// conosce: una dichiarazione ambient per tutti i percorsi.
declare module "@fontsource/*";
declare module "@fontsource/*/*";
