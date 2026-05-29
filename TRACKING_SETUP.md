# Edu Anchor Tracking Setup

## Backend Endpoints

- `GET /api/v1/tracking/pixel.gif`
- `GET /api/v1/tracking/script.js`
- `POST /api/v1/tracking/event`
- `POST /api/v1/tracking/batch`
- `GET /api/v1/tracking`

## Meta Retargeting Env

Backend `.env`:

```env
FB_PIXEL_ID="your_meta_pixel_id"
FB_CONVERSION_API_TOKEN="your_meta_conversion_api_token"
META_GRAPH_API_VERSION="v22.0"
META_TEST_EVENT_CODE=""
```

Note:

- `FB_PIXEL_ID` and `FB_CONVERSION_API_TOKEN` backend-এর জন্য
- `NEXT_PUBLIC_FB_PIXEL_ID` frontend app-এর জন্য, যদি Meta Pixel browser-side load করেন
- retargeting audience quality-এর জন্য frontend Pixel + backend CAPI একসাথে use করা best

## Full Website Tracking

Frontend site-এর `<head>` বা global layout-এ এই script যোগ করুন:

```html
<script async src="https://your-domain.com/api/v1/tracking/script.js"></script>
```

Meta browser pixel use করলে same frontend app-এ Meta Pixel script-ও add করুন।

এতে automaticভাবে track হবে:

- page visit / route change
- button click
- link click
- `data-track` attribute যুক্ত custom element click

## Free Demo / Contact Button Custom Names

```html
<button data-track="free_demo_click" data-track-label="Free Demo">
  Free Demo
</button>

<button data-track="contact_click" data-track-label="Contact">
  Contact
</button>
```

## Tracking Pixel Example

```html
<img
  src="https://your-domain.com/api/v1/tracking/pixel.gif?eventType=page_view&eventName=landing_page&pageUrl=https://your-domain.com/&pagePath=/"
  alt=""
  width="1"
  height="1"
  style="display:none"
/>
```

## Manual Event API Example

```js
fetch("https://your-domain.com/api/v1/tracking/event", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    eventType: "click",
    eventName: "free_demo_click",
    pageUrl: window.location.href,
    pagePath: window.location.pathname,
    visitorId: "custom-visitor-id",
    sessionId: "custom-session-id",
    buttonText: "Free Demo",
    metadata: {
      section: "hero",
    },
  }),
});
```

## Form Submit With Meta Context

`Free Demo` বা `Contact` form submit করার সময় request body-তে tracking context পাঠালে Meta matching better হবে:

```js
const trackingContext = window.eduAnchorTracking?.getContext?.() || {};

fetch("https://your-domain.com/api/v1/contact/free-demo", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    name: "Rahim",
    email: "rahim@example.com",
    phone: "01700000000",
    course: "AI Automation",
    ...trackingContext,
    eventId: window.eduAnchorTracking?.createEventId?.("free_demo_submit"),
  }),
});
```
