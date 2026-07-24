import { useState, useEffect } from 'react';
import { employeeService } from './api/employeeService';
import EmployeeModal from './components/EmployeeModal.jsx';
import './employee-dashboard.css';

function App()
{
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(false);
    const [authChecking, setAuthChecking] = useState(true);
    const [user, setUser] = useState(null);
    const [loginData, setLoginData] = useState({ email: '', password: '' });

    // baseSalary и indexationPercent
    const [formData, setFormData] = useState({
        id: 0,
        fullName: '',
        position: '',
        salary: '',
        department: '',
        baseSalary: '',
        indexationPercent: 0
    });
    const [isEditing, setIsEditing] = useState(false);

    // Стейты для фильтрации (ФИО, Должность, Отдел)
    const [filterFullName, setFilterFullName] = useState('');
    const [filterPosition, setFilterPosition] = useState('');
    const [filterOtdel, setFilterOtdel] = useState('');

    // Управление темой
    const [theme, setTheme] = useState(() =>
    {
        return localStorage.getItem('theme') || 'light';
    });

    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        onConfirm: () => { }
    });

    useEffect(() =>
    {
        document.body.className = theme === 'dark' ? 'dark-theme' : 'light-theme';
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () =>
    {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    useEffect(() =>
    {
        const verifyAuth = async () =>
        {
            try
            {
                const token = localStorage.getItem('token');
                if (!token)
                {
                    setUser(null);
                    setAuthChecking(false);
                    return;
                }
                const currentUser = await employeeService.checkAuth();
                setUser(currentUser);
            }
            catch
            {
                localStorage.removeItem('token');
                setUser(null);
            }
            finally
            {
                setAuthChecking(false);
            }
        };
        verifyAuth();
    }, []);

    useEffect(() =>
    {
        if (user)
        {
            loadEmployees();
        }
    }, [user]);

    const loadEmployees = async () =>
    {
        try
        {
            setLoading(true);
            const data = await employeeService.getAllEmployees();
            setEmployees(data);
        }
        catch (error)
        {
            alert('Ошибка при загрузке данных');
        }
        finally
        {
            setLoading(false);
        }
    };

    const handleLoginChange = (e) =>
    {
        const { name, value } = e.target;
        setLoginData({ ...loginData, [name]: value });
    };

    const handleLoginSubmit = async (e) =>
    {
        e.preventDefault();

        if (!loginData.email || !loginData.password)
        {
            alert('Заполните данные для входа');
            return;
        }
        try
        {
            const data = await employeeService.login(loginData.email, loginData.password);
            localStorage.setItem('token', data.token);
            setUser({ email: data.email, role: data.role });
        }
        catch (error)
        {
            alert(error.message);
        }
    };

    const handleLogout = async () =>
    {
        try
        {
            await employeeService.logout();
        }
        catch { }

        localStorage.removeItem('token');
        setUser(null);
        setEmployees([]);
    };

    // Обработка ввода в инпуты с автоматическим пересчётом зарплаты
    const handleInputChange = (e) =>
    {
        const { name, value } = e.target;

        if (name === 'indexationPercent')
        {
            const pct = value === '' ? 0 : Number(value);

            // Определяем исходную зарплату до индексации
            const base = formData.baseSalary !== '' && formData.baseSalary !== undefined
                ? Number(formData.baseSalary)
                : (formData.salary === '' ? 0 : Number(formData.salary));

            // Рассчитываем проиндексированную сумму (округление до целого)
            const indexedSalary = Math.round(base * (1 + pct / 100));

            setFormData({
                ...formData,
                indexationPercent: value,
                salary: indexedSalary
            });
        }
        else if (name === 'salary')
        {
            const numVal = value === '' ? '' : Number(value);
            // При ручном изменении зарплаты она становится базовой, а процент сбрасывается в 0
            setFormData({
                ...formData,
                salary: numVal,
                baseSalary: numVal,
                indexationPercent: 0
            });
        }
        else
        {
            setFormData({
                ...formData,
                [name]: value
            });
        }
    };

    const closeModal = () =>
    {
        setModalConfig({ isOpen: false, title: '', onConfirm: () => { } });
    };

    const handleSubmit = (e) =>
    {
        e.preventDefault();

        const fullNameTrimmed = formData.fullName.trim();
        const positionTrimmed = formData.position.trim();
        const departmentTrimmed = formData.department.trim();

        if (!fullNameTrimmed || !positionTrimmed || !departmentTrimmed || !formData.salary)
        {
            alert('Пожалуйста, заполните все поля!');
            return;
        }

        const fullNameRegex = /^[a-zA-Zа-яА-ЯЁё]+ [a-zA-Zа-яА-ЯЁё]+ [a-zA-Zа-яА-ЯЁё]+$/;
        if (!fullNameRegex.test(fullNameTrimmed))
        {
            alert('Ошибка создания сотрудника: Поле ФИО должно содержать только буквы и строго соответствовать формату "Фамилия Имя Отчество"');
            return;
        }

        const positionRegex = /^[a-zA-Zа-яА-ЯЁё\s-]+$/;
        if (!positionRegex.test(positionTrimmed))
        {
            alert('Ошибка создания сотрудника: Поле "Должность" содержит недопустимые спецсимволы.');
            return;
        }

        const departmentRegex = /^[a-zA-Zа-яА-ЯЁё\s-]+$/;
        if (!departmentRegex.test(departmentTrimmed))
        {
            alert('Ошибка создания сотрудника: Поле "Отдел" содержит недопустимые спецсимволы.');
            return;
        }

        if (Number(formData.salary) <= 0)
        {
            alert('Ошибка создания сотрудника: Заработная плата должна быть положительным числом больше нуля.');
            return;
        }

        // Подготавливаем чистый объект без технических полей формы для отправки на бэкенд
        const cleanedFormData =
        {
            id: formData.id,
            fullName: fullNameTrimmed,
            position: positionTrimmed,
            department: departmentTrimmed,
            salary: Number(formData.salary)
        };

        const title = isEditing ? 'Вы уверены, что хотите сохранить изменения в данных сотрудника?' : 'Вы уверены, что хотите добавить нового сотрудника в список?';

        setModalConfig({
            isOpen: true,
            title,
            onConfirm: async () =>
            {
                try
                {
                    if (isEditing)
                    {
                        await employeeService.updateEmployee(cleanedFormData.id, cleanedFormData);
                    }
                    else
                    {
                        const { id, ...newEmployeeData } = cleanedFormData;
                        await employeeService.createEmployee(newEmployeeData);
                    }
                    resetForm();
                    await loadEmployees(); // Данные в таблице обновляются только после успешного сохранения
                }
                catch
                {
                    alert('Ошибка при сохранении данных');
                }
                finally {
                    closeModal();
                }
            }
        });
    };

    const handleDelete = (id) =>
    {
        setModalConfig({
            isOpen: true,
            title: 'Вы уверены, что хотите удалить этого сотрудника из списка?',
            onConfirm: async () =>
            {
                try
                {
                    await employeeService.deleteEmployee(id);
                    await loadEmployees();
                }
                catch
                {
                    alert('Ошибка при удалении');
                }
                finally
                {
                    closeModal();
                }
            }
        });
    };

    const handleEditClick = (employee) =>
    {
        setIsEditing(true);
        setFormData({
            ...employee,
            baseSalary: employee.salary,
            indexationPercent: 0
        });
    };

    const resetForm = () =>
    {
        setIsEditing(false);
        setFormData({
            id: 0,
            fullName: '',
            position: '',
            salary: '',
            department: '',
            baseSalary: '',
            indexationPercent: 0
        });
    };

    if (authChecking)
    {
        return <div className="sev-system-loader">Проверка подключения...</div>;
    }

    if (!user)
    {
        return (
            <div className="sev-login-wrapper">
                <button type="button" className="sev-theme-toggle-floating" onClick={toggleTheme}>
                    {theme === 'light' ? '🌙' : '☀️'}
                </button>
                <div className="sev-login-card">
                    <h2 className="sev-login-card__title">Вход в систему</h2>
                    <form onSubmit={handleLoginSubmit} className="sev-employee-form">
                        <div className="sev-form-group">
                            <label className="sev-form-group__label">Электронная почта</label>
                            <input type="email" name="email" className="sev-form-group__input" value={loginData.email} onChange={handleLoginChange} placeholder="example@severstal.com" required />
                        </div>
                        <div className="sev-form-group">
                            <label className="sev-form-group__label">Пароль</label>
                            <input type="password" name="password" className="sev-form-group__input" value={loginData.password} onChange={handleLoginChange} placeholder="••••••••" required />
                        </div>
                        <button type="submit" className="sev-btn sev-btn--submit" style={{ marginTop: '10px' }}>Войти</button>
                    </form>
                </div>
            </div>
        );
    }

    const isAdmin = user.role === 'Admin';

    const filteredEmployees = employees.filter(emp =>
    {
        const matchesFullName = (emp.fullName || '').toLowerCase().includes(filterFullName.toLowerCase());

        const matchesPosition = (emp.position || '').toLowerCase().includes(filterPosition.toLowerCase());

        const matchesOtdel = (emp.department || '').toLowerCase().includes(filterOtdel.toLowerCase());

        return matchesFullName && matchesPosition && matchesOtdel;
    });

    return (
        <div className="sev-dashboard-container">
            <header className="sev-main-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 className="sev-main-header__title">Учёт сотрудников | АО «Северсталь-инфоком»</h1>
                <div className="sev-header-controls" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                        onClick={toggleTheme}
                        className="sev-btn-theme-toggle"
                        title={theme === 'light' ? 'Включить темную тему' : 'Включить светлую тему'}
                    >
                        {theme === 'light' ? '🌙' : '☀️'}
                    </button>
                    <span className="sev-user-badge">
                        {user.email} ({isAdmin ? 'Администратор' : 'Читатель'})
                    </span>
                    <button className="sev-btn sev-btn--cancel" onClick={handleLogout} style={{ padding: '6px 12px', fontSize: '13px' }}>
                        Выйти
                    </button>
                </div>
            </header>

            <main className={`sev-dashboard-grid ${!isAdmin ? 'sev-dashboard-grid--full' : ''}`}>
                {isAdmin && (
                    <section className="sev-form-panel">
                        <h2 className="sev-section-title">{isEditing ? 'Корректировка записи' : 'Добавление сотрудника'}</h2>
                        <form onSubmit={handleSubmit} className="sev-employee-form">
                            <div className="sev-form-group">
                                <label className="sev-form-group__label">ФИО сотрудника</label>
                                <input type="text" name="fullName" className="sev-form-group__input" value={formData.fullName} onChange={handleInputChange} placeholder="Иванов Иван Иванович" />
                            </div>
                            <div className="sev-form-group">
                                <label className="sev-form-group__label">Должность</label>
                                <input type="text" name="position" className="sev-form-group__input" value={formData.position} onChange={handleInputChange} placeholder="Разработчик" />
                            </div>
                            <div className="sev-form-group">
                                <label className="sev-form-group__label">Отдел</label>
                                <input type="text" name="department" className="sev-form-group__input" value={formData.department} onChange={handleInputChange} placeholder="ИТ" />
                            </div>
                            <div className="sev-form-group">
                                <label className="sev-form-group__label">Заработная плата (₽)</label>
                                <input type="number" name="salary" className="sev-form-group__input" value={formData.salary} onChange={handleInputChange} placeholder="100000" />
                            </div>

                            {/* Пятое поле: Индексация зарплаты в % */}
                            <div className="sev-form-group">
                                <label className="sev-form-group__label">Индексация зарплаты (%)</label>
                                <input
                                    type="number"
                                    name="indexationPercent"
                                    className="sev-form-group__input"
                                    value={formData.indexationPercent}
                                    onChange={handleInputChange}
                                    placeholder="0"
                                    step="any"
                                />
                            </div>

                            <div className="sev-form-actions">
                                <button type="submit" className="sev-btn sev-btn--submit">{isEditing ? 'Сохранить' : 'Добавить'}</button>
                                {isEditing && <button type="button" className="sev-btn sev-btn--cancel" onClick={resetForm}>Отмена</button>}
                            </div>
                        </form>
                    </section>
                )}

                <section className="sev-table-panel">
                    <h2 className="sev-section-title">Список сотрудников</h2>

                    <div className="sev-filters-container" style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div className="sev-form-group" style={{ flex: 1, minWidth: '150px', marginBottom: 0 }}>
                            <label className="sev-form-group__label" style={{ fontSize: '11px' }}>Фильтр: ФИО</label>
                            <input type="text" className="sev-form-group__input" style={{ padding: '6px 10px', fontSize: '13px' }} placeholder="Поиск по ФИО..." value={filterFullName} onChange={(e) => setFilterFullName(e.target.value)} />
                        </div>
                        <div className="sev-form-group" style={{ flex: 1, minWidth: '150px', marginBottom: 0 }}>
                            <label className="sev-form-group__label" style={{ fontSize: '11px' }}>Фильтр: Должность</label>
                            <input type="text" className="sev-form-group__input" style={{ padding: '6px 10px', fontSize: '13px' }} placeholder="Поиск по должности..." value={filterPosition} onChange={(e) => setFilterPosition(e.target.value)} />
                        </div>
                        <div className="sev-form-group" style={{ flex: 1, minWidth: '150px', marginBottom: 0 }}>
                            <label className="sev-form-group__label" style={{ fontSize: '11px' }}>Фильтр: Отдел</label>
                            <input type="text" className="sev-form-group__input" style={{ padding: '6px 10px', fontSize: '13px' }} placeholder="Поиск по отделу..." value={filterOtdel} onChange={(e) => setFilterOtdel(e.target.value)} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                            <button className="sev-btn sev-btn--cancel" onClick={() => { setFilterFullName(''); setFilterPosition(''); setFilterOtdel(''); }} style={{ padding: '8px 12px', height: '34px', fontSize: '12px' }}>
                                Сбросить
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="sev-system-loader">Загрузка данных из SQLite...</div>
                    ) : filteredEmployees.length === 0 ? (
                        <p>Ни одного сотрудника не найдено.</p>
                    ) : (
                        <table className="sev-data-table">
                            <thead>
                                <tr>
                                    <th className="sev-data-table__th">ID</th>
                                    <th className="sev-data-table__th">ФИО</th>
                                    <th className="sev-data-table__th">Должность</th>
                                    <th className="sev-data-table__th">Отдел</th>
                                    <th className="sev-data-table__th">Зарплата</th>
                                    {isAdmin && <th className="sev-data-table__th">Действия</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredEmployees.map((emp) => (
                                    <tr key={emp.id} className={`sev-data-table__tr ${emp.salary > 100000 ? 'sev-data-table__tr--high-salary' : ''}`}>
                                        <td className="sev-data-table__td">{emp.id}</td>
                                        <td className="sev-data-table__td sev-text-medium">{emp.fullName}</td>
                                        <td className="sev-data-table__td">{emp.position}</td>
                                        <td className="sev-data-table__td">{emp.department}</td>
                                        <td className="sev-data-table__td">{emp.salary.toLocaleString('ru-RU')} ₽</td>
                                        {isAdmin && (
                                            <td className="sev-data-table__td">
                                                <div className="sev-action-group">
                                                    <button className="sev-btn-icon" onClick={() => handleEditClick(emp)} title="Редактировать">✏️</button>
                                                    <button className="sev-btn-icon" onClick={() => handleDelete(emp.id)} title="Удалить">🗑️</button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>
            </main>

            <EmployeeModal
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                onConfirm={modalConfig.onConfirm}
                onCancel={closeModal}
            />
        </div>
    );
}

export default App;
