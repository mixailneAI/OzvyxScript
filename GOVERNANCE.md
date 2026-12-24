# Project Governance

## Current model

OzvyxScript is currently a maintainer-led open-source project. The project owner is responsible for the language direction, compatibility policy, repository administration and release authorization.

The project does not currently claim to have a foundation, steering committee, elected board or formal multi-maintainer council.

## Contributions

Contributors may propose changes through issues and pull requests. A pull request is a proposal, not an accepted change, until it has been reviewed and merged by an authorized maintainer.

Technical review should consider:

- consistency with the normative language specification;
- backward compatibility and SemVer impact;
- regression tests and reproducible evidence;
- runtime security and resource behavior;
- Russian and English documentation parity;
- long-term maintenance cost.

## Decision-making

The maintainer makes final decisions on the language specification, accepted architecture decisions, release contents, version numbers and publication. Significant compatibility changes should be documented before implementation or clearly identified as a release decision.

Community feedback is welcome. Decisions may be revised when new evidence, reproducible bugs or a better compatible design becomes available.

## Releases

Only the project owner or an explicitly authorized release maintainer may publish a GitHub Release or npm package. A release candidate or review archive is not a published release. CI status must be read from the actual workflow run; a configured workflow is not evidence that a run passed.

## Changes to governance

This document may evolve as the project gains maintainers and contributors. Any future delegation of release, moderation or architectural authority should be documented explicitly in this file.
