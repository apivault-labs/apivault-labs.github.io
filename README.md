# apivault-labs.github.io
Official ApiVault Labs catalog — web scrapers, data APIs, and automation tools.
## Threads post links

Add one permanent, unique post slug and its Actor slug to `.github/threads.json`.
Run `python .github/threads.py` to print the URLs. Use one complete URL per post
after deployment. The previews workflow rebuilds these pages when a source
page, cover or link mapping changes. Keep published IDs assigned to the same
destination. Reserve `analytics-test` for checks.

In Cloudflare Web Analytics select apivault-labs.com, Visits and the exact
path /t/<slug>/. Compare with clicks in Threads Insights. Visits may include
shared copies of a link. UTM parameters are for tools that read query strings.
