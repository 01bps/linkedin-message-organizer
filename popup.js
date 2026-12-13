document.addEventListener('DOMContentLoaded', function() {
  // Load saved settings
  chrome.storage.local.get(['settings'], function(result) {
    document.getElementById('auto-tag').checked = result.settings?.autoTag ?? true;
  });
  
  // Save settings
  document.getElementById('save-settings').addEventListener('click', function() {
    const settings = {
      autoTag: document.getElementById('auto-tag').checked
    };
    
    chrome.storage.local.set({ settings }, function() {
      document.getElementById('status-text').textContent = 'Settings saved successfully!';
      setTimeout(() => {
        document.getElementById('status-text').textContent = 'Ready to organize your LinkedIn messages';
      }, 3000);
    });
  });
  
  // Scan messages button
  document.getElementById('scan-messages').addEventListener('click', function() {
    chrome.runtime.sendMessage({ action: 'scanMessages' });
    document.getElementById('status-text').textContent = 'Scanning messages...';
  });
});