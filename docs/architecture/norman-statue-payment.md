# Norman and Grotesque Statue payment

The Statue's nominal one-Clue prevention may be paid with Norman's once-per-round Sanity substitution. The owner chooses between available physical Clue, Silver Key discount, and Norman modes; one nominal Clue cannot combine the latter two. Payment consumes the Statue and Norman round uses, emits `SANITY_SPENT_FOR_CLUE_PAYMENT`, and does not consume the Key discount. Payments require at least two Sanity under the existing Norman boundary.

The private offer binds its owner, decision, loss, Sanity, investigator and ability ledger, including without a Key. A malformed Norman ledger fails closed before applying loss. Board combat rebinds its already-validated checkpoint after a successful payment before continuing. Decision ownership and private restoration are covered by the two-client room test.

Non-Norman Key offers retain the previous binding format. Previously saved pending Statue decisions owned by Norman use the older format and are rejected instead of silently migrated. This consistency check is not authentication: complete removal of a Key-absent Norman's identity, binding and option may be indistinguishable from an old unbound legacy offer. Durable provenance and a trusted legacy migration remain separate work. Other World Statue applicability remains closed.

The engine index and encounter-assets integrations depend on pre-existing dirty foundations; the accompanying patches record only this iteration's already-applied delta and must not be applied again. Verification covers the combined workspace.
