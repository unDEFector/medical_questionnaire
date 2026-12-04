import { useAuthStore } from "@/store/useAuthStore";
import type {
  AdminStats,
  AdminUser,
  Dashboard,
  DoctorInput,
  LoginResponse,
  PatientCreated,
  PatientCredentials,
  PatientDetail,
  PatientInput,
  PatientListItem,
  Survey,
  SurveyDetail,
  SurveyPayload,
  SurveySubmitted,
} from "@/types/api";

type LoginInput = {
  public_id: string;
  password: string;
};

type ClinicalAnswersInput = Pick<SurveyPayload, "answers" | "details">;

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  basePath?: string;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers: initialHeaders, basePath = "/api/v1", ...init } = options;
  const headers = new Headers(initialHeaders);
  const token = useAuthStore.getState().token;

  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${basePath}${path}`, {
    ...init,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail =
      typeof payload === "object" && payload !== null && "detail" in payload
        ? payload.detail
        : undefined;
    const message =
      typeof detail === "string" ? detail : `Запрос завершился с ошибкой (HTTP ${response.status})`;
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  login: (data: LoginInput) => request<LoginResponse>("/auth/login", { method: "POST", body: data }),
  demoLogin: () => request<LoginResponse>("/demo-auth", { method: "POST", basePath: "" }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  dashboard: () => request<Dashboard>("/dashboard"),
  patients: (search = "") => {
    const query = search.trim();
    return request<PatientListItem[]>(`/patients${query ? `?search=${encodeURIComponent(query)}` : ""}`);
  },
  patient: (id: string) => request<PatientDetail>(`/patients/${id}`),
  patientMe: () => request<PatientDetail>("/patients/me"),
  createPatient: (data: PatientInput) =>
    request<PatientCreated>("/patients", { method: "POST", body: data }),
  resetPatientPassword: (id: string) =>
    request<PatientCredentials>(`/patients/${id}/password`, { method: "POST" }),
  createFollowup: (id: string) =>
    request<Survey>(`/patients/${id}/surveys`, { method: "POST" }),
  survey: (id: string) => request<SurveyDetail>(`/surveys/${id}`),
  submitSurvey: (id: string, data: SurveyPayload) =>
    request<SurveySubmitted>(`/surveys/${id}/submit`, { method: "POST", body: data }),
  updateClinicalAnswers: (id: string, data: ClinicalAnswersInput) =>
    request<SurveyDetail>(`/surveys/${id}/clinical`, { method: "PATCH", body: data }),
  adminStats: () => request<AdminStats>("/admin/stats"),
  adminUsers: (role: AdminUser["role"]) =>
    request<AdminUser[]>(`/admin/${role === "doctor" ? "doctors" : "patients"}`),
  createDoctor: (data: DoctorInput) =>
    request<AdminUser>("/admin/doctors", { method: "POST", body: data }),
  createAdminPatient: (data: PatientInput) =>
    request<PatientCreated>("/admin/patients", { method: "POST", body: data }),
  deleteAdminUser: (id: string) =>
    request<void>(`/admin/users/${id}`, { method: "DELETE" }),
};
