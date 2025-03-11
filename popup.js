// popup.js
document.addEventListener('DOMContentLoaded', function() {
    // Load saved settings
    chrome.storage.local.get(['apiKey', 'apiProvider', 'settings'], function(result) {
      if (result.apiKey) {
        document.getElementById('api-key').value = result.apiKey;
      }
      
      if (result.apiProvider) {
        document.querySelector(`input[name="api-provider"][value="${result.apiProvider}"]`).checked = true;
      }
      
      if (result.settings) {
        // Auto moderation settings
        document.getElementById('auto-archive-sales').checked = result.settings.autoArchiveSales || false;
        document.getElementById('auto-tag').checked = result.settings.autoTag || true;
        document.getElementById('notify-priority').checked = result.settings.notifyPriority || true;
        
        // Spam settings
        document.getElementById('spam-threshold').value = result.settings.spamThreshold || '3';
        document.getElementById('auto-remove-spam').checked = result.settings.autoRemoveSpam || false;
      }
    });
    
    // Save settings
    document.getElementById('save-settings').addEventListener('click', function() {
      const apiKey = document.getElementById('api-key').value;
      const apiProvider = document.querySelector('input[name="api-provider"]:checked').value;
      
      const settings = {
        autoArchiveSales: document.getElementById('auto-archive-sales').checked,
        autoTag: document.getElementById('auto-tag').checked,
        notifyPriority: document.getElementById('notify-priority').checked,
        spamThreshold: document.getElementById('spam-threshold').value,
        autoRemoveSpam: document.getElementById('auto-remove-spam').checked
      };
      
      chrome.storage.local.set({ apiKey, apiProvider, settings }, function() {
        document.getElementById('status-text').textContent = 'Settings saved successfully!';
        setTimeout(() => {
          document.getElementById('status-text').textContent = 'Ready to organize your LinkedIn messages';
        }, 3000);
      });
    });
    
    // Scan messages button
    document.getElementById('scan-messages').addEventListener('click', function() {
      chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (tabs[0].url.includes('linkedin.com/messaging')) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'scanMessages' });
          document.getElementById('status-text').textContent = 'Scanning messages...';
        } else {
          document.getElementById('status-text').textContent = 'Please navigate to LinkedIn messages first';
        }
      });
    });
  });