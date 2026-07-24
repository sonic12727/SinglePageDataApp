using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using SinglePageDataApp.Server.Data;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Подключение контроллеров и базы данных SQLite
builder.Services.AddControllers();
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection")));

// Настройка Swagger / Endpoints
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Severstal Employee API",
        Version = "v1",
        Description = "API для учёта сотрудников АО «Северсталь-инфоком»"
    });

    options.OperationFilter<RussianSwaggerFilter>();

    // Настройка JWT авторизации в Swagger UI
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Введите JWT токен в формате: Bearer {ваш_токен}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// Настройка JWT-аутентификации
var jwtKey = builder.Configuration["Jwt:Key"] ?? "AHixC3MsU4dKzt1WVc2KZlFKJx/ZbTsm9kWSsLjqO6E=";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "SinglePageDataAppServer";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "SinglePageDataAppClient";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };
});

var app = builder.Build();

// Инициализация базы данных
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

// Разделение портов для Фронтенда (5227 / 7134) и Swagger (5228 / 7135)
var swaggerPorts = new[] { 5228, 7135 };

app.UseWhen(context => swaggerPorts.Contains(context.Connection.LocalPort), appBuilder =>
{
    appBuilder.UseSwagger(c =>
    {
        c.RouteTemplate = "api/swagger/{documentName}/swagger.json";
    });

    appBuilder.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/api/swagger/v1/swagger.json", "Severstal API v1");
        c.RoutePrefix = "api/swagger";
    });
});

app.UseWhen(context => !swaggerPorts.Contains(context.Connection.LocalPort), appBuilder =>
{
    appBuilder.UseDefaultFiles();
    appBuilder.UseStaticFiles();
});

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Fallback-маршруты
app.MapFallback(async context =>
{
    if (!swaggerPorts.Contains(context.Connection.LocalPort))
    {
        context.Response.ContentType = "text/html";
        var indexPath = Path.Combine(app.Environment.WebRootPath, "index.html");
        if (File.Exists(indexPath))
        {
            await context.Response.SendFileAsync(indexPath);
        }
    }
    else
    {
        context.Response.StatusCode = 404;
    }
});

app.Run();

public class RussianSwaggerFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var actionName = context.ApiDescription.ActionDescriptor.RouteValues["action"];
        var controllerName = context.ApiDescription.ActionDescriptor.RouteValues["controller"];

        // Описания для методов контроллера сотрудников (EmployeesController)
        if (controllerName == "Employees")
        {
            switch (actionName)
            {
                case "GetEmployees":
                case "GetAll":
                    operation.Summary = "Получить список всех сотрудников";
                    operation.Description = "Возвращает полный реестр сотрудников из базы SQLite. Доступно авторизованным пользователям.";
                    break;

                case "GetEmployee":
                case "GetById":
                    operation.Summary = "Получить сотрудника по ID";
                    operation.Description = "Находит и возвращает данные конкретного сотрудника по его уникальному идентификатору.";
                    break;

                case "PostEmployee":
                case "Create":
                    operation.Summary = "Добавить нового сотрудника";
                    operation.Description = "Создает новую запись о сотруднике. Требуются права Admin.";
                    break;

                case "PutEmployee":
                case "Update":
                    operation.Summary = "Обновить данные сотрудника";
                    operation.Description = "Редактирует существующую карточку сотрудника по ID. Требуются права Admin.";
                    break;

                case "DeleteEmployee":
                case "Delete":
                    operation.Summary = "Удалить сотрудника";
                    operation.Description = "Удаляет запись о сотруднике из базы данных. Требуются права Admin.";
                    break;
            }
        }

        // Описания для методов контроллера авторизации (AuthController)
        if (controllerName == "Auth")
        {
            switch (actionName)
            {
                case "Login":
                    operation.Summary = "Вход в систему";
                    operation.Description = "Проверяет e-mail и пароль пользователя, возвращает JWT-токен.";
                    break;

                case "CheckAuth":
                case "Check":
                    operation.Summary = "Проверка JWT-токена";
                    operation.Description = "Проверяет валидность текущего токена и возвращает роль пользователя.";
                    break;

                case "Logout":
                    operation.Summary = "Выход из системы";
                    operation.Description = "Завершает текущую сессию пользователя.";
                    break;
            }
        }
    }
}
