const catchAsync = require("../../../shared/catchAsync");
const sendResponse = require("../../../shared/sendResponse");
const TrackingService = require("./tracking.service");

const trackEvent = catchAsync(async (req, res) => {
  const result = await TrackingService.trackEvent(req.body, req, "event_api");

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Tracking event stored successfully.",
    data: result,
  });
});

const trackBatch = catchAsync(async (req, res) => {
  const events = Array.isArray(req.body?.events) ? req.body.events : [];
  const result = await TrackingService.trackBatch(events, req, "batch_api");

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Tracking events stored successfully.",
    data: {
      count: result.length,
    },
  });
});

const trackingPixel = catchAsync(async (req, res) => {
  await TrackingService.trackEvent(req.query, req, "pixel");

  res.setHeader("Content-Type", "image/gif");
  res.setHeader("Content-Length", TrackingService.TRANSPARENT_PIXEL.length);
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  return res.status(200).end(TrackingService.TRANSPARENT_PIXEL);
});

const trackingScript = catchAsync(async (req, res) => {
  const script = TrackingService.getTrackingScript(req);

  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(script);
});

const getAllEvents = catchAsync(async (req, res) => {
  const result = await TrackingService.getAllEvents();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Tracking events fetched successfully.",
    data: result,
  });
});

const TrackingController = {
  trackEvent,
  trackBatch,
  trackingPixel,
  trackingScript,
  getAllEvents,
};

module.exports = TrackingController;
