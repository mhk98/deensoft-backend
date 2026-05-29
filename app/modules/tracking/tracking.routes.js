const TrackingController = require("./tracking.controller");
const router = require("express").Router();

router.get("/pixel.gif", TrackingController.trackingPixel);
router.get("/script.js", TrackingController.trackingScript);
router.get("/", TrackingController.getAllEvents);
router.post("/event", TrackingController.trackEvent);
router.post("/batch", TrackingController.trackBatch);

const TrackingRoutes = router;
module.exports = TrackingRoutes;
