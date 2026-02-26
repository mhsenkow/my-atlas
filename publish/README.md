# My Atlas — Reader (Publish Subset)

Static site containing:
- Reader UI (`index.html`, `app.js`, `style.css`)
- Chapters under `manuscript/`
- Worlds under `story_bible/worlds/`

This folder is the root for deployments (e.g., Vercel).

## PDF download

Use the **📄 PDF** button in the header to open the print dialog; choose **Save as PDF** (or your system’s equivalent) to download the current chapter as a PDF. Print styles hide the nav and show only the chapter content.

## Update and push to the site

1. **Sync content** (if you edit in the repo root): copy updated `manuscript/` and `story_bible/` from the project root into `publish/` so the deployed site has the latest chapters and worlds.

2. **Deploy to Vercel** (from this folder or with Vercel linked to the repo):
   ```bash
   cd publish
   vercel --prod
   ```
   Or push to your connected Git branch; Vercel will deploy automatically if the project is set to use the `publish` directory as the root (or deploy the repo and set “Root Directory” to `publish` in the Vercel project settings).
