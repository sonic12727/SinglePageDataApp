const API_BASE_URL = '/api/employees';
const AUTH_BASE_URL = '/api/auth';

// Вспомогательный метод для получения заголовков с JWT токеном
const getHeaders = (contentType = 'application/json') =>
{
    const token = localStorage.getItem('token');
    const headers = {};

    if (contentType)
    {
        headers['Content-Type'] = contentType;
    }
    if (token)
    {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

export const employeeService =
{
    async login(email, password)
    {
        const response = await fetch(`${AUTH_BASE_URL}/login`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
        if (!response.ok)
        {
            const err = await response.json();
            throw new Error(err.message || 'Ошибка авторизации');
        }
        
        const data = await response.json();
        return data;
    },

    async logout()
    {
        await fetch(`${AUTH_BASE_URL}/logout`, {method: 'POST', headers: getHeaders(null)});
    },

    async checkAuth()
    {
        const response = await fetch(`${AUTH_BASE_URL}/me`, 
        {
            headers: getHeaders(null)
        });
        if (!response.ok) throw new Error('Сессия отсутствует');
        return await response.json();
    },

    async getAllEmployees()
    {
        try
        {
            const response = await fetch(API_BASE_URL, {
                headers: getHeaders(null)
            });

            if (!response.ok)
            {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }
            return await response.json();
        }
        catch (error)
        {
            console.error("Не удалось загрузить сотрудников:", error);
            throw error;
        }
    },

    async createEmployee(employeeData)
    {
        try
        {
            const response = await fetch(API_BASE_URL, {
                method: 'POST',
                headers: getHeaders(),
                body: JSON.stringify(employeeData)
            });

            if (!response.ok)
            {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }
            return await response.json();
        }
        catch (error)
        {
            console.error("Не удалось добавить сотрудника:", error);
            throw error;
        }
    },

    async updateEmployee(id, employeeData)
    {
        try
        {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'PUT',
                headers: getHeaders(),
                body: JSON.stringify(employeeData)
            });

            if (!response.ok)
            {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }
            return true;
        }
        catch (error)
        {
            console.error(`Не удалось обновить сотрудника с id ${id}:`, error);
            throw error;
        }
    },

    async deleteEmployee(id)
    {
        try
        {
            const response = await fetch(`${API_BASE_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders(null)
            });

            if (!response.ok)
            {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }
            return true;
        }
        catch (error)
        {
            console.error(`Не удалось удалить сотрудника с id ${id}:`, error);
            throw error;
        }
    }
};