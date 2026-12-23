# Optional hosting guide

No online deployment is required for the demonstration. The instructions below are for a future deployment you authorize. Use the local route in [README](../README.md) for a classroom with unreliable Wi-Fi.

## A. Prepare a private GitHub repository

1. Confirm that you can host the trained artifacts and the four catalogue examples. Keep the training CSV, account credentials and local environment files private. Review the examples in the features artifact before using a publicly reachable API.
2. Create an empty **private** repository in GitHub. Do not initialize it with another README. Install Git and authenticate locally.
3. In the extracted CineSense folder, run the following, substituting your repository URL. Review the staged files before committing.

```bash
git init
git add .gitignore README.md demo.py Start_Windows.bat backend frontend docs notebook
git status --short
git commit -m "Add CineSense FilmTV app and frozen model export"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPOSITORY.git
git push -u origin main
```

The included ignore file excludes notebook data, the local environment, the compiled frontend and ZIP files. The backend **needs** the Joblib files, JSON files and model registry. The supplied classifiers are stored individually, each under 41 MiB. The command line is appropriate because some exceed the 25 MiB browser upload limit. Regular GitHub pushes block individual files above 100 MiB. Avoid committing a single combined model bundle.

For repeated large revisions, use versioned private object storage and a build-time download, or Git LFS with verified support on the build host. Verify a trusted checksum before loading a downloaded Joblib file. Check that the build receives actual binary files instead of LFS pointer text. A simple one-time class demo can use the supplied individual files directly.

## B. FastAPI on Render

1. Create a Python web service from the private repository and select branch `main`. Set **Root Directory** to `backend`.
2. Set the build command to `python -m pip install -r requirements.txt`. Set the start command to `python -m uvicorn main:app --host 0.0.0.0 --port $PORT --workers 1`. Set the health check path to `/health`.
3. Set `PYTHON_VERSION` to an available complete 3.12 release such as `3.12.12` for the supplied artifacts. Configure `CORS_ORIGINS` with an exact HTTPS frontend origin once known. Leave the local defaults in place while creating the frontend. Do not use a wildcard.
4. Choose a memory size after checking the cost. Start the service, copy its HTTPS base URL and visit `/health` and `/models`. Health confirms the registry is available. A real prediction is also needed to exercise lazy loading.

## C. React on Vercel

1. Import the same private repository, select **Root Directory** `frontend`, framework **Vite**, install command `npm ci`, build command `npm run build` and output folder `dist`. Use Node 22 or 24.
2. Add `VITE_API_URL` for Production with the Render HTTPS base URL, without a trailing slash or endpoint. The frontend has no secrets. All Vite variables with this prefix are visible in the built client.
3. Deploy when authorized, then copy the stable frontend origin. In Render set `CORS_ORIGINS=https://YOUR-SITE.vercel.app` and restart or redeploy. For an approved additional origin, separate entries with a comma. Avoid allowing every preview domain.
4. Open the deployed site, load an example and compare models. Inspect the network panel for a successful OPTIONS request and POST to the backend. Change the API URL only by rebuilding the frontend. Hash navigation works on a static host without rewrite rules.

## Capacity and costs

A single local worker reached about 743 MiB resident memory when all configurations had been used. Start with **at least 1 GiB**, preferably **2 GiB** for headroom, then measure under expected usage. Multiple workers can multiply the memory used for models. A 512 MiB service is risky for Compare all. A smaller paid plan can still be too small.

Render free services can sleep after 15 idle minutes, with a cold start around one minute. Their local changes disappear on restart. Keep fitted files in the deployed build. Budget for the backend compute tier, bandwidth, builds and any private storage or LFS transfer. Vercel plan eligibility and usage limits depend on the account and workload. Check pricing before choosing a paid tier. No billing actions are part of this project.

CORS controls which browser origins can read responses. It does not make a public API private. This course app has no login or rate limiter. Restrict access at the host if needed and avoid entering private material. Never put backend files in the frontend public folder.

## Official reference pages

- [GitHub file limits](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- [FastAPI on Render](https://render.com/docs/deploy-fastapi) and [Python version selection](https://render.com/docs/python-version)
- [Render free service behavior](https://render.com/docs/free) and [pricing](https://render.com/pricing)
- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) and [Vercel pricing](https://vercel.com/pricing)
