# Facebook Likes Scraper Extension

A Chrome extension for scraping profile names and links from Facebook post likes.

## Features

✅ Scrapes profile names and profile links from Facebook post likes  
✅ Real-time count of scraped profiles  
✅ Manual start/stop control  
✅ Export to CSV format  
✅ Clean, modern UI with live status indicator  
✅ Automatic duplicate prevention  
✅ Data persistence across sessions  

## Installation

### Step 1: Prepare the Extension

1. Download or copy all the extension files to a folder on your computer
2. The folder should contain:
   - `manifest.json`
   - `popup.html`
   - `popup.js`
   - `content.js`
   - `icon.png` (create a simple icon or use any 128x128 PNG image)

### Step 2: Load Extension in Chrome

1. Open Chrome browser
2. Go to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the folder containing your extension files
6. The extension should now appear in your extensions list

### Step 4: Pin the Extension (Recommended)

1. Click the puzzle icon in Chrome toolbar
2. Find "Facebook Likes Scraper"
3. Click the pin icon to keep it visible

## How to Use

1. **Open Facebook** and navigate to any post
2. **Click on the likes count** to open the likes modal/dialog
3. **Click the extension icon** in your Chrome toolbar
4. **Click "Start Scraping"** button in the popup
5. **Scroll through the likes list** - profiles will be scraped automatically as they load
6. **Click "Stop Scraping"** when you've scrolled through all the likes
7. **Click "Download CSV"** to export the data
8. Open the CSV file in Excel or any spreadsheet application

## Tips for Best Results

- **Scroll slowly** through the likes list to ensure all profiles load
- The extension automatically prevents duplicate entries
- You can pause and resume scraping - data is saved automatically
- Use "Clear Data" button to start fresh for a new post
- The extension works on both post likes and photo/video likes

## CSV Output Format

The exported CSV file contains two columns:
- **Profile Name**: The name displayed on the profile
- **Profile Link**: Direct URL to the Facebook profile

Example:
```
Profile Name,Profile Link
"John Doe","https://www.facebook.com/johndoe"
"Jane Smith","https://www.facebook.com/janesmith"
```

## Troubleshooting

### Extension not scraping?
- Make sure you've clicked "Start Scraping"
- Ensure you're on a Facebook page with the likes dialog open
- Try refreshing the page and starting again

### No profiles showing up?
- Facebook's UI may have changed. The extension uses multiple selector strategies
- Make sure the likes modal/dialog is actually open
- Try scrolling up and down in the likes list

### Download not working?
- Make sure you have at least one profile scraped
- Check your browser's download settings

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **Permissions**: activeTab, scripting, storage
- **Framework**: Vanilla JavaScript (no dependencies)
- **Storage**: Chrome local storage for data persistence
- **Scraping Method**: MutationObserver for dynamic content detection

## Project Structure

```
facebook-scraper-extension/
├── manifest.json          # Extension configuration
├── popup.html            # Extension popup UI
├── popup.js              # Popup logic and CSV generation
├── content.js            # Facebook page scraping logic
├── icon.png              # Extension icon
└── README.md             # This file
```

## Privacy & Ethics

⚠️ **Important Notes**:
- Only scrape publicly visible data
- Respect Facebook's Terms of Service
- Be mindful of privacy and data protection laws

## License

Free to use for Chosen users only.

---

**Need Help?**  
If you encounter any issues, check the browser console (F12) for error messages and ensure you're following all steps correctly.