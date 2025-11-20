// js/theme.js

import * as state from './state.js';

const DOMElements = {
    themeSelector: document.getElementById('theme-selector'),
    accentColorSelector: document.getElementById('accent-color-selector'),
    body: document.body,
};

const ACCENT_COLORS = [
    { name: 'Default Blue', value: '#00aaff' },
    { name: 'Purple', value: '#9d84ff' },
    { name: 'Green', value: '#44d48a' },
    { name: 'Orange', value: '#ff9a4f' },
    { name: 'Pink', value: '#ff74a4' },
];

let systemThemeListener = null;

function applyTheme(theme) {
    if (systemThemeListener) {
        systemThemeListener.removeEventListener('change', handleSystemThemeChange);
    }

    if (theme === 'system') {
        DOMElements.body.dataset.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        systemThemeListener = window.matchMedia('(prefers-color-scheme: dark)');
        systemThemeListener.addEventListener('change', handleSystemThemeChange);
    } else {
        DOMElements.body.dataset.theme = theme;
    }
    
    // Update radio buttons
    const radio = DOMElements.themeSelector.querySelector(`input[value=${theme}]`);
    if (radio) radio.checked = true;
}

function handleSystemThemeChange(e) {
    DOMElements.body.dataset.theme = e.matches ? 'dark' : 'light';
}

function applyAccentColor(colorValue) {
    document.documentElement.style.setProperty('--accent-primary', colorValue);
    document.documentElement.style.setProperty('--accent-primary-hover', `${colorValue}cc`); // Add some transparency for hover

    // Update selected class
    DOMElements.accentColorSelector.querySelectorAll('.color-swatch').forEach(swatch => {
        swatch.classList.toggle('selected', swatch.dataset.color === colorValue);
    });
}

function populateAccentSelector() {
    DOMElements.accentColorSelector.innerHTML = '';
    ACCENT_COLORS.forEach(color => {
        const swatch = document.createElement('button');
        swatch.className = 'color-swatch';
        swatch.title = color.name;
        swatch.dataset.color = color.value;
        swatch.style.backgroundColor = color.value;
        DOMElements.accentColorSelector.appendChild(swatch);
    });
}

export function initTheme() {
    populateAccentSelector();
    const savedSettings = state.getThemeSettings();

    applyTheme(savedSettings.theme);
    applyAccentColor(savedSettings.accentColor);

    DOMElements.themeSelector.addEventListener('change', (e) => {
        const newTheme = e.target.value;
        applyTheme(newTheme);
        state.setTheme(newTheme);
    });

    DOMElements.accentColorSelector.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch');
        if (swatch) {
            const newColor = swatch.dataset.color;
            applyAccentColor(newColor);
            state.setAccentColor(newColor);
        }
    });
}
