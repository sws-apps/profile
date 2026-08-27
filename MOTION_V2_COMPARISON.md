# Motion V2 comparison and rollback

The original 3D journey design is protected separately from the immersive motion study.

## Compare locally

- Original baseline: http://127.0.0.1:4173/
- Immersive motion V2: http://127.0.0.1:4174/

Both previews use the same portfolio content. The V2 preview adds the transparent standing portrait, deeper hero stage, scroll-driven chapter focus, dimensional product cards, spatial workshop photography, and privacy-labeled certificate presentation.

## Protected versions

- Original working branch: `redesign/3d-journey-v1`
- Protected archive branch: `archive/3d-journey-v1-before-motion`
- Immutable baseline tag: `baseline-3d-journey-v1-2026-08-27`
- New concept branch: `redesign/immersive-motion-v2`

## Switch between versions

From the main project folder:

```sh
git switch redesign/3d-journey-v1
```

returns the project to the original version. To return to the new concept:

```sh
git switch redesign/immersive-motion-v2
```

The comparison baseline also remains available in `/Users/kmh/Projects/kathervera-baseline`.
