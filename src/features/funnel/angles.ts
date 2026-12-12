import { z } from 'zod';
import raw from '@/funnel-config/angles.json';

const angleSchema = z.object({
  eyebrowKey: z.string(),
  titleKey: z.string(),
  subKey: z.string(),
  image: z.string().startsWith('/assets/'),
});

const configSchema = z
  .object({ default: z.string(), angles: z.record(z.string().regex(/^[a-z0-9-]+$/), angleSchema) })
  .refine((c) => c.default in c.angles, 'default angle must exist');

const CONFIG = configSchema.parse(raw);

export type Angle = z.infer<typeof angleSchema> & { id: string };

export const ANGLE_IDS = Object.keys(CONFIG.angles);
export const DEFAULT_ANGLE = CONFIG.default;

/** /start → default angle; /start/<id> → that angle; anything else → null (404). */
export function angleFor(id: string | undefined): Angle | null {
  const key = id ?? CONFIG.default;
  const a = CONFIG.angles[key];
  return a ? { ...a, id: key } : null;
}
