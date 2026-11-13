# TOTP Generator for n8n

Import [workflow.v1.json](workflow.v1.json) to generate one TOTP code with
[TOTP Generator](https://apify.com/apivault_labs/totp-generator), track its Apify
run, check the expiry on receipt and return a safe error when it cannot continue.
Only standard n8n nodes are used. No community package is needed.

## Setup

1. In n8n choose **Import from File** and select the downloaded JSON. The page's
   download button saves it as `totp-generator-n8n-v1.json`; the direct URL is
   named `workflow.v1.json`. Both contain the same workflow.
2. Create a **Custom Auth** credential for **Start TOTP run**. Its JSON is:

   ```json
   {
     "headers": {"Authorization": "Bearer YOUR_APIFY_API_TOKEN"},
     "body": {"secret": "YOUR_TOTP_SECRET_OR_URI"}
   }
   ```

   Enter your own token and authenticator key/URI **in the credential editor**.
   Keep this object out of node parameters, pinned data, chat and exported files.
   Use a key you own or are authorized to use. This credential injects the key
   into the POST body; the key is not part of the exported workflow.
3. Create a **Header Auth** credential: Name `Authorization`, Value
   `Bearer YOUR_APIFY_API_TOKEN`. Select it on **Read run status**, **Read OUTPUT**
   and **Read ERRORS**. If your n8n version offers allowed domains, restrict both
   credentials to `api.apify.com`. Use the token-only credential for these GET
   nodes; do not attach the secret-bearing Custom Auth credential to them.
4. Review **Settings**, then select **Execute workflow**. The run is inactive
   by default and starts manually. A missing credential prevents a useful run;
   the JSON intentionally contains no credential IDs or instance-specific names.
5. Connect **Result** to an **IF** node that checks `{{ $json.ok }}` is true.
   Only its true branch should feed your authorized next step. The false branch
   handles `errorCode`, `message` and, if available, `runId`/`runUrl`.

The same Apify API token is entered in two credential records because only the
start request needs a TOTP key. n8n encrypts credentials using its instance
encryption key; protect access to the instance and its backups separately.

## Settings

| Setting | Default | Meaning |
|---|---|---|
| `maxTotalChargeUsd` | `0.03` | Sent to Apify as the run budget; not a guaranteed ceiling on separately charged platform resources |
| `minValidityAtGeneration` | `10` | Actor waits for a code with at least this many seconds at calculation; must be lower than the authenticator period |
| `minValidityAtReceipt` | `3` | Workflow refuses the code if fewer seconds remain after HTTP delivery |
| `maxPolls` | `65` | Maximum status reads, with a three-second wait before each read |

The Actor uses automatic URI settings, or SHA1/6 digits/30 seconds for a raw
Base32 key. For other authenticators supply the correct `otpauth://totp` URI in
the start credential. Codes remain strings, preserving leading zeroes. The
workflow does not recover unknown keys, decode QR codes or retrieve SMS/email.

The start request uses `build=latest`, 256 MB, 180 seconds and
`restartOnError=false`. Workflow timeout is 420 seconds. A successful code is
not regenerated automatically if delivery is slow. Keep the next step close to
**Result** and recheck `validUntil` immediately before using the code. A wrong
clock on your n8n host can invalidate the local expiry check; synchronize it.

## Result contract

Success returns `ok: true`, `code` (string), `validUntil`,
`remainingSecondsAtReceipt`, `algorithm`, `digits`, `periodSeconds`, `runId`,
`runUrl`, `status` and `retryAutomatically: false`. Pass the code directly to the
next authorized step. Do not log it or send it to an alert channel.

Expected failures return **`ok: false` without a code**. They are handled data,
so the n8n execution can finish successfully while the result indicates failure.
Always branch on `ok`; an n8n green execution alone does not mean a code was issued.

| Error | What to do |
|---|---|
| `START_NOT_CONFIRMED` | Inspect Apify runs before starting again; a lost POST response may hide a run that was accepted |
| `STATUS_UNAVAILABLE` / `POLL_LIMIT_REACHED` | Inspect the existing `runId`; the Actor may still be running or have completed |
| `INVALID_INPUT` | Correct the credential key/URI and settings; do not retry unchanged input |
| `BUDGET_EXCEEDED` | Inspect your account/run budget before deciding to submit a new request |
| `BILLING_UNCERTAIN` | OUTPUT may exist and the event may have been accepted; inspect the run and charges before trying again |
| `CODE_TOO_OLD` | No usable code is forwarded; a new run would be a separate deliberate request and can be charged |
| `OUTPUT_UNAVAILABLE` / `INVALID_EXPIRY` | Inspect the existing result or clock; no automatic regeneration |
| `INPUT_READ_FAILED`, `INPUT_CLEANUP_FAILED`, `OUTPUT_STORAGE_FAILED`, `CLOCK_ERROR`, `BILLING_CONFIGURATION_ERROR` | Inspect the saved run and its settings/storage |
| `ACTOR_RUN_FAILED`, `UNKNOWN_RUN_STATUS`, `RESULT_STORE_UNAVAILABLE` | Inspect the saved run; details were unavailable or unrecognized |

HTTP retries and redirects are disabled. Status polling only reads an existing
run and never re-submits the start request. A run ID is carried between nodes
once the POST response is received; saving execution history is disabled, so
that ID is **not a durable recovery checkpoint** after an n8n crash. Record the
non-secret `runId` separately if your application needs recovery. Failed runs
can still consume resources.

## Price and retention

The Actor charges **$0.10 per 1,000 delivered codes** ($0.0001/code), plus Apify
resources, with no subscription or separate start fee. Check its current
[Pricing](https://apify.com/apivault_labs/totp-generator/pricing) before use.
One run produces one result; repeated runs in the same time period can return
the same code and each can be charged. Expiry rejection in n8n does not cancel
an event already charged for the Actor's stored result.

This JSON contains no credentials, key, generated code, pinned data or saved
execution. It disables saving successful/failed executions, manual executions
and execution progress in its workflow settings. Importing it does not erase
existing instance history or control every instance, proxy, debug, error-workflow
or infrastructure log. The result exists in n8n memory and may be visible in the
editor during execution; do not pin it or share execution screenshots/exports.
Review retention on the downstream nodes you attach, too.

Apify encrypts the Actor input and the Actor deletes INPUT after reading, but
run OUTPUT remains under the platform retention policy. A run that never starts
or cannot reach storage may retain its INPUT. This is not a zero-retention
service. Storage and billing are separate operations; a lost billing reply can
leave useful OUTPUT and uncertain settlement.

## Verification

**Tested on n8n 2.47.7, Node 24, Linux on 14 November 2026:** 12/12 fixture
scenarios and 3/3 live Actor runs passed. The successful live code had 9.087
seconds remaining at receipt. A read-only follow-up confirmed one result event
for success and zero for invalid input / insufficient budget.

The QA runner imported this JSON into a temporary n8n instance, attached
temporary credentials outside the distributable file and executed its actual
HTTP/Wait/IF/Code nodes. It covered leading zeroes, expiry, failed runs, budget,
unknown start and read failures. Live checks used only public RFC test keys
against production 0.3.1. The downloadable file has SHA256
`491d90eda82b355dd960bdc0c7122ec5bb2c16a82be5a2b6e1eb106418eb9e49`;
compare it with [SHA256SUMS.txt](SHA256SUMS.txt) after downloading.

This is an importable example, not an n8n-verified community node or a promise
of compatibility with every older n8n release. No workflow was installed into
your own n8n account by importing the example in the isolated test runtime.

Public download and short guide: https://apivault-labs.github.io/integrations/totp-generator/
