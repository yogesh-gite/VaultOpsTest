# Load tests (k6)

A staged load test for the VaultOps playground home page and health endpoint.

> Only run this against a site you own or are authorised to test. Aggressive load against the
> hosted playground also affects the other sites on the same host.

## Run
Install [k6](https://k6.io/docs/get-started/installation/), then point `TARGET` at your own instance:

```sh
# quick 10-second check with one user
k6 run -e SMOKE=1 -e TARGET=http://localhost:5173 load/playground.js

# full staged run: 1 -> 20 -> 100 -> 200 virtual users, ~4 minutes
k6 run -e TARGET=http://localhost:5173 load/playground.js
```

`MAIN_SITE` (optional) is a second site on the same host; the run aborts if it starts failing,
so a capacity test never quietly takes a neighbour down. It defaults to `TARGET`.

The run stops early if more than 5% of requests fail or p95 latency passes 3 s.
