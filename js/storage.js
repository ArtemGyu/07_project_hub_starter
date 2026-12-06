import { isProjectList } from './state.js';

const KEY = 'project-hub:v1';

export function readStorage() {
    let saved;
    try {
        saved = localStorage.getItem(KEY);
    } catch {
        return { data: null, warning: 'Хранилище недоступно. Загружаем исходные проекты.' };
    }

    if (saved === null) return { data: null, warning: '' };

    try {
        const data = JSON.parse(saved);
        if (data && isProjectList(data.projects) &&
            [null, 'light', 'dark'].includes(data.theme)) {
            return { data, warning: '' };
        }
    } catch {
        // Ошибка разбора и нарушение структуры требуют одинакового восстановления.
    }

    return { data: null, warning: 'Сохранённые данные повреждены. Загружаем исходные проекты.' };
}

export function writeStorage(projects, theme) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ projects, theme }));
        return true;
    } catch {
        return false;
    }
}
