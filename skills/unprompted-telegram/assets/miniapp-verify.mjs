import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AGE_SECONDS = 86400;

export function verifyInitData(initData, botToken, maxAgeSeconds = MAX_AGE_SECONDS) {
  if (typeof initData !== "string" || !initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const checkString = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const computed = createHmac("sha256", secret).update(checkString).digest();
  const received = Buffer.from(hash, "hex");

  if (computed.length !== received.length) return null;
  if (!timingSafeEqual(computed, received)) return null;

  const authDate = Number(params.get("auth_date"));
  if (!Number.isFinite(authDate)) return null;
  if (Date.now() / 1000 - authDate > maxAgeSeconds) return null;

  return {
    user: JSON.parse(params.get("user") ?? "null"),
    authDate,
    startParam: params.get("start_param"),
    raw: params
  };
}

export function requireInitData(getHeader) {
  return (request, response, next) => {
    const initData = getHeader(request);
    const session = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN ?? "");
    if (!session) {
      response.status(401).json({ error: "invalid init data" });
      return;
    }
    request.telegram = session;
    next();
  };
}
