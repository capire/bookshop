# SPA browser dependencies

- Vue 3.5.48 and primitive-ui 1.5.3 use exact CDN URLs with SHA-384 Subresource Integrity (SRI) and anonymous CORS. Their CDN bytes were checked against the published npm packages.
- `app.js` uses the verified global Vue runtime; it must not import a second, unverified CDN copy.
- The document-level Content Security Policy (CSP) applies to this SPA only. It permits local scripts, the exact Vue script and stylesheet URLs, and same-origin API connections; plugins and base URL overrides are blocked.
- Vue's DOM template compiler requires `script-src 'unsafe-eval'`. Existing inline styles require `style-src 'unsafe-inline'`; inline scripts remain blocked. Removing these allowances requires precompiling the template and moving inline styles to a stylesheet.
- When updating a dependency, review the exact release, compare the CDN bytes against the npm package, calculate `sha384-` followed by the Base64 SHA-384 digest, and update both its URL and integrity attribute. Update the corresponding CSP URL too. Never use a floating version or a dynamically generated CDN bundle with SRI.
- Validate with `node --test test/vue-assets.test.cjs` and smoke-test loading, searching, book details, and ordering in a browser. A CDN outage or integrity mismatch intentionally prevents the affected asset from loading.
