# Razom Content Studio

From the website folder, run `node admin/server.cjs` and open `http://127.0.0.1:4174/`. Use Node.js 18 or later. The portal listens only on this computer. On the first visit, create a password of at least 12 characters. Later visits use the same password. The password verifier lives in your local application data under `RazomAdmin`, outside the repository.

Choose a content section, edit entries or page copy, and select **Save changes**. Reload the public website to see the update. The **Visit website** and **View page** links point to the public preview on port 4173. If it isn’t already running, open a second terminal in the website folder and run `node admin/preview.cjs`.

The repository keeps the public content in `content/cms-data.js` and new uploaded photos in `assets/`. Commit those files along with the rest of the website to publish them through your usual GitHub workflow. GitHub Pages serves the public files. The password-protected admin server runs locally and needs Node to save changes.

Service, job and article slugs are fixed after the first save so existing detail links stay stable. Closing a job hides it from the open positions list and its detail page. Content in the public snapshot is readable as source, so reserve it for website copy. The dashboard never stores passwords, applications or customer information in the repository.
