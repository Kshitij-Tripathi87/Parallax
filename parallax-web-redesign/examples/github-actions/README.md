# Customer GitHub Actions Example

The final workflow must use actions pinned to reviewed full commit SHAs. This directory is a design template only; do not copy it into production unchanged. The first MVP should let customers add a minimal workflow manually and keep test/build commands owned by the customer.

Workflow responsibilities:
1. Use least-privilege `permissions`.
2. Avoid exposing secrets to forked/untrusted pull-request code.
3. Checkout the exact commit being analyzed.
4. Install a pinned Parallax CLI release.
5. Run `parallax analyze` and `parallax check`.
6. Upload only a minimized report if explicit Parallax cloud reporting is enabled.
7. Run customer-defined checks; Parallax records the resulting check metadata, not an invented pass state.
