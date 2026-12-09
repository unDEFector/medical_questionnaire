export type QrLoginCredentials = {
  public_id: string;
  password: string;
};

export function createQrLoginUrl(origin: string, credentials: QrLoginCredentials): string {
  const params = new URLSearchParams({
    public_id: credentials.public_id,
    password: credentials.password,
  });
  return `${origin}/login#${params.toString()}`;
}

export function readQrLoginCredentials(hash: string): QrLoginCredentials | null {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const public_id = params.get("public_id");
  const password = params.get("password");
  if (!public_id || !password) return null;
  return { public_id, password };
}
