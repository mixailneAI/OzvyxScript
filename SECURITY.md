# Security Policy

## Supported versions

Security reports are most useful for the latest published release and the current development source. A review archive is not an official release and does not create a separate support commitment.

## Reporting a vulnerability

Please do **not** publish a working exploit, sensitive path, credentials or other vulnerability details in a public issue or pull request.

Use GitHub's private vulnerability reporting / Security Advisories feature for this repository when it is available. If private reporting is not enabled, contact the repository owner through the private contact channel shown on the owner's GitHub profile. Do not attach secrets or private production data to a public issue.

Include the affected version or commit, Node.js version, operating system, a minimal reproduction, impact assessment and any suggested mitigation. You may initially omit exploit details that are not necessary to establish the report.

## Runtime security boundary

**OzvyxScript is not a sandbox.** It is an interpreter library running inside a Node.js process. Standard modules include filesystem operations (`io`) and process-environment access (`env`). `time.sleep` blocks the JavaScript thread. Host extensions execute with the permissions of the hosting process.

The language runtime does not enforce filesystem/network/process permissions, CPU quotas, memory quotas, execution deadlines or extension isolation. Call-depth and collection-size limits reduce selected accidental resource-exhaustion cases; they do not establish security isolation.

Therefore:

- Do not execute untrusted or third-party `.ozvx` source in a privileged host process.
- Do not expose `io`, `env` or other host capabilities to scripts that should not use them.
- For untrusted workloads, use a separately restricted OS process/container with explicit filesystem, network, CPU, memory and time limits.
- Do not treat JavaScript `vm` as a security boundary.
- Validate and constrain values crossing the embedding API.

## Dependency and release policy

The core runtime has no third-party package dependencies. Build-time documentation tooling is separate from runtime execution. Security-related changes must include regression tests and describe their compatibility impact. A security fix must not silently weaken tests or claim sandboxing unless the isolation boundary is independently validated.
