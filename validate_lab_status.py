#!/usr/bin/env python3
"""
Lab Status Validator - Cross-reference MCP Database with AgnosticV GitHub
Uses both MCP database and GitHub to determine true lab retirement status

SETUP REQUIRED:
1. GitHub MCP server configured in ~/.claude/mcp_server_config.json
2. Babylon MCP server configured (if needed)
3. Mapping between catalog_items.name and AgnosticV directory paths

TODO: Fill in the following once you have the prompt tomorrow:
- GitHub MCP connection details
- AgnosticV repo path mapping
- Babylon MCP connection (if needed)
"""

import requests
import json
import os
from dotenv import load_dotenv

load_dotenv()

MCP_URL = os.getenv('MCP_URL')
MCP_TOKEN = os.getenv('MCP_BEARER_TOKEN')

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
    content_text = result['result']['content'][0]['text']
    return json.loads(content_text)

def check_agnosticv_exists(catalog_item_name):
    """
    Check if lab directory exists in AgnosticV GitHub repo

    TODO: Implement GitHub MCP call here
    Args:
        catalog_item_name: The name field from catalog_items table
    Returns:
        True if directory exists, False if deleted/retired
    """
    # TODO: Add GitHub MCP query once available
    # Example pseudocode:
    # github_mcp_query(repo="redhat-cop/agnosticd", path=f"ansible/configs/{catalog_item_name}")
    pass

def validate_all_labs():
    """
    Cross-reference all labs in MCP database with AgnosticV
    Identifies labs that MCP thinks are active but AgnosticV shows as deleted
    """

    # Get all labs from MCP
    sql = '''
    SELECT
        id,
        name,
        display_name,
        status,
        deleted_at
    FROM catalog_items
    WHERE status = 'active'
    ORDER BY display_name
    '''

    print("=" * 80)
    print("LAB STATUS VALIDATION - MCP vs AgnosticV")
    print("=" * 80)
    print()

    labs = mcp_query(sql)

    mismatches = []

    for lab in labs['rows']:
        # TODO: Once GitHub MCP is available, uncomment:
        # agv_exists = check_agnosticv_exists(lab['name'])
        #
        # if not agv_exists:
        #     mismatches.append({
        #         'display_name': lab['display_name'],
        #         'name': lab['name'],
        #         'mcp_status': lab['status'],
        #         'agv_status': 'DELETED'
        #     })
        pass

    # TODO: Print results once implemented
    # if mismatches:
    #     print(f"⚠️  Found {len(mismatches)} labs marked active in MCP but deleted in AgnosticV:")
    #     for lab in mismatches:
    #         print(f"   - {lab['display_name']} ({lab['name']})")

    print("TODO: Implement GitHub MCP connection")
    print("Waiting for prompt with:")
    print("  1. GitHub MCP server setup")
    print("  2. AgnosticV path mapping")
    print("  3. Babylon MCP details (if needed)")

if __name__ == '__main__':
    validate_all_labs()
