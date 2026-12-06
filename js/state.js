const statuses = new Set(['new', 'in_progress', 'done']);

export const state = {
    projects: [],
    query: '',
    filter: 'all',
    theme: null,
    phase: 'loading',
    warning: ''
};

function progressForStatus(status, progress) {
    if (status === 'new') return 0;
    if (status === 'done') return 100;
    return progress >= 1 && progress <= 99 ? progress : 50;
}

export function isProjectList(projects) {
    return Array.isArray(projects) && projects.every(project =>
        project &&
        typeof project.id === 'string' && project.id.trim() !== '' &&
        typeof project.title === 'string' && project.title.trim() !== '' &&
        typeof project.description === 'string' && project.description.trim() !== '' &&
        statuses.has(project.status) &&
        Number.isInteger(project.progress) &&
        project.progress === progressForStatus(project.status, project.progress)
    ) && new Set(projects.map(project => project.id)).size === projects.length;
}

export function isProjectFilter(filter) {
    return filter === 'all' || statuses.has(filter);
}

export function getVisibleProjects() {
    const query = state.query.trim().toLocaleLowerCase('ru');
    return state.projects.filter(project =>
        (state.filter === 'all' || project.status === state.filter) &&
        (project.title.toLocaleLowerCase('ru').includes(query) ||
            project.description.toLocaleLowerCase('ru').includes(query))
    );
}

export function getStats() {
    return {
        total: state.projects.length,
        working: state.projects.filter(project => project.status === 'in_progress').length,
        done: state.projects.filter(project => project.status === 'done').length
    };
}

export function addProject(title, description) {
    let id;
    do {
        id = crypto.randomUUID?.() ?? Array.from(
            crypto.getRandomValues(new Uint32Array(4)),
            part => part.toString(16).padStart(8, '0')
        ).join('');
    } while (state.projects.some(project => project.id === id));

    state.projects.push({ id, title, description, status: 'new', progress: 0 });
}

export function changeStatus(id, status) {
    const project = state.projects.find(item => item.id === id);
    if (!project || !statuses.has(status)) return;

    project.progress = progressForStatus(status, project.progress);
    project.status = status;
}

export function removeProject(id) {
    state.projects = state.projects.filter(project => project.id !== id);
}
