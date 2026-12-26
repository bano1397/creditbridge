# CreditBridge

**Will my course credits transfer?** CreditBridge asks each university's own agent, on that university's own website, and then checks every answer against the university's published policy.

![The CreditBridge planner: 60 credits earned, and how many each of three universities keeps](docs/screenshots/01-planner.png)

Live demo (all institutions are fictional):

| Site | Role | URL |
|---|---|---|
| CreditBridge planner | the student's site: transcript, consent, comparison | https://creditbridge-planner.pages.dev |
| Aldermoor University | transfer desk (strict: C minimum, no pass/fail, lab rule, 30-credit limit) | https://aldermoor-transfer-desk.pages.dev |
| Brightwater Institute of Technology | transfer desk (C- minimum, many electives, 45-credit limit) | https://brightwater-transfer-desk.pages.dev |
| Larchfield College | transfer desk (D minimum, pass/fail accepted, 60-credit limit) | https://larchfield-transfer-desk.pages.dev |

Each site is a conforming **open agentic website** (MVP spec Profile 0.3) running the official `agentify-website` browser runtime, unchanged.

## The problem

Students who move between institutions lose credit they already earned. Each institution publishes its own transfer rules in its own format, and the answer for the same transcript differs from one institution to the next. Comparing three options means reading three policies course by course.

This is a documented problem:

- The US Government Accountability Office estimated that students who transferred between 2004 and 2009 lost about 43% of their credits, roughly 13 credits each ([GAO-17-574](https://www.gao.gov/products/gao-17-574), 2017). The data is old, and [a 2019 review](https://eric.ed.gov/?id=EJ1494521) argued the estimate is too high.
- In a Public Agenda survey of about 3,000 US adults (May 2024), 58% of those who had tried to transfer credit said they lost some ([Inside Higher Ed](https://www.insidehighered.com/news/quick-takes/2025/02/24/survey-finds-widespread-challenges-credit-transfer), 2025).

CreditBridge is a demonstration. It has not been used by real institutions or students.

## What CreditBridge does

1. The student loads a transcript (a sample is provided). It stays in the browser tab.
2. They choose up to three institutions. The page shows **exactly** what will be shared: course codes and grades only, never name, student ID or date of birth.
3. For each institution, the runtime shows a **consent card**. Only after "Allow" does the planner load that institution's agent network from its own origin and ask it.
4. Each institution's agent answers from its own site's tool, which applies its own published `policy.json`.
5. The planner fetches the same `policy.json`, **recomputes the result itself**, and marks each answer as verified or mismatched.
6. Results: credits per institution, a ranking, every course where the institutions disagree, and an evidence drawer quoting the exact policy clause behind each decision.
7. The CreditBridge advisor explains results in plain language. A simulated "request official review" action needs explicit confirmation and sends nothing.

Declining an institution means it is never contacted: its server receives no request.

## Why agents, and why separate sites

- Each institution owns and publishes its own agent and policy. CreditBridge does not hold a central copy of anyone's rules.
- A new institution joins by publishing a desk site (see the [Transfer Desk Kit](docs/TRANSFER-DESK-KIT.md)). Nothing in CreditBridge changes except its allow list.
- Answers are explained by language models, but the numbers come from deterministic code and are checked against the published policy. A model cannot change a total without the planner flagging it.

## Run it locally (free, offline-capable)

```bash
npm install
npm run build
npm run serve
```

Then open http://127.0.0.1:8080. For a free local model, run [Ollama](https://ollama.com) with `llama3.2` and choose it in the runtime's AI model settings. Full steps: [docs/INSTALLATION.md](docs/INSTALLATION.md).

## Tests

```bash
npm test           # 52 unit, integration, privacy, security and protocol tests
npm run test:e2e   # 24 browser and accessibility tests (needs `npm run serve`)
```

See [docs/TESTING.md](docs/TESTING.md) and [docs/TEST-REPORT.md](docs/TEST-REPORT.md).

## Documentation

[Project overview](docs/PROJECT-OVERVIEW.md) · [Requirements](docs/REQUIREMENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Spec compliance](docs/SPECIFICATION-COMPLIANCE.md) · [Installation](docs/INSTALLATION.md) · [Development guide](docs/DEVELOPMENT-GUIDE.md) · [Testing](docs/TESTING.md) · [Test report](docs/TEST-REPORT.md) · [Security](docs/SECURITY.md) · [Privacy](docs/PRIVACY.md) · [Deployment](docs/DEPLOYMENT.md) · [Known limitations](docs/KNOWN-LIMITATIONS.md) · [Transfer Desk Kit](docs/TRANSFER-DESK-KIT.md) · [Changelog](docs/CHANGELOG.md)

## Licence and credits

Apache-2.0. Built by Shehar Bano. The browser runtime and build scripts in `vendor/agentify-website` are from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache-2.0), copied unchanged.

All institutions, policies, courses and the sample student are fictional. Results are preliminary and are not transfer decisions.
