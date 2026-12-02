# Assets - Images

Replace these placeholder files with actual images:

## Required Images

### Favicon & PWA Icons
- `favicon.svg` - Already created (64x64 SVG)
- `icon-192.png` - 192x192 PNG (generate from favicon.svg)
- `icon-512.png` - 512x512 PNG (generate from favicon.svg)

### Generate commands:
```bash
# Using ImageMagick
convert favicon.svg -resize 192x192 icon-192.png
convert favicon.svg -resize 512x512 icon-512.png

# Or using svgr (Node.js)
npx @svgr/cli favicon.svg -o icon-192.png --width 192 --height 192
npx @svgr/cli favicon.svg -o icon-512.png --width 512 --height 512
```

### Video Thumbnails
Place your YouTube video thumbnails in this folder or use YouTube's CDN:
- `https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg`
- `https://img.youtube.com/vi/VIDEO_ID/hqdefault.jpg`

### Hero Background
The hero section uses an Unsplash image. Replace with your own:
- `hero-bg.jpg` - 1920x1080+ recommended

### Series Cover Images
Replace the Unsplash URLs in `data/series.json` with your own photos.

### Gear Images
Replace the Unsplash URLs in `data/gear.json` with your own product photos.