import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

// ⚠️ IL CLIENT RPC RESTA SOLO PER I TIPI (voce 61, tranche 2): il trasporto
// è del condotto unico e la mappa dell'esito sta in `facciata.ts`.
import { client } from "@/lib/hono";
import { postaAi } from "@/features/ai/ingresso";
import { esitoACorpo } from "@/features/ai/api/facciata";

type ResponseType = InferResponseType<typeof client.api.ai["remove-bg"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["remove-bg"]["$post"]>["json"];

export const useRemoveBg = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) =>
      esitoACorpo(await postaAi<ResponseType>("/api/ai/remove-bg", json)),
  });

  return mutation;
};
