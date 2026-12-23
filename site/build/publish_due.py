#!/usr/bin/env python3
"""Puts each scheduled blog post live at its own time. Run by .github/workflows/publish-posts.yml, only on GitHub.

GitHub's timer starts a job hours late, so a job that checks once and quits puts posts out late and in groups. This
one stays on: it sleeps until the next post is due, rebuilds the site, pushes the new page and starts "Build images",
which deploys it. GitHub stops a job after 6 hours, so before that it starts the next run itself. It ends for good
when no post is due in the next day.

  python3 site/build/publish_due.py --next     print the next post and its time, change nothing

Only the standard library: the job runs plain Python."""
import glob, os, re, subprocess, sys, time
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
BRANCH = 'claude/compassionate-bell-kidk43'
STAY = float(os.environ.get('CAPY_STAY_SECONDS') or 5.5 * 3600)  # one run; the job's own limit is 6 hours
CHECK = 15 * 60  # look at the branch again at least this often, so a post added or moved meanwhile counts too
AHEAD = 24 * 3600  # stay on (and hand over) while a post is due within this


def scheduled():
    """(time, slug) of every post with a publish time, soonest first."""
    out = []
    for pattern, rx in (('listicles/longform/*.md', r'^publish: *(\S+)'), ('listicles/posts/*.py', r"['\"]publish['\"]: *['\"]([^'\"]+)")):
        for path in glob.glob(os.path.join(HERE, pattern)):
            m = re.search(rx, open(path, encoding='utf-8').read(), re.M)
            if m:
                out.append((datetime.fromisoformat(m[1].replace('Z', '+00:00')).timestamp(), os.path.splitext(os.path.basename(path))[0]))
    return sorted(out)


def next_due(now):
    return next(((t, slug) for t, slug in scheduled() if t > now), None)


def step(now, due, end):
    """What to do after a build: ('stop', 0), ('hand over', 0) or ('sleep', seconds). due: the next post's time or None."""
    if due is None or due - now > AHEAD:
        return 'stop', 0
    if now >= end:
        return 'hand over', 0
    return 'sleep', max(1, min(due + 2 - now, CHECK, end - now))  # 2 seconds past, so the build sees it as due


def run(*cmd, tries=1):
    for left in range(tries - 1, -1, -1):
        try:
            p = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
            if p.returncode == 0:
                return p.stdout.strip()
            why = p.stderr.strip()[-800:]
        except subprocess.TimeoutExpired:
            why = 'no answer in 10 minutes'
        print('failed:', ' '.join(cmd), why, flush=True)
        if left:
            time.sleep(20)
    raise SystemExit(1)


def publish():
    """Builds the newest code of the branch. When a post came due, pushes its page and starts the deploy. False when
    someone else pushed in between: build again."""
    run('git', 'fetch', '-q', '--depth', '1', 'origin', BRANCH, tries=4)
    run('git', 'reset', '-q', '--hard', 'FETCH_HEAD')
    run('git', 'clean', '-fdq', 'site/public')
    run('python3', 'site/build/build_tools.py')
    run('python3', 'site/build/build_home_v2.py')
    if not run('git', 'status', '--porcelain', 'site/public'):
        return True
    run('git', 'add', 'site/public')
    new = re.findall(r'^A\s+site/public/blog/(.+)\.html$', run('git', 'status', '--porcelain', 'site/public'), re.M)
    run('git', 'commit', '-q', '-m', 'Publish scheduled posts')
    p = subprocess.run(['git', 'push', '-q', 'origin', f'HEAD:{BRANCH}'], capture_output=True, text=True, timeout=600)
    if p.returncode:
        print('push refused, building again:', p.stderr.strip()[-300:], flush=True)
        return False
    print(datetime.now().strftime('%H:%M:%S'), 'published', ', '.join(new) or 'changed pages', flush=True)
    run('gh', 'workflow', 'run', 'build-images.yml', '--ref', BRANCH, tries=4)
    return True


def main():
    if os.environ.get('GITHUB_ACTIONS') != 'true':
        raise SystemExit('Only for the job on GitHub: it resets the checkout. Use --next to see the next post.')
    end = time.time() + STAY
    refused = 0
    while True:
        if not publish():
            refused += 1
            if refused > 5:
                raise SystemExit('The push was refused 6 times in a row.')
            time.sleep(5)
            continue
        refused = 0
        now = time.time()
        nxt = next_due(now)
        what, seconds = step(now, nxt and nxt[0], end)
        if what == 'stop':
            print('No post is due in the next 24 hours.', flush=True)
            return
        if what == 'hand over':
            print('Starting the next run.', flush=True)
            run('gh', 'workflow', 'run', 'publish-posts.yml', '--ref', BRANCH, tries=4)
            return
        print(datetime.now().strftime('%H:%M:%S'), 'next:', nxt[1], 'at', datetime.fromtimestamp(nxt[0]).strftime('%b %d %H:%M'), flush=True)
        time.sleep(seconds)


if __name__ == '__main__':
    if '--next' in sys.argv:
        n = next_due(time.time())
        print(f'{n[1]} at {datetime.fromtimestamp(n[0]).astimezone().isoformat()}' if n else 'No post is scheduled.')
    else:
        main()
