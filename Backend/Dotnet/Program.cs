using Microsoft.EntityFrameworkCore;
using Dysi.Api.Data;
var builder = WebApplication.CreateBuilder(args);
// Register controllers
builder.Services.AddControllers();
// Register SQL Server
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString(
            "DefaultConnection"
        ),
        sqlOptions => sqlOptions.EnableRetryOnFailure()
    )
);
// Angular CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularPolicy", policy =>
    {
        policy.WithOrigins(
            "http://localhost:4200",
            "https://dysi.web.app"
        )
        .AllowAnyHeader()
        .AllowAnyMethod();
    });
});

// Enable Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();
app.UseSwagger();
app.UseSwaggerUI();
app.UseHttpsRedirection();
app.UseRouting();
app.UseCors("AngularPolicy");
app.UseAuthorization();
app.MapControllers();
app.Run();