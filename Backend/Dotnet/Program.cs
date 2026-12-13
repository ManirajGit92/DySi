using Dysi.Api.Data;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Controllers, HTTP context, and outgoing HTTP client for Google OAuth
builder.Services.AddControllers();
builder.Services.AddHttpContextAccessor();
builder.Services.AddHttpClient("GoogleOAuth");

// SQL Server / Azure SQL with transient fault retries
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlOptions => sqlOptions.EnableRetryOnFailure()
    )
);

// DySi-issued JWT Bearer Authentication (validated against server SigningKey)
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "dysi-api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "dysi-web";
var jwtSigningKey = JwtTokenService.ResolveSigningKey(builder.Configuration);

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = jwtSigningKey,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "name",
            RoleClaimType = System.Security.Claims.ClaimTypes.Role
        };
        options.Events = new JwtBearerEvents
        {
            OnAuthenticationFailed = context =>
            {
                var logger = context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>()
                    .CreateLogger("DysiJwtAuth");
                logger.LogWarning(context.Exception, "DySi JWT authentication failed.");
                return Task.CompletedTask;
            }
        };
    });

// Authorization policies backed by live SQL Server RBAC claims transformation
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
builder.Services.AddScoped<IClaimsTransformation, SqlRoleClaimsTransformation>();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddScoped<IGoogleOAuthService, GoogleOAuthService>();
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IWebsiteSlugService, WebsiteSlugService>();
builder.Services.AddScoped<IMediaStorageService, LocalMediaStorageService>();

// Angular CORS (configurable with exact origins, no wildcards)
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
