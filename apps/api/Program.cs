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
    var doctors = db.Doctors.Include(d => d.Appointments).AsEnumerable();
    if (availableWithin is int minutes) doctors = doctors.Where(d => d.IsAvailableWithinMinutes(minutes));
    var list = doctors
        .OrderBy(d => d.NextAvailableAt ?? DateTime.MaxValue)
        .Select(d => Dto.Doctor(d, now))
        .ToList();
    return Results.Ok(list);
});

app.MapGet("/api/doctors/{id:int}", (int id, AppDb db) =>
{
    var d = db.Doctors.Include(x => x.Appointments).FirstOrDefault(x => x.Id == id);
    return d is null ? Results.NotFound() : Results.Ok(Dto.Doctor(d, DateTime.UtcNow));
});

app.MapGet("/api/appointments/available", (AppDb db) =>
{
    var now = DateTime.UtcNow;
    var list = db.Appointments.Include(a => a.Doctor)
        .Where(a => a.Status == AppointmentStatus.AVAILABLE && a.StartsAt > now)
        .OrderBy(a => a.StartsAt)
        .ToList()
        .Select(a => new
        {
            a.Id, a.DoctorId, DoctorName = a.Doctor!.Name, a.StartsAt, a.DurationMinutes,
        });
    return Results.Ok(list);
});

app.MapGet("/api/appointments", (AppDb db, HttpContext ctx) =>
{
    var me = CurrentUser(ctx);
    var q = db.Appointments.Include(a => a.Doctor).Where(a => a.Status != AppointmentStatus.AVAILABLE);
    if (me.Role == "elf") q = q.Where(a => a.ElfId == me.Handle);
    else if (me.Role == "doctor") q = q.Where(a => a.Doctor!.Handle == me.Handle);
    var list = q.OrderBy(a => a.StartsAt).ToList().Select(Dto.Appointment);
    return Results.Ok(list);
});

app.MapPost("/api/appointments/{id:int}/book", (int id, BookRequest body, AppDb db, HttpContext ctx) =>
{
    var me = CurrentUser(ctx);
    var a = db.Appointments.FirstOrDefault(x => x.Id == id);
    if (a is null) return Results.NotFound();
    if (a.Status != AppointmentStatus.AVAILABLE || a.StartsAt <= DateTime.UtcNow) return Results.Conflict();
    if (string.IsNullOrWhiteSpace(body.Reason)) return Results.BadRequest();
    a.Status = AppointmentStatus.BOOKED;
    a.ElfId = me.Handle;
    a.Reason = body.Reason;
    db.SaveChanges();
    app.Logger.LogInformation("Appointment {AppointmentId} booked by {Elf}: {Reason}", a.Id, me.Handle, a.Reason);
    return Results.Ok(Dto.Appointment(a));
});

app.MapPost("/api/appointments/{id:int}/cancel", (int id, AppDb db) =>
{
    var a = db.Appointments.FirstOrDefault(x => x.Id == id);
    if (a is null) return Results.NotFound();
    db.Appointments.Remove(a);
    db.SaveChanges();
    return Results.NoContent();
});

app.MapPatch("/api/appointments/{id:int}/status", (int id, StatusUpdate body, AppDb db) =>
{
    var a = db.Appointments.FirstOrDefault(x => x.Id == id);
    if (a is null) return Results.NotFound();
    a.Status = body.Status;
    db.SaveChanges();
    return Results.Ok(Dto.Appointment(a));
});

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    db.Database.EnsureCreated();
    if (!db.Doctors.Any()) Seed.Run(db);
}

app.Run("http://localhost:8080");

public record BookRequest(string Reason);
public record StatusUpdate(AppointmentStatus Status);

public static class Dto
{
    public static object Doctor(Doctor d, DateTime now) => new
    {
        d.Id, d.Handle, d.Name, d.NextAvailableAt,
        MinutesUntil = d.NextAvailableAt is DateTime next ? (int?)Math.Ceiling((next - now).TotalMinutes) : null,
    };

    public static object Appointment(Appointment a) => new
    {
        a.Id, a.DoctorId, a.StartsAt, a.DurationMinutes, a.Status, a.ElfId, a.Reason,
        JoinUrl = a.Status == AppointmentStatus.BOOKED ? $"https://call.polenord.example/{a.Id}" : null,
    };
}

public class AppDb : DbContext
{
    public AppDb(DbContextOptions<AppDb> o) : base(o) { }
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
}

// Same list as GET /api/appointments. Reuse it instead of rewriting the query.
public static class AppointmentQueries
{
    public static List<Appointment> ForUser(AppDb db, User me) =>
        db.Appointments
            .Where(a => me.Role != "elf" || a.ElfId == me.Handle)
            .OrderByDescending(a => a.StartsAt)
            .ToList();
}

public static class Seed
{
    public static void Run(AppDb db)
    {
        var now = DateTime.UtcNow;
        now = new DateTime(now.Year, now.Month, now.Day, now.Hour, now.Minute, 0, DateTimeKind.Utc);
        var tomorrow = now.Date.AddDays(1);

        var holly = new Doctor { Id = 1, Handle = "dr.holly", Name = "Dr. Holly Berry" };
        var noel = new Doctor { Id = 2, Handle = "dr.noel", Name = "Dr. Noel Fig" };
        var eve = new Doctor { Id = 3, Handle = "dr.eve", Name = "Dr. Eve Pine" };
        var gabriel = new Doctor { Id = 4, Handle = "dr.gabriel", Name = "Dr. Gabriel Snow" };
        db.Doctors.AddRange(holly, noel, eve, gabriel);

        var id = 1;
        Appointment Free(Doctor d, DateTime at) =>
            new() { Id = id++, DoctorId = d.Id, StartsAt = at, Status = AppointmentStatus.AVAILABLE };
        Appointment Taken(Doctor d, DateTime at, string elf, string reason, AppointmentStatus status) =>
            new() { Id = id++, DoctorId = d.Id, StartsAt = at, ElfId = elf, Reason = reason, Status = status };

        db.Appointments.AddRange(
            // Free slots
            Free(holly, now.AddMinutes(10)),
            Free(holly, now.AddMinutes(70)),
            Free(holly, tomorrow.AddHours(9)),
            Free(holly, tomorrow.AddHours(14)),
            Free(noel, now.AddMinutes(25)),
            Free(noel, now.AddMinutes(100)),
            Free(noel, now.AddHours(5)),
            Free(noel, tomorrow.AddDays(1).AddHours(10)),
            Free(eve, now.AddMinutes(45)),
            Free(eve, now.AddHours(3)),
            Free(eve, tomorrow.AddHours(11)),
            Free(gabriel, now.AddMinutes(150)),
            Free(gabriel, now.AddHours(8)),
            Free(gabriel, tomorrow.AddHours(16)),
            Free(gabriel, tomorrow.AddDays(2).AddHours(9)),
            // Booked, done and cancelled appointments
            Taken(holly, now.AddMinutes(40), "elf.bob", "My toe is stuck in the toy gear. It is swollen and hurts when I walk.", AppointmentStatus.BOOKED),
            Taken(noel, now.AddDays(-1), "elf.bob", "Fingers go numb outside while loading the sleigh.", AppointmentStatus.DONE),
            Taken(gabriel, now.AddDays(-3), "elf.bob", "Hat stuck on my ears since the workshop party.", AppointmentStatus.CANCELLED),
            Taken(eve, tomorrow.AddHours(8).AddMinutes(30), "elf.nora", "Ate 14 cookies at 3am, feeling terrible before delivery.", AppointmentStatus.BOOKED),
            Taken(holly, now.AddDays(-2), "elf.nora", "Sore throat from singing carols all night.", AppointmentStatus.DONE));
        db.SaveChanges();
    }
}
