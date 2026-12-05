# ReferrerForge

**One link. Different experiences.** A dependency-free JavaScript rule engine for transparent, referrer-based website personalization.

[Open the rule builder after enabling GitHub Pages](https://berserk-hub150.github.io/ReferrerForge/) · [Tests](https://github.com/Berserk-hub150/ReferrerForge/actions)

## What it does

- Redirect or custom landing page on your own origin.
- Dismissible banners, warnings and a simple opt-in Easter egg.
- Exact domain matching, optional subdomains and exact path scope.
- Visual rule editor, ordered rules, JSON import/export, live simulator and copyable installation snippet.
- Browser SDK, Express middleware and Cloudflare Worker adapter.
- Optional in-memory counts by rule ID; no cookies, visitor IDs, telemetry or persistent tracking.

## Get started

Clone the repository and copy the `src/` directory onto your own HTTP(S) website. Add:

```html
<link rel="stylesheet" href="/src/notice.css">
<script type="module">
import { init } from "/src/browser.js";
init({
  rules: [
    { id: "community", domain: "example.com", action: "redirect", destination: "/welcome", path: "/" },
    { id: "developers", domain: "github.com", action: "banner", message: "Welcome developers!" }
  ]
});
</script>
```

Create the destination page yourself. Rules run in order; the first matching rule wins. Internal navigation does not trigger rules. Redirects use same-origin absolute paths and skip the current pathname/query. For strict CSP, move the inline initialization into your own module.

To use the visual builder, run `python -m http.server 8080` from the repository root and open http://localhost:8080. Or enable GitHub Pages from main / root. The simulator never navigates. Import/export is local. For a package install, use `npm install github:Berserk-hub150/ReferrerForge` from a Node project; no npm registry release has been published.

## Server adapters

- Cloudflare: bundle [examples/worker.js](examples/worker.js) with your own Worker tooling and configure a route for your website. `createHandler(config)` returns a Fetch handler. It issues temporary, non-cacheable redirects for HTML navigation; other actions pass through. Use the browser SDK to render notices.
- Express: install Express separately and import `middleware` from `referrerforge/express` or the local source. Configure a trusted `publicOrigin` (never infer it from untrusted Host headers). See [examples/express.js](examples/express.js). Notices become `res.locals.referrerForge`; render them as escaped text in your own template.

For server-side redirect rules, ensure your CDN does not cache referrer-dependent homepage responses in a way that bypasses the rule evaluation. If using a server adapter and browser SDK together, avoid counting the same match twice.

## Privacy and limitations

Referrers are optional, can be reduced to the origin and can be spoofed. Missing referrers are classified as **unknown**, never attributed to a specific domain. You may explicitly configure a neutral unknown-source rule. ReferrerForge does not attempt to bypass browser privacy protections. Do not use referrers for authentication, access control, fraud prevention or hidden discriminatory routing. Warn or personalize visitors transparently; all notices are dismissible. The warning action is not a security block.

The counter is optional and stores only rule-ID counts in memory; browser reloads or worker restarts clear it. It is not a durable analytics platform. The callback receives only the rule ID and action. The visual builder's counters measure recorded simulations, not live traffic. The library does not automatically collect visitor information.

Same-origin redirects are constrained, but site owners must avoid configuring unsafe destinations such as their own open redirect endpoints. No arbitrary HTML or executable custom actions are accepted. Use only sites you own or administer.

## Tests

Node 20+: `npm test`. CI tests the engine and adapters on Node 20 and 22; actual browser DOM, Cloudflare and Express deployments require separate integration checks.

MIT License. Independent implementation; no third-party site code copied.
