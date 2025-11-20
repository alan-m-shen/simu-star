// js/ui.js

const icons = {
    flagged: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z"/></svg>`,
    unflagged: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6zm3.6 8h-3.36l-.4-2H7V6h7.4l.4 2H18v6z"/></svg>`
};

export let DOMElements = {};

export function initUI() {
    DOMElements = {
        views: {
            workspace: document.getElementById('workspace-view'),
            practice: document.getElementById('practice-view'),
            editor: document.getElementById('editor-view'),
            details: document.getElementById('details-view'),
            settings: document.getElementById('settings-view'),
        },
        settingsBtn: document.getElementById('settings-btn'),
        workspaceCardContainer: document.getElementById('workspace-card-container'),
        
        questionDisplay: document.getElementById('question-display'),
        prevBtn: document.getElementById('prev-btn'),
        nextBtn: document.getElementById('next-btn'),
        flagBtn: document.getElementById('flag-btn'),
        exitPracticeBtn: document.getElementById('exit-practice-btn'),
        
        editorWorkspaceName: document.getElementById('editor-workspace-name'),
        questionsInput: document.getElementById('questions-input'),
        exportWorkspaceBtn: document.getElementById('export-workspace-btn'),
        saveQuestionsBtn: document.getElementById('save-questions-btn'),
        editorBackBtn: document.getElementById('editor-back-btn'),

        detailsWorkspaceName: document.getElementById('details-workspace-name'),
        detailsBackBtn: document.getElementById('details-back-btn'),
        detailsTabFlagged: document.getElementById('details-tab-flagged'),
        detailsTabAll: document.getElementById('details-tab-all'),
        detailsListContainer: document.getElementById('details-list-container'),
        detailsPaginationContainer: document.getElementById('details-pagination-container'),
        detailsPrevPageBtn: document.getElementById('details-prev-page-btn'),
        detailsNextPageBtn: document.getElementById('details-next-page-btn'),
        detailsPageInfo: document.getElementById('details-page-info'),

        settingsBackBtn: document.getElementById('settings-back-btn'),
        createWorkspaceBtn: document.getElementById('create-workspace-btn'),
        importWorkspaceBtn: document.getElementById('import-workspace-btn'),
        exportAllBtn: document.getElementById('export-all-btn'),
        
        importWorkspaceInput: document.getElementById('import-workspace-input'),

        modal: {
            overlay: document.getElementById('modal-overlay'),
            box: document.getElementById('modal-box'),
            message: document.getElementById('modal-message'),
            input: document.getElementById('modal-input'),
            actions: document.getElementById('modal-actions'),
            cancelBtn: document.getElementById('modal-cancel-btn'),
            confirmBtn: document.getElementById('modal-confirm-btn'),
        },
        
        themeSelector: document.getElementById('theme-selector'),
        accentColorSelector: document.getElementById('accent-color-selector'),
        body: document.body
    };
}

// --- Gamepad Navigation ---
let focusedButtonIndex = 0;
let selectableItems = [];
let gamepadActive = false;

export function setGamepadActive(isActive) {
    gamepadActive = isActive;
    if (!isActive) {
        clearGamepadFocus();
    } else {
        updateGamepadFocus();
    }
}

function getSelectableItems() {
    const activeView = document.querySelector('.view.active');
    if (!activeView) return [];

    if (!DOMElements.modal.overlay.classList.contains('hidden')) {
        return Array.from(DOMElements.modal.box.querySelectorAll('.btn:not(:disabled)'));
    }
    return Array.from(activeView.querySelectorAll('.btn:not(:disabled)'));
}

function clearGamepadFocus() {
    document.querySelectorAll('.gamepad-selected').forEach(item => item.classList.remove('gamepad-selected'));
}

export function updateGamepadFocus() {
    if (!gamepadActive) return;
    clearGamepadFocus();
    selectableItems = getSelectableItems();
    if (selectableItems.length === 0) return;

    if (focusedButtonIndex >= selectableItems.length) focusedButtonIndex = 0;
    
    const itemToFocus = selectableItems[focusedButtonIndex];
    if (itemToFocus) {
        itemToFocus.classList.add('gamepad-selected');
        itemToFocus.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
}

export function navigate(direction) {
    if (!gamepadActive || selectableItems.length === 0) return;
    let newIndex = focusedButtonIndex;
    const goPrev = direction === 'left' || direction === 'up';
    const goNext = direction === 'right' || direction === 'down';
    if (goPrev) {
        newIndex = (focusedButtonIndex - 1 + selectableItems.length) % selectableItems.length;
    } else if (goNext) {
        newIndex = (focusedButtonIndex + 1) % selectableItems.length;
    }
    focusedButtonIndex = newIndex;
    updateGamepadFocus();
}

export function clickFocusedItem() {
    if (!gamepadActive || selectableItems.length === 0) return;
    if (focusedButtonIndex < selectableItems.length) {
        selectableItems[focusedButtonIndex].click();
    }
}

export function showView(viewName) {
    if (!DOMElements.views) return;
    Object.values(DOMElements.views).forEach(view => view.classList.remove('active'));
    DOMElements.views[viewName].classList.add('active');
    focusedButtonIndex = 0;
    setTimeout(updateGamepadFocus, 50);
}

export function renderWorkspaces(workspacesData, eventHandlers) {
    const container = DOMElements.workspaceCardContainer;
    container.innerHTML = '';
    if (workspacesData.length === 0) {
        container.innerHTML = `<p style="color: var(--text-secondary); padding: 0 2rem;">No workspaces yet. Create one to get started!</p>`;
    } else {
        workspacesData.forEach(data => {
            const { name, progress, total, roundsCompleted } = data;
            const card = document.createElement('div');
            card.className = 'workspace-card';
            card.innerHTML = `
                <h3 class="workspace-card-title">${name}</h3>
                <div class="workspace-card-stats">
                    <span>${total > 0 ? `${progress}/${total}` : 'Empty'}</span>
                    <span>🔄 ${roundsCompleted}</span>
                </div>
                <div class="progress-bar-container">
                    <div class="progress-bar-fill" style="width: ${total > 0 ? (progress / total) * 100 : 0}%"></div>
                </div>
                <div class="workspace-card-actions">
                    <button class="btn btn--primary practice-btn">${total > 0 ? 'Practice' : 'Add Questions'}</button>
                    <button class="btn btn--primary details-btn">Details</button>
                    <button class="btn btn--primary edit-btn">Edit</button>
                </div>
            `;
            const practiceBtn = card.querySelector('.practice-btn');
            if (total > 0) {
                practiceBtn.addEventListener('click', (e) => { e.stopPropagation(); eventHandlers.onPracticeClick(name); });
            } else {
                practiceBtn.addEventListener('click', (e) => { e.stopPropagation(); eventHandlers.onEditClick(name); });
            }
            card.querySelector('.edit-btn').addEventListener('click', (e) => { e.stopPropagation(); eventHandlers.onEditClick(name); });
            card.querySelector('.details-btn').addEventListener('click', (e) => { e.stopPropagation(); eventHandlers.onDetailsClick(name); });
            card.querySelector('.details-btn').disabled = total === 0;
            container.appendChild(card);
        });
    }
    updateGamepadFocus();
}

export function updatePracticeView(question, session, isFlagged) {
    DOMElements.questionDisplay.textContent = question || "No questions. Add some in the editor!";
    DOMElements.flagBtn.innerHTML = isFlagged ? icons.flagged : icons.unflagged;
    DOMElements.flagBtn.classList.toggle('active', isFlagged);
    DOMElements.prevBtn.disabled = session.currentIndex <= 0 && session.roundsCompleted === 0;
    DOMElements.nextBtn.disabled = false;
}

export function updateEditorView(workspaceName, questions) {
    DOMElements.editorWorkspaceName.textContent = workspaceName;
    DOMElements.questionsInput.value = questions.join('\n');
}

export function renderDetailsView(workspaceName, allQuestions, flaggedQuestions, activeTab, page = 1) {
    DOMElements.detailsWorkspaceName.textContent = workspaceName;
    const container = DOMElements.detailsListContainer;
    container.innerHTML = '';
    DOMElements.detailsTabFlagged.classList.toggle('active', activeTab === 'flagged');
    DOMElements.detailsTabAll.classList.toggle('active', activeTab === 'all');
    const questionsToShow = activeTab === 'flagged' ? flaggedQuestions : allQuestions;

    if (questionsToShow.length === 0) {
        container.innerHTML = `<p style="color: var(--text-secondary);">No questions to show in this tab.</p>`;
        DOMElements.detailsPaginationContainer.classList.add('hidden');
        return;
    }

    let pageSize = 10; 
    const totalPages = Math.max(1, Math.ceil(questionsToShow.length / pageSize));
    const currentPage = Math.max(1, Math.min(page, totalPages));

    DOMElements.detailsPaginationContainer.classList.remove('hidden');
    const pageStart = (currentPage - 1) * pageSize;
    const pageOfQuestions = questionsToShow.slice(pageStart, pageStart + pageSize);

    const list = document.createElement('ul');
    pageOfQuestions.forEach(q => {
        const item = document.createElement('li');
        item.textContent = q;
        if (flaggedQuestions.includes(q)) item.classList.add('is-flagged');
        list.appendChild(item);
    });
    container.appendChild(list);
    DOMElements.detailsPageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
    DOMElements.detailsPrevPageBtn.disabled = currentPage === 1;
    DOMElements.detailsNextPageBtn.disabled = currentPage === totalPages;
    setTimeout(updateGamepadFocus, 50);
}

function showModal(config) {
    const { modal } = DOMElements;
    modal.message.textContent = config.message;
    modal.input.classList.toggle('hidden', config.type !== 'prompt');
    modal.cancelBtn.classList.toggle('hidden', config.type === 'alert');
    modal.confirmBtn.textContent = config.confirmText || 'OK';
    if (config.type === 'prompt') modal.input.value = '';
    modal.overlay.classList.remove('hidden');
    focusedButtonIndex = 0;
    updateGamepadFocus();

    return new Promise((resolve) => {
        const confirmHandler = () => { cleanup(); resolve(config.type === 'prompt' ? modal.input.value.trim() : true); };
        const cancelHandler = () => { cleanup(); resolve(null); };
        const cleanup = () => {
            modal.overlay.classList.add('hidden');
            modal.confirmBtn.removeEventListener('click', confirmHandler);
            modal.cancelBtn.removeEventListener('click', cancelHandler);
            updateGamepadFocus();
        };
        modal.confirmBtn.addEventListener('click', confirmHandler);
        modal.cancelBtn.addEventListener('click', cancelHandler);
    });
}

export function showAlert(message) { return showModal({ type: 'alert', message }); }
export function showPrompt(message) { return showModal({ type: 'prompt', message }); }