import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { GIT_BRANCH_ARGS, GIT_HEAD_ARGS } from './snapshot.constants';

const run = promisify(execFile);

/** The branch and short head the dev server runs from (its own worktree, not the main checkout); null without git. */
export async function gitStamp() {
    try {
        const [branch, head] = await Promise.all(
            [GIT_BRANCH_ARGS, GIT_HEAD_ARGS].map(async (args) =>
                (await run('git', args, { encoding: 'utf8' })).stdout.trim(),
            ),
        );
        return { branch, head };
    } catch {
        return null;
    }
}
