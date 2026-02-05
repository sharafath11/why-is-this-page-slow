# Why Is This Page Slow?

A Chrome DevTools extension that scans a page’s performance signals and explains the issues in simple, human‑readable English.

## What It Does
- Collects basic performance signals from the inspected page
- Detects common problems (slow server response, large DOM, heavy assets)
- Sends a summary to an AI endpoint
- Shows clear, actionable explanations inside DevTools

## How It Works
1. Open DevTools
2. Click **Analyze Page**
3. Review the issues and the AI summary

## Setup (Developer)
1. Load the extension in Chrome:
   - `chrome://extensions`
   - Enable Developer Mode
   - Click **Load unpacked**
   - Select the project folder

2. Make sure the AI endpoint is running and accessible.

## Tech
- Chrome DevTools Extension (Manifest v3)
- Vercel Edge Function for AI responses

## Notes
This tool is designed to provide quick, user‑friendly insights rather than deep performance audits.
