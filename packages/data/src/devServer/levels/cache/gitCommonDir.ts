import { execFileSync } from 'node:child_process';
import { GIT_COMMON_DIR_ARGS } from '../levels.constants';

export function gitCommonDir(): string {
    return execFileSync('git', GIT_COMMON_DIR_ARGS, { encoding: 'utf8' }).trim();
}
