import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

// ⚠️ IL CLIENT RPC RESTA SOLO PER I TIPI (voce 61, tranche 2): il trasporto
// è del condotto unico e la mappa dell'esito sta in `facciata.ts` — il
// contratto dell'hook non cambia: chi monta legge `data`, come ha sempre fatto.
import { client } from "@/lib/hono";
import { postaAi } from "@/features/ai/ingresso";
import { esitoACorpo } from "@/features/ai/api/facciata";

type ResponseType = InferResponseType<typeof client.api.ai["write-text"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["write-text"]["$post"]>["json"];

export const useWriteText = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) =>
      esitoACorpo(await postaAi<ResponseType>("/api/ai/write-text", json)),
  });

  return mutation;
};
