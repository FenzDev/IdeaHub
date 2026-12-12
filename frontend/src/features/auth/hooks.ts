import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as auth from "./api";

export const authKey = ["auth", "me"] as const;

export function useCurrentUser() {
  return useQuery({
    queryKey: authKey,
    queryFn: auth.getCurrentUser,
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: auth.login,
    onSuccess: (user) => client.setQueryData(authKey, user),
  });
}

export function useSignUp() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: auth.signUp,
    onSuccess: (user) => client.setQueryData(authKey, user),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: auth.logout,
    onSuccess: () => client.clear(),
  });
}

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: auth.updateProfile,
    onSuccess: (user) => client.setQueryData(authKey, user),
  });
}
