# Security Policy

## Supported scope

Security reports are welcome for the current `1.0.0` source tree. Please report suspected vulnerabilities privately to the repository owner rather than opening a public issue with a working exploit.

## Runtime security boundary

**OzvyxScript 1.0.0 is not a sandbox.** It is an interpreter library running inside a Node.js process. The standard library includes filesystem operations (`io`) and process-environment access (`env`). `time.sleep` blocks the JavaScript thread. The interpreter does not enforce filesystem/network/process permissions, CPU quotas, memory quotas, execution deadlines, or extension isolation.

Therefore:

- Do not execute untrusted or third-party `.ozvx` source in a privileged host process.
- Do not expose the `io`, `env`, or other host capabilities to scripts that should not use them.
- For untrusted workloads, use a separately restricted OS process/container with explicit filesystem, network, CPU, memory, and time limits.
- Do not treat JavaScript `vm` as a security boundary.
- Validate and constrain values crossing the embedding API.

## Dependency and release policy

The runtime has no third-party package dependencies. Security-related changes must include regression tests and describe their effect on compatibility. A security fix must not silently weaken tests or claim sandboxing unless the isolation boundary is independently validated.

## Reporting

Include the affected version/commit, Node.js version, operating system, minimal reproduction, expected behavior, and observed impact. Avoid sending secrets or production data.
