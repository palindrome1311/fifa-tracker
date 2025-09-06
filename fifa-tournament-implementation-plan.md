# FIFA Tournament Tracker - Implementation Plan

## Overview
Build a soccer tournament tracker using basic HTML, CSS, and JavaScript. The app will allow users to:
- Dynamically add any number of teams (with option to select clubs from a local static file)
- Select whether each team plays every other team once or twice (single or double round-robin)
- Automatically generate fixtures (matches) once teams are added
- Enter scores, goal scorers, and assists for each fixture (with player management)
- View tournament standings, top goal scorers, top assists, and clean sheets (auto-calculated from entered data)
- Navigate between fixtures/results and statistics/standings tabs
- **Persist all progress and actions in localStorage (or a file, if supported), so progress is not lost on page refresh**

## Features & Screens

### 1. Team Management
- **Add Teams:**
  - Option to select teams (clubs) from a local static file (`clubs.js`) containing a list of popular soccer clubs
  - Custom searchable dropdown UI for selecting clubs (filters as user types, click to select)
  - Input for team name if adding custom teams
  - Dynamic list: add/remove teams before starting tournament
- **Round-Robin Option:**
  - User can select if each team plays every other team once (single round-robin) or twice (home and away, double round-robin)
- **Start Tournament:**
  - Button to lock teams and generate fixtures based on selected round-robin option

### 2. Fixtures & Results
- **Fixture Generation:**
  - Generate fixtures according to the selected round-robin option (single or double)
  - Display fixtures in a list/table
- **Result Entry:**
  - For each fixture, allow user to enter and save scores for both teams
  - After saving, allow editing scores if needed
  - For each fixture, allow user to enter goal events (minute, scorer, optional assist, team)
  - Add new players on the fly when entering scorers/assists
  - Display a summary of entered goals for each fixture

### 3. Standings & Statistics (Tabs)
- **Tabs for:**
  - Standings (table: Team, Played, Won, Drawn, Lost, GF, GA, GD, Points)
  - Top Goal Scorers (Player, Team, Goals)
  - Top Assists (Player, Team, Assists)
  - Clean Sheets (by Team and by Player)
- **Calculation:**
  - All stats are calculated from entered fixture results and goal events
- **Navigation:**
  - Users can navigate between fixtures/results and statistics/standings tabs at any time

### 4. Persistence (Save/Load Progress)
- **Store all user actions and tournament progress in localStorage (or a file, if supported):**
  - Save state for teams, fixtures, players, results, and current view/tab
  - On page load, check for saved progress and restore state if available
  - Ensure all changes (add/remove teams, enter results, add scorers/assists, etc.) are saved immediately
  - Optionally, provide a way to reset/clear progress

## Club Selection (No API)
- **Static Club List:**
  - Use a local file (`clubs.js`) with an array of popular soccer clubs (id, name)
  - No API fetching logic; all club data is static and loaded with the app
- **Searchable Dropdown:**
  - Custom dropdown UI for searching and selecting clubs from the static list
  - Prevent duplicate team selection
- **Fallback:**
  - Allow manual entry if a desired club is not found in the static list

## Data Model
- **Team:** name, players[]
- **Player:** name, team, goals, assists, cleanSheets
- **Fixture:** match, home, away, homeScore, awayScore, locked, goalEvents[]
- **GoalEvent:** minute, scorer, assist (optional), team

## Component Structure
- Team Management Section
- Fixture List/Result Entry Section
- Scorers/Assists Entry Modal or Inline Form
- Standings/Statistics Tabs Section

## Implementation Steps
1. **Project Setup**
   - Create basic HTML, CSS, and JS files
   - Add `clubs.js` with static club data
2. **Team Management**
   - Build UI for adding/removing teams
   - Implement custom searchable dropdown for club selection from static file
   - Add UI to select single or double round-robin format
   - Store teams and round-robin option in state
3. **Fixture Generation**
   - Implement fixture generator to support both single and double round-robin
   - Display fixtures in a table
4. **Result Entry**
   - Allow entering and saving scores for each fixture
   - Allow editing scores if needed
   - Implement goal scorers/assists entry for each fixture (with player management)
   - Display summary of goals for each fixture
5. **Standings & Statistics**
   - Calculate and display standings, top scorers, top assists, and clean sheets from entered data
   - Implement tabbed navigation for stats/standings
   - Allow navigation back to fixtures/results
6. **Persistence**
   - Save all user actions and tournament progress in localStorage (or a file, if supported)
   - Load saved state on page load to restore progress
   - Optionally, add a reset/clear progress feature

## Optional Enhancements
- Player photos, team logos
- Export/import tournament data
- Knockout stage support

---
This plan reflects the current implementation and next steps for the FIFA tournament tracker app, including persistent progress across page refreshes.
