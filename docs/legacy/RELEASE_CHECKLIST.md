# Public Release Checklist

## Engineering
- [ ] Unit tests pass on supported Python versions.
- [ ] Integration tests pass with supported Node.js versions.
- [ ] CI runs on Windows, Linux and macOS.
- [ ] Add semantic checks for undefined names and reassigned constants.
- [ ] Add robust parser recovery and source-span diagnostics.
- [ ] Add security tests for HTML handling and document safe usage.
- [ ] Build reproducible wheels and source distributions.
- [ ] Pin and audit build dependencies.

## Documentation and community
- [x] README and getting-started guide.
- [x] Draft language specification and grammar.
- [x] Compatibility and limitations matrix.
- [ ] Contribution guide review, Code of Conduct and Security Policy.
- [ ] Public issue templates and support policy.
- [ ] Versioning and deprecation policy.

## Distribution
- [ ] Verify trademark, domain and package-name availability.
- [ ] Create official organization and repository.
- [ ] Configure CI and release artifacts.
- [ ] Sign release artifacts and publish checksums.
- [ ] Publish editor extension after testing and publisher verification.
- [ ] Announce only tested features; do not promise unsupported targets.

## Release gate
A public stable release should not be declared until the unchecked engineering and distribution items are addressed. The current 1.0.0 Foundation archive is suitable for evaluation and contributor feedback, not production-critical workloads.
