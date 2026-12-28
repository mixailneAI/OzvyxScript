#!/usr/bin/env python3

from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]

IGNORED = {
    ".git",
    "node_modules",
    ".venv",
    "venv",
    "__pycache__",
}

def snapshot():
    result = {}

    for path in ROOT.rglob("*.md"):
        relative = path.relative_to(ROOT)

        if any(part in IGNORED for part in relative.parts):
            continue

        try:
            stat = path.stat()
            result[str(relative)] = (
                stat.st_mtime_ns,
                stat.st_size,
            )
        except FileNotFoundError:
            continue

    return result


def rebuild():
    print("\n[OzvyxScript] Rebuilding documentation...")

    subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "build-site.py")],
        cwd=ROOT,
        check=True,
    )

    subprocess.run(
        ["npm", "run", "site:check"],
        cwd=ROOT,
        check=True,
    )

    print("[OzvyxScript] Documentation is up to date.\n")


def main():
    print("OzvyxScript Markdown Watcher")
    print("Watching Markdown files. Press Ctrl+C to stop.\n")

    rebuild()
    state = snapshot()

    try:
        while True:
            time.sleep(1)

            current = snapshot()

            if current == state:
                continue

            # Wait until the editor finishes writing the file.
            time.sleep(1.2)
            stable = snapshot()

            if stable == state:
                continue

            changed = sorted(
                set(state) | set(stable)
            )

            print("[Watcher] Markdown changes detected.")

            try:
                rebuild()
            except subprocess.CalledProcessError as error:
                print(
                    f"[Watcher] Build failed: {error}",
                    file=sys.stderr,
                )

            state = snapshot()

    except KeyboardInterrupt:
        print("\n[Watcher] Stopped.")


if __name__ == "__main__":
    main()
