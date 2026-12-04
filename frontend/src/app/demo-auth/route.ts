import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const publicId = process.env.DEMO_DOCTOR_ID ?? "D-000001";
  const password = process.env.DEMO_DOCTOR_PASSWORD ?? "doctor-demo-password";
  const apiUrl = process.env.API_INTERNAL_URL ?? "http://localhost:8000";

  try {
    const response = await fetch(`${apiUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_id: publicId, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        { detail: "Не удалось открыть демонстрационный кабинет врача" },
        { status: response.status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { detail: "Сервер авторизации временно недоступен" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
