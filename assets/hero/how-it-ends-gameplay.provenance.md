# How It Ends gameplay hero clip provenance

- Source: `How-it-Ends-SnapYT.App.mp4` (original retained unchanged)
- Source SHA-256: `5a75aa5a405de7d9a5ae5bf38718476a9e4d9e2c5dd50bb6316e3c6d1c620a53`
- Selected source interval: 00:06:40.000–00:07:05.000 (25 seconds)
- Visual review: 1 fps contact sheet reviewed across the complete interval. This is continuous first-person gameplay moving through a dim room, around furniture and toward an in-game window. No title/menu screen or ending sequence is present. It has visible player viewpoint/UI and changing room composition; the dark atmospheric appearance matches the source material.
- Encoding command: `ffmpeg -y -ss 400 -i How-it-Ends-SnapYT.App.mp4 -t 25 -an -c:v libx264 -preset medium -crf 25 -movflags +faststart assets/hero/how-it-ends-gameplay.mp4`
- Output: H.264/AVC, 640x360, yuv420p, 30 fps, 25.000 seconds, no audio stream; 506,045 bytes.
- Output SHA-256: `3d363320b93964f6838681be482f02fc816d9b989926b2585fe3d5074bd998d4`
- MP4 fast-start check: `moov` atom at byte 36, before `mdat` at byte 9584.
