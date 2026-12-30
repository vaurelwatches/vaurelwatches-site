# MediaPipe Tasks Vision (hand tracking)

Used by the Try It On page (`tryon.html`, `js/tryon.js`) to find the visitor's wrist in their
camera or photo. Everything runs in the visitor's browser: no image ever leaves their device.

- `vision_bundle.mjs` and `wasm/`: @mediapipe/tasks-vision 0.10.21 (npm)
- `hand_landmarker.task`: the MediaPipe Hand Landmarker model (float16, v1)

Copyright Google LLC, licensed under the Apache License, Version 2.0:
https://www.apache.org/licenses/LICENSE-2.0
