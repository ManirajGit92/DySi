using Dysi.Api.Data;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Controllers & HTTP context
builder.Services.AddControllers();
builder.Services.AddHttpContextAccessor();

// SQL Server / Azure SQL with transient fault retries
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlOptions => sqlOptions.EnableRetryOnFailure()
    )
);

// Firebase ID Token JWT Bearer Authentication
var firebaseProjectId = builder.Configuration["Firebase:ProjectId"] ?? "dysi-553d1";
var firebaseAuthority = $"https://securetoken.google.com/{firebaseProjectId}";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = firebaseAuthority;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = firebaseAuthority,
            ValidateAudience = true,
            ValidAudience = firebaseProjectId,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            NameClaimType = "name",
            RoleClaimType = System.Security.Claims.ClaimTypes.Role
        };
        options.Events = new JwtBearerEvents
        {
            OnAuthenticationFailed = context =>
            {
                var logger = context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>()
                    .CreateLogger("FirebaseJwtAuth");
                logger.LogWarning(context.Exception, "Firebase JWT authentication failed.");
                return Task.CompletedTask;
            }
        };
    });

// Authorization policies backed by SQL Server RBAC claims transformation
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("NotRestricted", policy =>
        policy.RequireAuthenticatedUser()
              .RequireAssertion(ctx => !ctx.User.HasClaim("dysi:restricted", "true")));

    options.AddPolicy("Admin", policy =>
        policy.RequireAuthenticatedUser()
              .RequireAssertion(ctx => !ctx.User.HasClaim("dysi:restricted", "true"))
              .RequireRole("Admin", "SuperAdmin"));

    options.AddPolicy("SuperAdmin", policy =>
        policy.RequireAuthenticatedUser()
              .RequireAssertion(ctx => !ctx.User.HasClaim("dysi:restricted", "true"))
              .RequireRole("SuperAdmin"));
});

// Application services
builder.Services.AddScoped<IClaimsTransformation, FirebaseRoleClaimsTransformation>();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddScoped<IMediaStorageService, LocalMediaStorageService>();

// Angular CORS (configurable with safe defaults)
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:4200", "https://dysi.web.app", "https://www.dysi.web.app" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularPolicy", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Swagger / OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();
app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();
app.UseCors("AngularPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();
