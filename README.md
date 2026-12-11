# Getting Started with MCP & A2A with ADK

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/)
[![Java](https://img.shields.io/badge/Java-17+-orange.svg)](https://openjdk.org/)
[![Framework](https://img.shields.io/badge/Framework-ADK-4285F4.svg)](https://adk.dev/)
[![Protocol](https://img.shields.io/badge/Protocol-A2A-34A853.svg)](https://a2a-protocol.org/)
[![Protocol](https://img.shields.io/badge/Protocol-MCP-EA4335.svg)](https://modelcontextprotocol.io/)
[![Codelab](https://img.shields.io/badge/Codelab-Google_Codelabs-F9AB00.svg)](https://codelabs.developers.google.com/getting-started-mcp-a2a-adk)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

A sample multi-agent system demonstrating **Model Context Protocol (MCP)** and 
**Agent2Agent (A2A)** working together with **Agent Development Kit (ADK)**. 
All services can be run completely locally or fully deployed to Google Cloud Run.

> 🎓 **Hands-on Codelab (Part 1):** Follow the step-by-step tutorial at **[Getting Started with MCP, A2A, and ADK Codelab](https://codelabs.developers.google.com/getting-started-mcp-a2a-adk)**.
>
> 🚀 **Ready for Production (Part 2)?** Check out the **[`production` branch](https://github.com/meteatamel/getting-started-mcp-a2a-adk/tree/production)** and the **[Productionizing MCP, A2A & ADK on Google Cloud Codelab](https://codelabs.developers.google.com/productionizing-mcp-a2a-adk)** to productionize this multi-agent system with **Agent Runtime**, **Agent Registry**, **Agent Identity**, **Agent Gateway + Model Armor**, **Observability**, and **Evaluation**.

![Architecture Overview](images/architecture.png)

---

## 🌐 Language Implementations

This sample is available in both **Python** and **Java**. Each folder contains its own setup, local execution, testing, and Cloud Run deployment instructions:

| Language | Directory | Stack |
| :--- | :--- | :--- |
| **🐍 Python** | [**`python/`**](python/README.md) | [ADK Python](https://github.com/google/adk-python), [A2A Python SDK](https://github.com/a2aproject/a2a-python), [FastMCP](https://github.com/jlowin/fastmcp), `uv` workspace |
| **☕ Java** | [**`java/`**](java/README.md) | [ADK Java](https://github.com/google/adk-java), [A2A Java SDK](https://github.com/a2aproject/a2a-java) (Quarkus), [MCP Java SDK](https://github.com/modelcontextprotocol/java-sdk), Maven |

---

## Overview

The sample aims at laying out a foundation and showcasing the capabilities
of MCP + A2A + ADK.

### <img height="20" width="20" src="images/mcp-favicon.ico" alt="MCP Logo" /> Model Context Protocol (MCP)

> MCP is an open protocol that standardizes how applications provide context to LLMs. Think of MCP like a USB-C port for AI applications. Just as USB-C provides a standardized way to connect your devices to various peripherals and accessories, MCP provides a standardized way to connect AI models to different data sources and tools. - [Anthropic](https://modelcontextprotocol.io/introduction)

The MCP server in this example exposes a tool `get_exchange_rate` that can be used to get the exchange rate between two currencies such as USD and EUR. It leverages the [Frankfurter](https://www.frankfurter.dev/) API to get the currency exchange rate. Our agent uses an MCP client to invoke this tool when needed.

### <img height="20" width="20" src="https://a2a-protocol.org/v0.2.5/assets/a2a-logo-black.svg" alt="A2A Logo" /> Agent2Agent (A2A)

> Agent2Agent (A2A) protocol addresses a critical challenge in the AI landscape: enabling gen AI agents, built on diverse frameworks by different companies running on separate servers, to communicate and collaborate effectively - as agents, not just as tools. A2A aims to provide a common language for agents, fostering a more interconnected, powerful, and innovative AI ecosystem. - [A2A](https://github.com/a2aproject/A2A)

In this sample, ADK is used to expose both `currency_agent` and `travel_agent` as A2A servers, with `travel_agent` consuming `currency_agent` as a remote A2A agent (`RemoteA2aAgent` / `RemoteA2AAgent`).

### <img height="20" width="20" src="images/adk-favicon.ico" alt="ADK Logo" /> Agent Development Kit (ADK)

> ADK is a flexible and modular framework for developing and deploying AI agents. While optimized for Gemini and the Google ecosystem, ADK is model-agnostic, deployment-agnostic, and is built for compatibility with other frameworks. - [ADK](https://adk.dev/)

ADK is used as the orchestration framework for creating our agents in this sample. It handles the conversation with the user, invokes our MCP tool when needed, and handles the A2A communication.

---

## 🏗️ Architecture Overview

The system consists of 1 orchestrating A2A agent, 1 remote specialist agent via A2A, 1 local agent tool, and 1 MCP server:

```
+-----------------------------------------------------------------------------------+
|                                  Clients                                          |
|                      a2a-cli (CLI)  |  ADK Web UI (Local Dev)                     |
+------------------------------------------+----------------------------------------+
                                           | (A2A Protocol / JSON-RPC)
                                           v
+-----------------------------------------------------------------------------------+
| travel_agent (Port 8082 / Cloud Run)                                              |
| - Orchestrating ADK Agent exposed via A2A                                         |
|                                                                                   |
|   +--> [Local AgentTool] weather_agent (travel_agent/subagents/)                  |
|        - Directly wrapped as AgentTool (no A2A network overhead)                  |
|        - Live weather tool via wttr.in API with fallback                          |
|   +--> [Remote AgentTool] currency_agent                                          |
|        - Communicates over A2A protocol                                           |
+------------------------------------------+----------------------------------------+
                                           | (A2A Protocol / JSON-RPC)
                                           v
+-----------------------------------------------------------------------------------+
| currency_agent (Port 8081 / Cloud Run)                                            |
| - Specialized ADK Agent exposed via A2A                                           |
| - Consumes get_exchange_rate tool via MCP Streamable HTTP client                  |
+------------------------------------------+----------------------------------------+
                                           | (MCP Streamable HTTP /mcp)
                                           v
+-----------------------------------------------------------------------------------+
| currency_mcp_server (Port 8080 / Cloud Run)                                       |
| - MCP server providing real-time exchange rates via Frankfurter API               |
+-----------------------------------------------------------------------------------+
```

### Key Components

- **`currency_mcp_server/`**: An MCP server exposing the `get_exchange_rate` tool over Streamable HTTP (`/mcp`), backed by the public [Frankfurter API](https://api.frankfurter.dev/).
- **`currency_agent/`**: An ADK agent connected to the MCP server via `McpToolset`. Exposed as an A2A service.
- **`travel_agent/`**: A travel assistant ADK agent exposed as an A2A service. It coordinates between:
  - **`weather_agent`** (in `travel_agent/subagents/`): A **local agent wrapped as an `AgentTool`**, demonstrating in-process agent tool usage without A2A network hops.
  - **`currency_agent`**: A **remote agent wrapped as an `AgentTool`**, delegating requests over the A2A protocol.

> [!TIP]
> Because MCP and A2A are open wire protocols, you can even mix and match the Python and Java services across languages!

---

## 🚀 Getting Started

Choose your language to get started:

- **[Python Getting Started Guide (`python/README.md`)](python/README.md)**
- **[Java Getting Started Guide (`java/README.md`)](java/README.md)**
- **[Step-by-Step Codelab (Part 1)](https://codelabs.developers.google.com/getting-started-mcp-a2a-adk)**
- **[Productionizing Codelab (Part 2)](https://codelabs.developers.google.com/productionizing-mcp-a2a-adk)** ([`production` branch](https://github.com/meteatamel/getting-started-mcp-a2a-adk/tree/production))

---


## 🚀 Deployment Results — Google Cloud Run

As part of my **DevFest Caracas 2026** learning journey, I deployed and
validated this MCP + A2A multi-agent system on Google Cloud Run.

### Deployment environment

| Component | Configuration |
| :--- | :--- |
| Cloud provider | Google Cloud |
| Project | `creative-fashion-409421` |
| Region | `us-central1` |
| Runtime | Cloud Run |
| Build service | Cloud Build |
| Container registry | Artifact Registry |
| Agent framework | Google ADK |
| Agent communication | A2A |
| Tool integration | MCP |
| Model platform | Vertex AI / Gemini |

### Deployed services

| Service | Endpoint |
| :--- | :--- |
| Currency MCP Server | [MCP endpoint](https://currency-mcp-server-aayf7lojsa-uc.a.run.app/mcp) |
| Currency Agent | [Cloud Run service](https://currency-agent-aayf7lojsa-uc.a.run.app) |
| Travel Agent | [Cloud Run service](https://travel-agent-aayf7lojsa-uc.a.run.app) |

### Agent Card verification

Both A2A Agent Cards were successfully retrieved with HTTP 200:

- [Currency Agent Agent Card](https://currency-agent-aayf7lojsa-uc.a.run.app/.well-known/agent-card.json)
- [Travel Agent Agent Card](https://travel-agent-aayf7lojsa-uc.a.run.app/.well-known/agent-card.json)

The Travel Agent Agent Card advertises two specialist capabilities:

- `weather_agent`: local weather specialist.
- `currency_agent`: remote currency specialist communicating through A2A.

### End-to-end A2A validation

The deployed Travel Agent was tested with the following request:

\`\`\`text
I'm planning a trip to London. What is the weather like
and how much is 200 EUR in GBP?
\`\`\`

The A2A task completed successfully. The execution history confirmed that
the Travel Agent invoked both specialist agents and consolidated their responses.

**Observed test results:**

| Result | Value |
| :--- | :--- |
| Weather condition | Clear |
| Temperature | 4 °C |
| Humidity | 73% |
| Wind speed | 5 km/h |
| Conversion | 200 EUR ≈ 167.01 GBP |
| Exchange rate observed | 1 EUR ≈ 0.83505 GBP |
| A2A task status | `completed` |

> [!NOTE]
> Weather conditions and exchange rates above are point-in-time results from
> the test execution. They will vary in subsequent requests.

### Reproduce the A2A test

Load the deployed service URLs from the generated environment file:

\`\`\`bash
cd python
source .env.cloudrun
\`\`\`

Inspect the Agent Cards:

\`\`\`bash
curl -i "$CURRENCY_AGENT_URL/.well-known/agent-card.json"

curl -i "$TRAVEL_AGENT_URL/.well-known/agent-card.json"
\`\`\`

Send an end-to-end request:

\`\`\`bash
a2a send -a "$TRAVEL_AGENT_URL" \
  "I'm planning a trip to London. What is the weather like and how much is 200 EUR in GBP?"
\`\`\`

### What this demonstrates

- MCP integration for exposing and consuming tools.
- A2A communication between independently deployed agents.
- Local specialist orchestration with Google ADK.
- Independent deployment of services on Cloud Run.
- End-to-end multi-agent execution and response aggregation.

**Note:** This deployment is a learning environment. The services were configured
with public access for the lab; production deployments should implement appropriate
authentication, authorization, secrets management, and monitoring.

## 🦙 Alpi Travel Lab — Web UI

Built as part of my **DevFest Caracas 2026** learning journey, Alpi Travel Lab
is a conversational web interface for the MCP + A2A multi-agent travel system.

The application connects a Next.js frontend to the Travel Agent deployed on
Google Cloud Run. The agent orchestrates specialized agents using Google ADK.

<img width="1291" height="596" alt="Captura de pantalla 2026-12-11 161513" src="https://github.com/user-attachments/assets/4f26085a-6c97-417f-8df8-3399a531522d" />

### Features

- Conversational travel assistant with Alpi.
- Live Travel Agent connection status through its A2A Agent Card.
- Suggested travel prompts.
- Weather and currency queries handled by specialized agents.
- Conversation context preserved through A2A `contextId`.
- Responsive interface for desktop and mobile.
- Visual overview of the MCP + A2A architecture.

### Architecture

```mermaid
flowchart TD
    U[Traveler] --> UI[Alpi Travel Lab - Next.js]
    UI --> API[Next.js API Route]
    API -->|A2A JSON-RPC| T[Travel Agent - Cloud Run]
    T --> W[Weather Agent - Local]
    T -->|A2A| C[Currency Agent - Cloud Run]
    C -->|MCP| M[Currency MCP Server]
    W --> T
    M --> C
    C --> T
    T --> API
    API --> UI
```

### Technology stack

| Component | Technology |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| API | Next.js Route Handlers |
| Agent orchestration | Google ADK |
| Agent communication | A2A 1.0 / JSON-RPC |
| Tools integration | MCP |
| AI model | Gemini |
| Containerization | Docker |
| Hosting | Google Cloud Run |

### Project structure

```text
web-ui/
├── Dockerfile
├── .dockerignore
├── next.config.ts
├── package.json
└── src/app/
    ├── api/chat/route.ts
    ├── globals.css
    ├── layout.tsx
    └── page.tsx
```

### Run locally

```bash
cd web-ui
npm ci
```

Create `.env.local`:

```env
TRAVEL_AGENT_URL=https://YOUR_TRAVEL_AGENT_URL
```

Start the application:

```bash
npm run dev
```

Open `http://localhost:3000`.

### Production build

```bash
npx tsc --noEmit
npm run build
```

The project uses Next.js standalone output for its production Docker image.

### Deploy to Google Cloud Run

Set the environment variables:

```bash
export PROJECT_ID="YOUR_PROJECT_ID"
export REGION="us-central1"
export SERVICE="alpi-travel-ui"
export TRAVEL_AGENT_URL="YOUR_TRAVEL_AGENT_URL"
```

Build and publish the Docker image:

```bash
export IMAGE="${REGION}-docker.pkg.dev/${PROJECT_ID}/alpi-images/alpi-travel-ui:devfest-2026"

gcloud builds submit \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --tag="$IMAGE" .
```

Deploy:

```bash
gcloud run deploy "$SERVICE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --image="$IMAGE" \
  --port=8080 \
  --allow-unauthenticated \
  --memory=512Mi \
  --cpu=1 \
  --min=0 \
  --max=2 \
  --concurrency=10 \
  --timeout=120s \
  --cpu-throttling \
  --set-env-vars="TRAVEL_AGENT_URL=${TRAVEL_AGENT_URL}"
```

### Validation

The integration was tested against the deployed Travel Agent:

- Agent Card retrieval returned HTTP 200.
- The Next.js API successfully forwarded an A2A request.
- The Travel Agent returned `TASK_STATE_COMPLETED`.
- The response combined weather information and currency conversion.

Example request:

> What is the weather in London and how much is 200 EUR in GBP?

**Observed result:** 4 °C, clear weather, and approximately 167.01 GBP for 200 EUR. These are point-in-time test values.

### Security considerations

This is a learning and demonstration project. The lab uses public endpoints.
Production deployments should implement authentication, authorization,
rate limiting, secret management and monitoring.

## 📄 License

This project is licensed under the Apache 2.0 License - see the [LICENSE](LICENSE) file for details.
