using System.ComponentModel.DataAnnotations.Schema;

namespace PoleNordSante.Api;

public enum AppointmentStatus { AVAILABLE, BOOKED, DONE, CANCELLED }

public class Doctor
{
    public int Id { get; set; }
    public string Handle { get; set; } = "";   // PoleNordID handle, e.g. dr.holly
    public string Name { get; set; } = "";
    public List<Appointment> Appointments { get; set; } = new();

    // Start of the doctor's earliest free slot. Computed from the appointments, never stored.
    [NotMapped]
    public DateTime? NextAvailableAt => Appointments
        .Where(a => a.Status == AppointmentStatus.AVAILABLE && a.StartsAt > DateTime.UtcNow)
        .Select(a => (DateTime?)a.StartsAt)
        .Min();

    public bool IsAvailableWithinMinutes(int minutes) =>
        NextAvailableAt is DateTime next && (next - DateTime.UtcNow).TotalSeconds <= minutes;
}

public class Appointment
{
    public int Id { get; set; }
    public int DoctorId { get; set; }
    public Doctor? Doctor { get; set; }
    // UTC. Labels ("in 20 min", "tomorrow"…) are computed for display, never stored.
    public DateTime StartsAt { get; set; }
    public int DurationMinutes { get; set; } = 20;
    public string? ElfId { get; set; }    // null while the slot is free
    public string? Reason { get; set; }   // why the elf booked: health data
    public AppointmentStatus Status { get; set; }
}

public record User(string Handle, string Role);
