import { z } from "zod";

const isServer = typeof window === "undefined";

const configSchema = z.object({
  chainId: z.coerce.number().default(84532),
  rpcUrl: z.string().url(),
  usdcAddress: z.string().startsWith("0x"),
  delegationManager: z.string().startsWith("0x"),
  entryPoint: z.string().startsWith("0x"),
  orchestratorPrivateKey: z.string().startsWith("0x"),
  orchestratorAddress: z.string().startsWith("0x"),
  veniceApiKey: z.string().optional(),
  veniceApiBase: z.string().url().default("https://api.venice.ai/api/v1"),
  oneshotApiKey: z.string().optional(),
  appUrl: z.string().url(),
  webhookBaseUrl: z.string().url(),
  oneshotWebhookSecret: z.string().min(16),
});

const rawConfig = {
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID,
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL,
  usdcAddress: process.env.NEXT_PUBLIC_USDC_ADDRESS,
  delegationManager: process.env.NEXT_PUBLIC_DELEGATION_MANAGER,
  entryPoint: process.env.NEXT_PUBLIC_ENTRY_POINT,
  orchestratorPrivateKey: process.env.ORCHESTRATOR_PRIVATE_KEY,
  orchestratorAddress: process.env.NEXT_PUBLIC_ORCHESTRATOR_ADDRESS,
  veniceApiKey: process.env.VENICE_API_KEY,
  veniceApiBase: process.env.VENICE_API_BASE,
  oneshotApiKey: process.env.ONESHOT_API_KEY,
  appUrl: process.env.NEXT_PUBLIC_APP_URL,
  webhookBaseUrl: process.env.NEXT_PUBLIC_WEBHOOK_BASE_URL,
  oneshotWebhookSecret: process.env.ONESHOT_WEBHOOK_SECRET,
};

let parsedConfig: any;

if (isServer) {
  try {
    parsedConfig = configSchema.parse(rawConfig);
    console.log("🚀 AgentMesh Server Configuration Validated");
  } catch (err) {
    if (err instanceof z.ZodError) {
      const missing = err.issues.map(i => `${i.path.join(".")}: ${i.message}`).join(", ");
      throw new Error(`❌ Missing or invalid server-side environment variables: ${missing}`);
    }
    throw err;
  }
} else {
  // On client, just use the raw config (prefixed vars will be available)
  parsedConfig = rawConfig;
}

export const config = parsedConfig;

// Masked logging for server only
if (isServer) {
  console.log("📋 Configuration Summary:");
  Object.entries(parsedConfig).forEach(([key, value]) => {
    const maskedValue =
      key.toLowerCase().includes("key") || key.toLowerCase().includes("secret") || key.toLowerCase().includes("private")
        ? "********" + String(value).slice(-4)
        : value;
    console.log(`   - ${key}: ${maskedValue}`);
  });
}
