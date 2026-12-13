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
1. **High Priority** (Green): Job applications, hiring and recruiting, HR, and explicit software-industry roles

2. **Medium Priority** (Yellow): Personal chats, networking, shared posts, generic greetings, and unclear messages

3. **Low Priority** (Red): Clear sales pitches and marketing promotions, such as pricing, discounts, product pitches, or demo requests

Classification is rule-based and uses message preview text, so some messages may be miscategorized. Sender industry cannot be confirmed unless it is mentioned in the message.

## Technical Implementation
- **No API Keys Required**: Works completely offline
- **Native Classification**: Uses keyword detection to categorize messages
- **Real-time Updates**: MutationObserver watches for new messages
- **Persistent Settings**: User preferences stored in Chrome storage

## Requirements
- Google Chrome browser
- LinkedIn account

Note: This extension would be on the Chrome Web Store, but Google charges ₹417 ($5.00) for developer registration, and my wallet currently thinks that's a luxury expense. Until my financial planning catches up with my technical skills, please follow the manual installation guide in SETUP.md.

## Installation
See [SETUP.md](SETUP.md) for installation instructions.

## Privacy
This extension processes all data locally in your browser. No message content is sent to any external servers.

## Notes
- Works only on LinkedIn messaging pages
- Requires page refresh after installation
- Some LinkedIn UI updates might temporarily affect functionality