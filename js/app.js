import { state, isProjectList, addProject, changeStatus, removeProject } from './state.js';
import { readStorage, writeStorage } from './storage.js';
import { getTheme, render, ui } from './render.js';

const { title, description } = ui.form.elements;
const fields = [title, description];

async function loadProjects() {
    const retryFocused = document.activeElement === ui.retry;
    const saved = readStorage();
    state.warning = saved.warning;

    if (saved.data) {
        state.projects = saved.data.projects;
        state.theme = saved.data.theme;
        state.filter = saved.data.filter;
        state.phase = 'success';
    } else {
        state.phase = 'loading';
        render();

        try {
            await new Promise(resolve => setTimeout(resolve, 350));
            const response = await fetch('./data/projects.json', { cache: 'no-store' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const projects = await response.json();
            if (!isProjectList(projects)) throw new Error('Некорректная структура проектов');
            state.projects = projects;
            state.phase = 'success';
        } catch {
            state.phase = 'error';
        }
    }

    render();
    if (retryFocused) {
        (state.phase === 'success' ? ui.query : ui.retry).focus();
    }
}

function saveAndRender() {
    state.warning = writeStorage(state.projects, state.theme, state.filter)
        ? ''
        : 'Не удалось сохранить изменения. Они доступны до перезагрузки страницы.';
    render();
}

function resetFilters() {
    state.query = '';
    state.filter = 'all';
}

function clearFormError() {
    ui.formError.textContent = '';
    for (const field of fields) field.removeAttribute('aria-invalid');
}

function closeProjectDialog() {
    ui.form.reset();
    clearFormError();
    ui.dialog.close();
    ui.add.focus();
}

function submitProject(event) {
    event.preventDefault();
    clearFormError();

    const titleText = title.value.trim();
    const descriptionText = description.value.trim();
    for (const [field, value] of [[title, titleText], [description, descriptionText]]) {
        if (value.length >= field.minLength && value.length <= field.maxLength) continue;

        const name = field === title ? 'Название' : 'Описание';
        field.setAttribute('aria-invalid', 'true');
        ui.formError.textContent = `${name}: от ${field.minLength} до ${field.maxLength} символов.`;
        field.focus();
        return;
    }

    addProject(titleText, descriptionText);
    resetFilters();
    saveAndRender();
    closeProjectDialog();
}

function focusCardAction(projectId, index, action) {
    const cards = [...ui.projects.children];
    const card = cards.find(item => item.dataset.id === projectId) ??
        cards[Math.min(index, cards.length - 1)];
    (card?.querySelector(`[data-action="${action}"]`) ?? ui.add).focus();
}

function bindEvents() {
    ui.query.addEventListener('input', () => {
        state.query = ui.query.value;
        render();
    });
    ui.filter.addEventListener('change', () => {
        state.filter = ui.filter.value;
        saveAndRender();
    });
    ui.reset.addEventListener('click', () => {
        resetFilters();
        saveAndRender();
        ui.query.focus();
    });
    ui.retry.addEventListener('click', loadProjects);
    ui.theme.addEventListener('click', () => {
        state.theme = getTheme() === 'dark' ? 'light' : 'dark';
        saveAndRender();
    });

    ui.add.addEventListener('click', () => ui.dialog.showModal());
    ui.cancel.addEventListener('click', closeProjectDialog);
    ui.dialog.addEventListener('cancel', event => {
        event.preventDefault();
        closeProjectDialog();
    });
    ui.form.addEventListener('submit', submitProject);

    ui.projects.addEventListener('change', event => {
        const select = event.target.closest('select[data-action="status"]');
        if (!select) return;

        const card = select.closest('.project');
        const index = [...ui.projects.children].indexOf(card);
        changeStatus(card.dataset.id, select.value);
        saveAndRender();
        focusCardAction(card.dataset.id, index, 'status');
    });
    ui.projects.addEventListener('click', event => {
        const button = event.target.closest('button[data-action="delete"]');
        if (!button) return;

        const card = button.closest('.project');
        const project = state.projects.find(item => item.id === card.dataset.id);
        if (!project || !window.confirm(`Удалить проект «${project.title}»?`)) return;

        const index = [...ui.projects.children].indexOf(card);
        removeProject(project.id);
        saveAndRender();
        focusCardAction(project.id, index, 'delete');
    });
}

bindEvents();
loadProjects();
