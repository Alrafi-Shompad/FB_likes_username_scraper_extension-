let isScraperActive = false;
let scrapedProfiles = [];

// DOM elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const downloadBtn = document.getElementById('downloadBtn');
const clearBtn = document.getElementById('clearBtn');
const countElement = document.getElementById('count');
const statusText = document.getElementById('statusText');
const statusDot = document.getElementById('statusDot');

// Load saved data on popup open
chrome.storage.local.get(['scrapedProfiles', 'isActive'], (result) => {
  if (result.scrapedProfiles) {
    scrapedProfiles = result.scrapedProfiles;
    updateCount();
  }
  if (result.isActive) {
    isScraperActive = true;
    updateUI();
  }
});

// Start scraping
startBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.url.includes('facebook.com')) {
    alert('Please open this extension on a Facebook page!');
    return;
  }

  isScraperActive = true;
  chrome.storage.local.set({ isActive: true });

  // Send message to content script to start scraping
  chrome.tabs.sendMessage(tab.id, { action: 'startScraping' });

  updateUI();
});

// Stop scraping
stopBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  isScraperActive = false;
  chrome.storage.local.set({ isActive: false });

  // Send message to content script to stop scraping
  chrome.tabs.sendMessage(tab.id, { action: 'stopScraping' });

  updateUI();
});

// Download CSV
downloadBtn.addEventListener('click', () => {
  if (scrapedProfiles.length === 0) {
    alert('No data to download!');
    return;
  }

  const csv = generateCSV(scrapedProfiles);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  a.href = url;
  a.download = `facebook_likes_${timestamp}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// Clear data
clearBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all scraped data?')) {
    scrapedProfiles = [];
    chrome.storage.local.set({ scrapedProfiles: [] });
    updateCount();
  }
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'updateProfiles') {
    scrapedProfiles = message.profiles;
    chrome.storage.local.set({ scrapedProfiles: message.profiles });
    updateCount();
  }
});

// Update UI based on scraping state
function updateUI() {
  if (isScraperActive) {
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    statusText.textContent = 'Scraping...';
    statusDot.classList.remove('idle');
  } else {
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
    statusText.textContent = 'Idle';
    statusDot.classList.add('idle');
  }
}

// Update profile count
function updateCount() {
  countElement.textContent = scrapedProfiles.length;
  downloadBtn.disabled = scrapedProfiles.length === 0;
}

// Generate CSV from profiles with username column
function generateCSV(profiles) {
  // CSV Header with 3 columns
  let csv = 'Profile Name,Profile Link,Username\n';

  profiles.forEach(profile => {
    const name = `"${profile.name.replace(/"/g, '""')}"`;
    const link = `"${profile.link}"`;
    const username = `"${profile.username || '@unknown'}"`;
    csv += `${name},${link},${username}\n`;
  });

  return csv;
}