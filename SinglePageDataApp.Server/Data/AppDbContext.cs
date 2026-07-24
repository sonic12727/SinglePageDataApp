using SinglePageDataApp.Server.Models;
using Microsoft.EntityFrameworkCore;

namespace SinglePageDataApp.Server.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Employee> Employees { get; set; }
        public DbSet<User> Users { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Начальные данные сотрудников
            modelBuilder.Entity<Employee>().HasData(
                new Employee { Id = 1, FullName = "Иванов Иван Иванович", Position = "Разработчик", Salary = 120000, Department = "ИТ" },
                new Employee { Id = 2, FullName = "Петров Петр Петрович", Position = "Тестировщик", Salary = 90000, Department = "ИТ" },
                new Employee { Id = 3, FullName = "Сидорова Анна Владимировна", Position = "Аналитик", Salary = 100000, Department = "Управление проектами" }
            );

            // Начальные данные пользователей для авторизации
            modelBuilder.Entity<User>().HasData(
                new User { Id = 1, Email = "admin@severstal.com", Password = "admin123", Role = "Admin" },
                new User { Id = 2, Email = "user@severstal.com", Password = "user123", Role = "User" }
            );
        }
    }
}
