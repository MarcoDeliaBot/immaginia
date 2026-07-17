import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["deck-outline"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["deck-outline"]["$post"]>["json"];

// Presentazioni AI (#20): argomento → outline del deck.
export const useGenerateDeck = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.ai["deck-outline"].$post({ json });
      return await response.json();
    },
  });

  return mutation;
};
