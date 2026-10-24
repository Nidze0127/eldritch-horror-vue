# Heat Wave Item prevention design

Goal: make the selected ordinary 3 Health loss preventable with printed Bandages before damage/defeat, preserving Delayed bypass and seat order.

Evidence: author visually read mythos_yellow_14.webp, bandages.webp and whiskey.webp. Heat Wave loses 3 Health unless Delayed. Bandages discards to prevent up to 2 Health for an investigator on holder space; Whiskey prevents Sanity only.

Approaches: reuse MythosLossCheckpoint with caller-specific heatWaveLoss and completion (selected); generic all-caller refactor adds unrelated timing risk; immediate damage skips a printed applicable Item. No new package or command.

Private checkpoint binds original card, recipient, remaining Health (0..3), zero Sanity/Clue loss, declined/offered exact source. Generic owner-only decision revalidates living same-space unique source including decline. Accept two or one, or decline; damage occurs once before next seat. Clear checkpoint before defeat; JSON and reconnect preserve it. Delayed branch opens no prevention. Preserve unsupported awakening boundary after reactions.

Non-goals: other callers, Statue admission, Cthulhu coverage, costs, awakening or broad possession support. Preserve dirty foundations using own already-applied patch; no push/merge/publish/schedule changes.

Self-review: all effects and continuations checked against existing Tide pattern and actual cards. Self-approved under user delegated authority.
