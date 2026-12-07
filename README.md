## RecipePlannerDemo

<img width="1213" height="1296" alt="Tastyly Creamy Tomato Pasta App" src="https://github.com/user-attachments/assets/32abac19-ae0f-4155-99c9-d88febbc6607" />

Our app is a personalized recipe discovery platform where users can scroll through an algorithm-driven feed of recipes tailored to their individual preferences and available ingredients.

The app recommends meals based on the ingredients users already have at home, helping them discover new dishes while reducing food waste and making everyday cooking easier.

Users can create their own ingredient inventory by manually uploading their groceries or scanning their produce using their phone's camera.

The recommendation algorithm takes each user's preferences into account, prioritizing recipes they are likely to enjoy while filtering out ingredients they are allergic to, dislike, or prefer to avoid.

Users can explore recipes through a visual, scrollable feed, like and save their favourites, and open detailed recipe instructions whenever they find something they want to cook.

## Run locally

Install Node.js 22.12 or later (Node.js 20.19 or later in the 20.x series also works). From the repository root, run:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173, or the URL printed in your terminal. Press **Ctrl+C** to stop the app. On subsequent runs, you only need `cd client` and `npm run dev`.

The app uses mock recipes by default, so no backend or `.env` setup is required. To use your own API, copy `client/.env.example` to `client/.env` and set `VITE_API_URL` to an API that exposes `GET /recipes`.

To build and preview the production version, run these commands from `client`:

```bash
npm run build
npm run preview
```

Open the preview URL printed in your terminal (usually http://localhost:4173). The production files are generated in `client/dist`.

## Deploy to GitHub Pages

The included [deployment workflow](.github/workflows/deploy.yml) installs dependencies, builds the app from `client`, and publishes `client/dist` whenever you push to `main`. It sets Vite's build base to `/<repository-name>/` so assets load correctly on GitHub Pages while local development stays at `/`.

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Commit and push the README and workflow changes to `main`.
4. Open the **Actions** tab and wait for **Deploy to GitHub Pages** to finish. You can also start it manually using **Run workflow**.
5. Open the URL shown in the deployment. For this repository, the expected address is https://eelivaan.github.io/RecipePlannerDemo/.

Future pushes to `main` automatically rebuild and deploy the app. If your default branch has a different name, update `on.push.branches` in the workflow.

The deployed demo uses mock recipes. GitHub Pages hosts the frontend only; a real API needs separate hosting, and `VITE_API_URL` must be set in the workflow's build environment before building.

See the [Vite GitHub Pages guide](https://vite.dev/guide/static-deploy.html#github-pages) and [GitHub's publishing source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) for more details.
