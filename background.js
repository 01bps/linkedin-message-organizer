importScripts('classifier.js');

// Handle messages from content script and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openSettings') {
    chrome.runtime.openOptionsPage();
    return false; // No async response needed
  } else if (request.action === 'analyzeMessage') {
    // Use the local analysis and send the response
    const result = analyzeMessage(request.data.message);
    sendResponse(result);
    return true; // Indicates we'll send a response asynchronously
  } else if (request.action === 'scanMessages') {
    // Forward the scan request to the active tab with LinkedIn messaging
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      if (tabs[0] && tabs[0].url.includes('linkedin.com/messaging')) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'scanMessages' });
      }
    });
    return false;
  }
  return false;
});