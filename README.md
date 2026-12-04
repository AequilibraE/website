# AequilibraE website

The documentation site for AequilibraE, built with [Quarto](https://quarto.org).

- Preview with live reload: `quarto preview`
- Render the site to `_site/`: `quarto render`

## Connecting a product repo

`.github/workflows/site.yml` builds and deploys the site. Product repos (qaequilibrae now, aequilibrae later) trigger it with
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
| `product-release` | release published | `{"repo": "<name>"}` | rebuild `/latest/` |
| `product-preview` | PR opened, updated or reopened | `{"repo": "<name>", "ref": "${{ github.event.pull_request.head.sha }}", "pr": "${{ github.event.number }}"}` | build with that ref, publish to `/dev/<repo>-<PR>/` |
| `product-preview-closed` | PR closed | `{"repo": "<name>", "pr": "${{ github.event.number }}"}` | delete `/dev/<repo>-<PR>/` |

For previews, dispatch only for PRs from the same repo (fork PRs have no secrets).
`repo` is the repo name without the owner: `qaequilibrae` is supported; `aequilibrae` is rejected until it is connected.
All paths sit under the `DEPLOY_PREFIX` repo variable, which is `next/` while it is unset. Set it to `/` at cutover.
This repo also needs the secrets `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `CLOUDFRONT_DISTRIBUTION_ID`.
