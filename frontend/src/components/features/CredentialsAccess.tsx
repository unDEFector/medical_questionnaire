"use client";

import QRCode from "react-qr-code";
import { useState } from "react";
import { createQrLoginUrl } from "@/lib/qrLogin";
import type { PatientCredentials } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function CredentialsAccess({ credentials }: { credentials: PatientCredentials }) {
  const [copied, setCopied] = useState(false);
  const loginUrl = createQrLoginUrl(window.location.origin, credentials);

  async function copyCredentials() {
    await navigator.clipboard.writeText(
      `ID: ${credentials.public_id}\nПароль: ${credentials.password}`,
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <dl className="space-y-3 rounded-xl bg-slate-50 p-4">
        <div className="flex justify-between gap-4">
          <dt className="text-sm text-slate-500">ID</dt>
          <dd className="font-mono text-sm font-bold text-navy">{credentials.public_id}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-sm text-slate-500">Пароль</dt>
          <dd className="break-all font-mono text-sm font-bold text-navy">
            {credentials.password}
          </dd>
        </div>
      </dl>
      <div className="mt-5 rounded-xl border border-slate-200 p-4 text-center">
        {loginUrl && (
          <QRCode
            value={loginUrl}
            size={192}
            level="M"
            role="img"
            aria-label="QR-код для автоматического входа"
            className="mx-auto max-w-full"
          />
        )}
        <p className="mt-3 text-sm font-semibold text-navy">Вход по QR-коду</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Наведите камеру телефона на код — вход в личный кабинет выполнится автоматически.
        </p>
      </div>
      <Button variant="secondary" onClick={copyCredentials} className="mt-4 w-full">
        <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
        {copied ? "Скопировано" : "Скопировать ID и пароль"}
      </Button>
      <p className="mt-3 text-xs leading-5 text-slate-400">
        QR-код содержит данные для полного доступа к кабинету. Передавайте его только владельцу
        учётной записи. После смены пароля старый QR-код перестанет работать.
      </p>
    </div>
  );
}
