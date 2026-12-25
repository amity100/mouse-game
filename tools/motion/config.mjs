// where the recordings and the scratch output live (never inside the repository)
import os from 'node:os';
import path from 'node:path';
const flag = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
export const DATA = flag('data') || process.env.MOTION_DATA || path.join(os.tmpdir(), 'cmu');
export const WORK = flag('work') || process.env.MOTION_WORK || path.join(os.tmpdir(), 'motion-work');
