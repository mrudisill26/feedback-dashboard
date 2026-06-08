#!/usr/bin/env python3
"""
RHDP Feedback Analysis - Direct MCP Querying
Queries the MCP database directly for dashboard metrics (no CSV files)
"""
import json
import requests
import pandas as pd
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

MCP_URL = os.getenv('MCP_URL', 'https://reporting-mcp.apps.ocpv-infra01.dal12.infra.demo.redhat.com/mcp/')
MCP_TOKEN = os.getenv('MCP_BEARER_TOKEN')

if not MCP_TOKEN:
    raise ValueError("MCP_BEARER_TOKEN not found in .env file")

HEADERS = {
    "Authorization": f"Bearer {MCP_TOKEN}",
    "Accept": "application/json",
    "Content-Type": "application/json"
}

def mcp_query(sql, limit=500):
    """Execute a SQL query against MCP database"""
    payload = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {
            "name": "query",
            "arguments": {
                "sql": sql,
                "limit": limit,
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

def fetch_all_ratings(base_sql):
    """Fetch all ratings using pagination (500 row limit per request)"""
    all_rows = []
    offset = 0
    limit = 500

    while True:
        sql = f"{base_sql} OFFSET {offset}"
        print(f"   Fetching rows {offset} - {offset + limit}...")

        data = mcp_query(sql, limit=limit)
        rows = data['rows']

        if not rows:
            break

        all_rows.extend(rows)

        # If we got fewer than limit rows, we've reached the end
        if len(rows) < limit:
            break

        offset += limit

    return all_rows

print("Loading data from MCP database...")

# Define time ranges
now = datetime.now()
time_ranges = {
    'all': None,
    '30d': now - timedelta(days=30),
    '90d': now - timedelta(days=90),
    '6m': now - timedelta(days=180)
}

def analyze_time_range(range_name, cutoff_date):
    """Analyze data for a specific time range"""
    date_filter = f"AND r.created_at >= '{cutoff_date.strftime('%Y-%m-%d')}'" if cutoff_date else ""

    # Query ratings metrics with pagination - JOIN through provision_request to catalog_items
    ratings_base_sql = f"""
    SELECT
        r.rating,
        r.comments,
        r.created_at,
        r.request_id,
        ci.display_name as lab_name,
        ci.name as lab_code,
        pr.category as lab_category
    FROM ratings r
    LEFT JOIN provision_request pr ON r.request_id = pr.id
    LEFT JOIN catalog_items ci ON pr.catalog_id = ci.id
    WHERE r.created_at >= '2024-01-01'
    {date_filter}
    ORDER BY r.id ASC
    """

    print(f"      Fetching ratings for {range_name}...")
    all_ratings = fetch_all_ratings(ratings_base_sql)

    if not all_ratings:
        print(f"      No ratings found for {range_name}")
        return {
            'totalRatings': 0,
            'avgRating': 0,
            'positivePercentage': 0,
            'negativePercentage': 0,
            'ratingDistribution': {},
            'recentLowRatings': [],
            'keywords': {}
        }

    # Convert to DataFrame
    ratings_df = pd.DataFrame(all_ratings)
    print(f"      Loaded {len(ratings_df)} ratings")

    if len(ratings_df) == 0:
        return {
            'totalRatings': 0,
            'avgRating': 0,
            'positivePercentage': 0,
            'negativePercentage': 0,
            'ratingDistribution': {},
            'recentLowRatings': [],
            'keywords': {}
        }

    # Convert ratings from 10-50 scale to 1-5 scale
    ratings_df['rating_scaled'] = ratings_df['rating'] / 10

    # Basic metrics
    avg_rating = ratings_df['rating_scaled'].mean()
    total_ratings = len(ratings_df)

    # Rating distribution
    rating_dist = {
        '5 Stars': len(ratings_df[ratings_df['rating_scaled'] == 5]),
        '4 Stars': len(ratings_df[ratings_df['rating_scaled'] == 4]),
        '3 Stars': len(ratings_df[ratings_df['rating_scaled'] == 3]),
        '2 Stars': len(ratings_df[ratings_df['rating_scaled'] == 2]),
        '1 Star': len(ratings_df[ratings_df['rating_scaled'] == 1]),
    }

    # Positive/Negative percentages
    positive_pct = (len(ratings_df[ratings_df['rating_scaled'] >= 4]) / total_ratings * 100) if total_ratings > 0 else 0
    negative_pct = (len(ratings_df[ratings_df['rating_scaled'] <= 2]) / total_ratings * 100) if total_ratings > 0 else 0

    # Recent low ratings with lab names
    low_ratings_df = ratings_df[ratings_df['rating'] <= 20].head(10)
    recent_low = []
    for _, row in low_ratings_df.iterrows():
        recent_low.append({
            'date': str(row['created_at'])[:10],
            'rating': int(row['rating']) // 10,
            'comment': str(row['comments']) if pd.notna(row['comments']) else 'No comment provided',
            'requestId': str(row['request_id']) if pd.notna(row['request_id']) else 'N/A',
            'requestIdShort': str(row['request_id'])[:8] if pd.notna(row['request_id']) else 'N/A',
            'labName': str(row['lab_name']) if pd.notna(row['lab_name']) else 'Unknown Lab',
            'labCategory': str(row['lab_category']) if pd.notna(row['lab_category']) else 'N/A'
        })

    # Keyword analysis
    import re
    all_comments = ' '.join(ratings_df['comments'].dropna().astype(str)).lower()
    keywords = {
        'Provisioning': len(re.findall(r'provision', all_comments)),
        'Failures': len(re.findall(r'fail', all_comments)),
        'Errors': len(re.findall(r'error', all_comments)),
        'Version': len(re.findall(r'version', all_comments)),
        'Outdated': len(re.findall(r'outdated', all_comments)),
    }

    # Lab-level analysis - ratings by lab
    lab_stats = []
    if 'lab_name' in ratings_df.columns:
        lab_groups = ratings_df.groupby('lab_name')
        for lab_name, lab_df in lab_groups:
            if pd.isna(lab_name) or lab_name == 'None':
                continue

            lab_total = len(lab_df)
            lab_avg = lab_df['rating_scaled'].mean()
            lab_low_count = len(lab_df[lab_df['rating'] <= 20])

            # Include ALL labs (no minimum rating threshold)
            lab_stats.append({
                'labName': str(lab_name),
                'totalRatings': int(lab_total),
                'avgRating': round(float(lab_avg), 2),
                'lowRatingCount': int(lab_low_count),
                'lowRatingPct': round(float(lab_low_count / lab_total * 100), 1)
            })

        # Sort by low rating percentage descending (issue rate)
        lab_stats.sort(key=lambda x: x['lowRatingPct'], reverse=True)

    return {
        'totalRatings': int(total_ratings),
        'avgRating': round(float(avg_rating), 2),
        'positivePercentage': round(float(positive_pct), 1),
        'negativePercentage': round(float(negative_pct), 1),
        'ratingDistribution': rating_dist,
        'recentLowRatings': recent_low,
        'keywords': keywords,
        'labStats': lab_stats  # ALL labs, sorted by issue rate
    }

# Query incidents
def get_incidents_metrics(cutoff_date=None):
    """Get incident metrics from MCP"""
    date_filter = f"AND created_at >= '{cutoff_date.strftime('%Y-%m-%d')}'" if cutoff_date else ""

    incidents_base_sql = f"""
    SELECT
        status,
        resolved_at
    FROM catalog_incident
    WHERE created_at >= '2024-01-01'
    {date_filter}
    ORDER BY id ASC
    """

    print(f"      Fetching incidents...")
    all_incidents = fetch_all_ratings(incidents_base_sql)  # Reuse the same pagination function

    if not all_incidents:
        return {
            'totalIncidents': 0,
            'activeIncidents': 0,
            'incidentsByStatus': {}
        }

    incidents_df = pd.DataFrame(all_incidents)
    print(f"      Loaded {len(incidents_df)} incidents")

    total_incidents = len(incidents_df)
    active_incidents = len(incidents_df[incidents_df['resolved_at'].isna()])
    incidents_by_status = incidents_df['status'].value_counts().to_dict()

    return {
        'totalIncidents': int(total_incidents),
        'activeIncidents': int(active_incidents),
        'incidentsByStatus': {str(k): int(v) for k, v in incidents_by_status.items()}
    }

# Load JIRA data from CSV (not in MCP)
print("Loading JIRA data from CSV...")
jira_requests = pd.read_csv('data/rhdp_feedback_export.csv')
requests_by_status = jira_requests['Status'].value_counts().to_dict()

# Analyze all time ranges
print("\nAnalyzing metrics...")
results = {}
for range_name, cutoff_date in time_ranges.items():
    print(f"  - {range_name}")
    metrics = analyze_time_range(range_name, cutoff_date)
    incidents_metrics = get_incidents_metrics(cutoff_date)

    results[range_name] = {
        **metrics,
        **incidents_metrics,
        'totalRequests': len(jira_requests),
        'requestsByStatus': {str(k): int(v) for k, v in requests_by_status.items()}
    }

# Calculate trends
print("\nCalculating trends...")

def calculate_trend(period_name, current_days, previous_days):
    """Calculate trend for a given period"""
    now = datetime.now()

    # Define date ranges
    current_end = now
    current_start = now - timedelta(days=current_days)
    previous_end = current_start
    previous_start = previous_end - timedelta(days=previous_days)

    # Query current period
    current_sql = f"""
    SELECT rating
    FROM ratings
    WHERE created_at >= '{current_start.strftime('%Y-%m-%d')}'
      AND created_at < '{current_end.strftime('%Y-%m-%d')}'
    ORDER BY id ASC
    """

    # Query previous period
    previous_sql = f"""
    SELECT rating
    FROM ratings
    WHERE created_at >= '{previous_start.strftime('%Y-%m-%d')}'
      AND created_at < '{previous_end.strftime('%Y-%m-%d')}'
    ORDER BY id ASC
    """

    print(f"   Fetching {period_name} trend data...")
    current_ratings = fetch_all_ratings(current_sql)
    previous_ratings = fetch_all_ratings(previous_sql)

    if not current_ratings and not previous_ratings:
        return {
            'current': {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0},
            'previous': {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0},
            'currentAvg': 0,
            'previousAvg': 0,
            'change': 0,
            'direction': 'stable',
            'currentCount': 0,
            'previousCount': 0
        }

    # Convert to DataFrames
    current_df = pd.DataFrame(current_ratings) if current_ratings else pd.DataFrame()
    previous_df = pd.DataFrame(previous_ratings) if previous_ratings else pd.DataFrame()

    # Scale ratings from 10-50 to 1-5
    if len(current_df) > 0:
        current_df['rating_scaled'] = current_df['rating'] / 10
    if len(previous_df) > 0:
        previous_df['rating_scaled'] = previous_df['rating'] / 10

    # Calculate distribution percentages
    def get_distribution(df):
        if len(df) == 0:
            return {'1': 0, '2': 0, '3': 0, '4': 0, '5': 0}

        total = len(df)
        return {
            '1': round(len(df[df['rating_scaled'] == 1]) / total * 100, 1),
            '2': round(len(df[df['rating_scaled'] == 2]) / total * 100, 1),
            '3': round(len(df[df['rating_scaled'] == 3]) / total * 100, 1),
            '4': round(len(df[df['rating_scaled'] == 4]) / total * 100, 1),
            '5': round(len(df[df['rating_scaled'] == 5]) / total * 100, 1),
        }

    current_dist = get_distribution(current_df)
    previous_dist = get_distribution(previous_df)

    # Calculate averages
    current_avg = float(current_df['rating_scaled'].mean()) if len(current_df) > 0 else 0
    previous_avg = float(previous_df['rating_scaled'].mean()) if len(previous_df) > 0 else 0

    # Calculate change percentage
    if previous_avg > 0:
        change = ((current_avg - previous_avg) / previous_avg) * 100
    else:
        change = 0

    # Determine direction
    if abs(change) < 2:  # Less than 2% change is considered stable
        direction = 'stable'
    elif change > 0:
        direction = 'improving'
    else:
        direction = 'declining'

    return {
        'current': current_dist,
        'previous': previous_dist,
        'currentAvg': round(current_avg, 2),
        'previousAvg': round(previous_avg, 2),
        'change': round(change, 1),
        'direction': direction,
        'currentCount': len(current_df),
        'previousCount': len(previous_df)
    }

# Calculate trends for different periods
trends = {
    'week': calculate_trend('week', 7, 7),
    'month': calculate_trend('month', 30, 30),
    'year': calculate_trend('6-month', 180, 180)
}

# Detect platform-wide issues
print("\nDetecting platform-wide issues...")

def detect_platform_issues(time_range_name):
    """Detect issues that affect multiple labs (platform-wide problems)"""
    cutoff_date = time_ranges[time_range_name]
    date_filter = f"AND r.created_at >= '{cutoff_date.strftime('%Y-%m-%d')}'" if cutoff_date else ""

    # Fetch low ratings with lab names
    sql = f"""
    SELECT
        r.rating,
        r.comments,
        r.created_at,
        ci.display_name as lab_name
    FROM ratings r
    LEFT JOIN provision_request pr ON r.request_id = pr.id
    LEFT JOIN catalog_items ci ON pr.catalog_id = ci.id
    WHERE r.created_at >= '2024-01-01'
    {date_filter}
    AND r.rating <= 20
    AND r.comments IS NOT NULL
    ORDER BY r.id ASC
    """

    print(f"   Analyzing low ratings for {time_range_name}...")
    all_rows = fetch_all_ratings(sql)

    if not all_rows:
        return []

    df = pd.DataFrame(all_rows)

    # Define issue patterns to detect
    issue_patterns = {
        'Provisioning Failed': r'provision|provisionning|deploy|deployment|failed to provision',
        'Timeout/Slow': r'timeout|timed out|slow|taking too long|never finished',
        'Access/Login Issues': r'login|access|credential|password|ssh|authentication|sso',
        'Version Outdated': r'outdated|old version|deprecated|upgrade|update needed',
        'Network/Connectivity': r'network|connectivity|connection|unreachable|cannot connect',
        'Missing Resources': r'not found|missing|unavailable|no available|resource',
        'Instructions/Documentation': r'instruction|unclear|confusing|documentation|guide|steps',
        'Environment Issues': r'environment|config|configuration|setup|not working'
    }

    platform_issues = []
    import re

    for pattern_name, pattern_regex in issue_patterns.items():
        # Find all comments matching this pattern
        matches = df[df['comments'].str.contains(pattern_regex, case=False, na=False, regex=True)]

        if len(matches) == 0:
            continue

        # Count unique labs affected
        affected_labs = matches['lab_name'].dropna().unique()
        affected_lab_count = len(affected_labs)

        # Only include if it affects multiple labs (platform-wide)
        if affected_lab_count >= 3:
            avg_rating = matches['rating'].mean() / 10  # Scale to 1-5

            # Get detailed feedback by lab
            lab_feedback = []
            for lab_name in affected_labs:
                lab_matches = matches[matches['lab_name'] == lab_name]
                lab_comments = []
                for _, row in lab_matches.head(5).iterrows():  # Top 5 comments per lab
                    lab_comments.append({
                        'comment': str(row['comments'])[:200],  # Truncate long comments
                        'rating': int(row['rating']) // 10,
                        'date': str(row['created_at'])[:10] if pd.notna(row['created_at']) else 'N/A'
                    })

                lab_feedback.append({
                    'labName': str(lab_name),
                    'count': int(len(lab_matches)),
                    'avgRating': round(float(lab_matches['rating'].mean() / 10), 2),
                    'comments': lab_comments
                })

            # Sort labs by count descending
            lab_feedback.sort(key=lambda x: x['count'], reverse=True)

            platform_issues.append({
                'pattern': pattern_name,
                'totalMentions': int(len(matches)),
                'affectedLabCount': int(affected_lab_count),
                'avgRating': round(float(avg_rating), 2),
                'labFeedback': lab_feedback  # Detailed feedback by lab
            })

    # Sort by number of affected labs descending
    platform_issues.sort(key=lambda x: x['affectedLabCount'], reverse=True)

    return platform_issues

platform_issues = detect_platform_issues('all')
print(f"   Found {len(platform_issues)} platform-wide issue patterns")

# Calculate Platform Health Score
print("\nCalculating Platform Health Score...")

def calculate_health_score():
    """Calculate overall platform health score (0-100)"""
    current = results['all']
    week_trend = trends['week']

    # Component 1: Average Rating (0-40 points)
    # 5.0 rating = 40 points, 1.0 rating = 0 points
    rating_score = ((current['avgRating'] - 1) / 4) * 40

    # Component 2: Incident Rate (0-30 points)
    # 0% active incidents = 30 points, 100% active = 0 points
    if current['totalIncidents'] > 0:
        incident_rate = current['activeIncidents'] / current['totalIncidents']
        incident_score = (1 - incident_rate) * 30
    else:
        incident_score = 30

    # Component 3: Week Trend (0-20 points)
    # Improving trend = +20, stable = +10, declining = 0
    if week_trend['direction'] == 'improving':
        trend_score = 20
    elif week_trend['direction'] == 'stable':
        trend_score = 10
    else:
        trend_score = 0

    # Component 4: Issue Rate (0-10 points)
    # Low negative percentage = 10 points
    if current['totalRatings'] > 0:
        issue_rate = current['negativePercentage'] / 100
        issue_score = (1 - issue_rate) * 10
    else:
        issue_score = 10

    total_score = rating_score + incident_score + trend_score + issue_score

    return {
        'overall': round(total_score, 1),
        'components': {
            'rating': round(rating_score, 1),
            'incidents': round(incident_score, 1),
            'trend': round(trend_score, 1),
            'issueRate': round(issue_score, 1)
        },
        'weekChange': week_trend['change']
    }

health_score = calculate_health_score()
print(f"   Platform Health Score: {health_score['overall']}/100")

# Generate Top Priorities
print("\nGenerating Top Priorities...")

def generate_priorities():
    """Auto-generate top 3 action items"""
    priorities = []

    # Priority 1: Critical platform-wide issues (>50 labs affected)
    critical_platform = [p for p in platform_issues if p['affectedLabCount'] >= 50]
    for issue in critical_platform[:1]:  # Top 1 critical platform issue
        priorities.append({
            'severity': 'CRITICAL',
            'title': f"{issue['pattern']} affecting {issue['affectedLabCount']} labs",
            'owner': 'Infrastructure Team',
            'type': 'platform',
            'affectedCount': issue['affectedLabCount']
        })

    # Priority 2: High-issue labs (>50% issue rate, >10 ratings)
    high_issue_labs = [lab for lab in results['all']['labStats']
                       if lab['lowRatingPct'] > 50 and lab['totalRatings'] >= 10]
    if high_issue_labs:
        top_lab = high_issue_labs[0]
        priorities.append({
            'severity': 'HIGH',
            'title': f'"{top_lab["labName"]}" has {top_lab["lowRatingPct"]}% issue rate',
            'owner': 'Lab Author',
            'type': 'lab',
            'affectedCount': top_lab['totalRatings']
        })

    # Priority 3: Moderate platform issues or trending down
    if len(critical_platform) < len(platform_issues):
        moderate_issues = [p for p in platform_issues if 20 <= p['affectedLabCount'] < 50]
        if moderate_issues:
            issue = moderate_issues[0]
            priorities.append({
                'severity': 'MEDIUM',
                'title': f"{issue['pattern']} affecting {issue['affectedLabCount']} labs",
                'owner': 'Platform Team',
                'type': 'platform',
                'affectedCount': issue['affectedLabCount']
            })

    # If declining trend, add as priority
    if trends['week']['direction'] == 'declining' and len(priorities) < 3:
        priorities.append({
            'severity': 'MEDIUM',
            'title': f'Weekly trend declining ({trends["week"]["change"]:+.1f}%)',
            'owner': 'Management Review',
            'type': 'trend',
            'affectedCount': trends['week']['currentCount']
        })

    return priorities[:3]  # Top 3 only

priorities = generate_priorities()
print(f"   Generated {len(priorities)} priorities")

# Export to JSON
output = {
    'generated_at': datetime.now().isoformat(),
    'data_source': 'MCP Database (live query)',
    'metrics': results,
    'trends': trends,
    'platformIssues': platform_issues,
    'healthScore': health_score,
    'priorities': priorities
}

output_file = 'dashboard/public/data/analysis.json'
with open(output_file, 'w') as f:
    json.dump(output, f, indent=2)

print(f"\n✅ Analysis complete! Exported to {output_file}")
print(f"   Total ratings: {results['all']['totalRatings']}")
print(f"   Average rating: {results['all']['avgRating']:.2f}/5")
print(f"   Active incidents: {results['all']['activeIncidents']}")
