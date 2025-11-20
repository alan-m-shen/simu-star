// js/main.js

import * as state from './state.js';
import * as ui from './ui.js';
import * as theme from './theme.js';

let currentDetailView = {
    workspaceName: '',
    activeTab: 'flagged',
    currentPage: 1,
    pageSize: 10,
};

function handlePracticeStart(workspaceName) {
    const session = state.startOrResumePracticeSession(workspaceName);
    if (session) {
        const isFlagged = state.isQuestionFlagged(workspaceName, session.currentQuestion);
        ui.updatePracticeView(session.currentQuestion, session, isFlagged);
        ui.showView('practice');
    } else {
        ui.showAlert("This workspace is empty. Please add questions in the editor.");
    }
}

function handleEditStart(workspaceName) {
    state.setActiveWorkspace(workspaceName);
    const questions = state.getActiveWorkspaceQuestions();
    ui.updateEditorView(workspaceName, questions);
    ui.showView('editor');
}

function handleShowDetails(workspaceName) {
    state.setActiveWorkspace(workspaceName);
    currentDetailView.workspaceName = workspaceName;
    currentDetailView.activeTab = 'flagged';
    currentDetailView.currentPage = 1;
    renderCurrentDetailView();
    ui.showView('details');
}

function renderCurrentDetailView() {
    const { workspaceName, activeTab, currentPage } = currentDetailView;
    const allQuestions = state.getActiveWorkspaceQuestions();
    const flaggedQuestions = state.getFlaggedQuestions(workspaceName);
    ui.renderDetailsView(workspaceName, allQuestions, flaggedQuestions, activeTab, currentPage);
}

function handleExport(workspaceName) {
    const { questions, flagged } = state.getState();
    const data = {
        workspace: workspaceName,
        questions: questions[workspaceName] || [],
        flagged: flagged[workspaceName] || [],
    };
    downloadJSON(data, `${workspaceName}_export.json`);
}

function handleExportAll() {
    const appState = state.getState();
    const exportData = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        workspaces: appState.workspaces.map(name => ({
            workspace: name,
            questions: appState.questions[name] || [],
            flagged: appState.flagged[name] || [],
        }))
    };
    downloadJSON(exportData, `simustar_all_workspaces_${new Date().toISOString().split('T')[0]}.json`);
}

function downloadJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
}

function refreshWorkspaces() {
    const appState = state.getState();
    const workspacesData = appState.workspaces.map(name => {
        const session = appState.sessions[name] || { currentIndex: -1, roundsCompleted: 0 };
        const questions = appState.questions[name] || [];
        const total = questions.length;
        const progress = total > 0 ? session.currentIndex + 1 : 0;
        return {
            name: name,
            progress: progress,
            total: total,
            flagCount: appState.flagged[name]?.length || 0,
            roundsCompleted: session.roundsCompleted || 0,
        };
    });

    ui.renderWorkspaces(workspacesData, {
        onPracticeClick: handlePracticeStart,
        onEditClick: handleEditStart,
        onDetailsClick: handleShowDetails,
    });
}

function setupEventListeners() {
    const { DOMElements } = ui;

    DOMElements.settingsBtn.addEventListener('click', () => ui.showView('settings'));
    DOMElements.settingsBackBtn.addEventListener('click', () => ui.showView('workspace'));
    DOMElements.editorBackBtn.addEventListener('click', () => ui.showView('workspace'));
    DOMElements.detailsBackBtn.addEventListener('click', () => {
        refreshWorkspaces();
        ui.showView('workspace');
    });

    DOMElements.createWorkspaceBtn.addEventListener('click', async () => {
        const newName = await ui.showPrompt("Enter the name for the new workspace:");
        if (newName) {
            if (state.addWorkspace(newName)) {
                refreshWorkspaces();
                ui.showView('workspace');
            } else {
                ui.showAlert(`Workspace "${newName}" already exists.`);
            }
        }
    });

    DOMElements.importWorkspaceBtn.addEventListener('click', () => DOMElements.importWorkspaceInput.click());
    DOMElements.exportAllBtn.addEventListener('click', handleExportAll);

    DOMElements.importWorkspaceInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.workspaces && Array.isArray(data.workspaces)) {
                    data.workspaces.forEach(wsData => state.importWorkspace(wsData));
                    ui.showAlert(`${data.workspaces.length} workspaces imported.`);
                } else if (data.workspace && data.questions) {
                    const newName = state.importWorkspace(data);
                    ui.showAlert(`Workspace "${newName}" imported.`);
                } else {
                    ui.showAlert('Invalid JSON format.');
                }
            } catch (error) {
                ui.showAlert('Error parsing JSON file.');
                console.error(error);
            } finally {
                refreshWorkspaces();
                ui.showView('workspace');
            }
        };
        reader.readAsText(file);
        DOMElements.importWorkspaceInput.value = '';
    });

    function updatePracticeViewWithCurrentState() {
        const session = state.getActivePracticeSession();
        if (session) {
            const isFlagged = state.isQuestionFlagged(session.workspaceName, session.currentQuestion);
            ui.updatePracticeView(session.currentQuestion, session, isFlagged);
        }
    }

    DOMElements.nextBtn.addEventListener('click', () => {
        if (state.nextQuestion() === 'new_round') {
            const session = state.getActivePracticeSession();
            ui.showAlert(`Congratulations! Starting Round ${session.roundsCompleted + 1}.`);
        }
        updatePracticeViewWithCurrentState();
        refreshWorkspaces();
    });

    DOMElements.prevBtn.addEventListener('click', () => {
        state.prevQuestion();
        updatePracticeViewWithCurrentState();
        refreshWorkspaces();
    });

    DOMElements.flagBtn.addEventListener('click', () => {
        state.toggleFlagCurrentQuestion();
        updatePracticeViewWithCurrentState();
        refreshWorkspaces();
    });

    DOMElements.exitPracticeBtn.addEventListener('click', () => {
        state.endPracticeSession();
        refreshWorkspaces();
        ui.showView('workspace');
    });

    DOMElements.saveQuestionsBtn.addEventListener('click', () => {
        const questions = DOMElements.questionsInput.value.split('\n').map(q => q.trim()).filter(q => q);
        state.updateActiveWorkspaceQuestions(questions);
        ui.showAlert('Questions saved!');
        refreshWorkspaces();
    });
    
    DOMElements.exportWorkspaceBtn.addEventListener('click', () => {
        const workspaceName = state.getActiveWorkspaceName();
        if(workspaceName) handleExport(workspaceName);
    });

    DOMElements.detailsTabFlagged.addEventListener('click', () => {
        currentDetailView.activeTab = 'flagged';
        currentDetailView.currentPage = 1;
        renderCurrentDetailView();
    });

    DOMElements.detailsTabAll.addEventListener('click', () => {
        currentDetailView.activeTab = 'all';
        currentDetailView.currentPage = 1;
        renderCurrentDetailView();
    });

    DOMElements.detailsPrevPageBtn.addEventListener('click', () => {
        if (currentDetailView.currentPage > 1) {
            currentDetailView.currentPage--;
            renderCurrentDetailView();
        }
    });

    DOMElements.detailsNextPageBtn.addEventListener('click', () => {
        currentDetailView.currentPage++;
        renderCurrentDetailView();
    });
}

let isGamepadLoopRunning = false;
function initGamepad() {
    window.addEventListener("gamepadconnected", (event) => {
        console.log("Gamepad connected:", event.gamepad.id);
        ui.setGamepadActive(true);
        if (!isGamepadLoopRunning) {
            isGamepadLoopRunning = true;
            gameLoop();
        }
    });
    window.addEventListener("gamepaddisconnected", (event) => {
        ui.setGamepadActive(false);
        isGamepadLoopRunning = false;
    });
}

function gameLoop() {
    if (!isGamepadLoopRunning) return;
    const gamepads = navigator.getGamepads();
    if (!gamepads[0]) { ui.setGamepadActive(false); isGamepadLoopRunning = false; return; };
    const gp = gamepads[0];
    const now = performance.now();
    const elapsed = now - (gameLoop.lastTimestamp || 0);
    const BUTTON_COOLDOWN = 180;
    if (elapsed > BUTTON_COOLDOWN) {
        let moved = false;
        const axisX = gp.axes[0] || 0;
        const axisY = gp.axes[1] || 0;
        const AXIS_THRESHOLD = 0.7;
        if (axisX < -AXIS_THRESHOLD || gp.buttons[14].pressed) { ui.navigate('left'); moved = true; } 
        else if (axisX > AXIS_THRESHOLD || gp.buttons[15].pressed) { ui.navigate('right'); moved = true; } 
        else if (axisY < -AXIS_THRESHOLD || gp.buttons[12].pressed) { ui.navigate('up'); moved = true; } 
        else if (axisY > AXIS_THRESHOLD || gp.buttons[13].pressed) { ui.navigate('down'); moved = true; }
        if (moved) gameLoop.lastTimestamp = now;
    }
    if (gp.buttons[0]?.pressed) { 
        if (elapsed > BUTTON_COOLDOWN) { ui.clickFocusedItem(); gameLoop.lastTimestamp = now; }
    } else if (gp.buttons[1]?.pressed) { 
         if (elapsed > BUTTON_COOLDOWN) {
            const activeModal = document.querySelector('#modal-overlay:not(.hidden)');
            if (activeModal) {
                const closeButton = activeModal.querySelector('#modal-cancel-btn, #modal-confirm-btn');
                closeButton?.click();
            } else {
                const backButton = document.querySelector('.view.active #settings-back-btn, .view.active #details-back-btn, .view.active #editor-back-btn, .view.active #exit-practice-btn');
                backButton?.click();
            }
            gameLoop.lastTimestamp = now;
        }
    }
    requestAnimationFrame(gameLoop);
}

function initializeApp() {
    try {
        ui.initUI(); // 关键修复：先初始化 UI 元素引用
        state.loadState();
        theme.initTheme();
        refreshWorkspaces();
        
        const activeSession = state.getActivePracticeSession();
        if (activeSession) {
            const isFlagged = state.isQuestionFlagged(activeSession.workspaceName, activeSession.currentQuestion);
            ui.updatePracticeView(activeSession.currentQuestion, activeSession, isFlagged);
            ui.showView('practice');
        } else {
            ui.showView('workspace');
        }
        
        setupEventListeners(); // 现在调用这个是安全的
        initGamepad();
    } catch (e) {
        console.error("App Initialization Failed:", e);
        alert("应用初始化失败，请按 F12 查看控制台错误。");
    }
}

initializeApp();