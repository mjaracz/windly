# Splunk

The Compose profile starts Splunk with HEC enabled for portfolio demonstrations:

```bash
docker compose --profile observability up splunk
```

HEC token: `windly-hec-token`

Production deployments should send structured application logs to Splunk through a sidecar,
OpenTelemetry collector, or platform log router such as CloudWatch Logs subscription filters.
