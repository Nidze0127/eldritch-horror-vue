# Dreamlands instruction shape integrity

The scan-verified Dreamlands 21 Silver Key terminal Item-discard admission compares the complete raw instruction tree, including every object field and array element, before parsing can discard unknown fields. Object key order is immaterial. The generic Item-possession discard parser also rejects extra fields. This prevents an extended instruction from silently resolving as a single Item discard; it does not establish exact shape validation for other cards or a general provenance scheme.

Engine regressions reject extra fields on the Item discard and Health loss before draw, dice or state mutation; existing valid-card, checkpoint, Gate, Artifact recycling and real two-client reconnect coverage remains applicable. The real room tests use canonical server content, not a network-injected content mutation.

Both engine files were already dirty. Their exact changes are recorded in the adjacent `2026-11-04-dreamlands-shape-{assets,instructions}.patch` files and are **already applied**; do not apply them again. This commit depends on those pre-existing dirty foundations, and verification covers the combined workspace rather than this scoped commit alone.
