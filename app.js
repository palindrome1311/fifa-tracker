const app = document.getElementById('app');

let teams = [];
let roundRobinType = 'single'; // 'single' or 'double'
let clubSearchValue = '';
let fixtures = [];
let players = {}; // { teamName: [player1, player2, ...] }
let scorersModalIdx = null; // index of fixture for which scorers modal is open
let currentTab = 'standings'; // for stats view

const STORAGE_KEY = 'fifa_tournament_state_v1';

function saveState() {
  const state = {
    teams,
    roundRobinType,
    clubSearchValue,
    fixtures,
    players,
    scorersModalIdx,
    currentTab
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  const state = localStorage.getItem(STORAGE_KEY);
  if (state) {
    try {
      const parsed = JSON.parse(state);
      teams = parsed.teams || [];
      roundRobinType = parsed.roundRobinType || 'single';
      clubSearchValue = parsed.clubSearchValue || '';
      fixtures = parsed.fixtures || [];
      players = parsed.players || {};
      scorersModalIdx = parsed.scorersModalIdx || null;
      currentTab = parsed.currentTab || 'standings';
    } catch (e) {
      // ignore
    }
  }
}

function resetState() {
  localStorage.removeItem(STORAGE_KEY);
  teams = [];
  roundRobinType = 'single';
  clubSearchValue = '';
  fixtures = [];
  players = {};
  scorersModalIdx = null;
  currentTab = 'standings';
  renderTeamManagement();
}

function generateFixtures(teams, type) {
  const fixtures = [];
  const n = teams.length;
  let matchNum = 1;
  // Single round-robin
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      fixtures.push({
        match: matchNum++,
        home: teams[i],
        away: teams[j],
        homeScore: '',
        awayScore: '',
        locked: false,
        goalEvents: [] // {minute, scorer, assist, team}
      });
    }
  }
  if (type === 'double') {
    // Add reverse fixtures
    const reverse = fixtures.map(f => ({
      match: matchNum++,
      home: f.away,
      away: f.home,
      homeScore: '',
      awayScore: '',
      locked: false,
      goalEvents: []
    }));
    fixtures.push(...reverse);
  }
  return fixtures;
}

function ensurePlayersForTeam(team) {
  if (!players[team]) players[team] = [];
}

function renderTeamManagement() {
  app.innerHTML = `
    <h1>FIFA Tournament Tracker</h1>
    <button id="reset-tournament-top" style="background:#d32f2f;color:#fff;padding:8px 16px;border:none;border-radius:4px;float:right;margin-top:8px;margin-bottom:8px;">Reset Tournament</button>
    <div class="section" id="team-management">
      <h2>Team Management</h2>
      <div style="margin-bottom: 12px;">
        <label for="club-search">Select Club:</label>
        <div style="position: relative; display: inline-block; width: 250px;">
          <input type="text" id="club-search" placeholder="Type to search clubs..." autocomplete="off" value="${clubSearchValue}" style="width: 100%;" />
          <ul id="club-dropdown" class="dropdown-list" style="position: absolute; left: 0; right: 0; top: 36px; background: #fff; border: 1px solid #ccc; border-top: none; max-height: 180px; overflow-y: auto; z-index: 10; display: none;"></ul>
        </div>
        <button id="add-club-btn" style="margin-left: 8px;">Add Club</button>
      </div>
      <form id="add-team-form">
        <input type="text" id="team-name" placeholder="Or enter custom team name" required />
        <button type="submit">Add Team</button>
      </form>
      <div style="margin: 12px 0;">
        <label for="round-robin">Round Robin Format: </label>
        <select id="round-robin">
          <option value="single">Each team plays every other team ONCE</option>
          <option value="double">Each team plays every other team TWICE</option>
        </select>
      </div>
      <ul id="team-list">
        ${teams.map((team, idx) => `<li>${team} <button data-idx="${idx}" class="remove-team">Remove</button></li>`).join('')}
      </ul>
      <button id="start-tournament" ${teams.length < 2 ? 'disabled' : ''}>Start Tournament</button>
    </div>
  `;

  // Searchable dropdown logic
  const clubInput = document.getElementById('club-search');
  const dropdown = document.getElementById('club-dropdown');
  let filteredClubs = [];

  function updateDropdown() {
    const val = clubInput.value.trim().toLowerCase();
    filteredClubs = CLUBS.filter(club => club.name.toLowerCase().includes(val) && !teams.includes(club.name));
    if (val && filteredClubs.length > 0) {
      dropdown.style.display = 'block';
      dropdown.innerHTML = filteredClubs.map(club => `<li class="dropdown-item" data-name="${club.name}">${club.name}</li>`).join('');
    } else {
      dropdown.style.display = 'none';
      dropdown.innerHTML = '';
    }
  }

  clubInput.oninput = function() {
    clubSearchValue = clubInput.value;
    updateDropdown();
    saveState();
  };
  clubInput.onfocus = updateDropdown;
  clubInput.onblur = function() {
    setTimeout(() => { dropdown.style.display = 'none'; }, 150);
  };

  dropdown.onclick = function(e) {
    if (e.target.classList.contains('dropdown-item')) {
      clubInput.value = e.target.getAttribute('data-name');
      clubSearchValue = clubInput.value;
      dropdown.style.display = 'none';
      saveState();
    }
  };

  document.getElementById('add-club-btn').onclick = function(e) {
    e.preventDefault();
    const clubName = clubInput.value.trim();
    if (clubName && !teams.includes(clubName) && CLUBS.some(c => c.name === clubName)) {
      teams.push(clubName);
      clubSearchValue = '';
      saveState();
      renderTeamManagement();
    }
  };

  document.getElementById('add-team-form').onsubmit = function(e) {
    e.preventDefault();
    const name = document.getElementById('team-name').value.trim();
    if (name && !teams.includes(name)) {
      teams.push(name);
      saveState();
      renderTeamManagement();
    }
  };

  document.querySelectorAll('.remove-team').forEach(btn => {
    btn.onclick = function() {
      const idx = parseInt(btn.getAttribute('data-idx'));
      teams.splice(idx, 1);
      saveState();
      renderTeamManagement();
    };
  });

  document.getElementById('round-robin').value = roundRobinType;
  document.getElementById('round-robin').onchange = function(e) {
    roundRobinType = e.target.value;
    saveState();
  };

  document.getElementById('start-tournament').onclick = function() {
    if (teams.length >= 2) {
      if (!fixtures || fixtures.length === 0) {
        fixtures = generateFixtures(teams, roundRobinType);
        saveState();
      }
      renderFixtureSection();
    }
  };

  document.getElementById('reset-tournament-top').onclick = function() {
    if (confirm('Are you sure you want to reset the tournament? All teams, fixtures, and stats will be lost.')) {
      resetState();
    }
  };
}

function renderFixtureSection() {
  app.innerHTML = `
    <h1>FIFA Tournament Tracker</h1>
    <div class="section">
      <h2>Fixtures</h2>
      <table style="width:100%;margin-bottom:16px;">
        <thead>
          <tr>
            <th>Match #</th>
            <th>Home Team</th>
            <th>Away Team</th>
            <th>Result</th>
            <th>Actions</th>
            <th>Goals</th>
          </tr>
        </thead>
        <tbody>
          ${fixtures.map((f, idx) => `
            <tr>
              <td>${f.match}</td>
              <td>${f.home}</td>
              <td>${f.away}</td>
              <td>
                ${f.locked
                  ? `<strong>${f.homeScore} - ${f.awayScore}</strong>`
                  : `<input type="number" min="0" class="score-input" id="home-score-${idx}" value="${f.homeScore}" style="width:40px;" />
                     <span> - </span>
                     <input type="number" min="0" class="score-input" id="away-score-${idx}" value="${f.awayScore}" style="width:40px;" />`}
              </td>
              <td>
                ${f.locked
                  ? `<button class="edit-score" data-idx="${idx}">Edit</button> <button class="scorers-btn" data-idx="${idx}">Scorers/Assists</button>`
                  : `<button class="save-score" data-idx="${idx}">Save</button>`}
              </td>
              <td>
                ${f.goalEvents.length > 0 ? f.goalEvents.map(g => `<div>${g.scorer}${g.assist ? ' (Assist: ' + g.assist + ')' : ''} [${g.team}]</div>`).join('') : '<span style="color:#888;">-</span>'}
              </td>
            </tr>
            ${scorersModalIdx === idx ? renderScorersModal(idx) : ''}
          `).join('')}
        </tbody>
      </table>
      <button id="back-to-teams">Back to Team Management</button>
      <button id="proceed-standings" style="float:right;">Proceed to Standings/Stats</button>
    </div>
  `;

  document.getElementById('back-to-teams').onclick = function() {
    saveState();
    renderTeamManagement();
  };
  document.getElementById('proceed-standings').onclick = function() {
    saveState();
    renderStatsSection();
  };

  document.querySelectorAll('.save-score').forEach(btn => {
    btn.onclick = function() {
      const idx = parseInt(btn.getAttribute('data-idx'));
      const homeScore = document.getElementById(`home-score-${idx}`).value;
      const awayScore = document.getElementById(`away-score-${idx}`).value;
      if (homeScore !== '' && awayScore !== '' && !isNaN(homeScore) && !isNaN(awayScore)) {
        fixtures[idx].homeScore = parseInt(homeScore);
        fixtures[idx].awayScore = parseInt(awayScore);
        fixtures[idx].locked = true;
        saveState();
        renderFixtureSection();
      } else {
        alert('Please enter valid scores for both teams.');
      }
    };
  });

  document.querySelectorAll('.edit-score').forEach(btn => {
    btn.onclick = function() {
      const idx = parseInt(btn.getAttribute('data-idx'));
      fixtures[idx].locked = false;
      saveState();
      renderFixtureSection();
    };
  });

  document.querySelectorAll('.scorers-btn').forEach(btn => {
    btn.onclick = function() {
      scorersModalIdx = parseInt(btn.getAttribute('data-idx'));
      saveState();
      renderFixtureSection();
    };
  });
}

function renderScorersModal(idx) {
  const fixture = fixtures[idx];
  ensurePlayersForTeam(fixture.home);
  ensurePlayersForTeam(fixture.away);
  // Modal UI
  return `
    <tr><td colspan="6">
      <div class="scorers-modal" style="background:#f9f9f9;padding:16px;border:1px solid #ccc;margin:8px 0;">
        <strong>Enter Goals for Match ${fixture.match}: ${fixture.home} vs ${fixture.away}</strong>
        <form id="goal-form-${idx}" style="margin-top:8px;">
          <div style="margin-bottom:8px;">
            <label>Team: 
              <select id="goal-team-${idx}">
                <option value="${fixture.home}">${fixture.home}</option>
                <option value="${fixture.away}">${fixture.away}</option>
              </select>
            </label>
            <label>Scorer: 
              <input type="text" id="goal-scorer-${idx}" list="scorer-list-${idx}" style="width:120px;" />
              <datalist id="scorer-list-${idx}">
                ${[...players[fixture.home], ...players[fixture.away]].map(p => `<option value="${p}"></option>`).join('')}
              </datalist>
            </label>
            <label>Assist: 
              <input type="text" id="goal-assist-${idx}" list="assist-list-${idx}" style="width:120px;" />
              <datalist id="assist-list-${idx}">
                ${[...players[fixture.home], ...players[fixture.away]].map(p => `<option value="${p}"></option>`).join('')}
              </datalist>
            </label>
            <button id="add-goal-${idx}">Add Goal</button>
          </div>
        </form>
        <div style="margin-bottom:8px;">
          <strong>Goals Entered:</strong>
          <ul style="margin:4px 0 0 16px;">
            ${fixture.goalEvents.length > 0 ? fixture.goalEvents.map((g, i) => `<li>${g.scorer}${g.assist ? ' (Assist: ' + g.assist + ')' : ''} [${g.team}] <button class="remove-goal" data-idx="${i}">Remove</button></li>`).join('') : '<li style="color:#888;">No goals yet</li>'}
          </ul>
        </div>
        <button id="close-scorers-modal">Done</button>
      </div>
    </td></tr>
  `;
}

// Modal event delegation
function handleScorersModalEvents(idx) {
  const fixture = fixtures[idx];
  document.getElementById(`goal-form-${idx}`).onsubmit = function(e) {
    e.preventDefault();
    const team = document.getElementById(`goal-team-${idx}`).value;
    const scorer = document.getElementById(`goal-scorer-${idx}`).value.trim();
    const assist = document.getElementById(`goal-assist-${idx}`).value.trim();
    if (!scorer) {
      alert('Please enter scorer.');
      return;
    }
    // Add player if new
    if (!players[team].includes(scorer)) players[team].push(scorer);
    if (assist && !players[team].includes(assist)) players[team].push(assist);
    fixture.goalEvents.push({ team, scorer, assist });
    saveState();
    renderFixtureSection();
    scorersModalIdx = idx;
    setTimeout(() => handleScorersModalEvents(idx), 0);
  };
  document.getElementById('close-scorers-modal').onclick = function() {
    scorersModalIdx = null;
    saveState();
    renderFixtureSection();
  };
  document.querySelectorAll('.remove-goal').forEach(btn => {
    btn.onclick = function() {
      const goalIdx = parseInt(btn.getAttribute('data-idx'));
      fixture.goalEvents.splice(goalIdx, 1);
      saveState();
      renderFixtureSection();
      scorersModalIdx = idx;
      setTimeout(() => handleScorersModalEvents(idx), 0);
    };
  });
}

function renderStatsSection() {
  // Calculate standings and stats
  const standings = {};
  const playerStats = {}; // { player: { team, goals, assists, cleanSheets } }
  // Initialize
  teams.forEach(team => {
    standings[team] = { team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, cleanSheets: 0 };
  });
  // Process fixtures
  fixtures.forEach(f => {
    if (f.locked && f.homeScore !== '' && f.awayScore !== '') {
      standings[f.home].played++;
      standings[f.away].played++;
      standings[f.home].gf += f.homeScore;
      standings[f.home].ga += f.awayScore;
      standings[f.away].gf += f.awayScore;
      standings[f.away].ga += f.homeScore;
      standings[f.home].gd = standings[f.home].gf - standings[f.home].ga;
      standings[f.away].gd = standings[f.away].gf - standings[f.away].ga;
      if (f.homeScore > f.awayScore) {
        standings[f.home].won++;
        standings[f.away].lost++;
        standings[f.home].points += 3;
      } else if (f.homeScore < f.awayScore) {
        standings[f.away].won++;
        standings[f.home].lost++;
        standings[f.away].points += 3;
      } else {
        standings[f.home].drawn++;
        standings[f.away].drawn++;
        standings[f.home].points++;
        standings[f.away].points++;
      }
      // Clean sheets
      if (f.awayScore === 0) standings[f.home].cleanSheets++;
      if (f.homeScore === 0) standings[f.away].cleanSheets++;
      // Player stats
      f.goalEvents.forEach(g => {
        if (!playerStats[g.scorer]) playerStats[g.scorer] = { team: g.team, goals: 0, assists: 0, cleanSheets: 0 };
        playerStats[g.scorer].goals++;
        if (g.assist) {
          if (!playerStats[g.assist]) playerStats[g.assist] = { team: g.team, goals: 0, assists: 0, cleanSheets: 0 };
          playerStats[g.assist].assists++;
        }
      });
    }
  });
  // Clean sheets for players (if a player is a goalkeeper, not tracked here, so just by team)
  Object.keys(playerStats).forEach(p => {
    playerStats[p].cleanSheets = standings[playerStats[p].team]?.cleanSheets || 0;
  });

  // Tabs
  app.innerHTML = `
    <h1>FIFA Tournament Tracker</h1>
    <div class="section">
      <div class="tabs">
        <div class="tab${currentTab === 'standings' ? ' active' : ''}" id="tab-standings">Standings</div>
        <div class="tab${currentTab === 'scorers' ? ' active' : ''}" id="tab-scorers">Top Scorers</div>
        <div class="tab${currentTab === 'assists' ? ' active' : ''}" id="tab-assists">Top Assists</div>
        <div class="tab${currentTab === 'cleansheets' ? ' active' : ''}" id="tab-cleansheets">Clean Sheets</div>
      </div>
      <div id="tab-content">
        ${renderStatsTabContent(currentTab, standings, playerStats)}
      </div>
      <button id="back-to-fixtures">Back to Fixtures</button>
    </div>
  `;
  document.getElementById('back-to-fixtures').onclick = function() {
    saveState();
    renderFixtureSection();
  };
  document.getElementById('tab-standings').onclick = function() { currentTab = 'standings'; saveState(); renderStatsSection(); };
  document.getElementById('tab-scorers').onclick = function() { currentTab = 'scorers'; saveState(); renderStatsSection(); };
  document.getElementById('tab-assists').onclick = function() { currentTab = 'assists'; saveState(); renderStatsSection(); };
  document.getElementById('tab-cleansheets').onclick = function() { currentTab = 'cleansheets'; saveState(); renderStatsSection(); };
}

function renderStatsTabContent(tab, standings, playerStats) {
  if (tab === 'standings') {
    const sorted = Object.values(standings).sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
    return `
      <table style="width:100%">
        <thead><tr><th>Team</th><th>Played</th><th>Won</th><th>Drawn</th><th>Lost</th><th>GF</th><th>GA</th><th>GD</th><th>Points</th></tr></thead>
        <tbody>
          ${sorted.map(t => `<tr><td>${t.team}</td><td>${t.played}</td><td>${t.won}</td><td>${t.drawn}</td><td>${t.lost}</td><td>${t.gf}</td><td>${t.ga}</td><td>${t.gd}</td><td>${t.points}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'scorers') {
    const sorted = Object.entries(playerStats).sort((a, b) => b[1].goals - a[1].goals || a[0].localeCompare(b[0]));
    return `
      <table style="width:100%">
        <thead><tr><th>Player</th><th>Team</th><th>Goals</th></tr></thead>
        <tbody>
          ${sorted.filter(([_, s]) => s.goals > 0).map(([p, s]) => `<tr><td>${p}</td><td>${s.team}</td><td>${s.goals}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'assists') {
    const sorted = Object.entries(playerStats).sort((a, b) => b[1].assists - a[1].assists || a[0].localeCompare(b[0]));
    return `
      <table style="width:100%">
        <thead><tr><th>Player</th><th>Team</th><th>Assists</th></tr></thead>
        <tbody>
          ${sorted.filter(([_, s]) => s.assists > 0).map(([p, s]) => `<tr><td>${p}</td><td>${s.team}</td><td>${s.assists}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  } else if (tab === 'cleansheets') {
    // Show by team and by player (if tracked)
    const sortedTeams = Object.values(standings).sort((a, b) => b.cleanSheets - a.cleanSheets || a.team.localeCompare(b.team));
    const sortedPlayers = Object.entries(playerStats).sort((a, b) => b[1].cleanSheets - a[1].cleanSheets || a[0].localeCompare(b[0]));
    return `
      <h4>By Team</h4>
      <table style="width:100%">
        <thead><tr><th>Team</th><th>Clean Sheets</th></tr></thead>
        <tbody>
          ${sortedTeams.map(t => `<tr><td>${t.team}</td><td>${t.cleanSheets}</td></tr>`).join('')}
        </tbody>
      </table>
      <h4>By Player</h4>
      <table style="width:100%">
        <thead><tr><th>Player</th><th>Team</th><th>Clean Sheets</th></tr></thead>
        <tbody>
          ${sortedPlayers.filter(([_, s]) => s.cleanSheets > 0).map(([p, s]) => `<tr><td>${p}</td><td>${s.team}</td><td>${s.cleanSheets}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }
  return '';
}

// Patch renderFixtureSection to handle scorers modal events
const _renderFixtureSection = renderFixtureSection;
renderFixtureSection = function() {
  _renderFixtureSection();
  if (scorersModalIdx !== null) {
    handleScorersModalEvents(scorersModalIdx);
  }
};

// On page load, load state and render team management
loadState();
renderTeamManagement();
