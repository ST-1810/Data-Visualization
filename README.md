# 🌟 data-visualisation-project-dv_group16
data-visualisation-project-dv_group16 created by GitHub Classroom

## Group: 16
## Members [name (github) - student ID]: 
- Charlotte Loke (starloke) - 105684959
- Shobna Theavy A/P Theavy (ST-1810) - 105684218
- Tan Zhyi Phei (zhyiphei) - 105687123


## 📁 Project Folder and File Structure
<img width="118" height="409" alt="image" src="https://github.com/user-attachments/assets/0047120f-cf3f-41d7-a9d4-e6de4218af58" />

## 🔗 Link to Our DV Website
Mercury: https://mercury.swin.edu.au/cos30045/s105684959/data-visualisation-project-dv_group16/ <br>
Netlify: https://dvgroup16-3.netlify.app/

## Project Title & Overview
Title: Road Wise <br>
Interactive dashboard visualising national trends in seatbelt non-compliance and fatality patterns.<br>
Combines two BITRE datasets to show enforcement behaviour and road safety outcomes.<br>
Includes donut chart, stacked bar chart, line charts, and choropleth maps built using D3.js.<br>
Enables filtering by jurisdiction, year, detection method, and region type.<br>
Designed to support data exploration, storytelling, and insight extraction for road safety analysis<br>
Focuses on clarity, accessibility, and user-centred navigation.<br>
Deployed on Netlify/Mercury as a responsive, multi-chart website.<br>

## List of finalized and selected datasets used in the website
**Dataset 1** — Seatbelt Road Safety Enforcement Fines (BITRE)<br>
Source: (https://datahub.roadsafety.gov.au/safe-systems/safe-road-use/police-enforcement#anchor-download-data)

**Used for:**
- Donut Chart (Camera vs Police fines)
- Stacked Bar Chart (Age group fines)
- Filters for jurisdiction, location, and year

**Processed in KNIME:**
-Joined multiple tables
- Filtered seatbelt-related offences
- Aggregated camera vs police totals
- Calculated percentages for proportions

**Dataset 2** — Australian Road Deaths Database (BITRE)
Source: (https://datahub.roadsafety.gov.au/progress-reporting/monthly-road-deaths#anchor-download-data)

**Used for:**
- Choropleth map (fatalities & crashes by state)
- Annual & Monthly Line Charts

**Processed in KNIME:**
- Cleaned year/month fields
- Aggregated yearly totals
- Grouped by jurisdiction
- Extracted monthly patterns for interactive slider

## GenAI usage statements (cover all aspects, Data Processing, Code, Website development etc.)
GenAI Tools Used: ChatGPT (OpenAI)

**GenAI was used for:**
1. Clarifying D3.js syntax and functions
(e.g., understanding arc tweening, scaleOrdinal behaviour, update joins)
2. Debugging guidance
(e.g., tooltip flicker, duplicated arcs, filtering logic)
3. Brainstorming chart types
(e.g., selecting donut chart instead of bar chart for proportion comparison)
4. Explaining KNIME node behaviour
(e.g., GroupBy, Row Filter, Joiner logic)
5. Refining process book wording
(e.g., turning bullet points into polished descriptions)

**GenAI was not used for:**
- Writing full D3.js code
- Creating entire visualisations
- Cleaning or transforming datasets
- Designing the layout of the final dashboard
- Making final design decisions or choosing colours
- Automating interactions or animations

**All GenAI suggestions were:**
- Cross-checked against documentation
- Adapted manually
- Tested in-browser
Verified with the datasets
Only used as references or learning aids

**No AI-generated code was inserted directly into the project without modifications and verification.**
