// background.js

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'openSettings') {
      chrome.runtime.openOptionsPage();
    } else if (request.action === 'analyzeMessage') {
      analyzeMessageWithAI(request.data)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ error: error.message }));
      return true; // Indicates we'll respond asynchronously
    }
  });
  
  // Analyze message using AI API
  async function analyzeMessageWithAI(messageData) {
    try {
      const { apiKey, apiProvider, message } = messageData;
      
      if (!apiKey) {
        throw new Error('API key not provided');
      }
      
      let endpoint, headers, body;
      let response, result;
      
      if (apiProvider === 'openai') {
        endpoint = 'https://api.openai.com/v1/chat/completions';
        headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        };
        body = JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [
            {
              role: "system",
              content: "You are an AI assistant analyzing LinkedIn messages to categorize them. Categorize into: 'job_application', 'sales', 'generic_greeting', 'personal', 'networking'. Also assign a priority level: 'high', 'medium', or 'low'. Return ONLY a JSON object with 'type' and 'priority' fields."
            },
            {
              role: "user",
              content: `Categorize this LinkedIn message from "${message.sender}": "${message.preview}". ${message.hasAttachments ? "The message has attachments." : ""}`
            }
          ],
          temperature: 0.3
        });
        
        // Make the API request
        response = await fetch(endpoint, {
          method: 'POST',
          headers: headers,
          body: body
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(`OpenAI API error: ${data.error?.message || 'Unknown error'}`);
        }
        
        // Parse the response
        try {
          result = JSON.parse(data.choices[0].message.content);
        } catch (e) {
          // If not valid JSON, use a fallback
          result = {
            type: 'personal',
            priority: 'medium'
          };
        }
        
      } else if (apiProvider === 'claude') {
        endpoint = 'https://api.anthropic.com/v1/messages';
        headers = {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        };
        body = JSON.stringify({
          model: "claude-instant-1",
          max_tokens: 100,
          messages: [
            {
              role: "user",
              content: `You are an AI assistant analyzing LinkedIn messages to categorize them. Categorize into: 'job_application', 'sales', 'generic_greeting', 'personal', 'networking'. Also assign a priority level: 'high', 'medium', or 'low'. Return ONLY a JSON object with 'type' and 'priority' fields.
  
  Categorize this LinkedIn message from "${message.sender}": "${message.preview}". ${message.hasAttachments ? "The message has attachments." : ""}`
            }
          ]
        });
        
        // Make the API request
        response = await fetch(endpoint, {
          method: 'POST',
          headers: headers,
          body: body
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(`Claude API error: ${data.error?.message || 'Unknown error'}`);
        }
        
        // Parse the response
        try {
          result = JSON.parse(data.content[0].text);
        } catch (e) {
          // If not valid JSON, use a fallback
          result = {
            type: 'personal',
            priority: 'medium'
          };
        }
      }
      
      return result;
      
    } catch (error) {
      console.error('Error during message analysis:', error);
      throw error; // Rethrow to handle in the caller
    }
  }