import { env } from '#config/env';
import { android } from '#core/platform/android';
import { ios } from '#core/platform/ios';
import type { PlatformDriver } from '#core/platform/types';

export type { PlatformDriver, ScrollDirection } from '#core/platform/types';

/** The platform this run targets (PLATFORM). */
export const platform = (): PlatformDriver => (env.platform === 'ios' ? ios : android);
