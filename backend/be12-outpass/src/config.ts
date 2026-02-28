// backend/src/config.ts
import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT || 4000;
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
export const API_BASE_URL = process.env.VIT_API_URL || `http://localhost:${PORT}/api`;

// Behavior switches
export const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === 'true';
export const REQUIRE_MENTOR_APPROVAL = process.env.REQUIRE_MENTOR_APPROVAL === 'true';
export const AUTO_APPROVE_WEEKEND = process.env.AUTO_APPROVE_WEEKEND === 'true';
export const AUTO_QR_ON_APPROVE = process.env.AUTO_QR_ON_APPROVE === 'true';
