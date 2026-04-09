const ACCESS_TOKEN_KEY = 'ccna-learning-access-token';
const LOGOUT_MARKER_KEY = 'ccna-learning-logout-intent';
const API_BASE = '/api';

const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY) || '';

const setAccessToken = (token) => {
    if (!token) {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        return;
    }

    localStorage.setItem(ACCESS_TOKEN_KEY, token);
};

const setLogoutIntent = (value) => {
    if (value) {
        localStorage.setItem(LOGOUT_MARKER_KEY, '1');
        return;
    }

    localStorage.removeItem(LOGOUT_MARKER_KEY);
};

const hasLogoutIntent = () => localStorage.getItem(LOGOUT_MARKER_KEY) === '1';

const parseApiResponse = async (response) => {
    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
        return null;
    }

    try {
        return await response.json();
    } catch {
        return null;
    }
};

const request = async (path, options = {}, includeAuth = true) => {
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (includeAuth) {
        const token = getAccessToken();
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        credentials: 'include',
    });

    const data = await parseApiResponse(response);

    return {
        ok: response.ok,
        status: response.status,
        data,
    };
};

const refreshAccessToken = async () => {
    const response = await request('/auth/refresh', { method: 'POST' }, false);

    if (!response.ok || !response.data?.accessToken) {
        setAccessToken('');
        return null;
    }

    setAccessToken(response.data.accessToken);
    setLogoutIntent(false);
    return response.data.accessToken;
};

const authedRequest = async (path, options = {}) => {
    let response = await request(path, options, true);

    if (response.status !== 401) {
        return response;
    }

    const refreshedToken = await refreshAccessToken();

    if (!refreshedToken) {
        return response;
    }

    response = await request(path, options, true);
    return response;
};

const throwApiError = (response, fallbackMessage) => {
    const message = response.data?.message || fallbackMessage;
    throw new Error(message);
};

export const registerUser = async ({ name, email, password }) => {
    const response = await request(
        '/auth/register',
        {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
        },
        false
    );

    if (!response.ok) {
        throwApiError(response, 'Đăng ký thất bại.');
    }

    setAccessToken(response.data.accessToken);
    setLogoutIntent(false);
    return response.data.user;
};

export const loginUser = async ({ email, password }) => {
    const response = await request(
        '/auth/login',
        {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        },
        false
    );

    if (!response.ok) {
        throwApiError(response, 'Đăng nhập thất bại.');
    }

    setAccessToken(response.data.accessToken);
    setLogoutIntent(false);
    return response.data.user;
};

export const logoutUser = async () => {
    // Always log out locally first so UI never gets stuck in logged-in state.
    setLogoutIntent(true);
    setAccessToken('');

    try {
        await request('/auth/logout', { method: 'POST' }, false);
    } catch {
        // Keep local logout state even when network request fails.
    }
};

export const getSessionUser = async () => {
    // If user explicitly logged out, do not silently restore session.
    if (hasLogoutIntent()) {
        return null;
    }

    const response = await authedRequest('/auth/me', { method: 'GET' });

    if (!response.ok || !response.data?.user) {
        return null;
    }

    setLogoutIntent(false);

    return response.data.user;
};

export const getUserProgress = async () => {
    const response = await authedRequest('/progress', { method: 'GET' });

    if (!response.ok) {
        return null;
    }

    return response.data?.progress || null;
};

export const saveUserProgress = async (progress) => {
    const response = await authedRequest('/progress', {
        method: 'PUT',
        body: JSON.stringify(progress),
    });

    if (!response.ok) {
        throwApiError(response, 'Không thể lưu tiến trình.');
    }
};

export const saveQuizAttempt = async (attemptPayload) => {
    const response = await authedRequest('/attempts', {
        method: 'POST',
        body: JSON.stringify(attemptPayload),
    });

    if (!response.ok) {
        throwApiError(response, 'Không thể lưu lịch sử làm bài.');
    }

    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ccna-attempt-saved'));
    }

    return response.data;
};

export const getAttemptSummary = async () => {
    const response = await authedRequest('/attempts/summary', {
        method: 'GET',
    });

    if (!response.ok) {
        throwApiError(response, 'Không thể tải thống kê luyện tập.');
    }

    return response.data;
};

export const getChapters = async () => {
    const response = await authedRequest('/chapters', {
        method: 'GET',
    });

    if (!response.ok) {
        throwApiError(response, 'Không thể tải danh sách chapter.');
    }

    return response.data?.chapters || [];
};
