import { normalizeStatus, type Status } from "./metrics";

const root = (process.env.A360_BASE_URL ?? "").replace(/\/$/, "");
const apiVersion = process.env.A360_WLM_VERSION ?? "v3";
type Obj = Record<string, unknown>;
export type QueueRecord = { id: string; name: string };
export type WorkItem = {
  id: string;
  queueId: string;
  processId: string | null;
  createdOn: string | null;
  startTime: string | null;
  endTime: string | null;
  totalPausedTime: string | null;
  status: Status;
  sourceStatus: string;
  result: string | null;
  error: string | null;
};

function configured() {
  if (!root) throw new Error("A360_BASE_URL is not configured.");
  try {
    const url = new URL(root);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    throw new Error(
      "A360_BASE_URL must be a valid http:// or https:// Control Room URL.",
    );
  }
}
function hostLabel() {
  try {
    return new URL(root).host;
  } catch {
    return "(invalid A360_BASE_URL)";
  }
}
function networkHint(error: unknown) {
  let cause = error instanceof Error ? error.cause : undefined;
  for (let i = 0; i < 3 && cause instanceof Error; i++, cause = cause.cause) {
    const code = (cause as Error & { code?: string }).code;
    if (code === "ENOTFOUND" || code === "EAI_AGAIN")
      return `DNS lookup failed (${code}); check the server's DNS and corporate network/VPN.`;
    if (code === "ECONNREFUSED")
      return "The host refused the connection; check the Control Room URL, port, and firewall.";
    if (code === "ETIMEDOUT" || code === "UND_ERR_CONNECT_TIMEOUT")
      return `Connection timed out (${code}); check VPN, firewall, proxy, and Control Room availability.`;
    if (
      code === "CERT_HAS_EXPIRED" ||
      code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
      code === "DEPTH_ZERO_SELF_SIGNED_CERT"
    )
      return `TLS certificate validation failed (${code}); install the corporate CA certificate in the Node.js trust store.`;
    if (code === "ECONNRESET")
      return "The remote host reset the connection; check proxy, firewall, and Control Room availability.";
  }
  return "Check that the app server can reach the Control Room host over the network; see the app terminal for the sanitized diagnostic.";
}
async function send(path: string, init: RequestInit, timeoutMs: number) {
  configured();
  const method = init.method ?? "GET",
    started = Date.now(),
    url = `${root}/${path.replace(/^\//, "")}`;
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    console.info(
      `[A360] ${method} ${hostLabel()}/${path} -> HTTP ${response.status} (${Date.now() - started} ms)`,
    );
    return response;
  } catch (error) {
    const name = error instanceof Error ? error.name : "UnknownError";
    const code =
      error instanceof Error
        ? (error as Error & { cause?: Error & { code?: string } }).cause?.code
        : undefined;
    console.error(
      `[A360] Network failure ${method} ${hostLabel()}/${path} (${name}${code ? `, ${code}` : ""}).`,
    );
    throw new Error(
      `A360 network request failed: ${method} ${hostLabel()}/${path}. ${networkHint(error)}`,
    );
  }
}
type Auth = { kind: "bearer" | "xauth"; value: string };
let cachedAuth: { auth: Auth; expiresAt: number } | null = null;
let authenticationInFlight: Promise<Auth> | null = null;
const AUTH_CACHE_MS = 10 * 60 * 1000;

async function token(): Promise<Auth> {
  configured();
  if (process.env.A360_OAUTH_BEARER_TOKEN)
    return { kind: "bearer", value: process.env.A360_OAUTH_BEARER_TOKEN };
  if (cachedAuth && cachedAuth.expiresAt > Date.now()) return cachedAuth.auth;
  if (authenticationInFlight) return authenticationInFlight;

  const request = authenticateWithControlRoom();
  authenticationInFlight = request;
  try {
    const auth = await request;
    cachedAuth = { auth, expiresAt: Date.now() + AUTH_CACHE_MS };
    return auth;
  } finally {
    if (authenticationInFlight === request) authenticationInFlight = null;
  }
}

async function authenticateWithControlRoom(): Promise<Auth> {
  const username = process.env.A360_USERNAME,
    apiKey = process.env.A360_API_KEY,
    password = process.env.A360_PASSWORD;
  if (!username || (!apiKey && !password))
    throw new Error(
      "Set A360_OAUTH_BEARER_TOKEN or A360_USERNAME with A360_API_KEY (or A360_PASSWORD) on the server.",
    );
  const credential = apiKey ? { apiKey } : { password };
  const response = await send(
    "v2/authentication",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ username, ...credential }),
    },
    15000,
  );
  if (!response.ok)
    throw new Error(
      `A360 authentication failed: POST ${hostLabel()}/v2/authentication returned HTTP ${response.status}. Check the auth method, API key, and user permissions.`,
    );
  let data: Obj;
  try {
    data = (await response.json()) as Obj;
  } catch {
    throw new Error(
      "A360 authentication endpoint returned an unreadable response; check that A360_BASE_URL points to the Control Room API.",
    );
  }
  const value =
    typeof data.token === "string"
      ? data.token
      : typeof data.jwtToken === "string"
        ? data.jwtToken
        : null;
  if (!value)
    throw new Error(
      "A360 authentication response did not contain a recognized token field.",
    );
  return { kind: "xauth", value };
}

async function refreshAfterLogout(rejectedAuth: Auth): Promise<Auth> {
  if (rejectedAuth.kind !== "xauth") return rejectedAuth;
  if (cachedAuth && cachedAuth.auth.value !== rejectedAuth.value)
    return cachedAuth.auth;
  if (cachedAuth?.auth.value === rejectedAuth.value) cachedAuth = null;
  return token();
}

async function postWithAuth(path: string, requestBody: string, auth: Auth) {
  return send(
    path,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
        [auth.kind === "bearer" ? "Authorization" : "X-Authorization"]:
          auth.kind === "bearer" ? `Bearer ${auth.value}` : auth.value,
      },
      body: requestBody,
    },
    20000,
  );
}

async function post(path: string, body: Obj) {
  const requestBody = JSON.stringify(body);
  let auth = await token();
  let response = await postWithAuth(path, requestBody, auth);
  if (response.status === 401 && auth.kind === "xauth") {
    const details = await responseErrorDetails(response.clone());
    if (/UM1121|User Logged Out/i.test(details)) {
      console.warn(
        `[A360] Session expired on ${path}; refreshing token and retrying once.`,
      );
      auth = await refreshAfterLogout(auth);
      response = await postWithAuth(path, requestBody, auth);
    }
  }
  if (!response.ok) {
    const details = await responseErrorDetails(response);
    if (details)
      console.error(
        `[A360] HTTP ${response.status} response for ${path}; request body ${requestBody}: ${details}`,
      );
    throw new Error(
      `A360 request failed: POST ${hostLabel()}/${path} returned HTTP ${response.status}. Request body: ${requestBody}.${details ? ` Control Room: ${details}` : " Check the endpoint, API version, request permissions, and Control Room API response."}`,
    );
  }
  try {
    const data = (await response.json()) as Obj;
    const arrayFields = Object.entries(data)
      .filter(([, value]) => Array.isArray(value))
      .map(([key, value]) => `${key}:${(value as unknown[]).length}`);
    console.info(
      `[A360] Response shape ${hostLabel()}/${path}: keys=${Object.keys(data).join(",") || "none"}; arrays=${arrayFields.join(",") || "none"}`,
    );
    return data;
  } catch {
    throw new Error(
      `A360 returned an unreadable response for POST ${hostLabel()}/${path}; expected JSON.`,
    );
  }
}
async function responseErrorDetails(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as Obj;
    const nested =
      data.error && typeof data.error === "object"
        ? (data.error as Obj)
        : undefined;
    return [
      data.code,
      data.message,
      data.errorMessage,
      typeof data.error === "string" ? data.error : undefined,
      nested?.code,
      nested?.message,
    ]
      .filter((value): value is string => typeof value === "string")
      .join(" — ")
      .replace(/[\r\n\t]+/g, " ")
      .slice(0, 300);
  } catch {
    return "";
  }
}
const list = (x: Obj): Obj[] =>
  Array.isArray(x.list)
    ? x.list.filter((v): v is Obj => !!v && typeof v === "object")
    : [];
export async function listQueues(): Promise<QueueRecord[]> {
  const pageSize = 20;
  const queues: QueueRecord[] = [];
  for (let page = 0; page < 50; page++) {
    const offset = page * pageSize,
      data = await post(`${apiVersion}/wlm/queues/list`, {
        filter: { operator: "NONE", operands: [] },
        page: { offset, length: pageSize },
      }),
      rows = list(data);
    queues.push(
      ...rows.flatMap((q) =>
        typeof q.id === "string" && typeof q.name === "string"
          ? [{ id: q.id, name: q.name }]
          : [],
      ),
    );
    const pg = data.page as Obj | undefined,
      total = typeof pg?.total === "number" ? pg.total : null;
    if (
      rows.length < pageSize ||
      (total !== null && offset + rows.length >= total)
    )
      break;
  }
  return queues;
}
function str(o: Obj, key: string): string | null {
  return typeof o[key] === "string" || typeof o[key] === "number"
    ? String(o[key])
    : null;
}
export async function listWorkItems(
  queueId: string,
  processId?: string,
): Promise<WorkItem[]> {
  const pageSize = Math.max(
      1,
      Math.min(1000, Number(process.env.A360_PAGE_SIZE ?? 200) || 200),
    ),
    items: WorkItem[] = [];
  for (let pageNumber = 0; pageNumber < 100; pageNumber++) {
    const offset = pageNumber * pageSize,
      data = await post(
        `${apiVersion}/wlm/queues/${encodeURIComponent(queueId)}/workitems/list`,
        {
          filter: { operator: "NONE", operands: [] },
          page: { offset, length: pageSize },
        },
      );
    const rows = list(data);
    for (const x of rows) {
      const rawStatus = str(x, "status") ?? "UNKNOWN",
        automationId = str(x, "automationId");
      if (processId && automationId !== processId) continue;
      items.push({
        id: str(x, "id") ?? "",
        queueId: str(x, "queueId") ?? queueId,
        processId: automationId,
        createdOn: str(x, "createdOn"),
        startTime: str(x, "startTime"),
        endTime: str(x, "endTime"),
        totalPausedTime: str(x, "totalPausedTime"),
        status: normalizeStatus(rawStatus),
        sourceStatus: rawStatus,
        result: str(x, "result"),
        error: str(x, "error"),
      });
    }
    const pg = data.page as Obj | undefined;
    const total =
      typeof pg?.totalFilter === "number"
        ? pg.totalFilter
        : typeof pg?.total === "number"
          ? pg.total
          : null;
    if (
      rows.length === 0 ||
      rows.length < pageSize ||
      (total !== null && offset + rows.length >= total)
    )
      break;
  }
  return items;
}
export async function getExecution(id: string) {
  const auth = await token();
  return send(
    `v3/activity/execution/${encodeURIComponent(id)}`,
    {
      headers: {
        accept: "application/json",
        [auth.kind === "bearer" ? "Authorization" : "X-Authorization"]:
          auth.kind === "bearer" ? `Bearer ${auth.value}` : auth.value,
      },
    },
    15000,
  );
}
