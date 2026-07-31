// ── Template built-in (#79, parità LidoJS) ───────────────────────────────
// Design professionali versionati nel repo: niente DB, disponibili anche
// in demo e offline. Costruiti nell'editor reale con i font bundled.

import megaSale from "./templates/mega-sale.json";
import coffeeMenu from "./templates/coffee-menu.json";
import growBusiness from "./templates/grow-business.json";
import modernLiving from "./templates/modern-living.json";
import summerFest from "./templates/summer-fest.json";
import quotePost from "./templates/quote-post.json";
import pomeraniaShampoo from "./templates/pomerania-shampoo";
import dvCarSale from "./templates/davronov-car-sale.json";
import dvComingSoon from "./templates/davronov-coming-soon.json";
import dvFlashSale from "./templates/davronov-flash-sale.json";
import dvTravel from "./templates/davronov-travel.json";

export type BuiltinTemplate = {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  isPro: boolean;
  thumbnailUrl: string;
};

const asJson = (o: unknown) => JSON.stringify(o);

export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: "builtin-pomerania-shampoo",
    name: "Shampoo per Pomerania — Instagram post",
    json: asJson(pomeraniaShampoo),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/pomerania-shampoo.svg",
  },
  {
    id: "builtin-mega-sale",
    name: "Mega Sale — Instagram post",
    json: asJson(megaSale),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/mega-sale.png",
  },
  {
    id: "builtin-summer-fest",
    name: "Summer Fest — poster",
    json: asJson(summerFest),
    width: 794,
    height: 1123,
    isPro: false,
    thumbnailUrl: "/templates/summer-fest.png",
  },
  {
    id: "builtin-coffee-menu",
    name: "Coffee menu",
    json: asJson(coffeeMenu),
    width: 1080,
    height: 1350,
    isPro: false,
    thumbnailUrl: "/templates/coffee-menu.png",
  },
  {
    id: "builtin-grow-business",
    name: "Grow your business — banner",
    json: asJson(growBusiness),
    width: 1200,
    height: 628,
    isPro: false,
    thumbnailUrl: "/templates/grow-business.png",
  },
  {
    id: "builtin-modern-living",
    name: "Modern Living — real estate",
    json: asJson(modernLiving),
    width: 794,
    height: 1123,
    isPro: false,
    thumbnailUrl: "/templates/modern-living.png",
  },
  {
    id: "builtin-quote-post",
    name: "Quote — Instagram post",
    json: asJson(quotePost),
    width: 1080,
    height: 1080,
    isPro: false,
    thumbnailUrl: "/templates/quote-post.png",
  },
  {
    id: "builtin-dv-flash-sale",
    name: "Flash Sale — poster",
    json: asJson(dvFlashSale),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-flash-sale.png",
  },
  {
    id: "builtin-dv-car-sale",
    name: "Car Sale — poster",
    json: asJson(dvCarSale),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-car-sale.png",
  },
  {
    id: "builtin-dv-travel",
    name: "Travel — poster",
    json: asJson(dvTravel),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-travel.png",
  },
  {
    id: "builtin-dv-coming-soon",
    name: "Coming Soon — poster",
    json: asJson(dvComingSoon),
    width: 900,
    height: 1200,
    isPro: false,
    thumbnailUrl: "/templates/davronov-coming-soon.png",
  },
];
