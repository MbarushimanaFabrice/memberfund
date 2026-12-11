const BASE = "/api/v1";

export type Meta = { page: number; pageSize: number; total: number };
export type Paged<T> = { data: T[]; meta: Meta };

type Issue = { path?: (string | number)[]; message: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** A message worth showing to a person, including the first invalid field. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  if (error.code === "VALIDATION_ERROR" && Array.isArray(error.details)) {
    const [issue] = error.details as Issue[];
    if (issue) return [issue.path?.join("."), issue.message].filter(Boolean).join(": ");
  }
  return error.message;
}

export type Query = Record<string, string | number | boolean | null | undefined>;

type Options = {
  query?: Query;
  body?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  /** `false` for sign-in style calls that must not send or renew the session. */
  auth?: boolean;
};

// The access token lives only in memory; the long-lived secret is an httpOnly cookie.
let accessToken: string | null = null;
let renew: (() => Promise<boolean>) | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const setSessionRenewer = (fn: () => Promise<boolean>) => {
  renew = fn;
};

function url(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {}))
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  const search = params.toString();
  return `${BASE}${path}${search ? `?${search}` : ""}`;
}

async function send(method: string, path: string, options: Options, retried = false) {
  const headers: Record<string, string> = { ...options.headers };
  if (options.auth !== false && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url(path, options.query), {
      method,
      headers,
      credentials: "same-origin",
      body: options.form ?? (options.body === undefined ? null : JSON.stringify(options.body)),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Can't reach the server. Is the API running?");
  }
  if (res.ok) return res;

  const payload = (await res.json().catch(() => null)) as {
    error?: { code: string; message: string; details?: unknown };
  } | null;
  const code = payload?.error?.code ?? "INTERNAL_ERROR";
  const expired = code === "TOKEN_EXPIRED" || code === "UNAUTHENTICATED";
  if (res.status === 401 && expired && options.auth !== false && !retried && renew) {
    if (await renew()) return send(method, path, options, true);
  }
  throw new ApiError(
    res.status,
    code,
    payload?.error?.message ??
      (res.status >= 500 ? "Can't reach the server. Is the API running?" : "The request failed."),
    payload?.error?.details,
  );
}

async function json(method: string, path: string, options: Options = {}) {
  const res = await send(method, path, options);
  if (res.status === 204) return { data: undefined, meta: undefined };
  const text = await res.text();
  return text ? JSON.parse(text) : { data: undefined, meta: undefined };
}

export const api = {
  async get<T>(path: string, query?: Query, options?: Options): Promise<T> {
    return (await json("GET", path, { ...options, query })).data as T;
  },
  async page<T>(path: string, query?: Query): Promise<Paged<T>> {
    return (await json("GET", path, { query })) as Paged<T>;
  },
  async post<T = void>(path: string, body?: unknown, options?: Options): Promise<T> {
    return (await json("POST", path, { ...options, body })).data as T;
  },
  async put<T = void>(path: string, body?: unknown): Promise<T> {
    return (await json("PUT", path, { body })).data as T;
  },
  async patch<T = void>(path: string, body?: unknown): Promise<T> {
    return (await json("PATCH", path, { body })).data as T;
  },
  async del(path: string): Promise<void> {
    await json("DELETE", path);
  },
  async upload<T>(path: string, file: File, fields: Record<string, string> = {}): Promise<T> {
    const form = new FormData();
    form.append("file", file);
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    return (await json("POST", path, { form })).data as T;
  },
  async file(path: string, query?: Query): Promise<{ blob: Blob; name: string }> {
    const res = await send("GET", path, { query });
    const disposition = res.headers.get("content-disposition") ?? "";
    const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? path.split("/").pop()!;
    return { blob: await res.blob(), name };
  },
};

/** One key per form submission, so a double click or retry records money only once. */
export const newIdempotencyKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const idempotent = (key: string): Options => ({ headers: { "Idempotency-Key": key } });
