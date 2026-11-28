import { api } from "@/lib/axios";
import type { DashboardStats, Paginated, Post, PostStatus, ServerPlatform } from "@/types/api";

export type StatsPeriod = DashboardStats["period"];

export const getDashboardStats = (period: StatsPeriod) =>
  api.get<DashboardStats>("/dashboard/stats", { params: { period } }).then((r) => r.data);

export interface PostQuery {
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export const listPosts = (params: PostQuery) =>
  api.get<Paginated<Post>>("/posts", { params: { page: 1, page_size: 100, ...params } }).then((r) => r.data);

export const listPostsInRange = (from: string, to: string) =>
  api.get<Post[]>("/posts", { params: { from, to } }).then((r) => r.data);

export interface PostInput {
  title?: string;
  content: string;
  platforms: ServerPlatform[];
  scheduledFor: string;
  status?: Extract<PostStatus, "draft" | "scheduled">;
  media?: File;
}

/** JSON, or multipart when a media file is attached. */
const toBody = ({ media, ...fields }: Partial<PostInput>) => {
  if (!media) return fields;
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined) form.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value));
  });
  form.append("media", media);
  return form;
};

export const createPost = (input: PostInput) => api.post<Post>("/posts", toBody(input)).then((r) => r.data);

export const updatePost = (id: string, input: Partial<PostInput>) => api.patch<Post>(`/posts/${id}`, toBody(input)).then((r) => r.data);

export const deletePost = (id: string) => api.delete(`/posts/${id}`);
