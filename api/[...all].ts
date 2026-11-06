export const config = {
  runtime: "edge",
};

import { handleApiRequest } from "../src/server/api";

export default async function handler(request: Request) {
  return handleApiRequest(request);
}
