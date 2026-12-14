import { state, getVisibleProjects, getStats } from './state.js';

const template = document.querySelector('#project-template');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

export const ui = {
    add: document.querySelector('#add'),
    query: document.querySelector('#query'),
    filter: document.querySelector('#filter'),
    projects: document.querySelector('#projects'),
    retry: document.querySelector('#retry'),
    reset: document.querySelector('#reset'),
    theme: document.querySelector('#theme'),
    dialog: document.querySelector('#dialog'),
    form: document.querySelector('#form'),
    formError: document.querySelector('#form-error'),
    cancel: document.querySelector('#cancel'),
    feedback: document.querySelector('#feedback'),
    warning: document.querySelector('#warning'),
    message: document.querySelector('#message'),
    counters: {
        total: document.querySelector('#total'),
        working: document.querySelector('#working'),
        done: document.querySelector('#done')
    }
};

export function getTheme() {
    return state.theme ?? (systemTheme.matches ? 'dark' : 'light');
}

export function renderTheme() {
    const theme = getTheme();
    document.documentElement.dataset.theme = theme;
    ui.theme.setAttribute('aria-pressed', String(theme === 'dark'));
    ui.theme.textContent = theme === 'dark' ? 'Тёмная тема' : 'Светлая тема';
}

systemTheme.addEventListener('change', renderTheme);

function renderCard(project) {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.id = project.id;
    card.querySelector('h2').textContent = project.title;
    card.querySelector('p').textContent = project.description;

    const status = card.querySelector('[data-action="status"]');
    status.value = project.status;
    status.setAttribute('aria-label', `Статус проекта «${project.title}»`);

    const progress = card.querySelector('progress');
    progress.value = project.progress;
    progress.setAttribute('aria-label', `Прогресс проекта «${project.title}»`);
    card.querySelector('.percent').textContent = `${project.progress}%`;
    card.querySelector('[data-action="delete"]').setAttribute(
        'aria-label', `Удалить проект «${project.title}»`
    );
    return card;
}

export function render() {
    const ready = state.phase === 'success';
    const projects = ready ? getVisibleProjects() : [];
    const hasFilters = state.filter !== 'all' || state.query.trim() !== '';
    const empty = ready && projects.length === 0;

    const stats = getStats();
    for (const [key, counter] of Object.entries(ui.counters)) {
        counter.textContent = ready ? stats[key] : '—';
    }

    if (ui.query.value !== state.query) ui.query.value = state.query;
    ui.filter.value = state.filter;
    for (const control of [ui.query, ui.filter, ui.add, ui.theme]) {
        control.disabled = !ready;
    }

    ui.warning.hidden = state.warning === '';
    ui.warning.textContent = state.warning;
    ui.feedback.dataset.phase = empty ? 'empty' : state.phase;
    ui.feedback.hidden = ready && !empty;
    ui.retry.hidden = state.phase !== 'error';
    ui.reset.hidden = !empty || !hasFilters;
    if (state.phase === 'loading') {
        ui.message.textContent = 'Загружаем проекты…';
    } else if (state.phase === 'error') {
        ui.message.textContent = 'Не удалось загрузить проекты. Повторите попытку.';
    } else if (empty) {
        ui.message.textContent = hasFilters
            ? 'По заданным условиям ничего не найдено.'
            : 'Проектов пока нет. Добавьте первый проект.';
    } else {
        ui.message.textContent = '';
    }

    ui.projects.setAttribute('aria-busy', String(state.phase === 'loading'));
    ui.projects.replaceChildren(...projects.map(renderCard));
    renderTheme();
}
