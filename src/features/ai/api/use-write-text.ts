import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["write-text"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["write-text"]["$post"]>["json"];

export const useWriteText = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) => {
      const response = await client.api.ai["write-text"].$post({ json });
      return await response.json();
    },
  });

  return mutation;
};
