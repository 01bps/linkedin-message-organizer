# LinkedIn Message Organizer

## Overview
LinkedIn Message Organizer is a Chrome extension that automatically categorizes and prioritizes your LinkedIn messages to help you focus on what matters most. The extension analyzes message content locally without using external APIs, ensuring complete privacy of your communications.

## Features
- **Automatic Message Categorization**: Messages are sorted into High, Medium, and Low priority
- **Custom Sidebar**: Adds a filtering sidebar to LinkedIn's messaging interface
- **Priority Indicators**: Color-coded dots show message priority at a glance
- **Category Filters**: Quickly filter messages by type (Job Applications, Sales Messages, etc.)
- **Local Processing**: All message analysis happens on your device without sending data externally
- **Customizable Settings**: Enable or disable automatic message tagging

## Priority Categories
Classification follows an intent-based rule order (`Clear Sales Pitch → Red`, `Genuine Professional Value → Green`, `Default / Ambiguous → Yellow`) using local preview-text analysis:

1. **Green (High Priority):** Genuine professional connections—thoughtful introductions, referrals, partnership/collaboration proposals, industry insights, and relevant opportunities.
2. **Yellow (Medium Priority):** Job applications, generic or personal messages, unclear requests, and ambiguous threads that rules cannot confidently classify.
3. **Red (Low Priority):** Unsolicited selling or promotion—ads, product/service pitches, agency/lead-gen offers, demo requests, and pricing/discount campaigns.

*Note: Rules evaluate visible message preview text locally; ambiguous previews intentionally default to Yellow rather than guessing.*

Classification is rule-based and uses message preview text, so some messages may be miscategorized. Sender industry cannot be confirmed unless it is mentioned in the message.

## Technical Implementation
- **Privacy-First & Offline:** Zero external API calls or API keys required; all triage runs locally in the browser.
- **Unified Rule-Based Classifier:** Single intent-classification engine shared across the extension with batched asynchronous scanning.
- **Real-Time SPA Support:** Debounced `MutationObserver` handles LinkedIn's dynamically loaded messaging DOM cleanly.
- **Persistent Settings:** User preferences stored via `chrome.storage.local` with Manifest V3 service-worker message passing.


## Requirements
- Google Chrome browser
- LinkedIn account

Note: This extension would be on the Chrome Web Store, but Google charges ₹417 ($5.00) for developer registration, and my wallet currently thinks that's a luxury expense. Until my financial planning catches up with my technical skills, please follow the manual installation guide in SETUP.md.

## Installation
Distributed via GitHub for quick local installation—see [SETUP.md](SETUP.md) for the 30-second **Load Unpacked** guide.

## Privacy
This extension processes all data locally in your browser. No message content is sent to any external servers.

## Notes
- Works only on LinkedIn messaging pages
- Requires page refresh after installation
- Some LinkedIn UI updates might temporarily affect functionality

## Future Scope
- **Optional BYOK AI Triage:** Add an opt-in setting allowing users to supply their own Gemini, OpenAI, or Claude API key for deeper intent classification and 1-line sender summaries, while keeping the local rule engine as the zero-API-call default.
- **On-Device Browser Inference:** Explore Chrome's built-in Prompt API (Gemini Nano) or WebGPU-backed local models for zero-key, zero-cost AI classification without external data transfer.
- **Custom Rule & Keyword Editor:** Let users define role-specific keywords and priority overrides directly from the extension popup.