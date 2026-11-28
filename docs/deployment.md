# Deployment

Run the Next.js app behind an approved HTTPS reverse proxy. No database or ETL worker is used; each page request queries A360 from the server. Keep Control Room credentials in the hosting platform's secret store and never include them in a client bundle or image.

Local setup: copy `.env.example` to `.env`, configure the Control Room base URL and one supported auth method, run `npm install`, then `npm run dev`. The production deployment uses `npm run build` and `npm start`.

## Corporate TLS certificate

If Node reports `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, obtain the approved corporate root/intermediate CA certificate in PEM format from IT. Configure `NODE_EXTRA_CA_CERTS` in the app server's environment before starting Node.js. In PowerShell:

```powershell
$env:NODE_EXTRA_CA_CERTS = 'C:\certs\company-root-ca.pem'
npm run dev
```

For production, set the same variable in the hosting service configuration and restart the process. This tells Node.js to trust the supplied CA in addition to its built-in trust store. Never set `NODE_TLS_REJECT_UNAUTHORIZED=0` or otherwise bypass certificate verification.

Before production, validate the tenant Swagger request/response schemas, add the organization's approved user authentication and access policy, confirm least-privilege A360 permissions, and configure monitoring for source API availability and request failures. Reassess pagination and caching if source datasets become large.
