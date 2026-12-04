"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";

const subscribe = () => () => {};
const demoDoctorId = "D-00001";

export function DemoAuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const loginStarted = useRef(false);
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const login = useMutation({
    mutationFn: api.demoLogin,
    onSuccess: (response) => {
      queryClient.clear();
      setAuth(response);
    },
  });
  const startLogin = login.mutate;

  useEffect(() => {
    if (!mounted || user?.public_id === demoDoctorId || loginStarted.current) return;
    loginStarted.current = true;
    clearAuth();
    queryClient.clear();
    startLogin();
  }, [clearAuth, mounted, queryClient, startLogin, user?.public_id]);

  if (mounted && user?.public_id === demoDoctorId) return children;

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
      {login.error ? (
        <div className="card w-full max-w-md p-6 text-center" role="alert">
          <p className="text-sm text-red-700">{login.error.message}</p>
          <Button className="mt-4" onClick={() => login.mutate()} disabled={login.isPending}>
            Повторить вход
          </Button>
        </div>
      ) : (
        <Loading label="Открываем демонстрационный кабинет врача" />
      )}
    </main>
  );
}
