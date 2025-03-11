// Global variables
let apiKey = '';
let apiProvider = 'openai';
let settings = {};

// Initialize when the page loads
function initialize() {
  console.log('LinkedIn Message Organizer initialized');
  loadSettings();
  injectUI();
  setupMessageObserver();
}

// Load user settings from storage
function loadSettings() {
  chrome.storage.local.get(['apiKey', 'apiProvider', 'settings'], function(result) {
    apiKey = result.apiKey || '';
    apiProvider = result.apiProvider || 'openai';
    settings = result.settings || getDefaultSettings();
    
    console.log('Settings loaded:', apiProvider);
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

// Inject our custom UI into LinkedIn's messaging interface
function injectUI() {
  const messagesContainer = document.querySelector('.msg-conversations-container');
  if (!messagesContainer) {
    console.log('Messages container not found, trying again in 1s');
    setTimeout(injectUI, 1000);
    return;
  }
  
  // Create our sidebar
  const sidebar = document.createElement('div');
  sidebar.className = 'lmo-sidebar';
  sidebar.innerHTML = `
    <div class="lmo-header">
      <h3>Message Organizer</h3>
    </div>
    <div class="lmo-filters">
      <div class="lmo-filter-item active" data-filter="all">
        <span class="lmo-filter-icon">📥</span>
        <span class="lmo-filter-text">All Messages</span>
        <span class="lmo-count">${getMessageCount()}</span>
      </div>
      <div class="lmo-filter-item" data-filter="high">
        <span class="lmo-filter-icon">🟢</span>
        <span class="lmo-filter-text">High Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="medium">
        <span class="lmo-filter-icon">🟡</span>
        <span class="lmo-filter-text">Medium Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="low">
        <span class="lmo-filter-icon">🔴</span>
        <span class="lmo-filter-text">Low Priority</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="job">
        <span class="lmo-filter-icon">📄</span>
        <span class="lmo-filter-text">Job Applications</span>
        <span class="lmo-count">0</span>
      </div>
      <div class="lmo-filter-item" data-filter="sales">
        <span class="lmo-filter-icon">🛒</span>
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
            node => node.nodeType === 1 && node.classList.contains('msg-conversation-card')
          );
          
          newCards.forEach(card => analyzeConversation(card));
        }
      }
    });
  });
  
  observer.observe(conversationList, { childList: true, subtree: false });
}

// Scan all messages and categorize them
async function scanMessages() {
  updateStatus('Scanning messages...');
  
  const conversations = document.querySelectorAll('.msg-conversation-card');
  updateStatus(`Found ${conversations.length} conversations to analyze`);
  
  // Check if API key is available
  if (!apiKey) {
    updateStatus('Error: API key not set. Please update in settings.');
    return;
  }
  
  // Process conversations in batches to avoid overloading
  const batchSize = 5;
  for (let i = 0; i < conversations.length; i += batchSize) {
    const batch = Array.from(conversations).slice(i, i + batchSize);
    await Promise.all(batch.map(card => analyzeConversation(card)));
    updateStatus(`Analyzed ${Math.min(i + batchSize, conversations.length)} of ${conversations.length} conversations`);
  }
  
  updateConversationCounts();
  updateStatus('Scan complete! Messages organized by priority.');
}

// Analyze a single conversation
async function analyzeConversation(card) {
  try {
    // Get the conversation data
    const nameElement = card.querySelector('.msg-conversation-card__participant-names');
    const previewElement = card.querySelector('.msg-conversation-card__message-snippet');
    
    if (!nameElement || !previewElement) return;
    
    const name = nameElement.textContent.trim();
    const preview = previewElement.textContent.trim();
    
    // Check if the card already has a priority tag
    if (card.hasAttribute('data-lmo-priority')) {
      return;
    }
    
    // Prepare data for analysis
    const conversationData = {
      sender: name,
      preview: preview,
      hasAttachments: card.querySelector('.msg-conversation-card__message-attachment-icon') !== null
    };
    
    // Analyze the conversation
    const category = await categorizeConversation(conversationData);
    
    // Apply tag to the conversation card
    card.setAttribute('data-lmo-priority', category.priority);
    card.setAttribute('data-lmo-type', category.type);
    
    // Add visual indicator
    let priorityDot = document.createElement('div');
    priorityDot.className = `lmo-priority-indicator lmo-priority-${category.priority}`;
    priorityDot.title = `${category.priority.charAt(0).toUpperCase() + category.priority.slice(1)} Priority: ${category.type.replace('_', ' ')}`;
    
    // Insert the dot at the beginning of the card
    const cardContent = card.querySelector('.msg-conversation-card__row');
    if (cardContent) {
      cardContent.prepend(priorityDot);
    }
    
    // Auto-archive if it's a sales message and auto-archive is enabled
    if (category.type === 'sales' && settings.autoArchiveSales) {
      // In a real implementation, this would use LinkedIn's API to archive the message
      console.log(`Auto-archiving sales message from ${name}`);
    }
    
    return category;
  } catch (error) {
    console.error('Error analyzing conversation:', error);
    return { priority: 'unknown', type: 'error' };
  }
}

// Categorize conversation using AI
async function categorizeConversation(conversationData) {
  // In a real implementation, this would call the OpenAI or Claude API
  // For demo purposes, we'll use a simplified categorization logic
  
  const { sender, preview, hasAttachments } = conversationData;
  
  // Check for job applications
  if (
    preview.toLowerCase().includes('resume') || 
    preview.toLowerCase().includes('cv') ||
    preview.toLowerCase().includes('applying') ||
    preview.toLowerCase().includes('application') ||
    preview.toLowerCase().includes('portfolio') ||
    hasAttachments
  ) {
    return { priority: 'high', type: 'job_application' };
  }
  
  // Check for sales messages
  if (
    preview.toLowerCase().includes('offer') ||
    preview.toLowerCase().includes('discount') ||
    preview.toLowerCase().includes('pricing') ||
    preview.toLowerCase().includes('subscription') ||
    preview.toLowerCase().includes('service') ||
    preview.toLowerCase().includes('product')
  ) {
    return { priority: 'low', type: 'sales' };
  }
  
  // Check for generic messages
  if (
    preview.toLowerCase().includes('hello') ||
    preview.toLowerCase().includes('hi there') ||
    preview.toLowerCase().includes('how are you') ||
    preview.toLowerCase().includes('nice to meet') ||
    preview.toLowerCase().length < 20
  ) {
    return { priority: 'medium', type: 'generic_greeting' };
  }
  
  // Default to medium priority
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