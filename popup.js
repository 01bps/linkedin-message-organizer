document.addEventListener('DOMContentLoaded', function() {
  // Load saved settings
  chrome.storage.local.get(['settings'], function(result) {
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
    const settings = {
      autoArchiveSales: document.getElementById('auto-archive-sales').checked,
      autoTag: document.getElementById('auto-tag').checked,
      notifyPriority: document.getElementById('notify-priority').checked,
      spamThreshold: document.getElementById('spam-threshold').value,
      autoRemoveSpam: document.getElementById('auto-remove-spam').checked,
      categories: {
        high: {
          enabled: true,
          types: ['job_application', 'has_attachments', 'contains_resume']
        },
        medium: {
          enabled: true,
          types: ['networking', 'personal']
        },
        low: {
          enabled: true,
          types: ['sales', 'generic_greeting']
        }
      }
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