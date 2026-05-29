const db = require("../../../models");
const { sendMetaEvent } = require("./meta-conversions.service");

const TrackingEvent = db.trackingEvent;

const TRANSPARENT_PIXEL = Buffer.from(
  "R0lGODlhAQABAPAAAAAAAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==",
  "base64",
);

const safeString = (value) => {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();
  return trimmed || null;
};

const getClientIp = (req) => {
  const forwardedFor = req.headers["x-forwarded-for"];

  if (forwardedFor) {
    return String(forwardedFor).split(",")[0].trim();
  }

  return (
    req.headers["x-real-ip"] ||
    req.ip ||
    req.socket?.remoteAddress ||
    null
  );
};

const buildTrackingPayload = (payload = {}, req, source) => {
  const pageUrl = safeString(payload.pageUrl || payload.url || req.query.pageUrl);
  const pagePath =
    safeString(payload.pagePath || payload.path || req.query.pagePath) ||
    (() => {
      if (!pageUrl) {
        return null;
      }

      try {
        return new URL(pageUrl).pathname;
      } catch (error) {
        return null;
      }
    })();

  const metadataSource = payload.metadata || payload.meta || null;

  return {
    eventType: safeString(payload.eventType || payload.type || req.query.eventType) || "page_view",
    eventName: safeString(payload.eventName || payload.name || req.query.eventName),
    pageUrl,
    pagePath,
    referrer: safeString(payload.referrer || req.query.referrer || req.headers.referer),
    visitorId: safeString(payload.visitorId || req.query.visitorId),
    sessionId: safeString(payload.sessionId || req.query.sessionId),
    buttonText: safeString(payload.buttonText || payload.buttonName || req.query.buttonText),
    elementId: safeString(payload.elementId || req.query.elementId),
    elementClass: safeString(payload.elementClass || req.query.elementClass),
    elementTag: safeString(payload.elementTag || req.query.elementTag),
    metadata: metadataSource ? JSON.stringify(metadataSource) : null,
    ipAddress: safeString(getClientIp(req)),
    userAgent: safeString(req.headers["user-agent"]),
    source: safeString(source),
  };
};

const trackEvent = async (payload, req, source = "api") => {
  const event = buildTrackingPayload(payload, req, source);
  const result = await TrackingEvent.create(event);

  try {
    await sendMetaEvent({
      eventType: event.eventType,
      eventName: event.eventName,
      payload: {
        ...payload,
        pageUrl: event.pageUrl,
        visitorId: event.visitorId,
        fbp: payload.fbp || req.query?.fbp,
        fbc: payload.fbc || req.query?.fbc,
      },
      req,
      customData: {
        button_text: event.buttonText,
        page_path: event.pagePath,
        source,
      },
    });
  } catch (error) {
    console.error("Meta tracking forward failed:", error.response?.data || error.message);
  }

  return result;
};

const trackBatch = async (events = [], req, source = "batch") =>
  Promise.all(events.map((event) => trackEvent(event, req, source)));

const getAllEvents = async () =>
  TrackingEvent.findAll({
    order: [["createdAt", "DESC"]],
    limit: 500,
  });

const getTrackingScript = (req) => {
  const origin =
    process.env.TRACKING_PUBLIC_BASE_URL ||
    `${req.protocol}://${req.get("host")}`;
  const eventEndpoint = `${origin}/api/v1/tracking/event`;

  return `(function () {
  if (window.__eduAnchorTrackingLoaded) return;
  window.__eduAnchorTrackingLoaded = true;

  var endpoint = ${JSON.stringify(eventEndpoint)};
  var storageKey = "eduanchor_tracking_visitor_id";
  var sessionKey = "eduanchor_tracking_session_id";

  function getOrCreateId(key) {
    try {
      var existing = window.localStorage.getItem(key);
      if (existing) return existing;
      var value = "trk_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.localStorage.setItem(key, value);
      return value;
    } catch (error) {
      return "trk_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  var visitorId = getOrCreateId(storageKey);
  var sessionId = getOrCreateId(sessionKey);

  function getCookie(name) {
    var match = document.cookie.match(new RegExp("(^|; )" + name.replace(/[.$?*|{}()\\[\\]\\\\/+^]/g, "\\\\$&") + "=([^;]*)"));
    return match ? decodeURIComponent(match[2]) : "";
  }

  function createEventId(prefix) {
    return (prefix || "evt") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function send(payload) {
    var body = JSON.stringify(payload);

    if (navigator.sendBeacon) {
      var blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(endpoint, blob);
      return;
    }

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body,
      keepalive: true
    }).catch(function () {});
  }

  function basePayload() {
    return {
      pageUrl: window.location.href,
      pagePath: window.location.pathname,
      referrer: document.referrer || "",
      visitorId: visitorId,
      sessionId: sessionId,
      fbp: getCookie("_fbp"),
      fbc: getCookie("_fbc")
    };
  }

  function trackPageView() {
    send(Object.assign(basePayload(), {
      eventType: "page_view",
      eventName: "page_view",
      eventId: createEventId("pageview")
    }));
  }

  function trackClick(target) {
    if (!target) return;

    var trackedTarget = target.closest("[data-track], button, a");
    if (!trackedTarget) return;

    var text = (trackedTarget.getAttribute("data-track-label") || trackedTarget.innerText || trackedTarget.textContent || "").trim().slice(0, 255);
    var href = trackedTarget.getAttribute("href") || "";
    var eventName = trackedTarget.getAttribute("data-track") || text || href || "click";

    send(Object.assign(basePayload(), {
      eventType: "click",
      eventName: eventName,
      eventId: createEventId("click"),
      buttonText: text,
      elementId: trackedTarget.id || "",
      elementClass: trackedTarget.className || "",
      elementTag: trackedTarget.tagName || "",
      metadata: {
        href: href
      }
    }));
  }

  document.addEventListener("click", function (event) {
    trackClick(event.target);
  }, true);

  var originalPushState = history.pushState;
  var originalReplaceState = history.replaceState;

  history.pushState = function () {
    originalPushState.apply(history, arguments);
    setTimeout(trackPageView, 0);
  };

  history.replaceState = function () {
    originalReplaceState.apply(history, arguments);
    setTimeout(trackPageView, 0);
  };

  window.addEventListener("popstate", trackPageView);
  window.eduAnchorTracking = {
    track: function (payload) {
      send(Object.assign(basePayload(), payload || {}));
    },
    getContext: function () {
      return basePayload();
    },
    createEventId: createEventId
  };
  trackPageView();
})();`;
};

module.exports = {
  TRANSPARENT_PIXEL,
  trackEvent,
  trackBatch,
  getAllEvents,
  getTrackingScript,
};
