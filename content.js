// Global variables
let settings = {};

// Initialize when the page loads
function initialize() {
  console.log('LinkedIn Message Organizer initialized');
  loadSettings();
  
  // Use a retry mechanism for the UI injection
  tryInjectUI();
  
  // Set up message listener for popup commands
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'scanMessages') {
      scanMessages();
    }
    return false;
  });
}

// Load user settings from storage
function loadSettings() {
  chrome.storage.local.get(['settings'], function(result) {
    settings = result.settings || getDefaultSettings();
    console.log('Settings loaded');
  });
}

// Default settings
function getDefaultSettings() {
  return {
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
    },
    autoArchiveSales: false,
    autoTag: true,
    notifyPriority: true,
    spamThreshold: 3,
    autoRemoveSpam: false
  };
}

// Try to inject UI with retries
function tryInjectUI(attempt = 1) {
  const maxAttempts = 10;
  
  if (attempt > maxAttempts) {
    console.log('Failed to inject UI after multiple attempts');
    return;
  }
  
  const messagesContainer = document.querySelector('.msg-conversations-container');
  if (!messagesContainer) {
    console.log(`Messages container not found, trying again in 1s (attempt ${attempt}/${maxAttempts})`);
    setTimeout(() => tryInjectUI(attempt + 1), 1000);
    return;
  }
  
  injectUI(messagesContainer);
  setupMessageObserver();
}

// Inject our custom UI into LinkedIn's messaging interface
function injectUI(messagesContainer) {
  // Create our sidebar
  const sidebar = document.createElement('div');
  sidebar.className = 'lmo-sidebar';
  sidebar.innerHTML = `
    <div class="lmo-header">
      <h3>Message Organizer</h3>
    </div>
    <div class="lmo-filters">
      <div class="lmo-filter-item active" data-filter="all">
        <span class="lmo-filter-icon" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M2 3.5h12v9H2zM2 8h3l1.5 2h3L11 8h3" /></svg></span>
        <span class="lmo-filter-text">All Messages</span>
        <span class="lmo-count">${getMessageCount()}</span>
      </div>
      <div class="lmo-filter-item" data-filter="high">
        <span class="lmo-filter-icon lmo-priority-high" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><circle cx="8" cy="8" r="5" /></svg></span>
        <span class="lmo-filter-text">High Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="medium">
        <span class="lmo-filter-icon lmo-priority-medium" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><circle cx="8" cy="8" r="5" /></svg></span>
        <span class="lmo-filter-text">Medium Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="low">
        <span class="lmo-filter-icon lmo-priority-low" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><circle cx="8" cy="8" r="5" /></svg></span>
        <span class="lmo-filter-text">Low Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="job">
        <span class="lmo-filter-icon" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M4 1.5h5l3 3v10H4zM9 1.5v3h3M6 8h4M6 10.5h4" /></svg></span>
        <span class="lmo-filter-text">Job Applications</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="sales">
        <span class="lmo-filter-icon" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="M1.5 2h2l1.6 8h7.5l1.5-5.5H4M6 13.5h.01M11.5 13.5h.01" /></svg></span>
        <span class="lmo-filter-text">Sales Messages</span>
        <span class="lmo-count">0</span>
      </div>
    </div>
    <div class="lmo-actions">
      <button id="lmo-scan-btn" class="lmo-btn">Scan Messages</button>
      <button id="lmo-settings-btn" class="lmo-btn">Settings</button>
    </div>
    <div class="lmo-status">Ready to organize</div>
  `;
  
  // Add the sidebar to the page
  messagesContainer.parentNode.insertBefore(sidebar, messagesContainer);
  
  // Adjust the messages container to make room for our sidebar
  messagesContainer.style.marginLeft = '220px';
  
  // Add event listeners
  document.getElementById('lmo-scan-btn').addEventListener('click', scanMessages);
  document.getElementById('lmo-settings-btn').addEventListener('click', openSettings);
  
  // Add filter event listeners
  document.querySelectorAll('.lmo-filter-item').forEach(filter => {
    filter.addEventListener('click', function() {
      const filterType = this.getAttribute('data-filter');
      filterMessages(filterType);
      
      // Update active state
      document.querySelectorAll('.lmo-filter-item').forEach(f => f.classList.remove('active'));
      this.classList.add('active');
    });
  });

  // Initial scan of messages if autoTag is enabled
  if (settings.autoTag) {
    setTimeout(scanMessages, 1500); // Give the page a moment to fully load
  }
}

// Get the total number of messages
function getMessageCount() {
  const conversations = document.querySelectorAll('.msg-conversation-card');
  return conversations.length;
}

// Setup mutation observer to watch for new messages
function setupMessageObserver() {
  const conversationList = document.querySelector('.msg-conversations-container__conversations-list');
  if (!conversationList) {
    setTimeout(setupMessageObserver, 1000);
    return;
  }
  
  const observer = new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        // New conversation cards were added
        updateConversationCounts();
        
        // If auto-tagging is enabled, analyze new messages
        if (settings.autoTag) {
          const newCards = Array.from(mutation.addedNodes).filter(
            node => node.nodeType === 1 && 
            (node.classList.contains('msg-conversation-card') || 
             node.querySelector('.msg-conversation-card'))
          );
          
          newCards.forEach(card => {
            // If we found a container, look for the card inside
            if (!card.classList.contains('msg-conversation-card')) {
              card = card.querySelector('.msg-conversation-card');
              if (!card) return;
            }
            analyzeConversation(card);
          });
        }
      }
    });
  });
  
  observer.observe(conversationList, { childList: true, subtree: true });
}

// Scan all messages and categorize them
async function scanMessages() {
  updateStatus('Scanning messages...');
  
  const conversations = document.querySelectorAll('.msg-conversation-card');
  updateStatus(`Found ${conversations.length} conversations to analyze`);
  
  // Process conversations in batches to avoid overloading
  const batchSize = 5;
  for (let i = 0; i < conversations.length; i += batchSize) {
    const batch = Array.from(conversations).slice(i, i + batchSize);
    
    // Process all conversations in the batch
    await Promise.all(batch.map(card => analyzeConversation(card)));
    
    // Add a small delay to avoid overwhelming the browser
    await new Promise(resolve => setTimeout(resolve, 100));
    
    updateStatus(`Analyzed ${Math.min(i + batchSize, conversations.length)} of ${conversations.length} conversations`);
  }
  
  updateConversationCounts();
  updateStatus('Scan complete! Messages organized by priority.');
}

// Analyze a single conversation
async function analyzeConversation(card) {
  try {
    // Check if the card already has a priority tag and return early if it does
    if (card.hasAttribute('data-lmo-priority') && card.querySelector('.lmo-priority-indicator')) {
      return {
        priority: card.getAttribute('data-lmo-priority'),
        type: card.getAttribute('data-lmo-type')
      };
    }
    
    // Get the conversation data
    const nameElement = card.querySelector('.msg-conversation-card__participant-names');
    const previewElement = card.querySelector('.msg-conversation-card__message-snippet');
    
    if (!nameElement || !previewElement) {
      console.log('Could not find name or preview element');
      return { priority: 'medium', type: 'unknown' };
    }
    
    const name = nameElement.textContent.trim();
    const preview = previewElement.textContent.trim();
    
    // Prepare data for analysis
    const conversationData = {
      sender: name,
      preview: preview,
      hasAttachments: card.querySelector('.msg-conversation-card__message-attachment-icon') !== null
    };
    
    // Analyze the conversation locally
    let category;
    
    try {
      // Try using the background script for analysis
      category = await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          { action: 'analyzeMessage', data: { message: conversationData } },
          (response) => {
            if (response) {
              resolve(response);
            } else {
              console.log('Using local categorization due to error:', chrome.runtime.lastError);
              resolve(localCategorizeConversation(conversationData));
            }
          }
        );
      });
    } catch (error) {
      console.log('Error communicating with background script, using local categorization');
      category = localCategorizeConversation(conversationData);
    }
    
    // Apply tag to the conversation card
    card.setAttribute('data-lmo-priority', category.priority);
    card.setAttribute('data-lmo-type', category.type);
    
    // Remove existing indicator if present
    const existingIndicator = card.querySelector('.lmo-priority-indicator');
    if (existingIndicator) {
      existingIndicator.remove();
    }
    
    // Add visual indicator
    const priorityDot = document.createElement('div');
    priorityDot.className = `lmo-priority-indicator lmo-priority-${category.priority}`;
    priorityDot.title = `${category.priority.charAt(0).toUpperCase() + category.priority.slice(1)} Priority: ${category.type.replace('_', ' ')}`;
    
    // Insert the dot at the beginning of the card
    const cardContent = card.querySelector('.msg-conversation-card__row');
    if (cardContent) {
      cardContent.prepend(priorityDot);
    }
    
    return category;
  } catch (error) {
    console.error('Error analyzing conversation:', error);
    return { priority: 'medium', type: 'error' };
  }
}

// Local fallback for message categorization
function localCategorizeConversation(conversationData) {
  const { sender, preview, hasAttachments } = conversationData;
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

// Filter messages based on selected category
function filterMessages(filterType) {
  const conversations = document.querySelectorAll('.msg-conversation-card');
  
  conversations.forEach(card => {
    if (filterType === 'all') {
      card.style.display = '';
    } else if (filterType === 'high' || filterType === 'medium' || filterType === 'low') {
      card.style.display = card.getAttribute('data-lmo-priority') === filterType ? '' : 'none';
    } else if (filterType === 'job') {
      card.style.display = card.getAttribute('data-lmo-type') === 'job_application' ? '' : 'none';
    } else if (filterType === 'sales') {
      card.style.display = card.getAttribute('data-lmo-type') === 'sales' ? '' : 'none';
    }
  });
  
  updateStatus(`Showing ${filterType} messages`);
}

// Update message counts in the sidebar
function updateConversationCounts() {
  const conversations = document.querySelectorAll('.msg-conversation-card');
  
  // Initialize counters
  let counts = {
    all: conversations.length,
    high: 0,
    medium: 0,
    low: 0,
    job: 0,
    sales: 0
  };
  
  // Count messages by category
  conversations.forEach(card => {
    const priority = card.getAttribute('data-lmo-priority');
    const type = card.getAttribute('data-lmo-type');
    
    if (priority === 'high') counts.high++;
    if (priority === 'medium') counts.medium++;
    if (priority === 'low') counts.low++;
    if (type === 'job_application') counts.job++;
    if (type === 'sales') counts.sales++;
  });
  
  // Update counts in the UI
  document.querySelector('[data-filter="all"] .lmo-count').textContent = counts.all;
  document.querySelector('[data-filter="high"] .lmo-count').textContent = counts.high;
  document.querySelector('[data-filter="medium"] .lmo-count').textContent = counts.medium;
  document.querySelector('[data-filter="low"] .lmo-count').textContent = counts.low;
  document.querySelector('[data-filter="job"] .lmo-count').textContent = counts.job;
  document.querySelector('[data-filter="sales"] .lmo-count').textContent = counts.sales;
}

// Update status message
function updateStatus(message) {
  const statusElement = document.querySelector('.lmo-status');
  if (statusElement) {
    statusElement.textContent = message;
  }
}

// Open settings popup
function openSettings() {
  chrome.runtime.sendMessage({ action: 'openSettings' });
}

// Initialize when the page is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}