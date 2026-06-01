# GitHub Pages Deployment Guide

## Automatic Deployment (Recommended)

The dashboard is configured to automatically deploy to GitHub Pages when you push to the main branch.

### Setup Steps:

1. **Enable GitHub Pages in your repository settings:**
   - Go to https://github.com/erxu-prog/feedback-dashboard/settings/pages
   - Under "Build and deployment":
     - Source: Select "GitHub Actions"
   - Save

2. **Push your changes:**
   ```bash
   git add .
   git commit -m "Configure GitHub Pages deployment"
   git push origin main
   ```

3. **Wait for deployment:**
   - Go to https://github.com/erxu-prog/feedback-dashboard/actions
   - Watch the deployment workflow run
   - Once complete, your site will be live at:
     **https://erxu-prog.github.io/feedback-dashboard/**

## Manual Deployment (Alternative)

If you prefer to deploy manually:

```bash
npm run deploy
```

This will build and deploy to the `gh-pages` branch.

**Note:** For manual deployment, set Pages source to "Deploy from a branch" and select the `gh-pages` branch.

## Updating Data

To update the dashboard with new data:

1. Run the analysis script:
   ```bash
   cd "/Users/erxu/Documents/feedback dashboard"
   python3 analyze_mcp.py
   ```

2. Commit and push the updated `analysis.json`:
   ```bash
   cd dashboard
   git add public/data/analysis.json
   git commit -m "Update dashboard data"
   git push origin main
   ```

3. The GitHub Action will automatically rebuild and deploy.

## Local Development

```bash
npm run dev
```

Opens at http://localhost:3000

## Build Locally

```bash
npm run build
```

Output in `dist/` folder
