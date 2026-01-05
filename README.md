# P2P YouTube Sync

A minimal peer-to-peer (P2P) library for synchronizing playback of YouTube videos using [Trystero](https://github.com/dmotz/trystero) — a WebRTC library for creating P2P applications.

## Features

- 🌐 **Fully P2P**: No server required, direct peer-to-peer connections via WebRTC
- 🎥 **YouTube Integration**: Drop YouTube links or paste video IDs to sync playback
- 🔗 **Easy Sharing**: Room-based system with shareable URLs
- 🎬 **Full Sync**: Synchronized play, pause, and seek across all peers
- 📱 **Fullscreen Design**: Minimal, distraction-free interface
- 🚀 **Browser Only**: Pure JavaScript/HTML, no build tools needed

## Demo

Visit the live demo: [https://katamini.github.io/p2p-youtube-sync/](https://katamini.github.io/p2p-youtube-sync/)

## How It Works

1. **Create a Room**: Open the app and a unique room ID is generated automatically
2. **Share the URL**: Copy the URL (with `?room=xxxxx`) to share with others
3. **Add a Video**: Paste a YouTube URL or video ID in the input field (or drag & drop)
4. **Enjoy Together**: All peers in the room will see the same video, synchronized

## Usage

### As a Host (Creating a Room)

1. Open the application
2. A random room ID will be generated and added to the URL
3. Share the URL with friends
4. Paste a YouTube URL or video ID into the input field and press Enter
5. Control playback - all peers will stay in sync

### As a Participant (Joining a Room)

1. Open the shared URL (e.g., `https://katamini.github.io/p2p-youtube-sync/?room=abc123`)
2. Wait for the host or other peers to load a video
3. Enjoy synchronized playback with everyone

### Supported YouTube URL Formats

- Full URL: `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
- Short URL: `https://youtu.be/dQw4w9WgXcQ`
- Embed URL: `https://www.youtube.com/embed/dQw4w9WgXcQ`
- Video ID: `dQw4w9WgXcQ`

## Local Development

Since this is a pure client-side application, you can run it locally with any HTTP server:

```bash
# Using Python
python3 -m http.server 8080

# Using Node.js
npx http-server -p 8080

# Using PHP
php -S localhost:8080
```

Then open `http://localhost:8080` in your browser.

## Technical Details

### Architecture

- **P2P Communication**: Uses Trystero (WebRTC) for peer-to-peer messaging
- **Video Player**: YouTube IFrame Player API
- **State Sync**: Real-time synchronization of play/pause/seek events
- **Room Management**: URL-based room sharing with unique IDs

### Browser Compatibility

Requires a modern browser with:
- WebRTC support
- ES6+ JavaScript support
- YouTube IFrame API support

### Privacy & Security

- **No Server**: All communication happens directly between peers
- **No Data Storage**: No user data is collected or stored
- **Ephemeral Rooms**: Rooms exist only while peers are connected

## Deployment

The application automatically deploys to GitHub Pages on every push to the `main` branch via GitHub Actions.

## License

MIT License - feel free to use this project however you like!

## Credits

Built with:
- [Trystero](https://github.com/dmotz/trystero) - Serverless WebRTC P2P
- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) - Video player

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.