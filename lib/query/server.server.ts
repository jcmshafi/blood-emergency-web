import "server-only";
import { cache } from "react";
import { createQueryClient } from "./client";

// React cache is scoped to a server render request, never a shared global client.
export const getServerQueryClient = cache(createQueryClient);
