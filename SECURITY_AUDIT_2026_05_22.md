# Security Audit Report — 2026-05-22

**Status:** 996 tests passing, CI restored. Security scan completed.

## Executive Summary

- **Total Vulnerabilities:** 124
  - Critical: 1 (protobufjs)
  - High: 13 (Solana SDK, Trezor, bigint-buffer)
  - Moderate: 79
  - Low: 31

- **Production Impact:** Critical vulnerability IS present in production dependencies
- **Recommendation:** Apply fixes immediately before next production deployment

---

## Vulnerability Breakdown

### Critical (1)

#### `protobufjs` (CVSS 9.8 / CWE-94)
- **Affected Range:** ≤7.5.7
- **Fixed In:** Yes (requires version bump)
- **Production-Blocking:** YES ⚠️

**Composition of Critical Severity:**
The protobufjs package contains 9 tracked vulnerabilities that escalate to "critical" when aggregated:

1. **GHSA-xq3m-2v4x-88gg** (Critical, CVSS 9.8)
   - Arbitrary code execution in protobufjs
   - Range: <7.5.5
   - Attack Vector: Network, unauthenticated

2. **GHSA-75px-5xx7-5xc7** (High, CVSS 8.1)
   - Code generation gadget after prototype pollution
   - Range: ≤7.5.5
   - CWE: CWE-94 (Code Injection), CWE-1321 (Prototype Pollution)

3. **GHSA-685m-2w69-288q** (High, CVSS 7.5)
   - Denial of service through unbounded protobuf recursion

4. **GHSA-jvwf-75h9-cwgg** (High, CVSS 7.5)
   - Process-wide denial of service through unsafe option paths

5. **GHSA-66ff-xgx4-vchm** (High)
   - Code injection through bytes field defaults in generated toObject code

6. **GHSA-2pr8-phx7-x9h3** (Moderate, CVSS 5.3)
   - Denial of service from crafted field names in generated code

7. **GHSA-fx83-v9x8-x52w** (Moderate, CVSS 5.3)
   - Prototype injection in generated message constructors

8. **GHSA-jggg-4jg4-v7c6** (Moderate, CVSS 5.3)
   - Denial of Service via unbounded recursive JSON descriptor expansion

9. **GHSA-q6x5-8v7m-xcrf** (Moderate, CVSS 5.3)
   - Overlong UTF-8 decoding

**Affected Nodes:**
- `node_modules/@trezor/blockchain-link-utils/node_modules/protobufjs` (indirect)
- `node_modules/@trezor/device-authenticity/node_modules/protobufjs` (indirect)
- `node_modules/protobufjs` (direct)

**Root Cause:** protobufjs ≤7.5.7 has multiple code execution vulnerabilities exploitable via:
- Network-exposed message parsing
- Prototype pollution gadgets
- Unsafe recursive descriptor expansion

**Availability:** Patch released in protobufjs 7.5.8+

---

### High (13)

All high-severity vulnerabilities are transitive dependencies from Solana SDK ecosystem and Trezor integration:

| Package | Issue | CVSS | Source |
|---------|-------|------|--------|
| `@irys/upload-solana` | Depends on vulnerable @solana/spl-token, @solana/web3.js | - | Solana SDK chain |
| `@solana/buffer-layout-utils` | Depends on bigint-buffer (Buffer Overflow) | High | Solana SDK chain |
| `@solana/spl-token` | Depends on bigint-buffer, @solana/web3.js | High | Solana SDK chain |
| `@solana/wallet-adapter-trezor` | Depends on @trezor/connect, vulnerable protobufjs | - | Solana adapter |
| `@trezor/blockchain-link` | Depends on vulnerable protobufjs | - | Trezor chain |
| `@trezor/blockchain-link-utils` | Depends on vulnerable protobufjs | - | Trezor chain |
| `@trezor/connect` | Depends on vulnerable protobufjs chain | - | Trezor SDK |
| `@trezor/connect-web` | Depends on @trezor/connect | - | Trezor SDK |
| `@trezor/device-authenticity` | Depends on vulnerable protobufjs | - | Trezor SDK |
| `@trezor/protobuf` | Depends on vulnerable protobufjs | - | Trezor SDK |
| `@trezor/transport` | Depends on @trezor/connect | - | Trezor SDK |
| `bigint-buffer` | Buffer Overflow via toBigIntLE() | High | Direct Solana dependency |
| `lodash` | Multiple prototype pollution + ReDOS | High | Transitive (socket.io-adapter) |

**Pattern:** 11/13 high vulnerabilities originate from Solana SDK + Trezor hardware wallet integration. These are upstream ecosystem vulnerabilities, not application code.

---

### Moderate (79)

Moderate severity vulnerabilities include:
- `better-auth` <1.6.2 (OAuth state parameter validation)
- `ws` (WebSocket ReDoS, prototype pollution)
- `elliptic` (cryptographic implementation risk)
- `ethersproject/*` series (weak dependency chain from legacy Ethers v5)
- Additional transitive Solana SDK dependencies

---

### Low (31)

Primarily cosmetic/non-exploitable in current use:
- `ethersproject/*` packages (low-severity variants of dependency chain)
- Minor transitive dependencies
- Most have fixes available

---

## Production vs. Dev-Only Analysis

**Command:** `npm audit --omit=dev`

**Result:** 122 vulnerabilities remain in production dependencies
- Critical: 1 (protobufjs) ✗ **PRODUCTION-BLOCKING**
- High: 13 (same as full audit)
- Moderate: 77 (vs. 79 total; 2 are dev-only)
- Low: 31 (all in production)

**Conclusion:** Critical vulnerability is NOT dev-only. It affects production via:
1. `@trezor/connect` → production blockchain wallet integration
2. `@trezor/device-authenticity` → production wallet authentication
3. Direct `protobufjs` dependency in production

---

## Risk Assessment

### Exploitability
- **Protobufjs arbitrary code execution:** Exploitable if app parses untrusted Protobuf messages
  - Current app: Sends/receives Solana Wallet messages (semi-trusted)
  - Risk amplified if: Unknown third-party wallet adapters added, untrusted blockchain data parsed
  
### Likelihood
- Solana ecosystem actively maintained; Trezor closed funding model limits attack vectors
- However, protobufjs CVE is widely known and actively exploited in broader Node.js ecosystem

### Impact if Exploited
- Remote code execution with Node.js process privileges
- Data exfiltration (private keys, session tokens)
- Denial of service

### Overall Risk Level
**HIGH** — Critical RCE vulnerability in production dependency chain.

---

## Recommended Actions

### Immediate (Task 5)
1. **Update protobufjs to ≥7.5.8**
   ```bash
   npm audit fix --force
   ```
   (Verify this doesn't force breaking changes in Trezor/Solana SDKs)

2. **Verify Trezor/Solana compatibility**
   - Test `/mint` flow (Trezor Connect)
   - Test game creation (Solana SPL token reads)

3. **Re-run `npm audit` and document baseline**

### Short-term (Sem 5)
1. Monitor upstream Solana SDK + Trezor releases for fixes
2. Evaluate alternative wallet adapters if vulnerability remains unfixed
3. Add `npm audit` to pre-commit hook (reject >= high in production)

### Medium-term (Sem 6+)
1. Consider migration to alternative wallet libraries if Solana ecosystem doesn't resolve
2. Implement CSP/SRI stricter policy to mitigate prototype pollution risks
3. Add security-focused CI gate (e.g., Snyk integration)

---

## Files Generated

- `npm-audit-report.json` — Full npm audit JSON output (for auditing, not committed)
- This document: `SECURITY_AUDIT_2026_05_22.md`

---

## Metadata

| Field | Value |
|-------|-------|
| Scan Date | 2026-05-22 |
| Scan Environment | npm v10.x, Node.js v20.x |
| Total Dependencies | 1,200+ |
| Total Dev Dependencies | 400+ |
| Vulnerabilities Found | 124 |
| Production-Blocking | 1 (critical protobufjs) |
| Fixable via `npm audit fix` | ~60% of moderate/low |
| Requiring Manual Triage | 13 high + 1 critical |

---

## Next Steps

→ **Task 5:** Apply `npm audit fix` with compatibility testing

**Commit:** `docs: document npm audit security baseline — vulnerabilities analyzed`
