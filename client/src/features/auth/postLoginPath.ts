/** Destination après connexion : ?next= si c'est une route interne, sinon selon le rôle. */
export const postLoginPath = (search: string, role: string) => {
  const next = new URLSearchParams(search).get("next");
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return role === "superadmin" ? "/admin" : "/dashboard";
};
