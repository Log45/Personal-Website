# Portfolio

Use Node 24. From my-app, run npm ci, npm run build, then npm run serve.
Open http://127.0.0.1:8080 or /admin. For live React edits run npm start in a second terminal with the server running. Use the built site over HTTPS for CSH sign-in.

## Owner access

### GitHub

Register a personal [OAuth App](https://github.com/settings/applications/new) with your HTTPS site as the homepage and https://YOUR-HOST/api/github/callback as the authorization callback URL. Set SITE_ORIGIN to the exact HTTPS origin without a trailing slash, GITHUB_CLIENT_ID to the app ID shown as Client ID, and GITHUB_CLIENT_SECRET to the generated client secret in the portfolio-owner Secret. Restart the pod and choose Continue with GitHub at /admin. Only Log45 (ID 82857250) can sign in through GitHub. Renaming the account will require updating the login check. The server does not store the GitHub token. Leave OIDC and OWNER credentials unset for GitHub-only access.

### Local GitHub sign-in

Register a separate personal OAuth App with homepage http://127.0.0.1:8080 and callback http://127.0.0.1:8080/api/github/callback. Copy .env.example to .env in my-app and fill in both GitHub credentials. Run npm run build and npm run serve, then open http://127.0.0.1:8080/admin. Use the same IP throughout. HTTP is allowed only for 127.0.0.1 outside production.

### Other options

Without configuration the public site works and editing is locked. Restart the server after changing environment variables. For local development only, put OWNER_EMAIL and OWNER_PASSWORD in an ignored .env file. Generate a unique random password of at least 16 characters. Both settings are required to enable the single email account. No registration or email delivery is involved.

For CSH, register a confidential OpenID Connect client in the csh realm with authorization code flow, PKCE S256 and the exact redirect URL https://YOUR-HOST/api/callback. Request the profile scope and include preferred_username in the ID token. Only the exact username log is accepted. The issuer in sso.cjs is https://sso.csh.rit.edu/auth/realms/csh. The server uses discovery. Configure SITE_ORIGIN as the public HTTPS origin without a trailing slash, OIDC_CLIENT_ID and OIDC_CLIENT_SECRET. Leave the email variables unset for SSO only. Verify sign-in and logout at /admin. Sign-out ends the local session, leaving the organization's SSO session alone.

## OKD 4

Build the Dockerfile with my-app as context. The production server listens on 8080 and uses secure cookies. In the OKD console create a Secret named portfolio-owner with the environment keys above. Never put credentials in the image, Git or REACT_APP variables.

Adapt okd.yaml to the existing deployment and Route or replace REPLACE_WITH_IMAGE and replace.example.org for a new deployment. Avoid creating two Routes for the same host. Keep HTTPS with HTTP redirection, one replica, Recreate updates, the Secret environment reference and a writable PVC mounted at /data. Check that the claim is Bound and writable by the assigned project UID. Confirm storage quota and default storage class with the project administrator if the claim is Pending. The 10 GiB request is adjustable. Do not publish edits on ephemeral storage.

Back up the entire volume including site.json and media together. After initial deployment, publish a test edit, restart the pod, sign back in and verify the edit and uploads survived. Sessions and pending SSO logins are in memory and expire on restart. Multiple replicas would require shared storage, concurrency control and shared sessions.

## Editing

seed.json supplies the first view until the first publish. Edits then live in DATA_DIR (default ./data locally). The first three projects appear on Home. Use blank lines between semesters in Education. Filter projects by title, description or category. Choose an existing browser demo, upload images or videos, or supply an HTTPS demo URL. Embedded pages run with scripts in an opaque sandbox and may block framing or require browser capabilities unavailable there. Visitors can open them separately. Custom demos require reviewed components in src/Demo.tsx and an update to the editor and server demo lists.

The gallery appears in navigation after publishing the first photo. In the gallery editor, create or select a folder before selecting multiple photos. Edit captions, then star your favorites for the home carousel. If nothing is starred it shows the first six. Every nonempty folder gets a scrollable row with View all and Hide controls. Existing trip labels become folders on load. Unlabeled photos appear under Unfiled. Gallery uploads are decoded, rotated and converted to WebP at a maximum long edge of 720 and 2400 pixels, without source metadata. The site does not store the original gallery file. Keep separate backups. Gallery input is limited to 80 megapixels. Other uploads retain their original bytes and may contain metadata. Education and experience attachments in the attachments directory are owner-only until published. Removing the last reference and publishing again blocks future public requests but cannot recall downloaded copies. Redact personal information first. Other uploads have public URLs immediately. Only upload material you intend to share. Supported formats are JPEG, PNG, WebP, MP4, WebM and PDF for the résumé. Limit each file to 64 MiB and the text document to 512 KiB. Files are checked for expected signatures. Removing a reference or replacing an upload retains the old file on disk. Clean up unreferenced media manually after backups. Publish before navigating away. There is no autosave.

## Tests

Run node --test server.test.cjs and npm test -- --watchAll=false --runInBand. Run npm run build for the production bundle.
