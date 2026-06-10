# 🕸️ AgentMesh

**One question. One permission. Infinite research.**

AgentMesh is a decentralized multi-agent research platform built for the **MetaMask x Venice AI x 1Shot Hackathon**. It leverages the power of autonomous AI agents coordinated through on-chain delegations and payment-gated APIs.

## 🚀 The Vision

Traditional AI agents are silos. AgentMesh breaks these silos by providing a framework where an **Orchestrator Agent** can receive a high-level task from a user and autonomously delegate sub-tasks to specialized agents. Each step is secured by on-chain permissions and funded via micropayments.

### Key Innovations:
- **Zero Gas UX:** Powered by the **1Shot Relayer**, users pay for research in USDC. No ETH required.
- **One-Click Autonomy:** Uses **ERC-7715** for a single "Grant Permission" step that allows agents to work for hours without further user intervention.
- **On-Chain Coordination:** Uses **ERC-7710** for redelegation, allowing the Orchestrator to "fund" sub-agents with specific spending limits.
- **Pay-Per-Inference:** Integrates **Venice AI** via **x402 HTTP Payment Required**, ensuring agents only pay for exactly what they use.

---

## 🏗️ Architecture

AgentMesh is built on **Scaffold-ETH 2** and utilizes a multi-layered agent architecture:

1.  **The User:** Grants a spending permission (USDC) to the AgentMesh Orchestrator.
2.  **The Orchestrator:** Receives the research query, creates 3 specialized sub-delegations (Redelegation) via ERC-7710.
3.  **Specialist Agents:**
    *   🔍 **Research Agent:** Searches and retrieves raw data/sources.
    *   📊 **Analysis Agent:** Synthesizes data into a cohesive report.
    *   🎨 **Output Agent:** Generates a cover image and finalizes formatting.
4.  **Venice AI:** Provides the LLM (Llama 3.3) and Image Generation (Flux) capabilities, gated by x402.
5.  **1Shot Relayer:** Acts as the gasless bridge, executing the agent transactions on **Base Mainnet**.

---

## 🛠️ Tech Stack

*   **Frontend:** Next.js, Tailwind CSS, DaisyUI
*   **Smart Accounts:** `@metamask/smart-accounts-kit` (ERC-7715, ERC-7710)
*   **AI:** Venice AI (Llama 3.3 70b, Flux Dev, Embeddings)
*   **Payments:** x402 (HTTP 402 Payment Required)
*   **Relayer:** 1Shot Permissionless Relayer
*   **Blockchain:** Base Mainnet

---

## 🚦 Quickstart

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd metamask
yarn install
```

### 2. Environment Setup
Copy the example env files and fill in your keys:
```bash
cp packages/nextjs/.env.example packages/nextjs/.env.local
```
Required keys:
*   `NEXT_PUBLIC_VENICE_API_KEY`: Your Venice AI key.
*   `NEXT_PUBLIC_1SHOT_API_KEY`: Your 1Shot Relayer key.

### 3. Run the App
```bash
yarn start
```
Visit `http://localhost:3000` to start your first autonomous research job.

---

## 🏆 Hackathon Prize Tracks

AgentMesh is optimized for the following tracks:
*   **Track 1: Best use of x402 and ERC-7710** (On-chain agent payments)
*   **Track 2: Best Agent** (Autonomous research flow)
*   **Track 3: Best A2A Coordination** (Orchestrator to Sub-agent redelegation)
*   **Bonus Track: 1Shot Permissionless Relayer** (Gasless USDC UX)
*   **Bonus Track: Venice AI** (Multiple Venice endpoints integrated)

---

## 📄 License

MIT

Built with 🏗️ [Scaffold-ETH 2](https://scaffoldeth.io)
