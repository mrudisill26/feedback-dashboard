# RHDP Feedback Analysis

**Data Period:** January 1, 2024 - June 9, 2026 (Latest: June 9, 2026 13:02)  
**Total Ratings:** 28,091  
**Written Comments:** 2,424  
**Unique Labs (All):** 676  

**Active Labs Only (Actionable Data):**  
**Total Ratings:** 26,261 (93.5%)  
**Written Comments:** 2,189 (90.3%)  
**Unique Active Labs:** 633  

*Note: 6.5% of feedback (1,830 ratings, 235 comments) is from retired/removed labs and is not actionable.*

## Executive Summary

### Feedback Volume

| Month | 2024 | 2025 | 2026 |
|-------|------|------|------|
| Jan | 685 (12.4%) | 646 (7.9%) | 1,233 (3.2%) |
| Feb | 754 (14.1%) | 567 (9.7%) | 1,415 (5.2%) |
| Mar | 936 (12.0%) | 825 (11.2%) | 1,889 (4.4%) |
| Apr | 1,005 (12.1%) | 718 (13.5%) | 1,412 (5.0%) |
| May | 925 (11.5%) | 753 (12.5%) | 1,765 (3.9%) |
| Jun | 957 (13.6%) | 679 (12.1%) | 386 (5.7%) |
| Jul | 876 (11.9%) | 603 (10.9%) | — |
| Aug | 854 (10.0%) | 612 (10.0%) | — |
| Sep | 973 (8.5%) | 915 (11.0%) | — |
| Oct | 886 (10.4%) | 1,110 (8.6%) | — |
| Nov | 734 (10.9%) | 1,045 (6.7%) | — |
| Dec | 595 (8.2%) | 1,284 (3.8%) | — |
| **Year Total** | **10,180 (11.1%)** | **9,757 (9.5%)** | **8,100 (4.4%)** |

*Format: Total Ratings (Comment Rate)*

**Key Trend:** Comment rate has declined from ~12-14% (early 2024) to ~4-5% (2026), while total rating volume has increased. This suggests either improved user experience (fewer complaints) or survey fatigue.

| Average Rating | Negative Feedback | Week Trend |
|----------------|-------------------|------------|
| 4.66/5 (91.6% positive) | 1,107 ratings (4.0%) | Stable (+1.10%) |

## Critical Findings

*All findings below are for **active labs only** - retired lab feedback has been filtered out.*

### 1. Infrastructure Stability Drives Negative Feedback
**487 mentions across 169 active labs**

**Insight:** Technical failures, specifically when labs fail to start or crash when users try to resume them, happen constantly. This affects a large number of labs and results in the lowest-rated feedback.

- **Scope:** Keywords include crash, fail, sleep, wake, provision, environment, down, start
- **Data:** This pattern is consistent across AWS, Azure, and OpenShift environments.
- **Specific Quote:** "It went to sleep and wouldn't come back up. Have to rebuild the workshop."

**Labs with High Infrastructure Complaint Rate:**
1. MLOps with Red Hat OpenShift Data Science (14.3% - 4/28 ratings)
2. Automation SSP Global Demo (13.6% - 3/22 ratings)
3. Ansible Automation Platform on Azure (13.2% - 7/53 ratings)
4. LB1054: Unleashing The Power of Image Mode for RHEL (13.0% - 3/23 ratings)
5. Introduction to AI-Driven Ansible Automation (11.4% - 5/44 ratings)

### 2. Authentication Creates Immediate Friction
**110 mentions across 69 active labs**

**Insight:** Users are immediately blocked by simple login and credential issues. Perhaps there's an issue with generating temporary logins or auth creates a barrier to attempt a lab.

- **Scope:** Keywords include auth, login, credential, password
- **Data:** 69 active labs affected

**Labs with High Authentication Complaint Rate:**
1. OpenShift AIO (Equinix Metal) with OpenShift Virtualization Lab (17.9% - 7/39 ratings)
2. Modernize Existing Applications (14.3% - 3/21 ratings)
3. MicroShift Red Hat Device Edge (8.7% - 2/23 ratings)

**Action Item:** Perhaps add automated credential validation to provisioning workflow. Test generated credentials actually work before making a lab public. Start with OpenShift AIO/Equinix Metal (17.9% failure rate) then roll out for all other labs already published. Have procedure in place for new labs pre-production.

### 3. Outdated Versions
**126 mentions across 86 active labs**

**Insight:** Customers explicitly mention outdated software versions, undermining technical innovation.

- **Scope:** Keywords include version, outdated, old
- **Data:** 86 active labs affected
- **Why It Matters:** Labs work but direct implications on brand perception

**Labs with Highest "Outdated Version" Complaint Rate** (minimum 10 ratings):
1. Advanced Cluster Management Hands On Application Lifecycle (30.0% - 6/20 ratings, avg 2.2/10)
2. OpenShift 4 on Azure Self-Managed (27.3% - 3/11 ratings, avg 1.3/10)
3. The Open Hybrid Cloud Demo (18.8% - 3/16 ratings, avg 4.0/10)
4. Securing the Software Supply Chain - Image Signing (15.4% - 2/13 ratings, avg 2.5/10)
5. IBM with RHOIC Open Environment (12.5% - 2/16 ratings, avg 1.5/10)

### 4. Documentation Quality Affects 105 Active Labs
**181 mentions across 105 active labs**

**Insight:** Unclear instructions and missing steps force users to troubleshoot, turning demos into debugging exercises.

- **Scope:** Keywords include documentation, instructions, link, step
- **Pattern:** Issues include broken links, unclear steps, and missing prerequisites
- **Actionable:** Unlike infrastructure issues, documentation can be fixed immediately by lab authors. Perhaps there should be specifically outlined structures for docs.

**Action Items:**
- Audit current escalation process with support team: documentation feedback → lab author notification workflow
- Create documentation quality checklist/template for lab authors (clear steps, working links, prerequisite callouts)
- Consider automated link checker in CI/CD pipeline to catch broken links before deployment

### 5. Lowest-Rated Lab Still Active
**"Expanding Your Workload To The Cloud" - 12 ratings, avg 1.0/5 (20/100)**

This lab remains the poorest performing active lab and should be prioritized for immediate remediation or retirement.

## Recommendations

**Infrastructure: Stabilize Environment**
- **Action:** Automatically fix labs that crash or won't wake up, and make sure new labs start reliably.
- **Success metric:** Reduce environment-related negative feedback by 50% (261 mentions).

**Platform Team: Audit, System Bugs**
- **Action:** Thoroughly check and repair the system that creates user credentials for AWS/Azure environments.
- **Success metric:** Achieve zero authentication failures in provisioning logs within x days

**Content Team: Establish version update process**
- **Action:** Create **quarterly** review process to update software versions in all labs
- **Success Metric:** All labs running software released within last 12 months

**Lab Authors: Documentation**
- **Action:** Review and update instructions for 61 affected labs, focusing on broken links and missing steps. Perhaps easy fix is a script (query MCP db for comments about broken links → extract all urls using regex → check if link works) or get an agent to do the lab as if a person were to.
- **Success Metric:** Reduce documentation-related negative feedback by x%
- **★ Set a goal rating for currently lowly rated labs (track progress over time after iterations are pushed)**

## Time Analysis

| Period | Current | Previous | Change |
|--------|---------|----------|--------|
| Week | 4.71 | 4.66 | +1.10% |
| Month | 4.70 | 4.66 | +1.00% |
| 6-Month | 4.68 | 4.67 | +0.20% |

**Ratings are up but not by a novel amount**

## Lab Performance Extremes

### Bottom 5 Labs (Active Only, ≥10 ratings)

| Lab Name | Ratings | Avg Rating (Out of 5) | Status |
|----------|---------|------------------------|--------|
| Expanding Your Workload To The Cloud | 12 | 1.00 | ⚠️ CRITICAL |
| Modernize Existing Applications | 21 | 1.48 | Active |
| LAB 18: Composer AI and building Productivity Apps | 14 | 1.61 | Active |
| Day in the Life Streaming | 16 | 1.69 | Active |
| IBM with RHOIC Open Environment | 16 | 1.69 | Active |

**Key Cons:**
- Lab environments frequently crash or fail to resume (sleep/wake failures).
- Provisioning errors and authentication issues block access.
- Resource constraints (e.g., insufficient disk/memory) and configuration bugs.

### Top 5 Labs

| Lab Name | Unique Users | Ratings | Avg Rating | Usage Rank |
|----------|--------------|---------|------------|------------|
| AI Factory Training (CNV) | 18 | 35 | 5.00 | Top 42% |
| LB1688 Agentic AI with Llama Stack | 19 | 41 | 5.00 | Top 42% |
| VLLM Playground | 22 | 32 | 5.00 | Top 40% |
| Understanding Confidential Containers - ARO | 90 | 85 | 4.98 | Top 21% |
| Ansible Workshop RHEL Upgrade | 172 | 77 | 4.94 | Top 13% |

**Key Pros:**
- Infrastructure is stable: no provisioning or sleep/wake failures reported.
- Clear documentation and well-structured content are present.
- Labs run reliably for customer demos.

## AI Analysis Quality Filter

**Of 2,355 comments analyzed:**
- **27.7% (652) are high-value actionable feedback**
  - Top feedback provides specific technical details (file system sizes, error messages)
  - Ex: "It went to sleep and wouldn't come back up. Have to rebuild the workshop."; "root fs '/' is a overlay device with only 33M... ValueError: Too large swap space."
- **44.8% (1,054) are noise (null or generic)**

**Data Sources:**
- **MCP Database:** Customer ratings and comments from Red Hat Demo Platform
- **JIRA:** Incident tracking data (linked to feedback google form)
- **AI Analysis:** LLM for comment quality scoring

**Future:**
- Emails, Slackbot for #forum-demo-redhat-com

**Use Cases:**
- **Keyword analysis:** Identify patterns and technical terms mentioned across thousands of comments
- **Synthesizing ambiguous, subjective, and noisy qualitative data:** necessary for unstructured data
- **Prioritization:** Automatically "score" comment quality to surface actionable technical details over generic sentiment
- **Pattern detection:** Group similar issues across different labs to identify platform-wide vs lab-specific problems
- **Make data actionable:** Superset is dense, slow, and purely numerical
