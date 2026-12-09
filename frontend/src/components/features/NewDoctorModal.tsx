"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { CredentialsAccess } from "./CredentialsAccess";

export function NewDoctorModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [publicId, setPublicId] = useState("D-");
  const [password, setPassword] = useState("");
  const [created, setCreated] = useState(false);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api.createDoctor({ public_id: publicId, password }),
    onSuccess: async () => {
      setCreated(true);
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  function close() {
    setPublicId("D-");
    setPassword("");
    setCreated(false);
    mutation.reset();
    onClose();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={created ? "Учётная запись врача создана" : "Новый врач"}
      wide={created}
    >
      {created ? (
        <div>
          <p className="text-sm leading-6 text-slate-500">
            Передайте врачу ID и пароль или QR-код по защищённому каналу. После закрытия окна они
            снова не отображаются.
          </p>
          <div className="mt-5">
            <CredentialsAccess credentials={{ public_id: publicId, password }} />
          </div>
          <Button onClick={close} className="mt-4 w-full">
            Готово
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="rounded-xl bg-brand-50 p-3 text-sm leading-6 text-brand-800">
            Задайте уникальный ID и начальный пароль. Их можно будет передать врачу вместе с
            QR-кодом для автоматического входа.
          </p>
          <div>
            <label htmlFor="doctor_public_id" className="label">
              ID врача
            </label>
            <input
              id="doctor_public_id"
              className="field font-mono"
              required
              minLength={3}
              maxLength={20}
              pattern="D-[A-Za-z0-9-]+"
              autoCapitalize="characters"
              value={publicId}
              onChange={(event) => setPublicId(event.target.value.toUpperCase())}
            />
          </div>
          <div>
            <label htmlFor="doctor_password" className="label">
              Начальный пароль
            </label>
            <PasswordInput
              id="doctor_password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="mt-2 text-xs text-slate-400">Не менее 12 символов.</p>
          </div>
          {mutation.error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
              {mutation.error.message}
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={close}>
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Создание…" : "Добавить врача"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
