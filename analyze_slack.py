#!/usr/bin/env python3
"""
Slack Channel Analysis for Bug and Performance Issues
Fetches messages from a Slack channel and uses AI to categorize and analyze them
"""

import json
import requests
import ollama
import time
from datetime import datetime, timedelta

# Load configuration
try:
    with open('slack_config.json', 'r') as f:
        config = json.load(f)
except FileNotFoundError:
    print("❌ Error: slack_config.json not found!")
    print("Copy slack_config.template.json to slack_config.json and fill in your credentials.")
    exit(1)

SLACK_BOT_TOKEN = config['slack_bot_token']
CHANNEL_ID = config['channel_id']
LOOKBACK_DAYS = config.get('lookback_days', 90)
MODEL = "llama3.2:3b"

def fetch_slack_messages(channel_id, days_back=90):
    """Fetch messages from Slack channel"""
    url = "https://slack.com/api/conversations.history"

    # Calculate oldest timestamp
    oldest = (datetime.now() - timedelta(days=days_back)).timestamp()

    headers = {
        "Authorization": f"Bearer {SLACK_BOT_TOKEN}",
        "Content-Type": "application/json"
    }

    params = {
        "channel": channel_id,
        "oldest": oldest,
        "limit": 1000  # Max per request
    }

    all_messages = []
    cursor = None

    print(f"Fetching messages from last {days_back} days...")

    while True:
        if cursor:
            params['cursor'] = cursor

        response = requests.get(url, headers=headers, params=params)
        data = response.json()

        if not data.get('ok'):
            print(f"❌ Slack API error: {data.get('error')}")
            break

        messages = data.get('messages', [])
        all_messages.extend(messages)

        print(f"   Fetched {len(messages)} messages (total: {len(all_messages)})")

        cursor = data.get('response_metadata', {}).get('next_cursor')
        if not cursor:
            break

        time.sleep(1)  # Rate limit

    return all_messages

def analyze_message(text):
    """Use AI to analyze if message is bug/performance issue and extract details"""

    prompt = f"""Analyze this Slack message and determine if it describes a bug or performance issue.

Message: "{text}"

Return ONLY valid JSON (no markdown):
{{
  "is_issue": true/false,
  "category": "bug" | "performance" | "not_issue",
  "severity": "critical" | "high" | "medium" | "low",
  "summary": "one-sentence description of the issue",
  "keywords": ["keyword1", "keyword2"]
}}

Categories:
- bug: Something broken, error, failure, not working as expected
- performance: Slow, timeout, latency, resource usage
- not_issue: Questions, discussions, announcements, not a problem report"""

    response = ollama.chat(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        format="json"
    )

    text = response['message']['content'].strip()

    # Clean up response
    if text.startswith('```'):
        text = text.split('```')[1]
        if text.startswith('json'):
            text = text[4:]
        text = text.strip()

    return json.loads(text)

def main():
    print("=" * 60)
    print("Slack Channel Analysis")
    print("=" * 60)

    # Fetch messages
    messages = fetch_slack_messages(CHANNEL_ID, LOOKBACK_DAYS)

    # Filter to only user messages with text
    user_messages = [
        m for m in messages
        if m.get('type') == 'message'
        and 'text' in m
        and not m.get('subtype')  # Exclude bot messages, joins, etc.
        and len(m['text'].strip()) > 10  # At least 10 chars
    ]

    print(f"\nAnalyzing {len(user_messages)} messages with AI...")

    results = {
        "generated_at": datetime.now().isoformat(),
        "channel_id": CHANNEL_ID,
        "days_analyzed": LOOKBACK_DAYS,
        "total_messages": len(user_messages),
        "issues": [],
        "summary": {
            "bugs": 0,
            "performance": 0,
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0
        }
    }

    start_time = time.time()

    for i, msg in enumerate(user_messages, 1):
        print(f"[{i}/{len(user_messages)}] Analyzing message...")

        try:
            analysis = analyze_message(msg['text'])

            if analysis.get('is_issue') and analysis.get('category') != 'not_issue':
                issue = {
                    "text": msg['text'][:300],  # Truncate long messages
                    "timestamp": datetime.fromtimestamp(float(msg['ts'])).isoformat(),
                    "category": analysis['category'],
                    "severity": analysis['severity'],
                    "summary": analysis['summary'],
                    "keywords": analysis.get('keywords', [])
                }
                results['issues'].append(issue)

                # Update counts
                if analysis['category'] == 'bug':
                    results['summary']['bugs'] += 1
                elif analysis['category'] == 'performance':
                    results['summary']['performance'] += 1

                results['summary'][analysis['severity']] += 1

        except Exception as e:
            print(f"   ⚠️  Error analyzing message: {e}")
            continue

        if i % 10 == 0:
            elapsed = (time.time() - start_time) / 60
            avg_time = elapsed / i
            remaining = (len(user_messages) - i) * avg_time
            print(f"  Progress: {i}/{len(user_messages)} | Elapsed: {elapsed:.1f}m | Est. remaining: {remaining:.1f}m")

    processing_time = (time.time() - start_time) / 60
    results['processing_time_minutes'] = round(processing_time, 2)

    # Save results
    output_file = 'dashboard/public/data/slack_analysis.json'
    with open(output_file, 'w') as f:
        json.dump(results, f, indent=2)

    # Summary
    print("\n" + "=" * 60)
    print("Analysis Complete!")
    print("=" * 60)
    print(f"\nTotal messages analyzed: {len(user_messages)}")
    print(f"Issues found: {len(results['issues'])}")
    print(f"  Bugs: {results['summary']['bugs']}")
    print(f"  Performance: {results['summary']['performance']}")
    print(f"\nSeverity breakdown:")
    print(f"  Critical: {results['summary']['critical']}")
    print(f"  High: {results['summary']['high']}")
    print(f"  Medium: {results['summary']['medium']}")
    print(f"  Low: {results['summary']['low']}")
    print(f"\nProcessing time: {processing_time:.2f} minutes")
    print(f"Results saved to: {output_file}")
    print("=" * 60)

if __name__ == "__main__":
    main()
