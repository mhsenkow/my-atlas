# Story Version Control System

This directory tracks iterations and expansions of "My Atlas Who Carries Our Heaven" for collaborative development.

## Version Naming Convention

`v{iteration}_{date}_{description}`

Examples:
- `v1_20241005_initial_manuscript` - Original manuscript before expansion
- `v2_20241005_fae_order_integration` - After adding Fae/Order neighbors
- `v3_20241005_new_planets_added` - After adding TOI-700e, WISPIT 2b, etc.

## Directory Structure

```
versions/
├── README.md (this file)
├── v1_20241005_initial_manuscript/
│   ├── manuscript/ (snapshot of all chapters)
│   ├── story_bible/ (snapshot of bible)
│   └── version_log.md
├── v2_20241005_fae_order_integration/
│   ├── manuscript/
│   ├── story_bible/
│   ├── integration_changes.md
│   └── version_log.md
└── current/ (symbolic link to latest version)
```

## Workflow for Version Creation

1. **Before Major Changes:**
   ```bash
   # Create snapshot of current state
   cp -r manuscript/ versions/v{new_version}_{description}/manuscript/
   cp -r story_bible/ versions/v{new_version}_{description}/story_bible/
   ```

2. **During Development:**
   - Make changes to main files
   - Track integration points in integration/ directory

3. **After Major Changes:**
   - Update version_log.md with what changed
   - Create new version snapshot
   - Update current/ symlink

## Integration Tracking

The `integration/` directory contains files that track:
- Which characters have been integrated where
- Which planets have been added to which chapters
- Character encounter timelines
- Theme development across chapters
