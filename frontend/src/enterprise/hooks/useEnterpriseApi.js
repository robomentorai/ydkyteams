export const getEnterpriseApiBaseUrl = () => {
    if (process.env.REACT_APP_ENTERPRISE_API_URL) {
        return process.env.REACT_APP_ENTERPRISE_API_URL;
    }
    const urlParams = new URLSearchParams(window.location.search);
    const apiParam = urlParams.get('api');
    if (apiParam) {
        return apiParam;
    }
    return '/api/enterprise';
};

export const fetchEnterprise = async (endpoint, options = {}) => {
    const baseUrl = getEnterpriseApiBaseUrl();
    const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });
    return response.json();
};
