# Git History Security Cleanup Plan

**Status: audit and preparation only.** No history rewrite, deletion, commit,
or push was performed. The local root `hasil.duckdb` was not modified.

## 1. Scope and repository state

The read-only review covered commits reachable from the refs visible in this
clone:

- `refs/heads/integrasi-vteki` and `refs/remotes/origin/master` point to
  `4ed04be`.
- A local checkpoint ref,
  `refs/agents/4afd34b5-522a-4b98-8a5e-38ac75d232ee/checkpoints/turn/0`,
  points to `514292e`. It must be considered when checking local refs, but
  must not be published as a branch.
- `git fsck --full --no-reflogs --unreachable` reports 18 unreachable blob
  objects and no unreachable commits. Those blobs have no current path names
  and were not content-classified in this audit.
- The worktree/index is not clean: many project files are staged as additions,
  and `render_deployment_readiness.md` is untracked. Do not run a rewrite in
  this worktree or discard/reset its index.

`git-filter-repo` is not installed/available on PATH in this environment.

## 2. Historical data inventory

All listed paths were found in reachable Git history. Data values are
intentionally not included in this report.

### `data/` — CSV files introduced in history beginning at `5ce138b`

- `data/branches.csv`
- `data/campaign_history.csv`
- `data/complaints.csv`
- `data/crm_customers.csv`
- `data/customer_consents.csv`
- `data/customer_identities.csv`
- `data/digital_interactions.csv`
- `data/membership_history.csv`
- `data/products.csv`
- `data/services.csv`

`data/test` is also present as an extensionless path in history.

### `dataaa4/` — customer, transaction, and database files

- `dataaa4/branches.csv`
- `dataaa4/campaign_history.csv`
- `dataaa4/complaints.csv`
- `dataaa4/crm_customers.csv`
- `dataaa4/customer_action_input.csv`
- `dataaa4/customer_churn_risk.csv`
- `dataaa4/customer_clv.csv`
- `dataaa4/customer_consents.csv`
- `dataaa4/customer_identities.csv`
- `dataaa4/customer_lifecycle.csv`
- `dataaa4/customer_product_eligibility.csv`
- `dataaa4/customer_rfm.csv`
- `dataaa4/digital_interactions.csv`
- `dataaa4/membership_history.csv`
- `dataaa4/products.csv`
- `dataaa4/services.csv`
- `dataaa4/transaction_items.csv`
- `dataaa4/transactions.csv`
- `dataaa4/hasil.duckdb` — first present at commit `0b2ef89`.

The CSV paths were added across commits including `1272123`, `efb7017`,
`4916555`, `8d1f24d`, and `cc60fcf`. `dataaa4/p` is another extensionless
historical path. No historical `.sqlite`, `.sqlite3`, `.db`, Parquet, or
spreadsheet paths were found by extension.

The local root `hasil.duckdb` is present and is not listed as a historical
path. It is ignored by the current `.gitignore`; its measured size is
68,169,728 bytes. Keep this local file and record its SHA-256 before any
future cleanup so it can be checked afterward.

## 3. Other data-bearing candidates for review

Do not delete source-code or SQL directories wholesale. Before rewriting,
manually review these historical files for embedded customer rows, notebook
outputs, or credentials:

- `validasi.ipynb` — notebooks can retain output-cell data.
- `AI-Customer-Revenue-Intelligence-Platform (ID) (1).pdf`
- `rule.docx`
- Files under `query data/` — this includes analysis scripts and SQL queries;
  preserve their code/query logic and remove only a confirmed embedded-data
  file or output.
- Extensionless historical placeholders such as `dataaa4/p` and
  `dashboard/pages/p`.

Preserve `FRONT/`, `BACKEND/`, `BACKEND/queries/`, safe documentation, and
other source code. Preserve `FRONT/.env.example` as a template if it contains
only non-secret example configuration.

## 4. Secret and credential scan

Path inventory found no real `.env`, private-key, credential, or secret-named
file. `FRONT/.env.example` is an example template. Read-only pattern searches
across reachable history found no matches for PEM private keys, common AWS
access-key IDs, GitHub token formats, compact JWTs, or long literal
password/secret/token assignments.

This is not proof that no secret exists: the scan is pattern-based, and the 18
unreachable blobs plus the document/notebook candidates above were not
classified for content. Run a dedicated secret scanner against the isolated
cleanup clone before publishing. If a credential is found, rotate/revoke it
even after removing it from Git history; do not put the value in this report
or a replacement file stored in the repository.

## 5. `.gitignore` protection

The existing root `.gitignore` excludes `.env` files, key/certificate files,
credential/secret-named files, `*.duckdb*`, `*.ddb`, `*.sqlite*`, and `*.db`.
It did not explicitly exclude the historical data directories. This
preparation adds `/data/` and `/dataaa4/` so future local copies are ignored.
These ignore rules do not remove files already tracked in any commit.

## 6. Safe rewrite plan — do not run until separately approved

1. **Protect local work.** Record the current refs and worktree/index state.
   Securely preserve the staged source changes and the untracked readiness
   report. Record the SHA-256 and location of the local root
   `hasil.duckdb`. Do not reset, clean, or rewrite this working clone.
2. **Create an isolated cleanup copy** of the authoritative repository and
   preserve a separate encrypted, access-controlled pre-rewrite backup.
   Confirm which public branches/tags are in scope. Keep local agent/checkpoint
   refs private; do not push them.
3. **Review candidates.** Inspect the notebook, documents, and `query data/`
   for embedded customer data and credentials. If a file is sensitive, add
   only its exact path to the removal plan; if its code is safe, retain a
   sanitized replacement for a later approved commit.
4. **Install and verify a current `git-filter-repo`** in the isolated
   environment. Confirm its help supports `--sensitive-data-removal`.
5. **Remove the known historical data directories from every intended ref**
   in the isolated copy:

   ```sh
   git filter-repo --sensitive-data-removal --invert-paths \
     --path data/ \
     --path dataaa4/
   ```

   Add exact paths only for other files confirmed to contain sensitive data.
   If a secret is embedded in an otherwise safe source file, use a securely
   handled replacement file with `--replace-text` rather than deleting the
   whole source file; rotate the credential regardless.
6. **Verify before publishing.** Check every intended branch and tag, including
   any nonstandard refs, and confirm the data paths are absent from all
   rewritten history. Run a dedicated secret scan, inspect the rewritten
   source tree, verify `FRONT/`, `BACKEND/`, SQL queries, and safe docs remain,
   and confirm the local root database checksum is unchanged.
7. **Purge unreachable objects only in the verified cleanup copy.** After
   retaining the secure backup and completing verification, expire reflogs
   and prune unreachable Git objects there. Re-run `git fsck` and the
   sensitive-path/secret checks. Do not run object-pruning commands in the
   current workspace as part of this preparation.
8. **Coordinate publication only after approval.** Notify collaborators that
   commit IDs will change, pause pushes, and have them re-clone or rebase onto
   the cleaned history. Re-add the remote if the rewrite tool removed it and
   force-push only the explicitly approved public branches/tags with
   `--force-with-lease`. Do not mirror-push local agent refs.

No rewrite, deletion, commit, or push was performed for this plan.
