"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import type { PatientCreated, PatientInput } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Icon } from "@/components/ui/Icon";
import { CredentialsAccess } from "./CredentialsAccess";

const initialForm = {
  height_cm: "165",
  initial_weight_kg: "70",
  medication: "Семаглутид",
  first_dose_date: "",
  starting_dose: "0.25",
};

export function NewPatientModal({ admin = false }: { admin?: boolean }) {
  const { patientModalOpen, setPatientModalOpen } = useAppStore();
  const [form, setForm] = useState(initialForm);
  const [created, setCreated] = useState<PatientCreated | null>(null);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (data: PatientInput) =>
      admin ? api.createAdminPatient(data) : api.createPatient(data),
    onSuccess: async (data) => {
      setCreated(data);
      await queryClient.invalidateQueries({ queryKey: ["patients"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  function close() {
    setPatientModalOpen(false);
    setTimeout(() => {
      setForm(initialForm);
      setCreated(null);
      mutation.reset();
    }, 200);
  }

  return (
    <Modal
      open={patientModalOpen}
      onClose={close}
      title={created ? "Учётная запись пациента создана" : "Новый пациент"}
      wide
    >
      {created ? (
        <div>
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Icon name="check" className="h-8 w-8" />
            </span>
            <h3 className="mt-4 text-lg font-bold">Пациент {created.patient.public_id}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Передайте пациенту ID и пароль или QR-код. После закрытия окна они снова не
              отображаются.
            </p>
          </div>
          <div className="mt-5">
            <CredentialsAccess credentials={created.credentials} />
          </div>
          <Button onClick={close} className="mt-3 w-full">
            Готово
          </Button>
        </div>
      ) : (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            mutation.mutate({
              height_cm: Number(form.height_cm),
              initial_weight_kg: Number(form.initial_weight_kg),
              medication: form.medication,
              first_dose_date: form.first_dose_date || undefined,
              starting_dose: Number(form.starting_dose),
            });
          }}
          className="space-y-4"
        >
          <p className="rounded-xl bg-brand-50 p-3 text-sm leading-6 text-brand-800">
            ФИО, телефон и дата рождения не запрашиваются. Пациент будет идентифицироваться только
            по ID.
          </p>
          <div>
            <label htmlFor="medication" className="label">
              Препарат
            </label>
            <select
              id="medication"
              className="field"
              value={form.medication}
              onChange={(event) => setForm({ ...form, medication: event.target.value })}
            >
              <option value="Семаглутид">Семаглутид</option>
              <option value="Тирзепатид">Тирзепатид</option>
              <option value="Другой препарат">Другой препарат</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="height_cm"
              label="Рост, см"
              min={51}
              max={250}
              step={1}
              value={form.height_cm}
              onChange={(height_cm) => setForm({ ...form, height_cm })}
            />
            <NumberField
              id="initial_weight_kg"
              label="Исходный вес, кг"
              min={21}
              max={500}
              step={0.1}
              value={form.initial_weight_kg}
              onChange={(initial_weight_kg) => setForm({ ...form, initial_weight_kg })}
            />
            <div>
              <label htmlFor="first_dose_date" className="label">
                Дата первой дозы <span className="font-normal text-slate-400">(планируемая)</span>
              </label>
              <input
                id="first_dose_date"
                type="date"
                className="field"
                value={form.first_dose_date}
                onChange={(event) => setForm({ ...form, first_dose_date: event.target.value })}
              />
            </div>
            <NumberField
              id="starting_dose"
              label="Стартовая доза"
              min={0.001}
              max={1000}
              step="any"
              value={form.starting_dose}
              onChange={(starting_dose) => setForm({ ...form, starting_dose })}
            />
          </div>
          {mutation.error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
              {mutation.error instanceof ApiError
                ? mutation.error.message
                : "Не удалось создать пациента"}
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={close}>
              Отмена
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Создание…" : "Создать ID и пароль"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function NumberField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number | "any";
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input
        id={id}
        type="number"
        className="field"
        min={min}
        max={max}
        step={step}
        required
        value={value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(event.target.value)}
        onBlur={(event) => {
          if (event.target.value !== "" && event.target.validity.valid) {
            onChange(String(event.target.valueAsNumber));
          }
        }}
      />
    </div>
  );
}
