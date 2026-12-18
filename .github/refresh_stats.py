"""Refresh statistics and the saved catalog from public Apify profile and Actor metadata."""
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PROFILE = "https://apify.com/apivault_labs"
ACTORS = {"shopify":"shopify-leads-database", "woocommerce":"woocommerce-leads-database", "wordpress":"wordpress-leads-database", "wix":"wix-leads-database", "magento":"magento-leads-database"}
HEADERS = {"User-Agent": "Apivault-Labs-Stats/1.0"}

def get(url):
    with urlopen(Request(url, headers=HEADERS), timeout=30) as response:
        return response.read().decode("utf-8")

def profile_metrics(page):
    page = page.replace(r'\"', '"')
    def field(name, pattern=r"[0-9]+"):
        matches = set(re.findall(r'"' + name + r'":(' + pattern + r')(?=[,}])', page))
        if len(matches) != 1: raise ValueError(f"Missing or conflicting {name}")
        return matches.pop()
    total, monthly, actors = int(field("actorsTotalUsers")), int(field("activeUsers30Days")), int(field("actorsCount"))
    rate_matches = set(re.findall(r'"runSuccessRate":([0-9]+(?:\.[0-9]+)?)(?=[,}])', page))
    rate = float(next(iter(rate_matches))) if len(rate_matches) == 1 else None
    if not (0 <= monthly <= total and total > 0 and actors > 0 and (rate is None or 0 <= rate <= 1)):
        raise ValueError("Inconsistent Apify profile metrics")
    result = {"totalUsers": total, "monthlyUsers": monthly, "publicActors": actors}
    if rate is not None:
        result["successfulRuns"] = round(rate * 100, 1)
    return result

def actor_stat(name):
    data = json.loads(get(f"https://api.apify.com/v2/acts/apivault_labs~{name}"))["data"]
    text = " ".join(str(data.get(key, "")) for key in ("title", "readmeSummary"))
    match = re.search(r"(?<![\d.])(\d+(?:\.\d+)?)\s*(M|K)\+", text, re.I)
    if not match: raise ValueError(f"Missing public record count for {name}")
    number, unit = match.groups(); value = int(float(number) * (1_000_000 if unit.upper() == "M" else 1_000))
    return {"label": f"{number}{unit.upper()}+", "value": value}

def store_leads():
    actor = json.loads(get("https://api.apify.com/v2/acts/apivault_labs~website-leads-database"))["data"]
    stats = actor.get("stats") or {}
    now = datetime.now(timezone.utc)
    active = [p for p in actor["pricingInfos"]
              if datetime.fromisoformat(p["startedAt"].replace("Z", "+00:00")) <= now]
    pricing = max(active, key=lambda p: p["startedAt"])
    events = pricing.get("pricingPerEvent", {}).get("actorChargeEvents", {})
    record = events.get("apify-default-dataset-item", {})
    tiers = record.get("eventTieredPricingUsd", {})
    rates = {t.get("tieredEventPriceUsd") for t in tiers.values()}
    rate = next(iter(rates)) if len(rates) == 1 else record.get("eventPriceUsd")
    count = re.search(r"([0-9.]+[MK][+]) Records", actor["title"])
    return {
        "rating": stats.get("actorReviewRating"),
        "reviews": stats.get("actorReviewCount"),
        "users": stats.get("totalUsers"),
        "coverage": count.group(1) if count else None,
        "rate": rate,
        "start": events.get("apify-actor-start", {}).get("eventPriceUsd"),
    }

def refresh_catalog(today):
    actors = {}
    total = None
    while total is None or len(actors) < total:
        offset = len(actors)
        url = f"https://api.apify.com/v2/store?username=apivault_labs&limit=100&offset={offset}"
        page = json.loads(get(url))["data"]
        if total is None:
            total = page["total"]
        if not total or total != page["total"] or not page["items"] or page["offset"] != offset:
            raise ValueError("Incomplete or changing Store results")
        for actor in page["items"]:
            name = actor["name"]
            if not name or name in actors or actor["username"] != "apivault_labs":
                raise ValueError("Invalid or duplicate Store entry")
            fields = ("name", "title", "description", "categories", "username",
                      "pictureUrl", "stats", "currentPricingInfo")
            actors[name] = {k: actor.get(k) for k in fields}
            actors[name]["savedAt"] = today
    if len(actors) != total:
        raise ValueError("Unexpected Store result count")
    rows = [actors[k] for k in sorted(actors)]
    (ROOT / "catalog.json").write_text(
        json.dumps(rows, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Saved {total} public Store Actors")


def update_home(profile, today):
    path = ROOT / "index.html"
    html = path.read_text(encoding="utf-8")
    values = {"total": f"{profile['totalUsers']:,}", "monthly": f"{profile['monthlyUsers']:,}",
              "actors": f"{profile['publicActors']:,}",
              "success": f"{profile['successfulRuns']:g}%" if "successfulRuns" in profile else "—"}
    for key, value in values.items():
        html = re.sub(f'<dd data-stat="{key}">[^<]*</dd>', f'<dd data-stat="{key}">{value}</dd>', html)
    date = datetime.fromisoformat(today)
    label = f"{date:%b} {date.day}, {date.year}"
    html = re.sub(r'<time data-stat-date [^>]+>[^<]*</time>',
                  f'<time data-stat-date datetime="{today}">{label}</time>', html)
    path.write_text(html, encoding="utf-8")


def refresh_stats(today):
    profile = profile_metrics(get(PROFILE))
    stats = {"updatedAt": today, "profile": profile}
    try:
        stats["platforms"] = {key: actor_stat(actor) for key, actor in ACTORS.items()}
        stats.update(sourceDate=today, sourceLabel=f"Live Apify source records · updated {today}.")
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"::warning::Keeping previous platform counts: {error}")
        previous = json.loads((ROOT / "stats.json").read_text(encoding="utf-8"))
        for key in ("platforms", "sourceDate", "sourceLabel"):
            stats[key] = previous[key]
    try:
        stats["storeLeads"] = store_leads()
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"::warning::Store leads metadata unavailable: {error}")
    update_home(profile, today)
    (ROOT / "stats.json").write_text(json.dumps(stats, indent=2) + "\n", encoding="utf-8")
    print(profile)


def main():
    today = datetime.now(timezone.utc).date().isoformat()
    failed = []
    for refresh in (refresh_stats, refresh_catalog):
        try:
            refresh(today)
        except (OSError, ValueError, KeyError, TypeError) as error:
            print(f"::error::{refresh.__name__}: {error}")
            failed.append(refresh.__name__)
    if failed:
        raise SystemExit("Failed: " + ", ".join(failed))


if __name__ == "__main__":
    main()
