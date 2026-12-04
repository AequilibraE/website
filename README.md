# AequilibraE website

The documentation site for AequilibraE, built with [Quarto](https://quarto.org).

## Build

Section content lives in the product repos and is pulled in before rendering. The AequilibraE pages need their
generated parts first (data model, executed examples, API reference), built in the aequilibrae checkout with
AequilibraE importable; see its `docs/python/development/documentation.qmd`. Then assemble and render:

```
python scripts/assemble.py --aequilibrae ../aequilibrae --qaequilibrae ../qaequilibrae
quarto preview   # or quarto render, to _site/
```

It needs Python with PyYAML. It replaces `technical/`, `python/` and `qgis/` with the checkouts' `docs/technical/`,
`docs/python/` and `docs/qgis/`, and writes `_sidebar-aequilibrae.yml`, `_sidebar-qgis.yml`, `objects.json` (the API
inventory for interlinks) and `_channel.yml` (all gitignored). Channel options: `--site-url`, `--label` (text of the
navbar version menu) and `--analytics`.

## Connecting a product repo

`.github/workflows/site.yml` builds and deploys the site. Product repos (aequilibrae and qaequilibrae) trigger it with
`repository_dispatch` events. They need a secret `WEBSITE_DISPATCH_TOKEN` that can dispatch to `AequilibraE/website`.
Each event is one step in the product repo's workflow:

```yaml
- uses: peter-evans/repository-dispatch@v3
  with:
    token: ${{ secrets.WEBSITE_DISPATCH_TOKEN }}
    repository: AequilibraE/website
    event-type: product-develop   # see the table
    client-payload: '{"repo": "qaequilibrae"}'
```

| Event type | Send when | Payload | Effect |
| --- | --- | --- | --- |
| `product-develop` | push to `develop` | `{"repo": "<name>"}` | rebuild `/develop/` |
| `product-release` | release published | `{"repo": "<name>", "ref": "${{ github.event.release.tag_name }}"}` | rebuild `/latest/`; an aequilibrae release also freezes a copy at `/v/<version>/` |
| `product-preview` | PR opened, updated or reopened | `{"repo": "<name>", "ref": "${{ github.event.pull_request.head.sha }}", "pr": "${{ github.event.number }}"}` | build with that ref, publish to `/dev/<repo>-<PR>/` |
| `product-preview-closed` | PR closed | `{"repo": "<name>", "pr": "${{ github.event.number }}"}` | delete `/dev/<repo>-<PR>/` |

For previews, dispatch only for PRs from the same repo (fork PRs have no secrets).
`repo` is the repo name without the owner (`aequilibrae` or `qaequilibrae`). `/latest/` pairs the latest aequilibrae
release with qaequilibrae `main`, so it builds only once both have Quarto docs there.
All paths sit under the `DEPLOY_PREFIX` repo variable, which is `next/` while it is unset. Set it to `/` at cutover.
This repo also needs the secrets `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `CLOUDFRONT_DISTRIBUTION_ID`.
