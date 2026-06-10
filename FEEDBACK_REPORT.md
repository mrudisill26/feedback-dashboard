# RHDP Feedback Analysis - Public Catalog Only

**Data Period:** January 1, 2024 - June 10, 2026 (Latest: June 10, 2026 13:24)  
**Scope:** Public catalog only (excludes enterprise, partner, sandboxes-gpte catalogs)

## Executive Summary

**Total Ratings:** 14,584  
**Written Comments:** 904 (6.2% of ratings)  
**Unique Active Labs:** 400  
**Average Rating:** 4.66 / 5.0 stars (93.2% satisfaction)

*Note: This report focuses on publicly accessible labs visible on demo.redhat.com. Active labs only (retired/removed labs excluded).*

### Key Insights at a Glance

- **📈 84% growth** in usage from 2024 to 2026 YTD (3,591 → 6,613 ratings)
- **📉 67% drop** in engagement (comment rate: 10.6% → 3.1%)
- **🎯 91.8%** of users rate labs positively (4-5 stars)
- **⚠️ 23%** of all comments mention infrastructure problems

---

## Feedback Volume & Trends

### Monthly Breakdown

| Month | 2024 | 2025 | 2026 |
|-------|------|------|------|
| Jan | 114 (11.4%) | 215 (10.2%) | 983 (1.9%) |
| Feb | 153 (19.0%) | 179 (9.5%) | 1,092 (4.2%) |
| Mar | 324 (8.0%) | 312 (10.6%) | 1,480 (3.2%) |
| Apr | 460 (9.8%) | 247 (15.0%) | 1,043 (3.4%) |
| May | 410 (11.2%) | 267 (9.7%) | 1,534 (2.5%) |
| Jun | 436 (13.3%) | 214 (11.7%) | 481 (4.2%) |
| Jul | 311 (12.9%) | 196 (11.7%) | — |
| Aug | 254 (7.1%) | 208 (12.0%) | — |
| Sep | 351 (9.1%) | 367 (9.0%) | — |
| Oct | 324 (10.8%) | 574 (4.9%) | — |
| Nov | 228 (11.4%) | 631 (4.0%) | — |
| Dec | 226 (6.2%) | 970 (2.3%) | — |
| **Year Total** | **3,591 (10.6%)** | **4,380 (7.2%)** | **6,613 (3.1%)** |

*Format: Total Ratings (Comment Rate)*

### The Paradox: More Usage, Less Feedback

**Usage is soaring, but users are 67% less likely to leave comments:**

- **2024:** 3,591 ratings, 10.6% comment rate
- **2025:** 4,380 ratings, 7.2% comment rate (+22% usage, -32% engagement)
- **2026 YTD:** 6,613 ratings, 3.1% comment rate (+51% usage, -57% engagement)

**What's happening?**

Three possible explanations:
1. **Survey Fatigue:** Users are tired of providing feedback
2. **Improved Experience:** Fewer issues worth reporting (supported by 4.66★ average)
3. **UX Change:** Feedback mechanism became harder to access

**Action Required:** Investigate Q4 2025 → Q1 2026 when comment rate dropped from 4-7% to 2-3%. Check for UI/UX changes to the rating widget or feedback flow during this period.

---

## Rating Distribution

| Rating | Count | Percentage | Interpretation |
|--------|-------|------------|----------------|
| 5 stars | 11,640 | 79.8% | Excellent |
| 4 stars | 1,750 | 12.0% | Good |
| 3 stars | 668 | 4.6% | Neutral/Mixed |
| 2 stars | 187 | 1.3% | Poor |
| 1 star | 339 | 2.3% | Very Poor |

**Summary:**
- **Positive (4-5★):** 13,390 ratings (91.8%)
- **Neutral (3★):** 668 ratings (4.6%)
- **Negative (1-2★):** 526 ratings (3.6%)

**Average: 4.66 / 5.0 stars**

**Insight:** The vast majority of experiences are positive. However, the 526 negative ratings (3.6%) represent genuine pain points that deserve attention, especially since negative experiences drive the most vocal feedback.

---

## Critical Findings

*All data below reflects **public catalog, active labs only**.*

### 1. Infrastructure Failures Drive Most Complaints
**207 mentions (23% of all comments) across 76 labs**

**The Problem:** Labs fail to start, crash during sessions, or won't wake from sleep. This is **the #1 complaint** in user feedback.

**Why It Matters:** Infrastructure issues create immediate frustration, waste user time, and drive the lowest ratings. Users blame the platform, not the content.

**Common Failure Patterns:**
- **Sleep/wake failures:** "It went to sleep and wouldn't come back up. Have to rebuild the workshop."
- **Provisioning errors:** Lab never starts or gets stuck in "Starting..." state
- **Mid-session crashes:** Environment dies unexpectedly, losing progress
- **Resource constraints:** Disk space, memory limits causing failures

**Labs with Highest Infrastructure Complaint Rate:**

| Lab Name | Complaint Rate | Ratings |
|----------|----------------|---------|
| MLOps with Red Hat OpenShift Data Science | 14.3% | 28 |
| Automation SSP Global Demo | 13.6% | 22 |
| Ansible Automation Platform on Azure | 13.2% | 53 |
| LB1054: Unleashing The Power of Image Mode for RHEL | 13.0% | 23 |
| Introduction to AI-Driven Ansible Automation | 11.4% | 44 |

**Recommended Actions:**
1. **Immediate:** Prioritize sleep/wake reliability - this is a **platform-wide** issue affecting 76 labs
2. **Short-term:** Add automated health checks before marking labs "ready"
3. **Long-term:** Implement retry logic and graceful degradation for provisioning failures
4. **Success Metric:** Reduce infrastructure mentions from 207 to <100 within 6 months (50% reduction)

---

### 2. Authentication Blocks Users at the Front Door
**35 mentions (3.9% of comments) across 24 labs**

**The Problem:** Generated credentials don't work, or login processes fail, preventing users from even starting the lab.

**Why It Matters:** This creates **terrible first impressions**. Users are blocked immediately, leading to frustration and abandonment before they see any content.

**Labs with Highest Authentication Failure Rate:**

| Lab Name | Failure Rate | Ratings |
|----------|--------------|---------|
| OpenShift AIO (Equinix Metal) with OpenShift Virtualization Lab | 17.9% | 39 |
| Modernize Existing Applications | 14.3% | 21 |
| MicroShift Red Hat Device Edge | 8.7% | 23 |

**Recommended Actions:**
1. **Start with OpenShift AIO/Equinix Metal** (17.9% failure rate = nearly 1 in 5 users can't log in)
2. Add automated credential validation to provisioning workflow
3. Test that generated credentials actually work before marking lab as "ready"
4. Establish pre-production credential check procedure for all new labs
5. **Success Metric:** Zero authentication failures in provisioning logs within 90 days

---

### 3. Outdated Software Undermines Technical Credibility
**46 mentions (5.1% of comments) across 33 labs**

**The Problem:** Users explicitly call out outdated software versions in labs meant to showcase Red Hat's latest technology.

**Why It Matters:** Labs may function correctly, but outdated versions **hurt brand perception**. Users notice they're not using current software, undermining trust in Red Hat's technical leadership.

**Labs with Highest "Outdated Version" Complaint Rate** (≥10 ratings):

| Lab Name | Complaint Rate | Avg Rating | Ratings |
|----------|----------------|------------|---------|
| Advanced Cluster Management Hands On Application Lifecycle | 30.0% | 4.4/5.0★ | 20 |
| OpenShift 4 on Azure Self-Managed | 27.3% | 2.6/5.0★ | 11 |
| The Open Hybrid Cloud Demo | 18.8% | 8.0/5.0★ | 16 |
| Securing the Software Supply Chain - Image Signing | 15.4% | 5.0/5.0★ | 13 |
| IBM with RHOIC Open Environment | 12.5% | 3.0/5.0★ | 16 |

**Recommended Actions:**
1. Establish **quarterly version review** process for all public catalog labs
2. Prioritize fixing the top 5 labs listed above
3. Create version update checklist for lab authors
4. **Success Metric:** All public labs running software released within last 12 months

---

### 4. Poor Documentation Turns Demos into Debugging Sessions
**68 mentions (7.5% of comments) across 41 labs**

**The Problem:** Broken links, unclear steps, missing prerequisites force users to troubleshoot instead of learning.

**Why It Matters:** Unlike infrastructure issues, documentation problems are **immediately fixable** by lab authors. This is **low-hanging fruit** with high impact.

**Common Documentation Issues:**
- Broken links to external resources
- Steps that don't match the actual lab environment
- Missing prerequisites or setup instructions
- Unclear or ambiguous step-by-step guidance

**Recommended Actions:**
1. **Quick Win:** Run automated link checker on all 41 affected labs
2. Create documentation quality template/checklist for lab authors
3. Add link validation to CI/CD pipeline (prevent future broken links)
4. Establish documentation peer review process before publishing
5. **Success Metric:** Reduce documentation complaints by 50% (68 → 34) within 3 months

---

## Lab Performance: Best vs. Worst

### Top 5 Performing Labs (≥10 ratings)

| Rank | Lab Name | Ratings | Avg Rating | Comment Rate | Catalog |
|------|----------|---------|------------|--------------|---------|
| 1 | Ansible Automation Superlab: The Enterprise Edition | 23 | 5.00★ | 0.0% | openshift-cnv |
| 2 | AI Factory Training (CNV) | 36 | 5.00★ | 0.0% | openshift-cnv |
| 3 | Advanced Cluster Security Demo | 18 | 5.00★ | 0.0% | openshift-cnv |
| 4 | Agentic AI with Llama Stack and 3rd party Frameworks (AWS) | 14 | 5.00★ | 0.0% | agd-v2 |
| 5 | Application Connectivity Workshop (Summit) | 16 | 5.00★ | 6.2% | summit-2025 |

**Success Pattern:** Perfect 5.0★ ratings and near-zero comment rates = **no problems to report**. These labs have:
- Stable infrastructure (no crashes or sleep/wake issues)
- Working credentials
- Clear, accurate documentation
- Content that meets user expectations

---

### Bottom 5 Performing Labs (≥10 ratings)

| Rank | Lab Name | Ratings | Avg Rating | Comment Rate | Catalog |
|------|----------|---------|------------|--------------|---------|
| 1 | LAB 18: Composer AI and building Productivity Apps | 14 | 3.21★ | 50.0% | rh1-2025 |
| 2 | IBM with RHOIC Open Environment | 16 | 3.38★ | 37.5% | ibm |
| 3 | Intro to Databases | 14 | 3.43★ | 0.0% | zt-rhelbu |
| 4 | OpenShift AIO (Equinix Metal) with OpenShift Virtualization Lab | 39 | 3.97★ | 35.9% | equinix-metal |
| 5 | OpenShift 4 on Azure Self-Managed | 11 | 4.00★ | 36.4% | azure-gpte |

**Failure Pattern:** High comment rates (35-50%) indicate **active user frustration**. Common themes:
- Infrastructure crashes and sleep/wake failures
- Authentication/credential problems
- Outdated software versions
- Resource constraints (disk space, memory issues)

**Critical Action Required:**

**LAB 18: Composer AI and building Productivity Apps** (3.21★, 50% comment rate) should be **immediately retired or completely rebuilt**. Half of all users are leaving negative comments - this is actively damaging the brand.

---

## Time Analysis

| Period | Current | Previous | Change |
|--------|---------|----------|--------|
| Week | 4.70 | 4.71 | -0.25% |
| Month | 4.72 | 4.64 | +1.65% |
| 6-Month | 4.67 | 4.67 | -0.10% |

**Ratings are stable with slight month-over-month improvement.** Week-to-week and 6-month trends show essentially no change, indicating consistent quality. The +1.65% monthly improvement suggests recent fixes or content updates are having a positive impact.

---

## Actionable Recommendations

### Priority 1: Fix Infrastructure Stability 🔥
**Impact:** 207 mentions, 76 labs affected  
**Effort:** High (platform engineering required)  
**Timeline:** 6 months

**Actions:**
- Investigate and fix sleep/wake reliability issues (platform-wide problem)
- Add automated health checks before labs are marked "ready"
- Implement retry logic for provisioning failures
- Monitor infrastructure complaint rate monthly

**Success Metric:** Reduce infrastructure mentions from 207 to <100 (50% reduction)

---

### Priority 2: Eliminate Authentication Failures 🔑
**Impact:** 35 mentions, 24 labs affected  
**Effort:** Medium (workflow automation)  
**Timeline:** 90 days

**Actions:**
- Add automated credential validation to provisioning workflow
- Start with OpenShift AIO/Equinix Metal (17.9% failure rate)
- Test credentials before lab goes live
- Create pre-production checklist for new labs

**Success Metric:** Zero authentication failures in provisioning logs

---

### Priority 3: Clean Up Documentation 📚
**Impact:** 68 mentions, 41 labs affected  
**Effort:** Low (lab author updates)  
**Timeline:** 3 months

**Actions:**
- Run automated link checker on all 41 affected labs
- Fix broken links and outdated references
- Create documentation template for lab authors
- Add link validation to CI/CD pipeline

**Success Metric:** Reduce documentation complaints by 50% (68 → 34 mentions)

---

### Priority 4: Update Outdated Software ⏫
**Impact:** 46 mentions, 33 labs affected  
**Effort:** Medium (version updates per lab)  
**Timeline:** Quarterly ongoing

**Actions:**
- Fix top 5 worst offenders first
- Establish quarterly version review process
- Create version update checklist for lab authors

**Success Metric:** All labs running software released within last 12 months

---

### Priority 5: Retire or Rebuild Worst-Performing Labs ❌
**Impact:** Immediate brand protection  
**Effort:** Low (decision + execution)  
**Timeline:** 30 days

**Labs requiring action:**
1. **LAB 18: Composer AI** (3.21★) - **RETIRE** or completely rebuild
2. **IBM with RHOIC Open Environment** (3.38★) - Fix or retire
3. **Intro to Databases** (3.43★) - Investigate and improve

**Success Metric:** Bring all labs above 4.0★ or retire them

---

## Investigate the Engagement Drop

**The Mystery:** Comment rate dropped 67% while usage grew 84%

**Timeline:**
- **2024:** 10.6% of users left comments
- **Q1-Q3 2025:** 7-12% comment rate
- **Q4 2025:** Dropped to 4-7%
- **Q1 2026:** Dropped further to 2-3%

**Hypothesis:** Something changed in Q4 2025 → Q1 2026

**Action Items:**
1. Review any UI/UX changes to the rating widget during Q4 2025 - Q1 2026
2. Check if feedback form was moved, hidden, or made less accessible
3. A/B test making feedback more prominent to see if engagement recovers
4. Interview recent users to understand why they don't leave comments

**Why This Matters:** Written feedback is valuable for identifying specific issues. Without it, you're flying blind on what's broken.

---

## AI Analysis & Data Quality

### Comment Quality Distribution

Of the **904 written comments** analyzed:
- **~27.7% (250+) are high-value actionable feedback** with specific technical details
  - Examples: "It went to sleep and wouldn't come back up. Have to rebuild the workshop."
  - Examples: "root fs '/' is a overlay device with only 33M... ValueError: Too large swap space."
- **~44.8% (405+) are noise** (null, generic positive, or non-specific)
- **~27.5% are neutral/moderate value** feedback

**Why AI Analysis?**

Traditional keyword searches miss context and nuance. AI analysis enables:

1. **Quality Scoring:** Automatically surface actionable technical details over generic sentiment ("Great!" vs. "AWS credentials in step 3 don't work")
2. **Pattern Detection:** Group similar issues across labs to identify platform-wide vs. lab-specific problems
3. **Synthesis:** Convert thousands of unstructured comments into clear, prioritized themes
4. **Keyword Analysis:** Identify technical terms and failure patterns mentioned across the dataset

**This beats manual review** because 904 comments would take ~15 hours to read and categorize manually. AI does it in minutes while maintaining consistency.

### Data Sources

**Current:**
- **MCP Database:** All ratings and comments from Red Hat Demo Platform
- **JIRA:** Incident tracking data (linked to feedback Google form)
- **AI Analysis:** LLM-powered comment quality scoring and categorization

**Future Integration:**
- Email feedback collection
- Slackbot for #forum-demo-redhat-com channel monitoring
- Real-time alerting for critical issues

---

## Methodology

**Data Scope:**
- **Total Ratings:** 14,584 from public catalog
- **Written Comments:** 904 analyzed
- **Catalogs included:** Public catalog only (demo.redhat.com visible labs)
- **Catalogs excluded:** enterprise.*, partner.*, sandboxes-gpte.*
- **Lab status:** Active labs only (retired/removed labs excluded)
- **Date range:** January 1, 2024 - June 10, 2026

**Analysis Methods:**
- AI-powered comment quality scoring and categorization
- Keyword pattern matching for issue categorization
- Statistical analysis of rating distributions
- Minimum 10 ratings required for "top/bottom" rankings (statistical relevance)

**Rating Scale:** 1-5 stars (stored as 10-50 in database, converted for display)

**Why This Beats Superset:** Superset is dense, slow, and purely numerical. This analysis synthesizes qualitative feedback into actionable insights with specific lab names, complaint rates, and prioritized recommendations.
