import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, ".env") });

const config = {
    EXPRESS_PORT: process.env.PORT || process.env.EXPRESS_PORT,
    MONGO_CONNECTION_STRING: process.env.MONGO_CONNECTION_STRING ?? "",
    DB_NAME: process.env.DB_NAME ?? "test",
    USE_JS: process.env.USE_JS ?? null,
    JWT_PRIVATE_KEY: process.env.JWT_PRIVATE_KEY ?? '',
    JWT_PUBLIC_KEY: process.env.JWT_PUBLIC_KEY ?? '',
    FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID ?? 'car-insurance-tools',
    SERVICE_API_KEY: process.env.SERVICE_API_KEY ?? '',
    PDF_LINK_SECRET: process.env.PDF_LINK_SECRET ?? '',
    PDF_LINK_TTL_MINUTES: Number(process.env.PDF_LINK_TTL_MINUTES ?? 30) || 30,
    PUBLIC_BASE_URL: (process.env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, ''),
    PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH ?? '',
    AI_PROVIDER: process.env.AI_PROVIDER ?? 'gemini',
    AI_MODEL: process.env.AI_MODEL ?? '',
    AI_API_KEY: process.env.AI_API_KEY ?? '',
    AI_BASE_URL: process.env.AI_BASE_URL ?? ''
};

export const validateRequiredEnv = (env: typeof config = config): void => {
    const missing: string[] = [];
    if (!env.MONGO_CONNECTION_STRING.trim()) missing.push('MONGO_CONNECTION_STRING');
    if (!env.JWT_PRIVATE_KEY.trim()) missing.push('JWT_PRIVATE_KEY');
    if (!env.JWT_PUBLIC_KEY.trim()) missing.push('JWT_PUBLIC_KEY');

    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
};

export default config;