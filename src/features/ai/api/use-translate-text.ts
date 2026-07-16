import { useMutation } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/hono";

type ResponseType = InferResponseType<typeof client.api.ai["translate"]["$post"]>;
type RequestType = InferRequestType<typeof client.api.ai["translate"]["$post"]>["json"];

export const useTranslateText = () => {
  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async (json) => {
      const response = await client.api.ai["translate"].$post({ json });
      return await response.json();
    },
  });

  return mutation;
};
