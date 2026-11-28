import { api } from "@/lib/axios";
import type { Generation } from "@/types/api";

export const generatePost = (input: { prompt: string; tone: string; generateImage: boolean }) =>
  api.post<Generation>("/posts/generate", input).then((r) => r.data);

export const listGenerations = () => api.get<Generation[]>("/posts/generations").then((r) => r.data);
