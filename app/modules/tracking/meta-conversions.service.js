const axios = require("axios");
const crypto = require("crypto");

const normalizeValue = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized || null;
};

const normalizeEmail = (value) => {
  const email = normalizeValue(value);
  return email ? email.toLowerCase() : null;
};

const normalizePhone = (value) => {
  const phone = normalizeValue(value);

  if (!phone) {
    return null;
  }

  const digitsOnly = phone.replace(/[^\d]/g, "");
  return digitsOnly || null;
};

const sha256 = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");

const hashIfPresent = (value, normalizer = normalizeValue) => {
  const normalized = normalizer(value);
  return normalized ? sha256(normalized) : undefined;
};

const isMetaEnabled = () =>
  Boolean(process.env.FB_PIXEL_ID && process.env.FB_CONVERSION_API_TOKEN);

const mapEventName = ({ eventType, eventName }) => {
  const normalizedName = normalizeValue(eventName)?.toLowerCase();
  const normalizedType = normalizeValue(eventType)?.toLowerCase();

  if (normalizedName === "free_demo_click") {
    return "Lead";
  }

  if (normalizedName === "contact_click") {
    return "Contact";
  }

  if (normalizedName === "free_demo_submit") {
    return "Lead";
  }

  if (normalizedName === "contact_submit") {
    return "Contact";
  }

  if (normalizedType === "page_view") {
    return "PageView";
  }

  if (normalizedType === "click") {
    return "ViewContent";
  }

  return "CustomEvent";
};

const buildUserData = ({ payload = {}, req = {} }) => {
  const headers = req.headers || {};
  const forwardedFor = headers["x-forwarded-for"];
  const clientIp = forwardedFor
    ? String(forwardedFor).split(",")[0].trim()
    : req.ip || req.socket?.remoteAddress || undefined;

  return {
    em: hashIfPresent(payload.email, normalizeEmail),
    ph: hashIfPresent(payload.phone, normalizePhone),
    client_ip_address: clientIp,
    client_user_agent: headers["user-agent"],
    external_id: hashIfPresent(payload.visitorId || payload.externalId),
    fbp: normalizeValue(payload.fbp),
    fbc: normalizeValue(payload.fbc),
  };
};

const removeEmpty = (obj) =>
  Object.fromEntries(
    Object.entries(obj).filter(([, value]) => {
      if (value === undefined || value === null || value === "") {
        return false;
      }

      if (Array.isArray(value)) {
        return value.length > 0;
      }

      if (typeof value === "object") {
        return Object.keys(value).length > 0;
      }

      return true;
    }),
  );

const sendMetaEvent = async ({
  eventType,
  eventName,
  payload = {},
  req,
  customData = {},
}) => {
  if (!isMetaEnabled()) {
    return null;
  }

  const graphVersion = process.env.META_GRAPH_API_VERSION || "v22.0";
  const pixelId = process.env.FB_PIXEL_ID;
  const accessToken = process.env.FB_CONVERSION_API_TOKEN;

  const metaEventName = mapEventName({ eventType, eventName });
  const eventSourceUrl = normalizeValue(payload.pageUrl || payload.url);
  const userData = removeEmpty(buildUserData({ payload, req }));
  const eventId = normalizeValue(payload.eventId || payload.metaEventId);

  const body = {
    data: [
      removeEmpty({
        event_name: metaEventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_source_url: eventSourceUrl,
        event_id: eventId,
        user_data: userData,
        custom_data: removeEmpty(customData),
      }),
    ],
    ...(process.env.META_TEST_EVENT_CODE && {
      test_event_code: process.env.META_TEST_EVENT_CODE,
    }),
  };

  await axios.post(
    `https://graph.facebook.com/${graphVersion}/${pixelId}/events`,
    body,
    {
      params: {
        access_token: accessToken,
      },
      timeout: 10000,
    },
  );

  return {
    forwarded: true,
    eventName: metaEventName,
  };
};

module.exports = {
  isMetaEnabled,
  sendMetaEvent,
};
