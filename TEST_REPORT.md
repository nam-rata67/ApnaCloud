# ApnaCloud V2 verification

Passed:
- Vite production build and 4/4 validation unit tests.
- Server syntax check for storage controller and configuration.
- Browser test using intercepted sample API responses: top navbar with no sidebar, 1 GB quota display, Storage tab sorted largest first, admin GB quota control, mobile navigation and no horizontal overflow at 390px.
- Desktop, mobile, and dedicated Storage page screenshots visually checked.

Not verified end-to-end: live MongoDB-backed operations. The workspace could not start MongoDB due to an environment permission restriction during V1 validation. Run `npm run smoke` on a local PC with MongoDB running. V2 remains a local private pilot; production security, backup recovery, malware scanning and load testing are not complete.

## V3 change
- Verified fresh default quota is exactly 15 GiB (16,106,127,360 bytes).
- Rebuilt production client successfully; 4/4 unit tests pass.
- Existing accounts retain their recorded quotas until an administrator updates them. The V2 browser design is retained; the dashboard shows the actual API quota.
