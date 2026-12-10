# Unity WebGL hosting — future guidance only

This section is future hosting guidance only. Released games currently have external play/download links, but this portfolio does not host their builds. No inline embed is currently provided; Star Race embedding is deferred until its official embed is supplied. The guidance below is for a future, separately verified hosting arrangement and does not claim any game is hosted or deployed here.

For any future portfolio-hosted build, do not publish a hosting claim until the complete build page and build have been uploaded to a host and tested there. External game links are distinct from this future hosting guidance. See [content editing](../content/README.md).

## Serve the complete build intact

Use Unity's generated WebGL output as a complete set. Upload and serve the generated page and all its referenced loader, framework/runtime, data, WebAssembly, and supporting files, preserving their relative paths and filenames. Do not rename, omit, or transform individual build files unless the chosen hosting/deployment process is known to preserve correct references and headers. Test the hosted page, not just the editor or a local build.

Check the host's response headers for the actual generated files. WebAssembly files must be served with MIME type `application/wasm`. If Unity output uses gzip or Brotli compression, the matching response must include the appropriate `Content-Encoding: gzip` or `Content-Encoding: br` header, and the browser must receive the correctly encoded bytes. Configure these based on the actual build and host; do not mark uncompressed files as compressed or apply incompatible double compression. Confirm the loader, framework, data, and `.wasm` requests succeed in browser developer tools with no MIME, decoding, CORS, or missing-file errors.

If the provider cannot set the required MIME and encoding headers for precompressed output, options include:

- Configure the provider or an HTTPS fronting server to serve the generated files with the required headers. This retains compressed delivery when correctly configured, but is provider-specific and requires verification.
- Generate/use an uncompressed build variant if the Unity version/build workflow supports it, then serve those files with accurate MIME types. This avoids relying on precompressed encoding headers but can substantially increase download size.
- Choose a static host/CDN that supports the needed headers and paths. This requires a hosting choice and configuration; it is not selected or validated here.

Do not publish until the chosen option has been tested against the actual build. Hosting behavior and optimal compression settings depend on the generated build, Unity configuration, and provider.

## Compatibility and access checks

Test the complete hosted build on the intended browsers and devices, including the actual deployment path and any path prefix. Check loading time and memory use on target hardware; WebGL builds can be large and memory-intensive. Verify controls and input methods (keyboard, pointer/touch, and any other advertised input), focus behavior, and useful error behavior. Assess accessibility including keyboard access, readable instructions, contrast, captions/transcripts for audio/video, and alternatives for essential game information or interactions. Check the security implications of third-party content, external requests, and any data the game handles; use HTTPS and only trusted build sources.

These are checks to perform, not claims that a specific build is compatible, secure, performant, or accessible. Inline embedding is not part of the current integration. Consider it only after an actual build and its host have been tested and a concrete integration requirement is established.
