#!/usr/bin/env python3
"""
Incremental AI Analysis using Ollama (Local LLM)
Only processes NEW comments since last run - saves time and compute
"""

import json
import requests
import ollama
import time
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

MODEL = "llama3.2:3b"
MCP_URL = os.getenv('MCP_URL', 'https://reporting-mcp.apps.ocpv-infra01.dal12.infra.demo.redhat.com/mcp/')
MCP_TOKEN = os.getenv('MCP_BEARER_TOKEN')

if not MCP_TOKEN:
    raise ValueError("MCP_BEARER_TOKEN not found in .env file")

HEADERS = {
    "Authorization": f"Bearer {MCP_TOKEN}",
    "Accept": "application/json",
    "Content-Type": "application/json"
}

# Common generic/meaningless words and phrases
NOISE_PATTERNS = {
    'perfect', 'good', 'great', 'bad', 'nice', 'ok', 'okay', 'fine', 'cool',
    'awesome', 'excellent', 'terrible', 'horrible', 'awful', 'thanks', 'thank you',
    'ty', 'thx', 'delete', 'test', 'testing', 'na', 'n/a', 'none', 'no comment',
    'no com', 'nothing', 'all good', 'works', 'working', 'y', 'yes', 'no', 'nope'
}

def mcp_query(sql):
    """Execute a SQL query against MCP database"""
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {
            "name": "query",
            "arguments": {
                "sql": sql,
                "limit": 10000,
                "output_format": "json"
            }
        }
    }

    response = requests.post(MCP_URL, headers=HEADERS, json=payload)
    result = response.json()

    if 'error' in result:
        raise Exception(f"MCP Error: {result['error']}")

    content_text = result['result']['content'][0]['text']
    return json.loads(content_text)

def is_noise_comment(comment):
    """Pre-filter to catch obvious noise before sending to LLM"""
    cleaned = comment.strip().lower()

    # Very short or just punctuation
    if len(cleaned) <= 2 or not any(c.isalnum() for c in cleaned):
        return True

    # Single generic word
    if cleaned in NOISE_PATTERNS:
        return True

    # Just punctuation with maybe one letter
    if len([c for c in cleaned if c.isalnum()]) <= 1:
        return True

    return False

def score_comment_quality(comment, rating):
    """Score comment quality (0-100) using local LLM"""

    # Pre-filter obvious noise
    if is_noise_comment(comment):
        return {
            "score": 5,
            "category": "noise",
            "reasoning": "Generic/minimal comment with no actionable information",
            "is_actionable": False,
            "issue_scope": "unknown",
            "tokens": {
                'prompt': 0,
                'response': 0,
                'total': 0
            }
        }

    prompt = f"""Analyze this customer feedback and score its actionability from 0-100.

Rating: {rating}/5
Comment: "{comment}"

Scoring criteria:
- 0-25: NOISE (no specific issue, too vague, single word, punctuation only)
  Examples: "Na", "not working", ";", "bad"

- 26-50: LOW VALUE (mentions problem but no specifics)
  Examples: "didn't work", "terrible experience", "broken"

- 51-75: MEDIUM VALUE (specific issue but lacks detail)
  Examples: "cluster didn't provision", "couldn't log in"

- 76-100: HIGH VALUE (specific + context + technical detail)
  Examples: "cluster creation timed out after 20 minutes despite using standard settings"

Issue Scope (lab-specific vs platform-wide):
- lab_specific: Issue unique to lab content (broken link, wrong instructions, missing step)
- platform_wide: Infrastructure issue that could affect many labs (provisioning, timeout, login, network, version)

Return ONLY valid JSON (no markdown, no explanation):
{{
  "score": 85,
  "category": "high_value",
  "reasoning": "Specific provisioning failure with context",
  "is_actionable": true,
  "issue_scope": "platform_wide"
}}"""

    response = ollama.chat(
        model=MODEL,
        messages=[{"role": "user", "content": prompt}],
        format="json"
    )

    text = response['message']['content'].strip()

    # Extract token counts
    prompt_tokens = response.get('prompt_eval_count', 0)
    response_tokens = response.get('eval_count', 0)
    total_tokens = prompt_tokens + response_tokens

    # Clean up response
    if text.startswith('```'):
        text = text.split('```')[1]
        if text.startswith('json'):
            text = text[4:]
        text = text.strip()

    result = json.loads(text)
    result['tokens'] = {
        'prompt': prompt_tokens,
        'response': response_tokens,
        'total': total_tokens
    }

    return result

# Load tracker
print("=" * 60)
print("Incremental AI Analysis")
print("=" * 60)

try:
    with open('ai_analysis_tracker.json', 'r') as f:
        tracker = json.load(f)
except FileNotFoundError:
    tracker = {
        "last_analyzed_rating_id": 0,
        "last_run": None,
        "total_analyzed": 0
    }

last_id = tracker.get('last_analyzed_rating_id', 0)
print(f"\nLast analyzed rating ID: {last_id}")

# Load existing AI analysis results
try:
    with open('ai_analysis_full.json', 'r') as f:
        existing_analysis = json.load(f)
    existing_results = existing_analysis.get('results', [])
    print(f"Existing analyzed comments: {len(existing_results)}")
except FileNotFoundError:
    existing_analysis = {
        "generated_at": datetime.now().isoformat(),
        "model": MODEL,
        "total_analyzed": 0,
        "status": "in_progress",
        "token_usage": {
            "prompt_tokens": 0,
            "response_tokens": 0,
            "total_tokens": 0
        },
        "results": []
    }
    existing_results = []
    print("No existing analysis found - starting fresh")

# Query MCP for new comments
print("\nQuerying MCP for new comments...")
query = f"""
SELECT
    id,
    rating,
    comments,
    created_at,
    request_id
FROM ratings
WHERE id > {last_id}
  AND comments IS NOT NULL
  AND comments != ''
ORDER BY id ASC
"""

result = mcp_query(query)
new_comments = []

for row in result['rows']:
    # Rows are already dictionaries
    if row['rating'] is None or row['comments'] is None:
        continue  # Skip rows with no rating or no comment

    new_comments.append({
        'id': int(row['id']),
        'rating': int(row['rating']) // 10,  # Convert 10-50 to 1-5
        'comment': str(row['comments']),
        'created_at': str(row['created_at']),
        'request_id': str(row['request_id']) if row['request_id'] else None
    })

print(f"Found {len(new_comments)} new comments to analyze")

if len(new_comments) == 0:
    print("\n✅ No new comments - nothing to do!")
    print("=" * 60)
    exit(0)

# Analyze new comments
print(f"\nAnalyzing {len(new_comments)} comments with {MODEL}...")
print("This may take a while...\n")

start_time = time.time()
new_results = []
total_prompt_tokens = 0
total_response_tokens = 0
total_tokens = 0

for i, item in enumerate(new_comments, 1):
    print(f"[{i}/{len(new_comments)}] Analyzing comment ID {item['id']}...")

    comment_start = time.time()
    quality_result = score_comment_quality(item['comment'], item['rating'])
    comment_time = time.time() - comment_start

    # Track tokens
    total_prompt_tokens += quality_result['tokens']['prompt']
    total_response_tokens += quality_result['tokens']['response']
    total_tokens += quality_result['tokens']['total']

    new_results.append({
        "id": item['id'],
        "rating": item['rating'],
        "comment": item['comment'],
        "quality_score": quality_result['score'],
        "category": quality_result['category'],
        "is_actionable": quality_result['is_actionable'],
        "processing_time": comment_time,
        "created_at": item['created_at'],
        "request_id": item['request_id'],
        "tokens_quality": quality_result['tokens'],
        "insights": None,
        "tokens_insights": None
    })

    # Progress update every 10 comments
    if i % 10 == 0:
        elapsed = (time.time() - start_time) / 60
        avg_time = elapsed / i
        remaining = (len(new_comments) - i) * avg_time
        print(f"  Progress: {i}/{len(new_comments)} | Elapsed: {elapsed:.1f}m | Est. remaining: {remaining:.1f}m")

processing_time = (time.time() - start_time) / 60

# Merge with existing results
all_results = existing_results + new_results

# Update cumulative token usage
cumulative_tokens = {
    "prompt_tokens": existing_analysis['token_usage']['prompt_tokens'] + total_prompt_tokens,
    "response_tokens": existing_analysis['token_usage']['response_tokens'] + total_response_tokens,
    "total_tokens": existing_analysis['token_usage']['total_tokens'] + total_tokens,
    "avg_tokens_per_comment": (existing_analysis['token_usage']['total_tokens'] + total_tokens) / len(all_results) if len(all_results) > 0 else 0
}

# Update analysis file
updated_analysis = {
    "generated_at": existing_analysis['generated_at'],
    "last_updated": datetime.now().isoformat(),
    "model": MODEL,
    "total_analyzed": len(all_results),
    "processing_time_minutes": existing_analysis.get('processing_time_minutes', 0) + processing_time,
    "status": "completed",
    "token_usage": cumulative_tokens,
    "results": all_results
}

with open('ai_analysis_full.json', 'w') as f:
    json.dump(updated_analysis, f, indent=2)

# Update tracker
max_id = max([r['id'] for r in new_results])
tracker = {
    "last_analyzed_rating_id": max_id,
    "last_run": datetime.now().isoformat(),
    "total_analyzed": len(all_results)
}

with open('ai_analysis_tracker.json', 'w') as f:
    json.dump(tracker, f, indent=2)

# Summary
print("\n" + "=" * 60)
print("Incremental Analysis Complete!")
print("=" * 60)
print(f"\nNew comments analyzed: {len(new_results)}")
print(f"Total comments in database: {len(all_results)}")
print(f"Processing time: {processing_time:.2f} minutes")
print(f"Average time per comment: {(processing_time * 60 / len(new_results)):.1f} seconds")
print(f"\nToken usage (this run):")
print(f"  Prompt tokens: {total_prompt_tokens:,}")
print(f"  Response tokens: {total_response_tokens:,}")
print(f"  Total tokens: {total_tokens:,}")
print(f"\nCumulative token usage:")
print(f"  Total tokens: {cumulative_tokens['total_tokens']:,}")
print(f"  Avg per comment: {cumulative_tokens['avg_tokens_per_comment']:.1f}")
print(f"\nLast analyzed ID: {max_id}")
print(f"Results saved to: ai_analysis_full.json")
print(f"Tracker updated: ai_analysis_tracker.json")
print("=" * 60)
