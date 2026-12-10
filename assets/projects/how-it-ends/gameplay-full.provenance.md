# How It Ends full gameplay video provenance

- Source: `How-it-Ends-SnapYT.App.mp4`, provided in the repository by the user; original retained unchanged.
- Source SHA-256: `5a75aa5a405de7d9a5ae5bf38718476a9e4d9e2c5dd50bb6316e3c6d1c620a53`
- Source video: H.264/AVC, 640x360, 30 fps, duration 777.533333 seconds. Source also contains AAC audio, which is intentionally omitted.
- User's audio decision: keep this full video silent for now until sound captions are available.
- Encoding/muxing command: `ffmpeg -n -i How-it-Ends-SnapYT.App.mp4 -map 0:v:0 -c:v copy -an -movflags +faststart assets/projects/how-it-ends/gameplay-full.mp4`
- FFmpeg: 6.1.1. Video was stream-copied without trimming, re-encoding, or upscaling; the command completed successfully.
- Output: H.264/AVC, 640x360, 30 fps, 777.533333 seconds, video only; 11,270,523 bytes.
- Output SHA-256: `55f1787b679a001494f433a84534a9384efcdc0122a5e6ed8fefdc3a5a689e5b`
- MP4 fast-start check: `moov` atom at byte 32, before `mdat` at byte 149754.
- Rights provenance: source supplied by the user. No independent rights or license claim is made here.
