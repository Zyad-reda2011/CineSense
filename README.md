# CineSense AI

**Start here for the presentation.** Extract the entire ZIP to a short local path, such as `C:\CineSense`. The fitted models and compiled React site are included. Python 3.12 (64-bit) and an internet connection for the first dependency installation are enough for the packaged demo. No retraining, Colab session, external prediction service, GPU, API key or paid account is needed to present locally.

## 1. Launch the packaged app

**Windows.** Install [Python 3.12](https://www.python.org/downloads/) with the Python launcher. Double-click `Start_Windows.bat` inside the extracted CineSense folder. It creates a local virtual environment, installs the backend dependencies once and runs the demo. If using PowerShell directly, these commands perform the same setup.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe demo.py
```

**macOS or Linux.** Open a terminal in the extracted CineSense folder.

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python demo.py
```

Visit [the app](http://127.0.0.1:4173) if it does not open automatically. Keep the terminal open. Stop both processes with Ctrl+C. On the same machine, repeat only the final command to present offline. If you replace the model export, install its requirements again.

## 2. Try a 90-second demo

1. Select **Predict**, keep **Main · Quick**, load **The Distant Orbit** and press **Predict genre**. The supplied export predicts **Sci-Fi**. Its weighted score ranks genres and has no probability interpretation.
2. Select **Compare this movie**. The four initial choices are the Main vote and its logistic, SVM and Naive Bayes members. Press **Compare (4)**. Select **Compare all** to include every Main metadata model. The separate Plot only group contains three models trained without metadata.
3. Select **Editorial · Advanced**. Load **American Underdog** to use its five recorded values. The supplied model predicts Biography even though the recorded genre is Drama. This example illustrates why agreement cannot guarantee correctness.
4. Open **Dataset** to show class imbalance, then **Performance** to inspect the Comedy → Drama cell for Main. Switch to Editorial to see the same comparison with extra information. The test set was used in earlier experiments.

## 3. Run the projects separately for development

Use these steps when editing the frontend or API. Stop the packaged demo first. Install the Python environment as in step 1. In terminal A, from the CineSense folder, run the backend.

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

On macOS or Linux use `../.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000` from backend. Check [health](http://127.0.0.1:8000/health) and [API documentation](http://127.0.0.1:8000/docs).

In terminal B, from the CineSense folder, install [Node.js](https://nodejs.org/) 22 or 24 and use the checked-in lockfile.

```bash
cd frontend
npm ci
npm run dev
```

Open [the development site](http://localhost:5173). The default API URL is `http://127.0.0.1:8000`. To change it, copy `frontend/.env.example` to `frontend/.env.local`, edit `VITE_API_URL` and restart Vite. For backend CORS, set `CORS_ORIGINS` in the server environment. A comma-separated list of exact origins is accepted. The backend example file documents the variable and is not automatically loaded.

In the frontend directory, run `npm run build` followed by `npm run preview` for a production build. Build with the default local API URL before using demo.py. In another terminal, run `python backend/test_api.py` from the CineSense folder while the standard development API is running. The test uses only the Python standard library. For the single-command demo, first set `TEST_ORIGIN=http://127.0.0.1:4173` in that terminal.

## 4. Find the project files

| Path | Contents |
|---|---|
| [Notebook](notebook/FilmTV_Deployment.ipynb) | The original 142 cells and appended export section. Open in Colab for training. |
| [Export code](notebook/export_project.py) | Saves the registered models and checks every validation and test prediction. |
| [Backend](backend/main.py) | FastAPI routes. See also schemas.py, preprocessing.py and prediction.py. |
| [Model catalogue](backend/artifacts/registry.json) | Input blocks, model IDs, voting order, weights, class order and scikit-learn version. |
| [Model scores](backend/metrics/evaluation.csv) | Validation and test metrics as fractions. |
| [Weight search](backend/metrics/weight_search.csv) | All validation combinations. |
| [Dataset](backend/metrics/dataset.json) | Real aggregate counts. Model-specific JSON files hold confusion counts. |
| [React app](frontend/src/App.jsx) | Page navigation, shared form state and API connection. |
| [Inputs](docs/INPUTS.md) | Every field, missing-value behavior, data type, language and validation rules. |
| [Course guide](docs/COURSE_GUIDE.md) | Architecture, ML experiments, comparison logic and oral questions. |
| [Deployment](docs/DEPLOYMENT.md) | GitHub, Render and Vercel instructions, costs and local fallback. |
| [Verification](docs/VERIFICATION.md) | Reproduction evidence, measurements and untested environments. |

## 5. Export from Colab

For a fresh training run, upload the notebook to Colab, choose a CPU runtime and run all cells. When prompted, use the supplied FilmTV CSV ZIP in `notebook/data/`. A ZIP directly from a later notebook run may contain a plain CSV there instead. The original model-only shortcuts cannot recover all baseline trials. Run the full training path for a complete export. The appended section writes a new isolated project folder and downloads the ZIP. The browser may ask for permission to download it. Keep the original ZIP for your presentation.

The supplied benchmark used scikit-learn 1.8.0, NumPy 2.3.5, pandas 2.2.3 and SciPy 1.17.0. If matching the environment in a fresh compatible Colab runtime, install those versions before importing the libraries and restart the runtime. The export records the versions actually used. Never load a Joblib file from an untrusted source.

## Troubleshooting

- **API offline** — open the health URL. Check ports 8000 and 4173, the API URL and the exact frontend origin. A first prediction loads several files and can take a few seconds.
- **Missing model or incompatible version** — extract the entire archive and install the requirements from that same export in a fresh environment. The backend and its fitted files must stay together.
- **Port in use** — stop the previous demo before starting development servers. Keep one Uvicorn worker on a small machine.
- **No internet at the presentation** — run the packaged demo once beforehand, exercise both modes, stop it, disconnect and start it again. All fonts, artwork, JavaScript and models are local.
