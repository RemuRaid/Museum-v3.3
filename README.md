# The Museum of Worlds

A first-person, two-floor art museum for browsers with WebGL 2.

## Run locally

Install Node.js 24, then run:

```sh
npm ci
npm run dev
```

To try it on another device on the same Wi-Fi, use `npm run dev -- --host 0.0.0.0` and open the Network URL Vite prints. On desktop, use WASD and the mouse. On a phone or tablet, use the on-screen thumbstick, drag to look, and tap the action button to inspect or use the lift.

## Publish on GitHub Pages

1. Create a GitHub repository and upload the project contents to its root. Include the hidden `.github` folder so that `.github/workflows/pages.yml` is present on GitHub. You can leave out `node_modules`, `.svelte-kit`, and `build`.
2. Under **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main` or `master`, or run **Deploy museum to GitHub Pages** from the Actions tab. Open the URL shown on the completed deployment.

The workflow builds the static site with the base path reported by GitHub Pages. Locally, `npm run verify` runs the type checks and production build.
