# Clue destination integrity

Clue setup, spawning, and relocation accept only own map locations, so inherited object properties cannot become board spaces. Valid relocations remain supported. Tests exercise the internal transitions and setup; existing real Research room tests cover the surrounding multiplayer flow.

The engine source already contained unrelated uncommitted work. The exact already-applied delta is stored in `docs/superpowers/patches/2026-10-29-clue-destination-index.patch`; do not reapply it. It depends on that existing working-tree foundation. Verification covers the combined workspace, not the scoped commit alone.
