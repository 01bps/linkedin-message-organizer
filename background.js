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

// Message analysis function
function analyzeMessage(message) {
  const { sender, preview, hasAttachments } = message;
  const lowercasePreview = preview.toLowerCase();
  
  // Check for job applications
  if (
    lowercasePreview.includes('resume') || 
    lowercasePreview.includes('cv') ||
    lowercasePreview.includes('applying') ||
    lowercasePreview.includes('application') ||
    lowercasePreview.includes('portfolio') ||
    lowercasePreview.includes('job') ||
    hasAttachments
  ) {
    return { priority: 'high', type: 'job_application' };
  }
  
  // Check for sales messages
  if (
    lowercasePreview.includes('offer') ||
    lowercasePreview.includes('discount') ||
    lowercasePreview.includes('pricing') ||
    lowercasePreview.includes('subscription') ||
    lowercasePreview.includes('service') ||
    lowercasePreview.includes('product') ||
    lowercasePreview.includes('opportunity') ||
    lowercasePreview.includes('solution')
  ) {
    return { priority: 'low', type: 'sales' };
  }
  
  // Check for generic greetings
  if (
    lowercasePreview.includes('hello') ||
    lowercasePreview.includes('hi there') ||
    lowercasePreview.includes('how are you') ||
    lowercasePreview.includes('nice to meet') ||
    lowercasePreview.length < 20
  ) {
    return { priority: 'medium', type: 'generic_greeting' };
  }
  
  // Check for networking
  if (
    lowercasePreview.includes('connect') ||
    lowercasePreview.includes('network') ||
    lowercasePreview.includes('introduction') ||
    lowercasePreview.includes('recommend') ||
    lowercasePreview.includes('referral')
  ) {
    return { priority: 'medium', type: 'networking' };
  }
  
  // Default to personal
  return { priority: 'medium', type: 'personal' };
}