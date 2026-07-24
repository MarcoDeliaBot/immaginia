export const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3000";

export const launchOptions = {
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : {}),
  args: ["--no-sandbox"],
};
