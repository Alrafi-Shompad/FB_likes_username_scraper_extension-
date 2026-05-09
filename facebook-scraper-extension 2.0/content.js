let isScraperActive = false;
let scrapedProfilesSet = new Set();
let scrapedProfiles = [];
let observer = null;

// DIAGNOSTIC: Track which selectors are finding profiles
let selectorStats = {};

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'startScraping') {
    startScraping();
  } else if (message.action === 'stopScraping') {
    stopScraping();
  }
});

// Load existing profiles from storage
chrome.storage.local.get(['scrapedProfiles'], (result) => {
  if (result.scrapedProfiles) {
    scrapedProfiles = result.scrapedProfiles;
    scrapedProfiles.forEach(profile => {
      scrapedProfilesSet.add(profile.link);
    });
    console.log(`📊 [FB-SCRAPER] Loaded ${scrapedProfiles.length} existing profiles from storage`);
  }
});

// Extract username from Facebook profile URL
function extractUsername(profileLink) {
  try {
    // Remove protocol and domain
    let username = profileLink.replace('https://www.facebook.com/', '').replace('https://facebook.com/', '');
    
    // Remove trailing slash if exists
    username = username.replace(/\/$/, '');
    
    // Handle profile.php?id= format
    if (username.startsWith('profile.php?id=')) {
      const idMatch = username.match(/id=(\d+)/);
      if (idMatch) {
        username = idMatch[1];
      }
    }
    // Handle people/username/id format
    else if (username.startsWith('people/')) {
      const parts = username.split('/');
      if (parts.length >= 2) {
        username = parts[1];
      }
    }
    // For regular username format, remove any query parameters
    else {
      username = username.split('?')[0];
      username = username.split('/')[0]; // Take only the first part before any slash
    }
    
    console.log(`✅ [USERNAME] Extracted: ${username} from ${profileLink}`);
    return '@' + username;
  } catch (error) {
    console.error('❌ [USERNAME] Error extracting username:', error);
    return '@unknown';
  }
}

function startScraping() {
  isScraperActive = true;
  selectorStats = {}; // Reset stats
  console.log('🚀 [FB-SCRAPER] ========== SCRAPING STARTED ==========');
  console.log('📍 [FB-SCRAPER] Current URL:', window.location.href);

  // Initial scrape
  scrapeVisibleProfiles();

  // Set up MutationObserver to detect new profiles loaded on scroll
  setupObserver();
  console.log('👁️ [FB-SCRAPER] Observer setup complete - watching for new content');
}

function stopScraping() {
  isScraperActive = false;
  console.log('🛑 [FB-SCRAPER] ========== SCRAPING STOPPED ==========');
  console.log('📊 [FB-SCRAPER] Final count:', scrapedProfiles.length, 'profiles');
  
  // Print selector statistics
  console.log('📈 [DIAGNOSTICS] Selector Success Stats:');
  Object.keys(selectorStats).forEach(selector => {
    console.log(`   - "${selector}": ${selectorStats[selector]} profiles found`);
  });

  if (observer) {
    observer.disconnect();
    observer = null;
    console.log('👁️ [FB-SCRAPER] Observer disconnected');
  }
}

function setupObserver() {
  // Observe the entire document for changes
  observer = new MutationObserver((mutations) => {
    if (isScraperActive) {
      scrapeVisibleProfiles();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

function scrapeVisibleProfiles() {
  // Multiple selector strategies for different Facebook UI versions
  const selectors = [
    // Modern Facebook reactions dialog
    'div[role="dialog"] a[role="link"]',
    // Likes list items
    'div[aria-label*="like"] a[role="link"]',
    'div[aria-label*="Like"] a[role="link"]',
    // Generic profile links in dialogs
    'div[role="dialog"] span a[href*="/user/"]',
    'div[role="dialog"] span a[href*="facebook.com/"]',
    // Alternative selectors
    'div[data-visualcompletion="ignore-dynamic"] a[role="link"]',
    // Older UI
    'li a[data-gt*="profile"]',
    'ul li a[href*="facebook.com/"]'
  ];

  let foundNew = false;
  let totalElementsChecked = 0;
  let profilesFoundThisRound = 0;

  selectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    totalElementsChecked += elements.length;

    if (elements.length > 0) {
      console.log(`🔍 [SELECTOR] "${selector}" found ${elements.length} elements`);
    }

    elements.forEach(element => {
      try {
        const href = element.getAttribute('href');

        // Skip if no href or if it's not a profile link
        if (!href) return;
        if (href.includes('/photo/')) return;
        if (href.includes('/posts/')) return;
        if (href.includes('/share/')) return;
        if (href.includes('/notifications/')) return;
        if (href.includes('/friends/')) return;
        if (href.includes('/avatar/')) return;
        if (href.includes('/stories/')) return;
        if (href.includes('/groups/')) return;
        if (href.includes('/marketplace/')) return;
        if (href.includes('/events/')) return;
        if (href.includes('/watch/')) return;
        if (href.includes('/messages/')) return;
        if (href.includes('/settings/')) return;
        if (href.includes('/pages/')) return;
        if (href.includes('/policies/')) return;
        if (href === '#') return;
        if (href === '/') return;

        // Construct full URL
        let profileLink = href;
        if (href.startsWith('/')) {
          profileLink = 'https://www.facebook.com' + href;
        }

        // Remove query parameters for consistency
        profileLink = profileLink.split('?')[0];

        // Additional validation: Only accept actual profile URLs
        const urlParts = profileLink.replace('https://www.facebook.com/', '').replace('https://facebook.com/', '');

        // Skip if it contains forward slash (it's not a simple profile link)
        if (urlParts.includes('/') && !urlParts.startsWith('profile.php') && !urlParts.startsWith('people/')) {
          return;
        }

        // Skip very short usernames (likely not real profiles)
        if (urlParts.length < 3 && !urlParts.startsWith('profile.php')) {
          return;
        }

        // Skip if already scraped
        if (scrapedProfilesSet.has(profileLink)) return;

        // Get profile name from the element or its children
        let profileName = '';

        // Try to find name in various places
        const textContent = element.textContent.trim();
        const ariaLabel = element.getAttribute('aria-label');

        if (textContent && textContent.length > 0 && textContent.length < 100) {
          profileName = textContent;
        } else if (ariaLabel) {
          profileName = ariaLabel;
        } else {
          // Try to find span with name
          const nameSpan = element.querySelector('span');
          if (nameSpan) {
            profileName = nameSpan.textContent.trim();
          }
        }

        // Clean up name
        profileName = profileName.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

        // Skip if name is empty or too short
        if (!profileName || profileName.length < 2) {
          console.warn('⚠️ [PROFILE] Skipped - name too short or empty. Link:', profileLink);
          return;
        }

        // Extract username with @ prefix
        const username = extractUsername(profileLink);

        // Add to our collection
        scrapedProfilesSet.add(profileLink);
        scrapedProfiles.push({
          name: profileName,
          link: profileLink,
          username: username
        });

        // Track which selector found this profile
        if (!selectorStats[selector]) {
          selectorStats[selector] = 0;
        }
        selectorStats[selector]++;

        profilesFoundThisRound++;
        foundNew = true;

        console.log(`✅ [NEW PROFILE] Name: "${profileName}" | Username: ${username}`);
        console.log(`   Link: ${profileLink}`);
        console.log(`   Found by selector: "${selector}"`);

      } catch (error) {
        console.error('❌ [ERROR] Error scraping profile:', error);
        console.error('   Element:', element);
      }
    });
  });

  // Diagnostic summary for this scraping round
  if (totalElementsChecked === 0) {
    console.warn('⚠️ [DIAGNOSTICS] WARNING: No elements found with any selector!');
    console.log('💡 [HELP] This usually means:');
    console.log('   1. Facebook changed their HTML structure');
    console.log('   2. You\'re not on a likes/reactions page');
    console.log('   3. The dialog hasn\'t loaded yet');
  } else {
    console.log(`📊 [ROUND SUMMARY] Checked ${totalElementsChecked} elements, found ${profilesFoundThisRound} new profiles`);
  }

  if (foundNew) {
    // Send update to popup
    chrome.runtime.sendMessage({
      action: 'updateProfiles',
      profiles: scrapedProfiles
    });

    console.log(`📈 [TOTAL] ${scrapedProfiles.length} profiles scraped so far`);
  }
}

// Auto-load on script injection if scraping was active
chrome.storage.local.get(['isActive'], (result) => {
  if (result.isActive) {
    console.log('🔄 [FB-SCRAPER] Auto-resuming scraping from previous session');
    startScraping();
  }
});

// Log when script loads
console.log('📦 [FB-SCRAPER] Content script loaded and ready');
console.log('💡 [HELP] Open browser console (F12) to see detailed scraping logs');