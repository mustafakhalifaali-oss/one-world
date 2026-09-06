# L4-E Provider Specialization

Goal: reduce generic search dependence by assigning the best provider family/capability per service.

- A = priority / specialized or first-party path
- B = specialized target; current fallback is acceptable
- C = requires provider selection before specialization

## Coverage
- Services: 110
- Tier A: 24
- Tier B: 77
- Tier C: 9

The runtime must read this matrix as planning truth; it does not by itself claim a provider is active. Existing provider mappings are marked where they are implemented in the current codebase.
