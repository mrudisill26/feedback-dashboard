#!/usr/bin/env python3
"""
Documentation Link Checker
Scans lab documentation for broken links and reports them
"""
import requests
import re
from urllib.parse import urlparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import time
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

MCP_URL = os.getenv('MCP_URL', 'https://reporting-mcp.apps.ocpv-infra01.dal12.infra.demo.redhat.com/mcp/')
MCP_TOKEN = os.getenv('MCP_BEARER_TOKEN')

if not MCP_TOKEN:
    raise ValueError("MCP_BEARER_TOKEN not found in .env file")

HEADERS = {
    'Authorization': f'Bearer {MCP_TOKEN}',
    'Accept': 'application/json',
    'Content-Type': 'application/json'
}

def mcp_query(sql):
    """Execute SQL query against MCP database"""
    payload = {
        'jsonrpc': '2.0',
        'id': 1,
        'method': 'tools/call',
        'params': {
            'name': 'query',
            'arguments': {
                'sql': sql,
                'limit': 500,
                'output_format': 'json'
            }
        }
    }
    response = requests.post(MCP_URL, headers=HEADERS, json=payload)
    result = response.json()
    import json
    content_text = result['result']['content'][0]['text']
    return json.loads(content_text)

def extract_urls(text):
    """Extract URLs from text"""
    if not text:
        return []
    # Match http/https URLs
    url_pattern = r'https?://[^\s<>"{}|\\^`\[\]]+'
    return re.findall(url_pattern, text)

def check_url(url, timeout=10):
    """Check if URL is accessible"""
    try:
        response = requests.head(url, timeout=timeout, allow_redirects=True)
        if response.status_code >= 400:
            return {'url': url, 'status': response.status_code, 'broken': True}
        return {'url': url, 'status': response.status_code, 'broken': False}
    except requests.exceptions.Timeout:
        return {'url': url, 'status': 'TIMEOUT', 'broken': True}
    except requests.exceptions.RequestException as e:
        return {'url': url, 'status': str(e)[:50], 'broken': True}

def get_labs_with_doc_issues():
    """Get labs with documentation-related negative feedback"""
    sql = """
    SELECT
        ci.display_name as lab_name,
        ci.name as lab_code,
        r.comments,
        r.rating,
        r.created_at
    FROM ratings r
    LEFT JOIN provision_request pr ON r.request_id = pr.id
    LEFT JOIN catalog_items ci ON pr.catalog_id = ci.id
    WHERE r.created_at >= '2024-01-01'
        AND r.rating <= 40
        AND (
            LOWER(r.comments) LIKE '%link%'
            OR LOWER(r.comments) LIKE '%documentation%'
            OR LOWER(r.comments) LIKE '%instructions%'
            OR LOWER(r.comments) LIKE '%step%'
            OR LOWER(r.comments) LIKE '%broken%'
            OR LOWER(r.comments) LIKE '%missing%'
        )
        AND ci.display_name IS NOT NULL
        AND r.comments IS NOT NULL
        AND r.comments != ''
    ORDER BY r.created_at DESC
    """
    return mcp_query(sql)

def main():
    print("=" * 80)
    print("RHDP Documentation Link Checker")
    print("=" * 80)
    print()

    # Get labs with documentation issues
    print("Fetching labs with documentation complaints...")
    data = get_labs_with_doc_issues()
    comments = data['rows']
    print(f"Found {len(comments)} comments mentioning documentation issues\n")

    # Extract all URLs from comments
    url_to_labs = {}  # Track which labs mention which URLs
    for comment in comments:
        urls = extract_urls(comment['comments'])
        for url in urls:
            if url not in url_to_labs:
                url_to_labs[url] = []
            url_to_labs[url].append({
                'lab': comment['lab_name'],
                'rating': comment['rating'],
                'date': comment['created_at'][:10]
            })

    if not url_to_labs:
        print("No URLs found in documentation-related comments.")
        return

    print(f"Found {len(url_to_labs)} unique URLs in documentation complaints")
    print("Checking link status (this may take a minute)...\n")

    # Check URLs concurrently
    broken_links = []
    with ThreadPoolExecutor(max_workers=10) as executor:
        future_to_url = {executor.submit(check_url, url): url for url in url_to_labs.keys()}

        for future in as_completed(future_to_url):
            result = future.result()
            if result['broken']:
                result['mentioned_in'] = url_to_labs[result['url']]
                broken_links.append(result)

    # Report results
    print("=" * 80)
    print(f"BROKEN LINKS REPORT - Found {len(broken_links)} broken URLs")
    print("=" * 80)
    print()

    if broken_links:
        for i, link in enumerate(broken_links, 1):
            print(f"{i}. URL: {link['url']}")
            print(f"   Status: {link['status']}")
            print(f"   Mentioned in {len(link['mentioned_in'])} comment(s):")
            for mention in link['mentioned_in'][:3]:  # Show first 3 mentions
                print(f"     - {mention['lab']} (rating: {mention['rating']}/100, {mention['date']})")
            if len(link['mentioned_in']) > 3:
                print(f"     ... and {len(link['mentioned_in']) - 3} more")
            print()
    else:
        print("✓ All URLs in documentation complaints are accessible!")

    # Summary stats
    working_count = len(url_to_labs) - len(broken_links)
    print("=" * 80)
    print("SUMMARY")
    print("=" * 80)
    print(f"Total URLs checked: {len(url_to_labs)}")
    print(f"Broken links: {len(broken_links)}")
    print(f"Working links: {working_count}")
    print(f"Success rate: {working_count/len(url_to_labs)*100:.1f}%")

if __name__ == '__main__':
    main()
