import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["magic-design"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["magic-design"]["$post"]>["json"];

export const useMagicDesign = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.ai["magic-design"].$post({ json });
      return await response.json();
    },
  });

  return mutation;
};
