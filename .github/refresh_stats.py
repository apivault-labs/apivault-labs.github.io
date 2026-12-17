"""Refresh the static homepage from the public Apify developer profile."""
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

PROFILE = "https://apify.com/apivault_labs"


def metrics(page):
    # The profile embeds its developer metrics in the Next.js response.
    page = page.replace(r'\"', '"')
    if '"dnsFriendlyUsername":"apivault-labs"' not in page:
        raise ValueError("Unexpected developer profile")

    def field(name, pattern=r"[0-9]+"):
        matches = set(re.findall(r'"' + name + r'":(' + pattern + r')(?=[,}])', page))
        if len(matches) != 1:
            raise ValueError(f"Missing or conflicting {name}")
        return matches.pop()

    total = int(field("actorsTotalUsers"))
    monthly = int(field("activeUsers30Days"))
    actors = int(field("actorsCount"))
    rate = float(field("runSuccessRate", r"[0-9]+(?:\.[0-9]+)?"))
    if not (0 <= monthly <= total and total > 0 and actors > 0 and 0 <= rate <= 1):
        raise ValueError("Inconsistent Apify metrics")
    return dict(total=f"{total:,}", monthly=f"{monthly:,}", actors=f"{actors:,}",
                success=f"{rate:.1%}")


def update(html, values, today):
    for name, value in values.items():
        pattern = rf'(<dd data-stat="{name}">)[^<]*(</dd>)'
        html, count = re.subn(pattern, rf'\g<1>{value}\g<2>', html)
        if count != 1:
            raise ValueError(f"Missing or duplicate {name} field")
    stamp = f'<time datetime="{today}">{today:%b} {today.day}, {today.year}</time>'
    html, count = re.subn(r'(<time datetime=")[^"]+">[^<]*</time>', stamp, html)
    if count != 1:
        raise ValueError("Expected one profile date")
    return html


if __name__ == "__main__":
    with urlopen(Request(PROFILE, headers={"User-Agent": "Apivault-Labs-Stats/1.0"}), timeout=30) as response:
        values = metrics(response.read().decode())
    path = Path(__file__).resolve().parents[1] / "index.html"
    html = path.read_text(encoding="utf-8")
    refreshed = update(html, values, datetime.now(timezone.utc).date())
    if html != refreshed:
        path.write_text(refreshed, encoding="utf-8", newline="\n")
    print(values)
