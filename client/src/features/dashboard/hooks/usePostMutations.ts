import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createPost, deletePost, updatePost, type PostInput } from "@/features/dashboard/api/dashboard.api";

/** Création / modification / suppression, avec rafraîchissement des listes, du calendrier et des chiffres. */
export function usePostMutations() {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all(["posts", "dashboard-stats", "calendar", "subscription"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

  const create = useMutation({ mutationFn: (input: PostInput) => createPost(input), onSuccess: refresh });
  const update = useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<PostInput> }) => updatePost(id, input), onSuccess: refresh });
  const remove = useMutation({ mutationFn: (id: string) => deletePost(id), onSuccess: refresh });

  return { create, update, remove };
}
