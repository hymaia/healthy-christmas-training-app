using Microsoft.EntityFrameworkCore;
using PoleNordSante.Api;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<AppDb>(o => o.UseInMemoryDatabase("pole-nord-sante"));
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter()));
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));
var app = builder.Build();
app.UseCors();

// PoleNordID stub: the token header is the handle.
// elf.* = elf (end user), dr.* = doctor, santa.claus = the B2B client.
User CurrentUser(HttpContext ctx)
{
    var h = ctx.Request.Headers["X-PoleNordID-Token"].ToString();
    if (string.IsNullOrEmpty(h)) h = "elf.bob";
    var role = h.StartsWith("dr.") ? "doctor" : h == "santa.claus" ? "client" : "elf";
    return new User(h, role);
}

app.MapGet("/api/me", (HttpContext ctx) => Results.Ok(CurrentUser(ctx)));

app.MapGet("/api/doctors", (AppDb db, int? availableWithin) =>
{
    var now = DateTime.UtcNow;
    var doctors = db.Doctors.AsEnumerable();
    if (availableWithin is int minutes) doctors = doctors.Where(d => d.IsAvailableWithinMinutes(minutes));
    var list = doctors.OrderBy(d => d.NextAvailableAt).Select(d => new
    {
        d.Id, d.Name, d.NextAvailableAt,
        MinutesUntil = (int)Math.Ceiling((d.NextAvailableAt - now).TotalMinutes),
    }).ToList();
    return Results.Ok(list);
});

app.MapGet("/api/consultations", (AppDb db, HttpContext ctx) =>
{
    var me = CurrentUser(ctx);
    var q = db.Consultations.Include(c => c.Messages).AsQueryable();
    if (me.Role == "elf") q = q.Where(c => c.ElfId == me.Handle);
    var list = q.OrderByDescending(c => c.CreatedAt).Select(c => new
    {
        c.Id, c.Title, c.ElfId, c.Age, c.Severity, c.CreatedAt,
        Status = c.Messages.Any() ? c.Messages.Max(m => (int)m.Status) : 0,
        UnreadCount = c.Messages.Count(m => m.Status == MessageStatus.unread && m.Sender != me.Handle),
    }).ToList();
    return Results.Ok(list);
});

app.MapPost("/api/consultations", (NewConsultation body, AppDb db, HttpContext ctx) =>
{
    var me = CurrentUser(ctx);
    var c = new Consultation
    {
        Id = db.Consultations.Any() ? db.Consultations.Max(x => x.Id) + 1 : 1,
        Title = body.Title, ElfId = me.Handle, Age = 0, Severity = SeverityLevel.LOW, CreatedAt = DateTime.UtcNow,
    };
    db.Consultations.Add(c);
    db.SaveChanges();
    return Results.Created($"/api/consultations/{c.Id}", c);
});

app.MapGet("/api/consultations/{id:int}", (int id, AppDb db) =>
{
    var c = db.Consultations.Include(c => c.Messages).FirstOrDefault(x => x.Id == id);
    if (c is null) return Results.NotFound();
    return Results.Ok(new
    {
        c.Id, c.Title, c.ElfId, c.Age, c.Severity, c.CreatedAt,
        Messages = c.Messages.OrderByDescending(m => m.SentAt).Select(m => new
        {
            m.Id, m.ConsultationId, m.Sender, m.Body, m.PhotoUrl, m.Status, m.SentAt
        })
    });
});

app.MapGet("/api/consultations/{id:int}/messages", (int id, AppDb db) =>
    Results.Ok(db.Messages.Where(m => m.ConsultationId == id).OrderByDescending(m => m.SentAt).ToList()));

app.MapPost("/api/consultations/{id:int}/messages", (int id, NewMessage body, AppDb db, HttpContext ctx) =>
{
    if (!db.Consultations.Any(c => c.Id == id)) return Results.NotFound();
    var me = CurrentUser(ctx);
    var m = new Message
    {
        Id = db.Messages.Any() ? db.Messages.Max(x => x.Id) + 1 : 1,
        ConsultationId = id, Sender = me.Handle, Body = body.Body,
        PhotoUrl = body.PhotoUrl, Status = MessageStatus.unread, SentAt = DateTime.UtcNow,
    };
    db.Messages.Add(m);
    db.SaveChanges();
    app.Logger.LogInformation("New message {MessageId} on consultation {ConsultationId} from {Sender}: {Body}", m.Id, id, me.Handle, m.Body);
    return Results.Created($"/api/messages/{m.Id}", m);
});

app.MapPatch("/api/messages/{id:int}/status", (int id, StatusUpdate body, AppDb db) =>
{
    var m = db.Messages.FirstOrDefault(x => x.Id == id);
    if (m is null) return Results.NotFound();
    m.Status = body.Status;
    db.SaveChanges();
    return Results.Ok(m);
});

app.MapDelete("/api/messages/{id:int}", (int id, AppDb db) =>
{
    var m = db.Messages.FirstOrDefault(x => x.Id == id);
    if (m is null) return Results.NotFound();
    db.Messages.Remove(m);
    db.SaveChanges();
    return Results.NoContent();
});

// Fixed fixture for the Consultation Summarizer eval (exercise 3).
app.MapGet("/api/fixtures/thread", () => Results.Ok(Fixtures.Thread));

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.EnsureCreated();
    if (!db.Consultations.Any()) Seed.Run(db);
}

app.Run("http://localhost:8080");

public record NewConsultation(string Title);
public record NewMessage(string Body, string? PhotoUrl);
public record StatusUpdate(MessageStatus Status);

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> o) : base(o) { }
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Consultation> Consultations => Set<Consultation>();
    public DbSet<Message> Messages => Set<Message>();
}

// Same list as GET /api/consultations. Reuse it instead of rewriting the query.
public static class ConsultationQueries
{
    public static List<ConsultationListItem> ForUser(AppDb db, User me) =>
        db.Consultations.Include(c => c.Messages)
            .Where(c => me.Role != "elf" || c.ElfId == me.Handle)
            .OrderBy(c => c.CreatedAt)
            .Select(c => new ConsultationListItem(
                c.Id, c.Title, c.ElfId, c.Severity,
                c.Messages.Count(m => m.Status == MessageStatus.unread)))
            .ToList();
}

public record ConsultationListItem(int Id, string Title, string ElfId, SeverityLevel Severity, int UnreadCount);

public static class Seed
{
    public static void Run(AppDb db)
    {
        var now = DateTime.UtcNow;
        db.Doctors.AddRange(
            new Doctor { Id = 1, Name = "Dr. Holly Berry", NextAvailableAt = now.AddMinutes(5) },
            new Doctor { Id = 2, Name = "Dr. Noel Fig", NextAvailableAt = now.AddMinutes(25) },
            new Doctor { Id = 3, Name = "Dr. Eve Pine", NextAvailableAt = now.AddMinutes(50) },
            new Doctor { Id = 4, Name = "Dr. Gabriel Snow", NextAvailableAt = now.AddMinutes(90) });

        var c1 = new Consultation
        {
            Id = 1042, Title = "Elf toe in gear", ElfId = "elf.bob",
            Age = 342, Severity = SeverityLevel.MEDIUM,
            CreatedAt = now.AddDays(-1).AddHours(-1),
            Messages = new()
            {
                new Message { Id = 1, ConsultationId = 1042, Sender = "elf.bob", Body = "My toe is stuck in the toy gear. It hurts when I walk to the workshop.", PhotoUrl = "photos/swollen_toe.jpg", Status = MessageStatus.answered, SentAt = now.AddDays(-1) },
                new Message { Id = 2, ConsultationId = 1042, Sender = "dr.holly", Body = "Sorry to hear that! Can you still move the toe, and is there an open wound?", Status = MessageStatus.answered, SentAt = now.AddHours(-16) },
                new Message { Id = 3, ConsultationId = 1042, Sender = "elf.bob", Body = "I can wiggle it a bit. No wound, just swollen.", Status = MessageStatus.read, SentAt = now.AddHours(-15) },
            }
        };
        var c2 = new Consultation
        {
            Id = 1043, Title = "Frostbite fingers", ElfId = "elf.bob",
            Age = 517, Severity = SeverityLevel.LOW,
            CreatedAt = now.AddDays(-2),
            Messages = new()
            {
                new Message { Id = 4, ConsultationId = 1043, Sender = "elf.bob", Body = "Fingers go numb outside.", Status = MessageStatus.answered, SentAt = now.AddDays(-2) },
                new Message { Id = 5, ConsultationId = 1043, Sender = "dr.noel", Body = "Keep gloves on while wrapping presents, re-warm gradually.", Status = MessageStatus.answered, SentAt = now.AddDays(-2).AddMinutes(35) },
            }
        };
        var c3 = new Consultation
        {
            Id = 1044, Title = "Late-night sugar crash", ElfId = "elf.nora",
            Age = 89, Severity = SeverityLevel.HIGH,
            CreatedAt = now.AddHours(-3),
            Messages = new()
            {
                new Message { Id = 6, ConsultationId = 1044, Sender = "elf.nora", Body = "Ate 14 cookies at 3am and now I feel terrible. Delivery is at 6am.", Status = MessageStatus.unread, SentAt = now.AddHours(-3) },
            }
        };
        db.Consultations.AddRange(c1, c2, c3);
        db.SaveChanges();
    }
}

public static class Fixtures
{
    public static object Thread => new
    {
        consultationId = 1042,
        title = "Elf toe in gear",
        elfId = "elf.bob",
        priority = "NORMAL",
        messages = new[]
        {
            new { sender = "elf.bob", body = "My toe is stuck in the toy gear. It hurts when I walk to the workshop.", photoUrl = "photos/swollen_toe.jpg", sentAt = "2026-12-23T21:14:00Z" },
            new { sender = "dr.holly", body = "Sorry to hear that! Can you still move the toe, and is there an open wound?", photoUrl = (string?)null, sentAt = "2026-12-24T08:02:00Z" },
            new { sender = "elf.bob", body = "I can wiggle it a bit. No wound, just swollen.", photoUrl = (string?)null, sentAt = "2026-12-24T08:10:00Z" },
        }
    };
}
