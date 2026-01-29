# SeedManager

A browser extension that adds download buttons to torrent listing tables on private trackers.

## Supported Sites
- **IPTorrents** (iptorrents.com)
- **TorrentLeech** (torrentleech.org) 
- **Upload.cx** (upload.cx)

## Features
- Adds a "DL" column to torrent tables
- Individual download buttons for each torrent
- "Download All Visible" button for batch downloading
- Works on seeding required/hit & run pages

## Installation

### Chrome/Edge
1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `chrome` folder

### Firefox
1. Go to `about:debugging`
2. Click "This Firefox"
3. Click "Load Temporary Add-on" and select the `firefox/manifest.json` file

## GitHub Repository
[https://github.com/FrostTorrents/SeedManager](https://github.com/FrostTorrents/SeedManager)

## GitHub Structure
```
pts/
├── chrome/          # Chrome extension files
├── firefox/         # Firefox extension files
└── README.md        # This file
```

Both folders contain the same functionality but with platform-specific manifest formats.