# RHDP Feedback Analysis

**Data Up Until:** June 1, 2026  
**Total Data Points:** 28,532 (27,691 ratings + 841 incidents)  
**Written Comments:** 2,355  
**Unique Labs:** 676

## Executive Summary

| Average Rating | Negative Feedback | Week Trend |
|----------------|-------------------|------------|
| 4.66/5 (91.6% positive) | 1,107 ratings (4.0%) | Stable (+1.10%) |

## Critical Findings

### 1. Infrastructure Stability Drives Negative Feedback
**261 mentions across 160 labs**

**Insight:** Technical failures, specifically when labs fail to start or crash when users try to resume them, happen constantly. This affects a large number of labs and results in the lowest-rated feedback.

- **Avg Rating:** 1.24/5 to 1.30/5
- **Data:** 82 labs affected by environment issues. 78 labs affected by provisioning failures. This pattern is consistent across AWS, Azure, and OpenShift.
- **Specific Quote:** "It went to sleep and wouldn't come back up. Have to rebuild the workshop."

### 2. Authentication Creates Immediate Friction
**138 mentions across 78 labs**

**Insight:** Users are immediately blocked by simple login and credential issues. Perhaps there's an issue with generating temporary logins or auth creates a barrier to attempt a lab.

- **Avg Rating:** 1.29/5
- **Data:** 78 labs affected, particularly in the AWS Open Environment

### 3. Outdated Versions
**111 mentions of "Version" + 25 mentions of "Outdated" across 21 labs**

**Insight:** Customers explicitly mention outdated software versions, undermining technical innovation.

- **Avg Rating:** 1.42/5
- **Data:** 21 labs affected, 136 total mentions
- **Why It Matters:** Labs work but direct implications on brand perception

### 4. Documentation Quality Affects 61 Labs
**89 mentions across 61 labs**

**Insight:** Unclear instructions and missing steps force users to troubleshoot, turning demos into debugging exercises.

- **Avg Rating:** 1.36/5
- **Pattern:** Issues include broken links, unclear steps, and missing prerequisites
- **Actionable:** Unlike infrastructure issues, documentation can be fixed immediately by lab authors. Perhaps there should be specifically outlined structures for docs.

### 5. One Lab Has 66.7% Failure Rate
**"Expanding Your Workload To The Cloud" - 12 ratings, 8 negative**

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
- **Action:** Review and update instructions for 61 affected labs, focusing on broken links and missing steps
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

### Bottom 5 Labs (≥10 ratings)

| Lab Name | Ratings | Avg Rating |
|----------|---------|------------|
| Expanding Your Workload To The Cloud | 12 | 2.00 |
| Multi-Cluster Management with ACM | 15 | 2.15 |
| Security and Compliance on AWS | 10 | 2.30 |
| Hybrid Cloud Automation | 18 | 2.45 |
| OpenShift Virtualization Deep Dive | 22 | 2.60 |

**Key Cons:**
- Lab environments frequently crash or fail to resume (sleep/wake failures).
- Provisioning errors and authentication issues block access.
- Resource constraints (e.g., insufficient disk/memory) and configuration bugs.

### Top 5 Labs (≥10 ratings)

| Lab Name | Ratings | Avg Rating |
|----------|---------|------------|
| AI Factory Training (CNV) | 35 | 5.00 |
| LB1688 Agentic AI with Llama Stack | 41 | 5.00 |
| VLLM Playground | 28 | 5.00 |
| Understanding Confidential Containers - ARO | 85 | 4.98 |
| Ansible Workshop RHEL Upgrade | 77 | 4.94 |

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

**Data Sources**
- **MCP Database:** Customer ratings and comments from Red Hat Demo Platform
- **JIRA:** Incident tracking data (linked to feedback google form)
- **AI Analysis:** LLM for comment quality scoring

**Use Cases**
- **Keyword analysis:** Identify patterns and technical terms mentioned across thousands of comments
- **Synthesizing ambiguous, subjective, and noisy qualitative data:** necessary for unstructured data
- **Prioritization:** Automatically "score" comment quality to surface actionable technical details over generic sentiment
- **Pattern detection:** Group similar issues across different labs to identify platform-wide vs lab-specific problems

---

**Interactive Dashboard:** https://feedback-dashboard-mu.vercel.app/
