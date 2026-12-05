# Installation

## Needs

- Node.js 20 or newer (tested on 24)
- For browser tests: `npx playwright install chromium`
- Optional, for a free local model: [Ollama](https://ollama.com) with `ollama pull llama3.2`

## Steps

```bash
git clone https://github.com/bano1397/creditbridge.git
cd creditbridge
npm install
npm run build      # generates dist/ for local origins and runs the official build
npm run serve      # serves four sites
```

| Site | Local address |
|---|---|
| Planner | http://127.0.0.1:8080 |
| Aldermoor | http://localhost:8081 |
| Brightwater | http://[::1]:8082 |
| Larchfield | http://localhost:8083 |

Different host names give four different browser origins, as in production.

## Using a model

Open the planner, then open **AI model settings** in the advisor panel.

- **Local, free:** point the settings at your local Ollama server (`http://127.0.0.1:11434`), choose `llama3.2:latest` and enter any placeholder key, such as `ollama`.
- **Hosted, free:** create a free key at a provider with free models (for example OpenRouter `:free` models, no card needed) and paste it into the settings. The key stays in your browser.

Then press **Use the sample transcript**, choose institutions and press **Ask**.
