import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["magic-eraser"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["magic-eraser"]["$post"]>["json"];

export const useMagicEraser = () => {
  const mutation = useMutation<
    ResponseType,
    Error,
    RequestType
  >({
    mutationFn: async (json) => {
      const response = await client.api.ai["magic-eraser"].$post({ json });
      return await response.json();
    },
  });

  return mutation;
};
