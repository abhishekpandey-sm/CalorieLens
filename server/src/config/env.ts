
const geminiApiKey = Bun.env.GEMINI_API_KEY;

if (!geminiApiKey) {
  throw new Error("Missing required environment variable: GEMINI_API_KEY");
}

const groqApiKey = Bun.env.GROQ_API_KEY;

if(!groqApiKey) {
    throw new Error("Missing required environment variable: GROQ_API_KEY");
}

const port = Number(Bun.env.PORT ?? 4001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid port number.");
}

export const env = {
  GEMINI_API_KEY: geminiApiKey,
  GROQ_API_KEY: groqApiKey,
  PORT: port,
  CLIENT_URL: Bun.env.CLIENT_URL ?? "http://localhost:3000",
};
