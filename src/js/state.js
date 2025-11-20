let state = {};

const defaultState = {
    workspaces: [],
    questions: {}, // { workspaceName: ['q1', 'q2'] }
    flagged: {},   // { workspaceName: ['q1'] }
    sessions: {},  // { workspaceName: { list: [], currentIndex: -1, roundsCompleted: 0 } }
    activeWorkspace: null, // For general purposes like editing
    activePracticeWorkspace: null, // For the current practice session
    theme: 'system',
    accentColor: '#00aaff',
};

export function saveState() {
    localStorage.setItem('simuStarState', JSON.stringify(state));
}
// ... (rest of the file)

// At the end of the file:
export function getThemeSettings() {
    return {
        theme: state.theme || 'system',
        accentColor: state.accentColor || '#00aaff',
    };
}

export function setTheme(theme) {
    state.theme = theme;
    saveState();
}

export function setAccentColor(color) {
    state.accentColor = color;
    saveState();
}

export function loadState() {
    const savedState = localStorage.getItem('simuStarState');
    const initialState = savedState ? JSON.parse(savedState) : { ...defaultState };
    
    Object.assign(state, initialState);

    // --- Backward Compatibility & Cleanup ---
    if (!state.questions) state.questions = {};
    if (!state.flagged) state.flagged = {};
    if (!state.sessions) state.sessions = {};
    
    // Ensure all sessions have roundsCompleted
    Object.values(state.sessions).forEach(session => {
        if (session.roundsCompleted === undefined) {
            session.roundsCompleted = 0;
        }
    });

    delete state.practiceSession; // Remove old structure
}

export function getState() {
    return state;
}

export function setActiveWorkspace(name) {
    state.activeWorkspace = name;
    saveState();
}

export function addWorkspace(name) {
    if (state.workspaces.includes(name)) {
        return false;
    }
    state.workspaces.push(name);
    state.questions[name] = [];
    state.flagged[name] = [];
    state.sessions[name] = { list: [], currentIndex: -1, roundsCompleted: 0 };
    saveState();
    return true;
}

export function importWorkspace(data) {
    let newName = data.workspace;
    let counter = 1;
    while (state.workspaces.includes(newName)) {
        newName = `${data.workspace} (${counter})`;
        counter++;
    }

    state.workspaces.push(newName);
    state.questions[newName] = data.questions || [];
    state.flagged[newName] = data.flagged || [];
    state.sessions[newName] = { list: [], currentIndex: -1, roundsCompleted: 0 };
    saveState();
    return newName;
}

export function getActiveWorkspaceName() {
    return state.activeWorkspace;
}

export function getFlaggedQuestions(workspaceName) {
    return state.flagged[workspaceName] || [];
}

export function getActiveWorkspaceQuestions() {
    return state.questions[state.activeWorkspace] || [];
}

export function updateActiveWorkspaceQuestions(questions) {
    if (state.activeWorkspace) {
        state.questions[state.activeWorkspace] = questions;
        // Invalidate session and rounds so it reshuffles on next practice
        state.sessions[state.activeWorkspace] = { list: [], currentIndex: -1, roundsCompleted: 0 };
        saveState();
    }
}


export function startOrResumePracticeSession(workspaceName) {
    const questions = state.questions[workspaceName] || [];
    if (questions.length === 0) {
        return null; // Indicate failure to start
    }

    state.activePracticeWorkspace = workspaceName;
    let session = state.sessions[workspaceName];

    // If session is invalid or not started, create a new one
    if (!session || session.currentIndex === -1) {
        session = {
            list: [...questions].sort(() => Math.random() - 0.5),
            currentIndex: 0,
            roundsCompleted: session?.roundsCompleted || 0, // Preserve rounds if they exist
        };
        state.sessions[workspaceName] = session;
    }
    
    saveState();
    return getActivePracticeSession();
}

export function endPracticeSession() {
    // Don't reset progress, just mark as inactive
    state.activePracticeWorkspace = null;
    saveState();
}

export function getActivePracticeSession() {
    if (!state.activePracticeWorkspace) return null;
    const session = state.sessions[state.activePracticeWorkspace];
    if (!session) return null;
    
    return {
        workspaceName: state.activePracticeWorkspace,
        list: session.list,
        currentIndex: session.currentIndex,
        currentQuestion: session.list[session.currentIndex],
        totalQuestions: session.list.length,
        roundsCompleted: session.roundsCompleted,
    };
}

export function nextQuestion() {
    const session = state.sessions[state.activePracticeWorkspace];
    if (!session) return false;

    if (session.currentIndex < session.list.length - 1) {
        session.currentIndex++;
        saveState();
        return 'progress';
    } else {
        // End of list, start new round
        session.roundsCompleted++;
        session.list = [...session.list].sort(() => Math.random() - 0.5);
        session.currentIndex = 0;
        saveState();
        return 'new_round';
    }
}

export function prevQuestion() {
    const session = state.sessions[state.activePracticeWorkspace];
    if (session && session.currentIndex > 0) {
        session.currentIndex--;
        saveState();
    }
}

export function isQuestionFlagged(workspaceName, question) {
    return state.flagged[workspaceName]?.includes(question) ?? false;
}

export function toggleFlagCurrentQuestion() {
    const session = getActivePracticeSession();
    if (!session) return null;

    const { workspaceName, currentQuestion } = session;
    if (!state.flagged[workspaceName]) {
        state.flagged[workspaceName] = [];
    }

    const flaggedQuestions = state.flagged[workspaceName];
    const questionIndex = flaggedQuestions.indexOf(currentQuestion);

    if (questionIndex === -1) {
        flaggedQuestions.push(currentQuestion);
        saveState();
        return 'flagged';
    } else {
        flaggedQuestions.splice(questionIndex, 1);
        saveState();
        return 'unflagged';
    }
}
