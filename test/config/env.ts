import 'dotenv/config';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const env = {
  get appPath(): string {
    const path = resolve(required('APP_PATH'));
    if (!existsSync(path)) {
      throw new Error(`APP_PATH does not exist: ${path}`);
    }
    return path;
  },
  deviceName: process.env.ANDROID_DEVICE_NAME ?? 'Android Emulator',
  ci: Boolean(process.env.CI),
  required,
};
